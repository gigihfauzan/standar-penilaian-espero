/**
 * js/pages/input-nilai.js
 * Modul Tahap 3B:
 * 1. Bagian "Tugas Mengajar Saya" pada Beranda (pemilih kegiatan dibuka + grid kartu penugasan).
 * 2. Halaman Input Nilai Guru & Input Atas Nama (Standar Penilaian / Admin):
 *    - Hanya menampilkan peserta efektif kegiatan tersaring varian (Seni Budaya / Prakarya).
 *    - Penanda Siswa Baru & Susulan.
 *    - Navigasi cepat Enter / ArrowUp / ArrowDown / Tab & tempel kolom nilai dari Excel.
 *    - Validasi 0..100, kosong tetap kosong (bukan 0), pembulatan otomatis dengan ringkasan daftar.
 *    - Statistik langsung (terisi/total, rata-rata 2 desimal, tertinggi, terendah, < KKTP).
 *    - Draft lokal otomatis di localStorage + Simpan Batch + Kirim Final + Deteksi Konflik Versi.
 *    - Pembukaan kunci nilai (final -> draft) oleh Standar Penilaian / Admin dengan alasan wajib.
 */

import { ambilPengguna, ambilToken, punyaPeran } from '../auth.js';
import { panggilApi } from '../api.js';
import { navigasiKe } from '../router.js';
import {
  bersihkan,
  buatElemen,
  buatKotakPesan,
  ikonLucide,
  segarkanIkon,
  tampilkanModal,
  tampilkanToast
} from '../ui.js';

const KUNCI_DRAFT_PREFIX = 'enilai_draft_v1';

/* ==========================================================================
   UTILITAS DRAFT LOKAL & NORMALISASI NILAI
   ========================================================================== */

function buatKunciDraft(idPengguna, idKegiatan, idVarian, idKelas) {
  return `${KUNCI_DRAFT_PREFIX}:${idPengguna || 'anon'}:${idKegiatan}:${idVarian}:${idKelas}`;
}

function bacaDraftLokal(idPengguna, idKegiatan, idVarian, idKelas) {
  try {
    const mentah = localStorage.getItem(buatKunciDraft(idPengguna, idKegiatan, idVarian, idKelas));
    if (!mentah) return null;
    const parsed = JSON.parse(mentah);
    if (!parsed || typeof parsed !== 'object' || !parsed.nilaiMap) return null;
    return parsed;
  } catch {
    return null;
  }
}

function simpanDraftLokal(idPengguna, idKegiatan, idVarian, idKelas, versiAwal, nilaiMap) {
  try {
    localStorage.setItem(
      buatKunciDraft(idPengguna, idKegiatan, idVarian, idKelas),
      JSON.stringify({
        versi_awal: Number(versiAwal) || 0,
        waktu: new Date().toISOString(),
        nilaiMap
      })
    );
  } catch {
    // Abaikan bila kuota penyimpanan peramban penuh
  }
}

function hapusDraftLokal(idPengguna, idKegiatan, idVarian, idKelas) {
  try {
    localStorage.removeItem(buatKunciDraft(idPengguna, idKegiatan, idVarian, idKelas));
  } catch {
    // Abaikan
  }
}

function formatJamLokal(iso) {
  if (!iso) return '';
  try {
    return new Date(iso).toLocaleTimeString('id-ID', {
      hour: '2-digit',
      minute: '2-digit',
      second: '2-digit'
    });
  } catch {
    return iso;
  }
}

function formatRataRata(angka) {
  if (angka === null || angka === undefined || isNaN(angka)) return '—';
  return Number(angka).toLocaleString('id-ID', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2
  });
}

/**
 * Memvalidasi satu nilai ketikan/tempelan di sisi klien agar selaras dengan Nilai.gs.
 */
function parseNilaiKlien(nilaiMentah) {
  if (nilaiMentah === null || nilaiMentah === undefined) {
    return { valid: true, kosong: true, nilai: '', dibulatkan: false, nilaiAsli: '', pesan: '' };
  }
  const teks = String(nilaiMentah).trim();
  if (!teks) {
    return { valid: true, kosong: true, nilai: '', dibulatkan: false, nilaiAsli: '', pesan: '' };
  }
  const norm = teks.replace(',', '.');
  if (!/^-?\d+(?:\.\d+)?$/.test(norm)) {
    return {
      valid: false,
      kosong: false,
      nilai: '',
      dibulatkan: false,
      nilaiAsli: teks,
      pesan: 'Harus berupa angka 0–100'
    };
  }
  const angka = parseFloat(norm);
  if (isNaN(angka) || !isFinite(angka) || angka < 0 || angka > 100) {
    return {
      valid: false,
      kosong: false,
      nilai: '',
      dibulatkan: false,
      nilaiAsli: teks,
      pesan: 'Rentang nilai 0–100'
    };
  }
  const bulat = Math.round(angka);
  return {
    valid: true,
    kosong: false,
    nilai: bulat,
    dibulatkan: Math.abs(angka - bulat) > 1e-9,
    nilaiAsli: teks,
    pesan: ''
  };
}

function labelStatusInput(status) {
  if (status === 'final') return 'Final';
  if (status === 'draft') return 'Draft';
  return 'Kosong';
}

function kelasStatusInput(status) {
  if (status === 'final') return 'teks-status-sukses';
  if (status === 'draft') return 'teks-status-peringatan';
  return 'teks-sekunder-kecil';
}

/* ==========================================================================
   1. BAGIAN "TUGAS MENGAJAR SAYA" DI BERANDA
   ========================================================================== */

export function renderBagianTugasMengajarBeranda(wadah) {
  const pengguna = ambilPengguna();
  if (!pengguna) return;

  const bagian = buatElemen('section', { className: 'bagian-tugas-mengajar' });
  wadah.appendChild(bagian);

  let idKegiatanTerpilih = '';

  async function muatTugas() {
    bersihkan(bagian);
    bagian.appendChild(
      buatElemen('div', { className: 'kartu', style: 'flex-direction:row; align-items:center; gap:10px;' }, [
        buatElemen('span', { className: 'pemutar pemutar-kecil', 'aria-hidden': 'true' }),
        buatElemen('span', { textContent: 'Memuat daftar Tugas Mengajar Saya...' })
      ])
    );

    try {
      const res = await panggilApi('ambilTugasMengajar', { id_kegiatan: idKegiatanTerpilih }, ambilToken());
      if (!bagian.isConnected) return;
      bersihkan(bagian);

      const kegiatanDibuka = res.kegiatan_dibuka || [];
      const kegiatanTerpilih = res.kegiatan_terpilih || null;
      const tugas = res.tugas || [];
      const ringkasan = res.ringkasan || { total_tugas: 0, kosong: 0, draft: 0, final: 0 };

      if (kegiatanTerpilih) {
        idKegiatanTerpilih = kegiatanTerpilih.id_kegiatan;
      }

      const kepalaBagian = buatElemen('div', { className: 'kepala-bagian-tugas' }, [
        buatElemen('div', {}, [
          buatElemen('p', { className: 'kicker-kartu', textContent: 'Guru Mata Pelajaran' }),
          buatElemen('h2', { className: 'judul-bagian-tugas', textContent: 'Tugas Mengajar Saya' })
        ]),
        buatElemen('div', { className: 'kelompok-aksi' }, [
          punyaPeran('standar_penilaian')
            ? buatElemen('button', {
              type: 'button',
              className: 'tombol tombol-sekunder',
              onClick: () => navigasiKe('#nilai/input')
            }, [ikonLucide('edit-3'), buatElemen('span', { textContent: 'Input Atas Nama / Semua Kelas' })])
            : null,
          punyaPeran('standar_penilaian')
            ? buatElemen('button', {
              type: 'button',
              className: 'tombol tombol-sekunder',
              onClick: () => navigasiKe('#impor-nilai')
            }, [ikonLucide('file-spreadsheet'), buatElemen('span', { textContent: 'Impor Excel Guru' })])
            : null
        ])
      ]);

      bagian.appendChild(kepalaBagian);

      if (kegiatanDibuka.length === 0) {
        bagian.appendChild(
          buatElemen('div', { className: 'kartu' }, [
            buatKotakPesan('info', 'Saat ini belum ada kegiatan penilaian berstatus Dibuka pada tahun ajaran aktif.'),
            buatElemen('div', { className: 'kelompok-aksi' }, [
              buatElemen('button', {
                type: 'button',
                className: 'tombol tombol-sekunder',
                onClick: () => navigasiKe('#kegiatan/daftar')
              }, [ikonLucide('calendar-check'), buatElemen('span', { textContent: 'Lihat Jadwal Kegiatan' })])
            ])
          ])
        );
        segarkanIkon(bagian);
        return;
      }

      // Pemilih kegiatan di atas bila >1 atau menampilkan metadata kegiatan aktif
      const selectKegiatan = buatElemen('select', {
        className: 'kontrol-input',
        'aria-label': 'Pilih kegiatan penilaian yang dibuka',
        onChange: () => {
          idKegiatanTerpilih = selectKegiatan.value;
          muatTugas();
        }
      }, kegiatanDibuka.map((k) =>
        buatElemen('option', {
          value: k.id_kegiatan,
          selected: kegiatanTerpilih && k.id_kegiatan === kegiatanTerpilih.id_kegiatan,
          textContent: `${k.nama} (Tenggat: ${k.tanggal_tutup || '-'})`
        })
      ));

      const barPilih = buatElemen('div', { className: 'bar-pemilih-tugas' }, [
        buatElemen('div', { className: 'kelompok-pemilih-kegiatan' }, [
          buatElemen('label', { className: 'label-input', textContent: 'Kegiatan Aktif' }),
          selectKegiatan
        ]),
        buatElemen('div', { className: 'ringkasan-angka-tugas angka-tabular' }, [
          buatElemen('span', { textContent: `Total: ${ringkasan.total_tugas}` }),
          buatElemen('span', { 'aria-hidden': 'true', textContent: '·' }),
          buatElemen('span', { className: 'teks-status-sukses', textContent: `Final: ${ringkasan.final}` }),
          buatElemen('span', { 'aria-hidden': 'true', textContent: '·' }),
          buatElemen('span', { className: 'teks-status-peringatan', textContent: `Draft: ${ringkasan.draft}` }),
          buatElemen('span', { 'aria-hidden': 'true', textContent: '·' }),
          buatElemen('span', { textContent: `Kosong: ${ringkasan.kosong}` })
        ])
      ]);
      bagian.appendChild(barPilih);

      if (res.izin_input && !res.izin_input.diizinkan) {
        bagian.appendChild(buatKotakPesan('peringatan', res.izin_input.pesan || 'Pengisian nilai berada di luar jadwal.'));
      }

      if (tugas.length === 0) {
        bagian.appendChild(
          buatElemen('div', { className: 'kartu' }, [
            buatKotakPesan(
              'info',
              punyaPeran('standar_penilaian')
                ? 'Akun Anda belum memiliki penugasan kelas pribadi pada kegiatan ini. Anda tetap dapat menginput nilai atas nama guru atau mengimpor Excel guru.'
                : 'Belum ada penugasan mengajar untuk akun Anda pada kegiatan dan tingkat peserta ini.'
            )
          ])
        );
        segarkanIkon(bagian);
        return;
      }

      const gridTugas = buatElemen('div', { className: 'grid-kartu-tugas' });
      for (const t of tugas) {
        const persen = t.total > 0 ? Math.round((t.terisi / t.total) * 100) : 0;
        const draftLokal = bacaDraftLokal(pengguna.id_pengguna, t.id_kegiatan, t.id_varian, t.id_kelas);
        const targetHash = `#nilai/input/${t.id_kegiatan}/${t.id_varian}/${t.id_kelas}`;

        const kartu = buatElemen('article', {
          className: `kartu-tugas status-border-${t.status}`,
          tabIndex: 0,
          role: 'button',
          'aria-label': `Buka input nilai ${t.nama_varian} kelas ${t.nama_kelas}`,
          onClick: () => navigasiKe(targetHash),
          onKeydown: (e) => {
            if (e.key === 'Enter' || e.key === ' ') {
              e.preventDefault();
              navigasiKe(targetHash);
            }
          }
        }, [
          buatElemen('div', { className: 'kepala-kartu-tugas' }, [
            buatElemen('div', {}, [
              buatElemen('div', { className: 'kelas-kartu-tugas', textContent: `Kelas ${t.nama_kelas}` }),
              buatElemen('h3', {
                className: 'mapel-kartu-tugas',
                textContent: t.multi_varian ? `${t.nama_varian} (${t.nama_slot})` : t.nama_varian
              })
            ]),
            buatElemen('span', {
              className: `status-kartu-tugas ${kelasStatusInput(t.status)}`,
              textContent: labelStatusInput(t.status)
            })
          ]),
          buatElemen('div', { className: 'progres-kartu-tugas' }, [
            buatElemen('div', { className: 'baris-progres-teks' }, [
              buatElemen('span', { className: 'angka-tabular', textContent: `${t.terisi}/${t.total} siswa terisi` }),
              buatElemen('span', { className: 'angka-tabular teks-sekunder-kecil', textContent: `${persen}%` })
            ]),
            buatElemen('div', { className: 'jalur-progres', role: 'progressbar', 'aria-valuenow': persen, 'aria-valuemin': 0, 'aria-valuemax': 100 }, [
              buatElemen('div', {
                className: `isi-progres isi-progres-${t.status}`,
                style: `width:${persen}%`
              })
            ])
          ]),
          draftLokal
            ? buatElemen('div', { className: 'tanda-draft-lokal' }, [
              ikonLucide('hard-drive'),
              buatElemen('span', { textContent: `Ada draft lokal (${formatJamLokal(draftLokal.waktu)})` })
            ])
            : null,
          t.tampil_kktp && t.kktp !== null
            ? buatElemen('div', { className: 'teks-sekunder-kecil', textContent: `KKTP Efektif: ${t.kktp}` })
            : null,
          buatElemen('div', { className: 'kaki-kartu-tugas' }, [
            buatElemen('span', {
              className: 'aksi-buka-kartu',
              textContent: t.status === 'final' ? 'Lihat Nilai' : 'Isi / Lanjutkan Input'
            }),
            ikonLucide('arrow-right')
          ])
        ]);

        gridTugas.appendChild(kartu);
      }

      bagian.appendChild(gridTugas);
      segarkanIkon(bagian);
    } catch (err) {
      if (!bagian.isConnected) return;
      bersihkan(bagian);
      bagian.appendChild(buatKotakPesan('bahaya', err.message || 'Gagal memuat tugas mengajar Anda.'));
      segarkanIkon(bagian);
    }
  }

  muatTugas();
}

/* ==========================================================================
   2. HALAMAN TABEL INPUT NILAI (#nilai/input/:idKegiatan/:idVarian/:idKelas)
   ========================================================================== */

export function renderHalamanInputNilai(wadah, parameter) {
  bersihkan(wadah);
  const pengguna = ambilPengguna();
  if (!pengguna) return;

  const bagianParam = String(parameter || '').split('/').filter(Boolean);
  // Format hash: #nilai/input/:idKeg/:idVar/:idKls atau #nilai/input
  let paramSub = bagianParam[0] || 'input';
  let idKegiatanAktif = '';
  let idVarianAktif = '';
  let idKelasAktif = '';

  if (paramSub === 'input') {
    idKegiatanAktif = bagianParam[1] || '';
    idVarianAktif = bagianParam[2] || '';
    idKelasAktif = bagianParam[3] || '';
  } else {
    idKegiatanAktif = bagianParam[0] || '';
    idVarianAktif = bagianParam[1] || '';
    idKelasAktif = bagianParam[2] || '';
  }

  let konteksPilihan = null;
  let dataTabel = null;
  let nilaiMapLokal = {}; // { [id_siswa]: string }
  let nilaiMapServer = {}; // { [id_siswa]: string }
  let petaInputDom = {}; // { [id_siswa]: HTMLInputElement }
  let petaStatusSelDom = {}; // { [id_siswa]: HTMLElement }
  let petaBarisDom = {}; // { [id_siswa]: HTMLTableRowElement }
  let daftarPembulatanTerbaru = []; // [{ nama, nilaiAsli, nilaiBulat }]
  let peringatanTempel = '';
  let adaPerubahanBelumSimpan = false;
  let sedangSimpan = false;

  const bagianPemilih = buatElemen('section', { className: 'kartu' });
  const bagianPesan = buatElemen('div', { style: 'display:flex; flex-direction:column; gap:10px;' });
  const bagianKontenTabel = buatElemen('section', { style: 'display:flex; flex-direction:column; gap:16px;' });

  const kepala = buatElemen('header', { className: 'kepala-halaman' }, [
    buatElemen('div', {}, [
      buatElemen('h1', { className: 'judul-halaman', textContent: 'Input Nilai Penilaian' }),
      buatElemen('p', {
        className: 'subjudul-halaman',
        textContent: 'Isi nilai bilangan bulat 0–100 per kelas & mapel. Sel kosong tetap dihitung kosong (bukan 0).'
      })
    ]),
    buatElemen('div', { className: 'kelompok-aksi' }, [
      buatElemen('button', {
        type: 'button',
        className: 'tombol tombol-sekunder',
        onClick: () => navigasiKe('#beranda')
      }, [ikonLucide('arrow-left'), buatElemen('span', { textContent: 'Beranda' })]),
      punyaPeran('standar_penilaian')
        ? buatElemen('button', {
          type: 'button',
          className: 'tombol tombol-sekunder',
          onClick: () => navigasiKe(idKegiatanAktif ? `#progres/${idKegiatanAktif}` : '#progres')
        }, [ikonLucide('bar-chart-2'), buatElemen('span', { textContent: 'Pantau Progres' })])
        : null
    ])
  ]);

  wadah.appendChild(kepala);
  wadah.appendChild(bagianPemilih);
  wadah.appendChild(bagianPesan);
  wadah.appendChild(bagianKontenTabel);
  segarkanIkon(wadah);

  function perbaruiStatusTombolDanDraft(tampilkanDraftBaru) {
    if (!dataTabel) return;
    const idK = dataTabel.kegiatan.id_kegiatan;
    const idV = dataTabel.penugasan.id_varian;
    const idKls = dataTabel.penugasan.id_kelas;

    let berbedaDenganServer = false;
    for (const sw of dataTabel.siswa) {
      const a = String(nilaiMapLokal[sw.id_siswa] ?? '').trim();
      const b = String(nilaiMapServer[sw.id_siswa] ?? '').trim();
      if (a !== b) {
        berbedaDenganServer = true;
        break;
      }
    }
    adaPerubahanBelumSimpan = berbedaDenganServer;

    if (tampilkanDraftBaru && dataTabel.bisa_edit) {
      if (berbedaDenganServer) {
        simpanDraftLokal(pengguna.id_pengguna, idK, idV, idKls, dataTabel.status_input.versi, nilaiMapLokal);
      } else {
        hapusDraftLokal(pengguna.id_pengguna, idK, idV, idKls);
      }
    }

    const elIndikatorSimpan = bagianKontenTabel.querySelector('.indikator-status-draft');
    if (elIndikatorSimpan) {
      elIndikatorSimpan.textContent = berbedaDenganServer
        ? 'Perubahan tersimpan otomatis di peramban (belum dikirim ke server)'
        : 'Seluruh nilai sama dengan data terakhir di server';
      elIndikatorSimpan.className = `indikator-status-draft ${berbedaDenganServer ? 'teks-status-peringatan' : 'teks-sekunder-kecil'}`;
    }
  }

  function hitungDanPerbaruiStatistik() {
    if (!dataTabel) return;
    const kktp = Number(dataTabel.kktp_efektif);
    const tampilKktp = Boolean(dataTabel.tampil_kktp);
    const total = dataTabel.siswa.length;
    let terisi = 0;
    let jumlah = 0;
    let tertinggi = null;
    let terendah = null;
    let diBawahKktp = 0;
    let jumlahGalat = 0;

    for (const sw of dataTabel.siswa) {
      const mentah = nilaiMapLokal[sw.id_siswa] ?? '';
      const hasil = parseNilaiKlien(mentah);
      const baris = petaBarisDom[sw.id_siswa];
      const selKeterangan = petaStatusSelDom[sw.id_siswa];
      const inputEl = petaInputDom[sw.id_siswa];

      if (baris) {
        baris.classList.remove('baris-bermasalah', 'baris-di-bawah-kktp');
      }
      if (inputEl) {
        inputEl.classList.remove('input-nilai-galat');
      }

      if (!hasil.valid) {
        jumlahGalat += 1;
        if (baris) baris.classList.add('baris-bermasalah');
        if (inputEl) inputEl.classList.add('input-nilai-galat');
        if (selKeterangan) {
          selKeterangan.className = 'teks-status-bahaya';
          selKeterangan.textContent = hasil.pesan;
        }
        continue;
      }

      if (hasil.kosong) {
        if (selKeterangan) {
          selKeterangan.className = 'teks-sekunder-kecil';
          selKeterangan.textContent = 'Kosong';
        }
        continue;
      }

      const n = hasil.nilai;
      terisi += 1;
      jumlah += n;
      if (tertinggi === null || n > tertinggi) tertinggi = n;
      if (terendah === null || n < terendah) terendah = n;

      if (tampilKktp && n < kktp) {
        diBawahKktp += 1;
        if (baris) baris.classList.add('baris-di-bawah-kktp');
        if (selKeterangan) {
          selKeterangan.className = 'teks-status-peringatan';
          selKeterangan.textContent = `Di bawah KKTP (< ${kktp})`;
        }
      } else {
        if (selKeterangan) {
          selKeterangan.className = 'teks-status-sukses';
          selKeterangan.textContent = tampilKktp ? 'Tuntas KKTP' : 'Terisi';
        }
      }
    }

    const rata = terisi > 0 ? Math.round((jumlah / terisi) * 100) / 100 : null;
    const elTerisi = bagianKontenTabel.querySelector('[data-stat="terisi"]');
    const elRata = bagianKontenTabel.querySelector('[data-stat="rata"]');
    const elTinggi = bagianKontenTabel.querySelector('[data-stat="tinggi"]');
    const elRendah = bagianKontenTabel.querySelector('[data-stat="rendah"]');
    const elBawahKktp = bagianKontenTabel.querySelector('[data-stat="kktp"]');

    if (elTerisi) elTerisi.textContent = `${terisi} / ${total} (${total - terisi} kosong)`;
    if (elRata) elRata.textContent = formatRataRata(rata);
    if (elTinggi) elTinggi.textContent = tertinggi !== null ? String(tertinggi) : '—';
    if (elRendah) elRendah.textContent = terendah !== null ? String(terendah) : '—';
    if (elBawahKktp) elBawahKktp.textContent = String(diBawahKktp);

    return { total, terisi, kosong: total - terisi, jumlahGalat };
  }

  function segarkanBannerPeringatan() {
    bersihkan(bagianPesan);
    if (!dataTabel) return;

    if (!dataTabel.izin_input.diizinkan) {
      bagianPesan.appendChild(
        buatKotakPesan('peringatan', dataTabel.izin_input.pesan || 'Pengisian nilai sedang tidak diizinkan.')
      );
    }

    if (dataTabel.status_input.status === 'final') {
      bagianPesan.appendChild(
        buatKotakPesan(
          'sukses',
          `Nilai sudah dikirim Final dan terkunci (versi ${dataTabel.status_input.versi}). ` +
          (dataTabel.boleh_kelola
            ? 'Gunakan tombol "Buka Kunci Nilai" jika perlu membuka kembali untuk perbaikan.'
            : 'Hubungi Standar Penilaian jika perlu pembukaan kunci.')
        )
      );
    } else if (dataTabel.status_input.alasan_buka) {
      bagianPesan.appendChild(
        buatKotakPesan('info', `Catatan buka kunci terakhir: "${dataTabel.status_input.alasan_buka}"`)
      );
    }

    if (dataTabel.penugasan.mode_atas_nama) {
      const namaGuru = dataTabel.penugasan.guru
        ? dataTabel.penugasan.guru.nama_lengkap
        : 'guru yang belum ditetapkan pada penugasan';
      bagianPesan.appendChild(
        buatKotakPesan('info', `Mode Input Atas Nama: Nilai yang Anda simpan akan tercatat sebagai input atas nama ${namaGuru}.`)
      );
    }

    if (dataTabel.tanpa_varian_count > 0) {
      bagianPesan.appendChild(
        buatKotakPesan(
          'peringatan',
          `Terdapat ${dataTabel.tanpa_varian_count} siswa aktif di kelas ini yang belum memilih varian Seni Budaya / Prakarya di Data Siswa sehingga belum muncul di daftar.`
        )
      );
    }

    if (peringatanTempel) {
      bagianPesan.appendChild(buatKotakPesan('peringatan', peringatanTempel));
    }

    if (daftarPembulatanTerbaru.length > 0) {
      const ringkas = daftarPembulatanTerbaru
        .slice(0, 6)
        .map((x) => `${x.nama} (${x.nilaiAsli} → ${x.nilaiBulat})`)
        .join(', ');
      const sisa = daftarPembulatanTerbaru.length > 6 ? `, dan ${daftarPembulatanTerbaru.length - 6} lainnya` : '';
      bagianPesan.appendChild(
        buatKotakPesan(
          'info',
          `${daftarPembulatanTerbaru.length} nilai berdesimal dibulatkan otomatis menjadi bilangan bulat: ${ringkas}${sisa}.`
        )
      );
    }

    segarkanIkon(bagianPesan);
  }

  function renderPanelPemilih() {
    bersihkan(bagianPemilih);
    if (!konteksPilihan) {
      bagianPemilih.appendChild(
        buatElemen('div', { style: 'display:flex; align-items:center; gap:10px;' }, [
          buatElemen('span', { className: 'pemutar pemutar-kecil', 'aria-hidden': 'true' }),
          buatElemen('span', { textContent: 'Memuat pilihan kegiatan dan kelas...' })
        ])
      );
      return;
    }

    const daftarKeg = konteksPilihan.kegiatan || [];
    const opsiPenugasan = konteksPilihan.opsi_penugasan || [];

    if (daftarKeg.length === 0) {
      bagianPemilih.appendChild(
        buatKotakPesan('info', 'Belum ada kegiatan penilaian yang dibuka atau tersedia untuk diisi.')
      );
      segarkanIkon(bagianPemilih);
      return;
    }

    const selectKeg = buatElemen('select', {
      className: 'kontrol-input',
      'aria-label': 'Pilih Kegiatan Penilaian',
      onChange: async () => {
        idKegiatanAktif = selectKeg.value;
        idVarianAktif = '';
        idKelasAktif = '';
        await muatKonteksDanTabel(true);
      }
    }, daftarKeg.map((k) =>
      buatElemen('option', {
        value: k.id_kegiatan,
        selected: k.id_kegiatan === idKegiatanAktif,
        textContent: `${k.nama} (${k.status.toUpperCase()})`
      })
    ));

    const kunciTerpilih = idVarianAktif && idKelasAktif ? `${idVarianAktif}|${idKelasAktif}` : '';
    const selectPenugasan = buatElemen('select', {
      className: 'kontrol-input',
      'aria-label': 'Pilih Kelas dan Mata Pelajaran',
      onChange: async () => {
        const [vId, kId] = selectPenugasan.value.split('|');
        idVarianAktif = vId || '';
        idKelasAktif = kId || '';
        if (idKegiatanAktif && idVarianAktif && idKelasAktif) {
          window.history.replaceState(null, '', `#nilai/input/${idKegiatanAktif}/${idVarianAktif}/${idKelasAktif}`);
          await muatTabel();
        }
      }
    }, opsiPenugasan.map((op) => {
      const k = `${op.id_varian}|${op.id_kelas}`;
      const tambahanGuru = !op.milik_sendiri && op.nama_guru ? ` · ${op.nama_guru}` : '';
      return buatElemen('option', {
        value: k,
        selected: k === kunciTerpilih,
        textContent: `${op.nama_kelas} — ${op.nama_varian}${tambahanGuru}`
      });
    }));

    bagianPemilih.appendChild(
      buatElemen('div', { className: 'grid-pemilih-input' }, [
        buatElemen('div', { className: 'grup-input' }, [
          buatElemen('label', { className: 'label-input', textContent: 'Kegiatan Penilaian' }),
          selectKeg
        ]),
        buatElemen('div', { className: 'grup-input' }, [
          buatElemen('label', { className: 'label-input', textContent: 'Kelas & Mata Pelajaran' }),
          opsiPenugasan.length > 0
            ? selectPenugasan
            : buatElemen('div', { className: 'teks-sekunder-kecil', style: 'padding-top:8px;', textContent: 'Tidak ada penugasan pada kegiatan ini.' })
        ]),
        buatElemen('div', { className: 'aksi-pemilih-input' }, [
          buatElemen('button', {
            type: 'button',
            className: 'tombol tombol-sekunder',
            disabled: !idKegiatanAktif || !idVarianAktif || !idKelasAktif,
            onClick: () => muatTabel()
          }, [ikonLucide('refresh-cw'), buatElemen('span', { textContent: 'Muat Ulang' })])
        ])
      ])
    );
    segarkanIkon(bagianPemilih);
  }

  function dialogBukaKunci() {
    if (!dataTabel) return;
    const wadahGalat = buatElemen('div');
    const inputAlasan = buatElemen('textarea', {
      className: 'kontrol-input',
      placeholder: 'Contoh: Guru ingin memperbaiki nilai salah satu siswa yang tertukar.',
      required: true
    });

    let proses = false;
    const tombolKirim = buatElemen('button', {
      type: 'button',
      className: 'tombol tombol-utama',
      onClick: async () => {
        if (proses) return;
        const alasan = inputAlasan.value.trim();
        bersihkan(wadahGalat);
        if (alasan.length < 5) {
          wadahGalat.appendChild(buatKotakPesan('bahaya', 'Tuliskan alasan membuka kunci minimal 5 karakter.'));
          segarkanIkon(wadahGalat);
          return;
        }
        proses = true;
        tombolKirim.disabled = true;
        try {
          await panggilApi('bukaKunciInputNilai', {
            id_kegiatan: dataTabel.kegiatan.id_kegiatan,
            id_varian: dataTabel.penugasan.id_varian,
            id_kelas: dataTabel.penugasan.id_kelas,
            alasan
          }, ambilToken());
          modal.tutup();
          tampilkanToast('Kunci nilai dibuka kembali menjadi Draft.', 'sukses');
          await muatTabel();
        } catch (err) {
          wadahGalat.appendChild(buatKotakPesan('bahaya', err.message || 'Gagal membuka kunci nilai.'));
          segarkanIkon(wadahGalat);
          proses = false;
          tombolKirim.disabled = false;
        }
      }
    }, [ikonLucide('unlock'), buatElemen('span', { textContent: 'Buka Kunci Nilai' })]);

    const modal = tampilkanModal({
      judul: `Buka Kunci ${dataTabel.penugasan.nama_kelas} — ${dataTabel.penugasan.nama_varian}`,
      isi: buatElemen('div', { style: 'display:flex; flex-direction:column; gap:12px;' }, [
        wadahGalat,
        buatKotakPesan('peringatan', 'Status Final akan dikembalikan menjadi Draft dan tercatat di log aktivitas.'),
        buatElemen('div', { className: 'grup-input' }, [
          buatElemen('label', { className: 'label-input', textContent: 'Alasan Membuka Kunci *' }),
          inputAlasan
        ])
      ]),
      kaki: [
        buatElemen('button', { type: 'button', className: 'tombol tombol-sekunder', onClick: () => modal.tutup() }, [buatElemen('span', { textContent: 'Batal' })]),
        tombolKirim
      ]
    });
  }

  function dialogKonflikVersi(pesanServer) {
    const modal = tampilkanModal({
      judul: 'Data Telah Diperbarui Pengguna Lain',
      isi: buatElemen('div', { style: 'display:flex; flex-direction:column; gap:12px;' }, [
        buatKotakPesan('bahaya', pesanServer),
        buatElemen('p', {
          style: 'margin:0; font-size:13.5px; color:var(--teks-sekunder);',
          textContent: 'Untuk mencegah nilai tertimpa secara tidak sengaja, penyimpanan dibatalkan. Anda dapat memuat ulang data terbaru dari server atau menutup dialog untuk meninjau draft lokal Anda terlebih dahulu.'
        })
      ]),
      kaki: [
        buatElemen('button', {
          type: 'button',
          className: 'tombol tombol-sekunder',
          onClick: () => modal.tutup()
        }, [buatElemen('span', { textContent: 'Tutup & Tinjau Lokal' })]),
        buatElemen('button', {
          type: 'button',
          className: 'tombol tombol-utama',
          onClick: async () => {
            modal.tutup();
            await muatTabel();
          }
        }, [ikonLucide('refresh-cw'), buatElemen('span', { textContent: 'Muat Ulang Data Server' })])
      ]
    });
  }

  async function jalankanSimpanKeServer(finalSekaligus) {
    if (!dataTabel || sedangSimpan) return;
    const stats = hitungDanPerbaruiStatistik();
    if (stats && stats.jumlahGalat > 0) {
      tampilkanToast(`Masih ada ${stats.jumlahGalat} nilai tidak valid. Perbaiki kolom bertanda merah terlebih dahulu.`, 'bahaya');
      const siswaError = dataTabel.siswa.find((sw) => !parseNilaiKlien(nilaiMapLokal[sw.id_siswa]).valid);
      if (siswaError && petaInputDom[siswaError.id_siswa]) {
        petaInputDom[siswaError.id_siswa].focus();
      }
      return;
    }

    const daftarNilaiPayload = [];
    const dibulatkanKirim = [];
    for (const sw of dataTabel.siswa) {
      const hasil = parseNilaiKlien(nilaiMapLokal[sw.id_siswa]);
      const valBersih = hasil.kosong ? '' : hasil.nilai;
      nilaiMapLokal[sw.id_siswa] = valBersih === '' ? '' : String(valBersih);
      if (petaInputDom[sw.id_siswa]) {
        petaInputDom[sw.id_siswa].value = nilaiMapLokal[sw.id_siswa];
      }
      if (hasil.dibulatkan) {
        dibulatkanKirim.push({ nama: sw.nama, nilaiAsli: hasil.nilaiAsli, nilaiBulat: hasil.nilai });
      }
      daftarNilaiPayload.push({
        id_siswa: sw.id_siswa,
        nilai: valBersih
      });
    }

    if (dibulatkanKirim.length > 0) {
      daftarPembulatanTerbaru = dibulatkanKirim;
      segarkanBannerPeringatan();
    }

    const eksekusi = async () => {
      sedangSimpan = true;
      const aksiApi = finalSekaligus ? 'kirimFinalNilai' : 'simpanNilaiBatch';
      try {
        const res = await panggilApi(aksiApi, {
          id_kegiatan: dataTabel.kegiatan.id_kegiatan,
          id_varian: dataTabel.penugasan.id_varian,
          id_kelas: dataTabel.penugasan.id_kelas,
          versi_klien: dataTabel.status_input.versi,
          daftar_nilai: daftarNilaiPayload
        }, ambilToken());

        hapusDraftLokal(
          pengguna.id_pengguna,
          dataTabel.kegiatan.id_kegiatan,
          dataTabel.penugasan.id_varian,
          dataTabel.penugasan.id_kelas
        );

        if (Array.isArray(res.dibulatkan) && res.dibulatkan.length > 0) {
          daftarPembulatanTerbaru = res.dibulatkan.map((d) => ({
            nama: d.nama,
            nilaiAsli: d.nilai_asli,
            nilaiBulat: d.nilai_bulat
          }));
        }

        tampilkanToast(
          finalSekaligus
            ? 'Nilai berhasil dikirim Final dan dikunci.'
            : `Draft nilai berhasil disimpan (${res.statistik.terisi}/${res.statistik.total} terisi).`,
          'sukses'
        );
        await muatTabel(true);
      } catch (err) {
        if (err.kode === 'VERSI_KONFLIK') {
          dialogKonflikVersi(err.message);
        } else {
          tampilkanToast(err.message || 'Gagal menyimpan nilai ke server.', 'bahaya');
        }
      } finally {
        sedangSimpan = false;
      }
    };

    if (!finalSekaligus) {
      await eksekusi();
      return;
    }

    const jumlahTerisi = stats ? stats.terisi : 0;
    const jumlahKosong = stats ? stats.kosong : 0;
    const total = stats ? stats.total : dataTabel.siswa.length;

    const modalKonfirmasi = tampilkanModal({
      judul: 'Konfirmasi Kirim Final Nilai',
      isi: buatElemen('div', { style: 'display:flex; flex-direction:column; gap:12px;' }, [
        buatKotakPesan(
          jumlahKosong > 0 ? 'peringatan' : 'info',
          `${jumlahTerisi} dari ${total} siswa sudah terisi. ` +
          (jumlahKosong > 0
            ? `Masih ada ${jumlahKosong} siswa yang kosong (tetap disimpan sebagai kosong dan ditandai belum lengkap, bukan 0).`
            : 'Seluruh siswa sudah terisi nilai.')
        ),
        buatElemen('p', {
          style: 'margin:0; font-size:13.5px; color:var(--teks-sekunder);',
          textContent: 'Setelah dikirim Final, nilai terkunci bagi guru dan tidak dapat diubah tanpa pembukaan kunci oleh Standar Penilaian atau Admin.'
        })
      ]),
      kaki: [
        buatElemen('button', {
          type: 'button',
          className: 'tombol tombol-sekunder',
          onClick: () => modalKonfirmasi.tutup()
        }, [buatElemen('span', { textContent: 'Periksa Lagi' })]),
        buatElemen('button', {
          type: 'button',
          className: 'tombol tombol-utama',
          onClick: async () => {
            modalKonfirmasi.tutup();
            await eksekusi();
          }
        }, [ikonLucide('send'), buatElemen('span', { textContent: 'Ya, Kirim Final' })])
      ]
    });
  }

  function renderTabelInput() {
    bersihkan(bagianKontenTabel);
    petaInputDom = {};
    petaStatusSelDom = {};
    petaBarisDom = {};

    if (!dataTabel) return;

    const keg = dataTabel.kegiatan;
    const tug = dataTabel.penugasan;
    const st = dataTabel.status_input;
    const draftTersimpan = dataTabel.bisa_edit
      ? bacaDraftLokal(pengguna.id_pengguna, keg.id_kegiatan, tug.id_varian, tug.id_kelas)
      : null;

    // Jika ada draft lokal di peramban yang isinya berbeda dengan server, pulihkan ke nilaiMapLokal
    nilaiMapServer = {};
    nilaiMapLokal = {};
    for (const sw of dataTabel.siswa) {
      const sVal = (sw.nilai === '' || sw.nilai === null || sw.nilai === undefined) ? '' : String(sw.nilai);
      nilaiMapServer[sw.id_siswa] = sVal;
      nilaiMapLokal[sw.id_siswa] = sVal;
    }

    let draftDipulihkan = false;
    if (draftTersimpan && draftTersimpan.nilaiMap) {
      for (const sw of dataTabel.siswa) {
        if (Object.prototype.hasOwnProperty.call(draftTersimpan.nilaiMap, sw.id_siswa)) {
          const valDraft = String(draftTersimpan.nilaiMap[sw.id_siswa] ?? '');
          if (valDraft !== nilaiMapServer[sw.id_siswa]) {
            nilaiMapLokal[sw.id_siswa] = valDraft;
            draftDipulihkan = true;
          }
        }
      }
      if (!draftDipulihkan) {
        hapusDraftLokal(pengguna.id_pengguna, keg.id_kegiatan, tug.id_varian, tug.id_kelas);
      }
    }

    // Kartu metadata kelas & status
    const kartuHeader = buatElemen('section', { className: 'kartu' }, [
      buatElemen('div', { className: 'kepala-kartu-input' }, [
        buatElemen('div', {}, [
          buatElemen('p', {
            className: 'kicker-kartu',
            textContent: `${keg.nama} · Semester ${keg.semester}`
          }),
          buatElemen('h2', {
            className: 'judul-kartu',
            textContent: `Kelas ${tug.nama_kelas} — ${tug.nama_varian}`
          }),
          buatElemen('div', { className: 'baris-metadata', style: 'margin-top:6px;' }, [
            buatElemen('span', {
              textContent: `Guru Pengampu: ${tug.guru ? tug.guru.nama_lengkap : 'Belum ditugaskan'}`
            }),
            tug.multi_varian ? buatElemen('span', { 'aria-hidden': 'true', textContent: '·' }) : null,
            tug.multi_varian ? buatElemen('span', { textContent: `Slot: ${tug.nama_slot} (tersaring pilihan siswa)` }) : null,
            dataTabel.tampil_kktp ? buatElemen('span', { 'aria-hidden': 'true', textContent: '·' }) : null,
            dataTabel.tampil_kktp ? buatElemen('span', { textContent: `KKTP Efektif: ${dataTabel.kktp_efektif}` }) : null
          ])
        ]),
        buatElemen('div', { className: 'info-status-kanan' }, [
          buatElemen('div', { className: `status-label-besar ${kelasStatusInput(st.status)}`, textContent: `Status: ${labelStatusInput(st.status)}` }),
          buatElemen('div', { className: 'teks-sekunder-kecil angka-tabular', textContent: `Versi v${st.versi}${st.waktu_ubah ? ` · ${st.waktu_ubah}` : ''}` }),
          st.status === 'final' && dataTabel.boleh_kelola
            ? buatElemen('button', {
              type: 'button',
              className: 'tombol tombol-sekunder tombol-kecil',
              style: 'margin-top:6px;',
              onClick: dialogBukaKunci
            }, [ikonLucide('unlock'), buatElemen('span', { textContent: 'Buka Kunci Nilai' })])
            : null
        ])
      ])
    ]);
    bagianKontenTabel.appendChild(kartuHeader);

    if (draftDipulihkan) {
      const konflikVersiDraft = Number(draftTersimpan.versi_awal || 0) !== Number(st.versi || 0);
      bagianKontenTabel.appendChild(
        buatElemen('div', { className: 'peringatan-kotak peringatan-peringatan', style: 'justify-content:space-between; align-items:center; flex-wrap:wrap;' }, [
          buatElemen('div', { style: 'display:flex; align-items:center; gap:10px; flex:1; min-width:220px;' }, [
            ikonLucide('hard-drive'),
            buatElemen('span', {
              textContent:
                `Draft lokal pada peramban (disimpan pukul ${formatJamLokal(draftTersimpan.waktu)}) dipulihkan otomatis.` +
                (konflikVersiDraft
                  ? ` Catatan: versi server sudah berubah (draft v${draftTersimpan.versi_awal}, server v${st.versi}).`
                  : '')
            })
          ]),
          buatElemen('button', {
            type: 'button',
            className: 'tombol tombol-sekunder tombol-kecil',
            onClick: () => {
              hapusDraftLokal(pengguna.id_pengguna, keg.id_kegiatan, tug.id_varian, tug.id_kelas);
              daftarPembulatanTerbaru = [];
              peringatanTempel = '';
              renderTabelInput();
              tampilkanToast('Draft lokal dibuang. Data dikembalikan ke versi server.', 'info');
            }
          }, [buatElemen('span', { textContent: 'Buang Draft Lokal' })])
        ])
      );
    }

    if (dataTabel.siswa.length === 0) {
      bagianKontenTabel.appendChild(
        buatElemen('section', { className: 'kartu' }, [
          buatKotakPesan('info', 'Tidak ada siswa peserta efektif untuk kelas dan varian mata pelajaran ini.')
        ])
      );
      segarkanBannerPeringatan();
      segarkanIkon(bagianKontenTabel);
      return;
    }

    // Petunjuk pintasan ketik & tempel
    if (dataTabel.bisa_edit) {
      bagianKontenTabel.appendChild(
        buatElemen('div', { className: 'petunjuk-input-cepat' }, [
          ikonLucide('keyboard'),
          buatElemen('span', {
            textContent: 'Pintasan: tekan Enter atau Panah Bawah/Atas untuk pindah baris, atau tempel langsung satu kolom nilai dari Excel pada baris awal.'
          })
        ])
      );
    }

    // Tabel Input Nilai
    const tbody = buatElemen('tbody');
    dataTabel.siswa.forEach((sw, idx) => {
      const nilaiAwal = nilaiMapLokal[sw.id_siswa] ?? '';
      const inputEl = buatElemen('input', {
        type: 'text',
        inputmode: 'decimal',
        className: 'kontrol-input input-nilai-sel angka-tabular',
        value: nilaiAwal,
        disabled: !dataTabel.bisa_edit,
        placeholder: '—',
        'aria-label': `Nilai ${sw.nama}`
      });

      const statusSelEl = buatElemen('span', { className: 'teks-sekunder-kecil', textContent: 'Kosong' });

      inputEl.addEventListener('input', () => {
        nilaiMapLokal[sw.id_siswa] = inputEl.value;
        hitungDanPerbaruiStatistik();
        perbaruiStatusTombolDanDraft(true);
      });

      inputEl.addEventListener('blur', () => {
        const hasil = parseNilaiKlien(inputEl.value);
        if (!hasil.valid) {
          hitungDanPerbaruiStatistik();
          return;
        }
        if (hasil.kosong) {
          inputEl.value = '';
          nilaiMapLokal[sw.id_siswa] = '';
        } else {
          inputEl.value = String(hasil.nilai);
          nilaiMapLokal[sw.id_siswa] = String(hasil.nilai);
          if (hasil.dibulatkan) {
            const adaIdx = daftarPembulatanTerbaru.findIndex((x) => x.nama === sw.nama);
            const entri = { nama: sw.nama, nilaiAsli: hasil.nilaiAsli, nilaiBulat: hasil.nilai };
            if (adaIdx >= 0) daftarPembulatanTerbaru[adaIdx] = entri;
            else daftarPembulatanTerbaru.push(entri);
            segarkanBannerPeringatan();
          }
        }
        hitungDanPerbaruiStatistik();
        perbaruiStatusTombolDanDraft(true);
      });

      inputEl.addEventListener('keydown', (e) => {
        if (e.key === 'Enter' || e.key === 'ArrowDown') {
          e.preventDefault();
          const berikut = dataTabel.siswa[idx + 1];
          if (berikut && petaInputDom[berikut.id_siswa]) {
            petaInputDom[berikut.id_siswa].focus();
            petaInputDom[berikut.id_siswa].select();
          }
        } else if (e.key === 'ArrowUp') {
          e.preventDefault();
          const sebelum = dataTabel.siswa[idx - 1];
          if (sebelum && petaInputDom[sebelum.id_siswa]) {
            petaInputDom[sebelum.id_siswa].focus();
            petaInputDom[sebelum.id_siswa].select();
          }
        }
      });

      // Tempel kolom nilai dari Excel (multi-baris)
      inputEl.addEventListener('paste', (e) => {
        if (!dataTabel.bisa_edit) return;
        const teksTempel = (e.clipboardData || window.clipboardData)?.getData('text') || '';
        if (!teksTempel.includes('\n') && !teksTempel.includes('\r') && !teksTempel.includes('\t')) {
          return; // Tempel satu sel normal
        }
        e.preventDefault();
        const barisMentah = teksTempel.split(/\r?\n/);
        while (barisMentah.length > 0 && barisMentah[barisMentah.length - 1] === '') {
          barisMentah.pop();
        }
        const sisaBarisTabel = dataTabel.siswa.length - idx;
        const dibulatkanTempel = [];
        let jumlahTidakValid = 0;

        for (let offset = 0; offset < barisMentah.length; offset++) {
          if (idx + offset >= dataTabel.siswa.length) break;
          const swTarget = dataTabel.siswa[idx + offset];
          const selPertama = String(barisMentah[offset].split('\t')[0] || '').trim();
          const hasil = parseNilaiKlien(selPertama);
          const targetInput = petaInputDom[swTarget.id_siswa];
          if (!targetInput) continue;

          if (!hasil.valid) {
            targetInput.value = selPertama;
            nilaiMapLokal[swTarget.id_siswa] = selPertama;
            jumlahTidakValid += 1;
          } else if (hasil.kosong) {
            targetInput.value = '';
            nilaiMapLokal[swTarget.id_siswa] = '';
          } else {
            targetInput.value = String(hasil.nilai);
            nilaiMapLokal[swTarget.id_siswa] = String(hasil.nilai);
            if (hasil.dibulatkan) {
              dibulatkanTempel.push({
                nama: swTarget.nama,
                nilaiAsli: hasil.nilaiAsli,
                nilaiBulat: hasil.nilai
              });
            }
          }
        }

        if (dibulatkanTempel.length > 0) {
          daftarPembulatanTerbaru = dibulatkanTempel;
        }

        if (barisMentah.length !== sisaBarisTabel) {
          peringatanTempel =
            `Jumlah baris yang ditempel (${barisMentah.length} baris) berbeda dengan sisa baris siswa (${sisaBarisTabel} baris). ` +
            'Nilai diterapkan berurutan sesuai baris yang tersedia.';
        } else {
          peringatanTempel = '';
        }

        if (jumlahTidakValid > 0) {
          tampilkanToast(`Ditemukan ${jumlahTidakValid} nilai tidak valid saat menempel. Periksa sel bertanda merah.`, 'bahaya');
        } else {
          tampilkanToast(`${Math.min(barisMentah.length, sisaBarisTabel)} baris nilai ditempel berurutan.`, 'info');
        }

        segarkanBannerPeringatan();
        hitungDanPerbaruiStatistik();
        perbaruiStatusTombolDanDraft(true);
      });

      const penandaList = [];
      if (sw.siswa_baru) {
        penandaList.push(buatElemen('span', { className: 'penanda-siswa penanda-siswa-baru', textContent: 'Siswa Baru' }));
      }
      if (sw.susulan) {
        penandaList.push(buatElemen('span', { className: 'penanda-siswa penanda-siswa-susulan', textContent: 'Susulan' }));
      }

      const barisTr = buatElemen('tr', {}, [
        buatElemen('td', { className: 'kolom-angka', textContent: String(sw.nomor) }),
        buatElemen('td', {}, [
          buatElemen('div', { className: 'nama-siswa-baris' }, [
            buatElemen('span', { className: 'nama-siswa-teks', textContent: sw.nama }),
            ...penandaList
          ]),
          buatElemen('div', {
            className: 'teks-sekunder-kecil angka-tabular',
            textContent: `NISN: ${sw.nisn || '-'}${sw.nis ? ` · NIS: ${sw.nis}` : ''}`
          })
        ]),
        buatElemen('td', { className: 'kolom-input-nilai' }, [inputEl]),
        buatElemen('td', {}, [statusSelEl])
      ]);

      petaInputDom[sw.id_siswa] = inputEl;
      petaStatusSelDom[sw.id_siswa] = statusSelEl;
      petaBarisDom[sw.id_siswa] = barisTr;
      tbody.appendChild(barisTr);
    });

    const tabelEl = buatElemen('div', { className: 'pembungkus-tabel' }, [
      buatElemen('table', { className: 'tabel-data tabel-input-nilai' }, [
        buatElemen('thead', {}, [
          buatElemen('tr', {}, [
            buatElemen('th', { style: 'width:56px;', textContent: 'No' }),
            buatElemen('th', { textContent: 'Nama Siswa' }),
            buatElemen('th', { style: 'width:150px;', textContent: 'Nilai (0–100)' }),
            buatElemen('th', { style: 'width:190px;', textContent: 'Keterangan' })
          ])
        ]),
        tbody
      ])
    ]);
    bagianKontenTabel.appendChild(tabelEl);

    // Bilah Statistik Langsung
    const bilahStatistik = buatElemen('section', { className: 'bilah-statistik-nilai' }, [
      buatElemen('div', { className: 'item-stat-nilai' }, [
        buatElemen('span', { className: 'label-stat-nilai', textContent: 'Terisi' }),
        buatElemen('strong', { className: 'angka-tabular', dataset: { stat: 'terisi' }, textContent: '0 / 0' })
      ]),
      buatElemen('div', { className: 'item-stat-nilai' }, [
        buatElemen('span', { className: 'label-stat-nilai', textContent: 'Rata-rata Kelas' }),
        buatElemen('strong', { className: 'angka-tabular', dataset: { stat: 'rata' }, textContent: '—' })
      ]),
      buatElemen('div', { className: 'item-stat-nilai' }, [
        buatElemen('span', { className: 'label-stat-nilai', textContent: 'Tertinggi' }),
        buatElemen('strong', { className: 'angka-tabular', dataset: { stat: 'tinggi' }, textContent: '—' })
      ]),
      buatElemen('div', { className: 'item-stat-nilai' }, [
        buatElemen('span', { className: 'label-stat-nilai', textContent: 'Terendah' }),
        buatElemen('strong', { className: 'angka-tabular', dataset: { stat: 'rendah' }, textContent: '—' })
      ]),
      dataTabel.tampil_kktp
        ? buatElemen('div', { className: 'item-stat-nilai' }, [
          buatElemen('span', { className: 'label-stat-nilai', textContent: `Di Bawah KKTP (< ${dataTabel.kktp_efektif})` }),
          buatElemen('strong', { className: 'angka-tabular teks-status-peringatan', dataset: { stat: 'kktp' }, textContent: '0' })
        ])
        : null
    ]);
    bagianKontenTabel.appendChild(bilahStatistik);

    // Bilah Aksi Simpan & Kirim Final
    const bilahAksi = buatElemen('section', { className: 'bilah-aksi-input' }, [
      buatElemen('span', {
        className: 'indikator-status-draft teks-sekunder-kecil',
        textContent: 'Seluruh nilai sama dengan data terakhir di server'
      }),
      dataTabel.bisa_edit
        ? buatElemen('div', { className: 'kelompok-aksi' }, [
          buatElemen('button', {
            type: 'button',
            className: 'tombol tombol-sekunder',
            onClick: () => jalankanSimpanKeServer(false)
          }, [ikonLucide('save'), buatElemen('span', { textContent: 'Simpan Draft' })]),
          buatElemen('button', {
            type: 'button',
            className: 'tombol tombol-utama',
            onClick: () => jalankanSimpanKeServer(true)
          }, [ikonLucide('send'), buatElemen('span', { textContent: 'Kirim Final' })])
        ])
        : buatElemen('span', {
          className: 'teks-sekunder-kecil',
          textContent: st.status === 'final' ? 'Tabel terkunci (Final).' : 'Mode hanya-lihat.'
        })
    ]);
    bagianKontenTabel.appendChild(bilahAksi);

    segarkanBannerPeringatan();
    hitungDanPerbaruiStatistik();
    perbaruiStatusTombolDanDraft(false);
    segarkanIkon(bagianKontenTabel);
  }

  async function muatTabel(pertahankanNotifBulat = false) {
    if (!idKegiatanAktif || !idVarianAktif || !idKelasAktif) {
      bersihkan(bagianKontenTabel);
      bagianKontenTabel.appendChild(
        buatElemen('section', { className: 'kartu' }, [
          buatKotakPesan('info', 'Pilih kegiatan penilaian serta kelas dan mata pelajaran untuk mulai menginput nilai.')
        ])
      );
      segarkanIkon(bagianKontenTabel);
      return;
    }

    if (!pertahankanNotifBulat) {
      daftarPembulatanTerbaru = [];
    }
    peringatanTempel = '';

    bersihkan(bagianKontenTabel);
    bagianKontenTabel.appendChild(
      buatElemen('div', { className: 'kartu', style: 'flex-direction:row; align-items:center; gap:10px;' }, [
        buatElemen('span', { className: 'pemutar pemutar-kecil', 'aria-hidden': 'true' }),
        buatElemen('span', { textContent: 'Memuat daftar siswa dan nilai tersimpan...' })
      ])
    );

    try {
      dataTabel = await panggilApi('ambilTabelInputNilai', {
        id_kegiatan: idKegiatanAktif,
        id_varian: idVarianAktif,
        id_kelas: idKelasAktif
      }, ambilToken());
      if (!bagianKontenTabel.isConnected) return;
      renderTabelInput();
    } catch (err) {
      if (!bagianKontenTabel.isConnected) return;
      bersihkan(bagianKontenTabel);
      bersihkan(bagianPesan);
      bagianPesan.appendChild(buatKotakPesan('bahaya', err.message || 'Gagal memuat tabel input nilai.'));
      segarkanIkon(bagianPesan);
    }
  }

  async function muatKonteksDanTabel(pilihOpsiPertamaJikaKosong = true) {
    renderPanelPemilih();
    try {
      konteksPilihan = await panggilApi('ambilKonteksPilihanInput', {
        id_kegiatan: idKegiatanAktif
      }, ambilToken());
      if (!bagianPemilih.isConnected) return;

      if (!idKegiatanAktif && konteksPilihan.kegiatan_terpilih) {
        idKegiatanAktif = konteksPilihan.kegiatan_terpilih;
      }

      const opsi = konteksPilihan.opsi_penugasan || [];
      const cocok = opsi.some((o) => o.id_varian === idVarianAktif && o.id_kelas === idKelasAktif);
      if ((!cocok || !idVarianAktif || !idKelasAktif) && pilihOpsiPertamaJikaKosong && opsi.length > 0) {
        idVarianAktif = opsi[0].id_varian;
        idKelasAktif = opsi[0].id_kelas;
      }

      renderPanelPemilih();
      await muatTabel();
    } catch (err) {
      if (!bagianPemilih.isConnected) return;
      bersihkan(bagianPemilih);
      bagianPemilih.appendChild(buatKotakPesan('bahaya', err.message || 'Gagal memuat konteks input nilai.'));
      segarkanIkon(bagianPemilih);
    }
  }

  muatKonteksDanTabel(true);
}
