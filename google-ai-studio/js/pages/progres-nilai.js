/**
 * js/pages/progres-nilai.js
 * Modul Pemantauan Progres Input Nilai & Pembuat Pesan Pengingat WhatsApp (Tahap 3B).
 *
 * Hak akses:
 * - Standar Penilaian & Admin: lihat matriks progres, klik sel untuk input atas nama / buka kunci,
 *   serta salin pesan pengingat WhatsApp per guru atau semua guru belum final.
 * - Kepala Sekolah: hanya-lihat progres dan persentase kelengkapan (tanpa tombol ubah/input).
 */

import { ambilPengaturanSekolah, ambilToken, punyaPeran } from '../auth.js';
import { panggilApi } from '../api.js';
import { navigasiKe } from '../router.js';
import {
  bersihkan,
  buatElemen,
  buatKotakPesan,
  formatTanggalIndonesia,
  ikonLucide,
  segarkanIkon,
  tampilkanModal,
  tampilkanToast
} from '../ui.js';

function formatTanggalTenggat(iso) {
  if (!iso) return 'sesuai jadwal kegiatan';
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(String(iso).trim());
  if (!m) return String(iso);
  const tgl = new Date(Number(m[1]), Number(m[2]) - 1, Number(m[3]));
  const pengaturan = ambilPengaturanSekolah();
  return formatTanggalIndonesia(tgl, pengaturan.format_tanggal_default || 'DD MMMM YYYY');
}

function labelStatus(status) {
  if (status === 'final') return 'Final';
  if (status === 'draft') return 'Draft';
  return 'Kosong';
}

function kelasStatus(status) {
  if (status === 'final') return 'teks-status-sukses';
  if (status === 'draft') return 'teks-status-peringatan';
  return 'teks-sekunder-kecil';
}

async function salinKePapanKlip(teks) {
  if (navigator.clipboard && typeof navigator.clipboard.writeText === 'function') {
    try {
      await navigator.clipboard.writeText(teks);
      return true;
    } catch {
      // Lanjut ke fallback textarea
    }
  }
  try {
    const area = document.createElement('textarea');
    area.value = teks;
    area.setAttribute('readonly', '');
    area.style.position = 'fixed';
    area.style.left = '-9999px';
    document.body.appendChild(area);
    area.select();
    const ok = document.execCommand('copy');
    document.body.removeChild(area);
    return ok;
  } catch {
    return false;
  }
}

function susunTeksPengingatSatuGuru(namaGuru, daftarBelumFinal, kegiatan) {
  const tenggat = formatTanggalTenggat(kegiatan.tanggal_tutup);
  const daftarBaris = daftarBelumFinal.map((b, idx) => {
    const st = b.status === 'draft' ? `Draft (${b.terisi}/${b.total})` : `Kosong (0/${b.total})`;
    return `${idx + 1}. ${b.nama_varian} — Kelas ${b.nama_kelas} [${st}]`;
  });

  return [
    `Yth. Bapak/Ibu ${namaGuru},`,
    `Mohon kesediaannya untuk melengkapi dan mengirim Final nilai *${kegiatan.nama}* pada aplikasi E-Nilai untuk kelas berikut:`,
    '',
    ...daftarBaris,
    '',
    `Batas waktu pengisian: *${tenggat}*.`,
    'Terima kasih atas kerja samanya.'
  ].join('\n');
}

function susunTeksPengingatSemuaGuru(daftarBarisBelumFinal, kegiatan) {
  const perGuru = new Map();
  for (const row of daftarBarisBelumFinal) {
    const kunci = row.nama_guru || 'Belum Ditugaskan';
    if (!perGuru.has(kunci)) perGuru.set(kunci, []);
    perGuru.get(kunci).push(row);
  }

  const tenggat = formatTanggalTenggat(kegiatan.tanggal_tutup);
  const blok = [
    `*Pengingat Pengisian Nilai — ${kegiatan.nama}*`,
    `Batas waktu: *${tenggat}*`,
    ''
  ];

  for (const [namaGuru, items] of perGuru.entries()) {
    blok.push(`*${namaGuru}*`);
    for (const item of items) {
      const st = item.status === 'draft' ? `Draft ${item.terisi}/${item.total}` : 'Kosong';
      blok.push(`- ${item.nama_varian} (${item.nama_kelas}): ${st}`);
    }
    blok.push('');
  }

  blok.push('Mohon segera diselesaikan dan klik *Kirim Final*. Terima kasih.');
  return blok.join('\n').trim();
}

function bukaModalPratinjauWa(judul, teks) {
  const area = buatElemen('textarea', {
    className: 'kontrol-input',
    style: 'min-height:220px; font-family:var(--font-utama); font-size:13.5px; line-height:1.5;',
    value: teks
  });
  area.value = teks;

  const modal = tampilkanModal({
    judul,
    isi: buatElemen('div', { style: 'display:flex; flex-direction:column; gap:10px;' }, [
      buatElemen('p', {
        className: 'teks-sekunder-kecil',
        style: 'margin:0;',
        textContent: 'Anda dapat langsung menempel pesan di WhatsApp atau menyuntingnya terlebih dahulu di kotak di bawah ini.'
      }),
      area
    ]),
    kaki: [
      buatElemen('button', {
        type: 'button',
        className: 'tombol tombol-sekunder',
        onClick: () => modal.tutup()
      }, [buatElemen('span', { textContent: 'Tutup' })]),
      buatElemen('button', {
        type: 'button',
        className: 'tombol tombol-utama',
        onClick: async () => {
          const ok = await salinKePapanKlip(area.value);
          if (ok) {
            tampilkanToast('Pesan pengingat berhasil disalin ke papan klip.', 'sukses');
          } else {
            area.select();
            tampilkanToast('Pilih teks lalu tekan Ctrl+C untuk menyalin.', 'info');
          }
        }
      }, [ikonLucide('copy'), buatElemen('span', { textContent: 'Salin Pesan' })])
    ]
  });
}

export function renderHalamanProgresNilai(wadah, parameter) {
  bersihkan(wadah);

  let idKegiatanTerpilih = String(parameter || '').split('/')[0] || '';
  let dataProgres = null;
  let filterTingkat = '';
  let filterGuru = '';
  let hanyaBelumFinal = false;
  let hanyaAdaKosong = false;
  let kataKunci = '';

  const kepala = buatElemen('header', { className: 'kepala-halaman' }, [
    buatElemen('div', {}, [
      buatElemen('h1', { className: 'judul-halaman', textContent: 'Pemantauan Progres Input Nilai' }),
      buatElemen('p', {
        className: 'subjudul-halaman',
        textContent: 'Pantau status pengisian nilai seluruh guru × kelas × mata pelajaran beserta pengingat tenggat.'
      })
    ]),
    buatElemen('div', { className: 'kelompok-aksi' }, [
      punyaPeran('standar_penilaian')
        ? buatElemen('button', {
          type: 'button',
          className: 'tombol tombol-sekunder',
          onClick: () => navigasiKe('#impor-nilai')
        }, [ikonLucide('file-spreadsheet'), buatElemen('span', { textContent: 'Impor Excel Guru' })])
        : null,
      buatElemen('button', {
        type: 'button',
        className: 'tombol tombol-sekunder',
        onClick: () => navigasiKe('#beranda')
      }, [ikonLucide('arrow-left'), buatElemen('span', { textContent: 'Beranda' })])
    ])
  ]);

  const bagianKonten = buatElemen('div', { style: 'display:flex; flex-direction:column; gap:18px;' });
  wadah.appendChild(kepala);
  wadah.appendChild(bagianKonten);
  segarkanIkon(wadah);

  function saringBaris() {
    if (!dataProgres) return [];
    const q = kataKunci.trim().toLowerCase();
    return (dataProgres.daftar_baris || []).filter((b) => {
      if (filterTingkat && String(b.tingkat) !== filterTingkat) return false;
      if (filterGuru && b.id_guru !== filterGuru) return false;
      if (hanyaBelumFinal && b.status === 'final') return false;
      if (hanyaAdaKosong && b.kosong <= 0) return false;
      if (q) {
        const gabung = `${b.nama_kelas} ${b.nama_varian} ${b.nama_slot} ${b.nama_guru}`.toLowerCase();
        if (!gabung.includes(q)) return false;
      }
      return true;
    });
  }

  function renderIsi() {
    bersihkan(bagianKonten);
    if (!dataProgres) return;

    const daftarKeg = dataProgres.kegiatan || [];
    const keg = dataProgres.kegiatan_terpilih || null;
    const bolehKelola = Boolean(dataProgres.boleh_kelola);

    if (!keg || daftarKeg.length === 0) {
      bagianKonten.appendChild(
        buatElemen('section', { className: 'kartu' }, [
          buatKotakPesan('info', 'Belum ada kegiatan penilaian pada tahun ajaran ini.')
        ])
      );
      segarkanIkon(bagianKonten);
      return;
    }

    if (!bolehKelola) {
      bagianKonten.appendChild(
        buatKotakPesan('info', 'Mode Kepala Sekolah (hanya-lihat): Anda dapat memantau kelengkapan nilai seluruh kelas tanpa mengubah data.')
      );
    }

    // Kartu pilih kegiatan + ringkasan KPI
    const selectKeg = buatElemen('select', {
      className: 'kontrol-input',
      'aria-label': 'Pilih Kegiatan Penilaian',
      onChange: () => {
        idKegiatanTerpilih = selectKeg.value;
        muatProgres();
      }
    }, daftarKeg.map((k) =>
      buatElemen('option', {
        value: k.id_kegiatan,
        selected: k.id_kegiatan === keg.id_kegiatan,
        textContent: `${k.nama} (${k.status.toUpperCase()})`
      })
    ));

    const ring = dataProgres.ringkasan || { total: 0, final: 0, draft: 0, kosong: 0, persen_final: 0 };
    const semuaBelumFinal = (dataProgres.daftar_baris || []).filter((b) => b.status !== 'final');

    const bilahAtas = buatElemen('section', { className: 'kartu' }, [
      buatElemen('div', { className: 'bilah-alat', style: 'margin-bottom:0;' }, [
        buatElemen('div', { className: 'kelompok-pemilih-kegiatan' }, [
          buatElemen('label', { className: 'label-input', textContent: 'Kegiatan Penilaian' }),
          selectKeg
        ]),
        buatElemen('div', { className: 'kelompok-aksi' }, [
          bolehKelola && semuaBelumFinal.length > 0
            ? buatElemen('button', {
              type: 'button',
              className: 'tombol tombol-utama',
              onClick: async () => {
                const teks = susunTeksPengingatSemuaGuru(semuaBelumFinal, keg);
                const tersalin = await salinKePapanKlip(teks);
                if (tersalin) {
                  tampilkanToast('Pengingat semua guru belum final disalin ke papan klip.', 'sukses');
                }
                bukaModalPratinjauWa('Pesan Pengingat WhatsApp (Semua Guru Belum Final)', teks);
              }
            }, [ikonLucide('message-square'), buatElemen('span', { textContent: `Salin Pengingat (${semuaBelumFinal.length} Belum Final)` })])
            : null,
          buatElemen('button', {
            type: 'button',
            className: 'tombol tombol-sekunder',
            onClick: muatProgres
          }, [ikonLucide('refresh-cw'), buatElemen('span', { textContent: 'Segarkan' })])
        ])
      ])
    ]);
    bagianKonten.appendChild(bilahAtas);

    // KPI 4 kartu
    const kpiGrid = buatElemen('section', { className: 'grid-kpi' }, [
      buatElemen('article', { className: 'kartu-kpi' }, [
        buatElemen('span', { className: 'label-kpi', textContent: 'Total Mapel × Kelas' }),
        buatElemen('span', { className: 'nilai-kpi angka-tabular', textContent: String(ring.total) }),
        buatElemen('span', { className: 'keterangan-kpi', textContent: `Tenggat: ${formatTanggalTenggat(keg.tanggal_tutup)}` })
      ]),
      buatElemen('article', { className: 'kartu-kpi' }, [
        buatElemen('span', { className: 'label-kpi', textContent: 'Sudah Final' }),
        buatElemen('span', { className: 'nilai-kpi angka-tabular teks-status-sukses', textContent: String(ring.final) }),
        buatElemen('span', { className: 'keterangan-kpi', textContent: `${ring.persen_final}% dari total tugas` })
      ]),
      buatElemen('article', { className: 'kartu-kpi' }, [
        buatElemen('span', { className: 'label-kpi', textContent: 'Masih Draft' }),
        buatElemen('span', { className: 'nilai-kpi angka-tabular teks-status-peringatan', textContent: String(ring.draft) }),
        buatElemen('span', { className: 'keterangan-kpi', textContent: 'Sudah ada nilai, belum dikirim final' })
      ]),
      buatElemen('article', { className: 'kartu-kpi' }, [
        buatElemen('span', { className: 'label-kpi', textContent: 'Masih Kosong' }),
        buatElemen('span', { className: 'nilai-kpi angka-tabular', textContent: String(ring.kosong) }),
        buatElemen('span', { className: 'keterangan-kpi', textContent: 'Belum ada satu pun nilai masuk' })
      ])
    ]);
    bagianKonten.appendChild(kpiGrid);

    // Filter matriks
    const selectTingkat = buatElemen('select', {
      className: 'kontrol-input',
      'aria-label': 'Filter tingkat',
      onChange: () => {
        filterTingkat = selectTingkat.value;
        perbaruiTabel();
      }
    }, [
      buatElemen('option', { value: '', selected: filterTingkat === '', textContent: 'Semua Tingkat' }),
      ...(keg.tingkat_peserta || ['7', '8', '9']).map((t) =>
        buatElemen('option', { value: String(t), selected: filterTingkat === String(t), textContent: `Kelas ${t}` })
      )
    ]);

    const selectGuru = buatElemen('select', {
      className: 'kontrol-input',
      'aria-label': 'Filter guru',
      onChange: () => {
        filterGuru = selectGuru.value;
        perbaruiTabel();
      }
    }, [
      buatElemen('option', { value: '', selected: filterGuru === '', textContent: 'Semua Guru' }),
      ...(dataProgres.daftar_guru || []).map((g) =>
        buatElemen('option', { value: g.id_pengguna, selected: filterGuru === g.id_pengguna, textContent: g.nama_lengkap })
      )
    ]);

    const cekBelumFinal = buatElemen('input', {
      type: 'checkbox',
      checked: hanyaBelumFinal,
      onChange: () => {
        hanyaBelumFinal = cekBelumFinal.checked;
        perbaruiTabel();
      }
    });

    const cekAdaKosong = buatElemen('input', {
      type: 'checkbox',
      checked: hanyaAdaKosong,
      onChange: () => {
        hanyaAdaKosong = cekAdaKosong.checked;
        perbaruiTabel();
      }
    });

    const inputCari = buatElemen('input', {
      type: 'search',
      className: 'kontrol-input input-cari',
      value: kataKunci,
      placeholder: 'Cari kelas, mapel, atau guru...',
      onInput: () => {
        kataKunci = inputCari.value;
        perbaruiTabel();
      }
    });

    bagianKonten.appendChild(
      buatElemen('div', { className: 'bilah-alat' }, [
        buatElemen('div', { className: 'kelompok-filter' }, [
          selectTingkat,
          selectGuru,
          inputCari,
          buatElemen('label', { className: 'item-centang' }, [
            cekBelumFinal,
            buatElemen('span', { textContent: 'Belum Final' })
          ]),
          buatElemen('label', { className: 'item-centang' }, [
            cekAdaKosong,
            buatElemen('span', { textContent: 'Ada Nilai Kosong' })
          ])
        ])
      ])
    );

    const wadahTabel = buatElemen('div');
    bagianKonten.appendChild(wadahTabel);

    // Hitung peta tugas belum final per guru untuk tombol salin pengingat per guru
    const belumFinalPerGuru = new Map();
    for (const b of dataProgres.daftar_baris || []) {
      if (b.status === 'final' || !b.id_guru) continue;
      if (!belumFinalPerGuru.has(b.id_guru)) belumFinalPerGuru.set(b.id_guru, []);
      belumFinalPerGuru.get(b.id_guru).push(b);
    }

    function perbaruiTabel() {
      bersihkan(wadahTabel);
      const barisTampil = saringBaris();

      if (barisTampil.length === 0) {
        wadahTabel.appendChild(
          buatElemen('section', { className: 'kartu' }, [
            buatKotakPesan('info', 'Tidak ada data penugasan yang cocok dengan filter saat ini.')
          ])
        );
        segarkanIkon(wadahTabel);
        return;
      }

      const tbody = buatElemen('tbody');
      for (const b of barisTampil) {
        const listGuruBelum = b.id_guru ? (belumFinalPerGuru.get(b.id_guru) || []) : [];
        const targetHash = `#nilai/input/${keg.id_kegiatan}/${b.id_varian}/${b.id_kelas}`;

        const selAksi = buatElemen('td', {}, [
          buatElemen('div', { className: 'aksi-baris' }, [
            bolehKelola
              ? buatElemen('button', {
                type: 'button',
                className: 'tombol tombol-sekunder tombol-kecil',
                onClick: (e) => {
                  e.stopPropagation();
                  navigasiKe(targetHash);
                }
              }, [
                ikonLucide(b.status === 'final' ? 'eye' : 'edit-3'),
                buatElemen('span', { textContent: b.status === 'final' ? 'Tinjau / Buka' : 'Input' })
              ])
              : buatElemen('span', { className: 'teks-sekunder-kecil', textContent: 'Hanya-lihat' }),
            bolehKelola && listGuruBelum.length > 0 && b.status !== 'final'
              ? buatElemen('button', {
                type: 'button',
                className: 'tombol tombol-halus tombol-kecil',
                title: `Salin pengingat WA untuk ${b.nama_guru}`,
                onClick: async (e) => {
                  e.stopPropagation();
                  const teks = susunTeksPengingatSatuGuru(b.nama_guru, listGuruBelum, keg);
                  const ok = await salinKePapanKlip(teks);
                  if (ok) {
                    tampilkanToast(`Pesan pengingat untuk ${b.nama_guru} disalin.`, 'sukses');
                  }
                  bukaModalPratinjauWa(`Pesan Pengingat — ${b.nama_guru}`, teks);
                }
              }, [ikonLucide('copy'), buatElemen('span', { textContent: 'Salin Pesan Pengingat' })])
              : null
          ])
        ]);

        const tr = buatElemen('tr', {
          className: bolehKelola ? 'baris-bisa-diklik' : '',
          onClick: bolehKelola ? () => navigasiKe(targetHash) : null
        }, [
          buatElemen('td', {}, [
            buatElemen('strong', { textContent: b.nama_kelas })
          ]),
          buatElemen('td', {}, [
            buatElemen('div', { textContent: b.nama_varian }),
            b.nama_varian !== b.nama_slot
              ? buatElemen('div', { className: 'teks-sekunder-kecil', textContent: `Slot: ${b.nama_slot}` })
              : null
          ]),
          buatElemen('td', { textContent: b.nama_guru }),
          buatElemen('td', { className: 'kolom-angka' }, [
            buatElemen('span', { textContent: `${b.terisi}/${b.total}` }),
            b.kosong > 0
              ? buatElemen('div', { className: 'teks-sekunder-kecil', textContent: `${b.kosong} kosong` })
              : null
          ]),
          buatElemen('td', {}, [
            buatElemen('span', { className: kelasStatus(b.status), textContent: labelStatus(b.status) })
          ]),
          selAksi
        ]);
        tbody.appendChild(tr);
      }

      wadahTabel.appendChild(
        buatElemen('div', { className: 'pembungkus-tabel' }, [
          buatElemen('table', { className: 'tabel-data' }, [
            buatElemen('thead', {}, [
              buatElemen('tr', {}, [
                buatElemen('th', { textContent: 'Kelas' }),
                buatElemen('th', { textContent: 'Mata Pelajaran' }),
                buatElemen('th', { textContent: 'Guru Pengampu' }),
                buatElemen('th', { className: 'kolom-angka', textContent: 'Terisi' }),
                buatElemen('th', { textContent: 'Status' }),
                buatElemen('th', { textContent: 'Tindakan' })
              ])
            ]),
            tbody
          ])
        ])
      );
      segarkanIkon(wadahTabel);
    }

    perbaruiTabel();
    segarkanIkon(bagianKonten);
  }

  async function muatProgres() {
    bersihkan(bagianKonten);
    bagianKonten.appendChild(
      buatElemen('div', { className: 'kartu', style: 'flex-direction:row; align-items:center; gap:10px;' }, [
        buatElemen('span', { className: 'pemutar pemutar-kecil', 'aria-hidden': 'true' }),
        buatElemen('span', { textContent: 'Memuat matriks progres pengisian nilai...' })
      ])
    );
    try {
      dataProgres = await panggilApi('ambilMatriksProgres', { id_kegiatan: idKegiatanTerpilih }, ambilToken());
      if (!bagianKonten.isConnected) return;
      if (dataProgres.kegiatan_terpilih) {
        idKegiatanTerpilih = dataProgres.kegiatan_terpilih.id_kegiatan;
      }
      renderIsi();
    } catch (err) {
      if (!bagianKonten.isConnected) return;
      bersihkan(bagianKonten);
      bagianKonten.appendChild(buatKotakPesan('bahaya', err.message || 'Gagal memuat matriks progres.'));
      segarkanIkon(bagianKonten);
    }
  }

  muatProgres();
}
