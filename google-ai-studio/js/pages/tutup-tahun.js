/**
 * js/pages/tutup-tahun.js
 * Wizard Penutupan Tahun Ajaran 3 Langkah (Tahap 6A):
 * 1. Pilih Tahun Ajaran & periksa kelengkapan arsip seluruh kegiatan (wajib "diarsipkan" & terverifikasi).
 * 2. Konfigurasi: backup pra-operasi otomatis (terkunci aktif) + opsi pemangkasan baris nilai aktif (bawaan mati).
 * 3. Konfirmasi bertulis "TUTUP <nama TA>" -> eksekusi & ringkasan hasil.
 */

import { ambilToken, punyaPeran } from '../auth.js';
import { panggilApi } from '../api.js';
import { navigasiKe } from '../router.js';
import {
  bersihkan,
  buatElemen,
  buatKotakPesan,
  ikonLucide,
  segarkanIkon,
  tampilkanToast
} from '../ui.js';

function renderStatusMemuat(wadah, pesan = 'Memuat pratinjau penutupan tahun ajaran...') {
  bersihkan(wadah);
  wadah.appendChild(
    buatElemen('div', { className: 'kartu', style: 'display:flex; align-items:center; gap:10px;' }, [
      buatElemen('span', { className: 'pemutar pemutar-kecil', 'aria-hidden': 'true' }),
      buatElemen('span', { textContent: pesan })
    ])
  );
}

export async function renderHalamanTutupTahun(wadah) {
  if (!punyaPeran('admin')) {
    bersihkan(wadah);
    wadah.appendChild(buatKotakPesan('bahaya', 'Wizard Tutup Tahun Ajaran hanya dapat diakses oleh Admin.'));
    segarkanIkon(wadah);
    return;
  }

  const state = {
    idTa: '',
    langkah: 1,
    pratinjau: null,
    pangkasNilai: false,
    hasilSelesai: null
  };

  async function muatPratinjau(idTaBaru = '') {
    renderStatusMemuat(wadah);
    try {
      const res = await panggilApi(
        'pratinjauTutupTahunAjaran',
        idTaBaru ? { id_ta: idTaBaru } : {},
        ambilToken()
      );
      state.pratinjau = res;
      state.idTa = res.tahun_ajaran_target ? res.tahun_ajaran_target.id_ta : '';
      state.langkah = 1;
      state.hasilSelesai = null;
      gambar();
    } catch (err) {
      bersihkan(wadah);
      wadah.appendChild(buatKotakPesan('bahaya', err.message || 'Gagal memuat pratinjau tutup tahun ajaran.'));
      segarkanIkon(wadah);
    }
  }

  function gambar() {
    bersihkan(wadah);
    const p = state.pratinjau;
    if (!p) return;

    const daftarTa = p.daftar_tahun_ajaran || [];
    const target = p.tahun_ajaran_target;

    if (!target) {
      wadah.appendChild(buatKotakPesan('info', 'Belum ada Tahun Ajaran yang terdaftar di sistem.'));
      segarkanIkon(wadah);
      return;
    }

    // Header pemilih tahun ajaran + indikator 3 langkah
    const selectTa = buatElemen(
      'select',
      {
        className: 'kontrol-input',
        onChange: () => muatPratinjau(selectTa.value)
      },
      daftarTa.map((t) =>
        buatElemen('option', {
          value: t.id_ta,
          selected: t.id_ta === target.id_ta,
          textContent: `TA ${t.nama}${t.aktif ? ' (Aktif)' : ''}${t.status_tutup === 'ditutup' ? ' — Sudah Ditutup' : ''}`
        })
      )
    );

    wadah.appendChild(
      buatElemen('div', { className: 'bilah-alat' }, [
        buatElemen('div', { className: 'kelompok-filter' }, [selectTa]),
        buatElemen('div', { className: 'kelompok-aksi' }, [
          buatElemen('button', {
            type: 'button',
            className: 'tombol tombol-sekunder',
            onClick: () => navigasiKe('#arsip')
          }, [ikonLucide('archive'), buatElemen('span', { textContent: 'Buka Arsip Kegiatan' })])
        ])
      ])
    );

    const daftarLangkah = [
      { no: 1, label: '1. Pemeriksaan Arsip Kegiatan' },
      { no: 2, label: '2. Backup & Opsi Pemangkasan' },
      { no: 3, label: '3. Konfirmasi & Selesai' }
    ];

    wadah.appendChild(
      buatElemen(
        'div',
        { className: 'langkah-wizard-6a' },
        daftarLangkah.map((lk) =>
          buatElemen('div', {
            className: `butir-wizard-6a${state.langkah === lk.no ? ' aktif' : (state.langkah > lk.no ? ' selesai' : '')}`,
            textContent: lk.label
          })
        )
      )
    );

    const kartuUtama = buatElemen('section', { className: 'kartu' });

    if (state.hasilSelesai) {
      const h = state.hasilSelesai;
      kartuUtama.appendChild(
        buatElemen('div', { style: 'display:flex; flex-direction:column; gap:14px;' }, [
          buatKotakPesan(
            'sukses',
            `Tahun Ajaran ${h.nama_ta} resmi ditutup! Snapshot arsip kegiatan tetap tersimpan aman di E-Nilai/ARSIP dan dapat dibuka kembali kapan saja.`
          ),
          buatElemen('div', { className: 'grid-kpi' }, [
            buatElemen('article', { className: 'kartu-kpi' }, [
              buatElemen('span', { className: 'label-kpi', textContent: 'Backup Pra-Operasi' }),
              buatElemen('span', { className: 'nilai-kpi angka-tabular', style: 'font-size:17px;', textContent: h.id_backup_pra_operasi }),
              buatElemen('span', { className: 'keterangan-kpi', textContent: 'Dilindungi dari retensi otomatis' })
            ]),
            buatElemen('article', { className: 'kartu-kpi' }, [
              buatElemen('span', { className: 'label-kpi', textContent: 'Baris Nilai Dipangkas' }),
              buatElemen('span', { className: 'nilai-kpi angka-tabular', textContent: String(h.jumlah_dipangkas?.nilai || 0) }),
              buatElemen('span', {
                className: 'keterangan-kpi',
                textContent: h.pangkas_nilai ? 'Database aktif lebih ringan; arsip tetap utuh' : 'Baris nilai aktif tetap dipertahankan'
              })
            ])
          ]),
          buatElemen('div', { className: 'kelompok-aksi' }, [
            buatElemen('button', {
              type: 'button',
              className: 'tombol tombol-utama',
              onClick: () => muatPratinjau(target.id_ta)
            }, [ikonLucide('refresh-cw'), buatElemen('span', { textContent: 'Muat Ulang Status TA' })]),
            buatElemen('button', {
              type: 'button',
              className: 'tombol tombol-sekunder',
              onClick: () => navigasiKe('#arsip')
            }, [ikonLucide('archive'), buatElemen('span', { textContent: 'Lihat Arsip Kegiatan' })])
          ])
        ])
      );
      wadah.appendChild(kartuUtama);
      segarkanIkon(wadah);
      return;
    }

    if (state.langkah === 1) {
      const rincian = p.rincian_kegiatan || [];
      const semuaSiap = Boolean(p.semua_kegiatan_diarsipkan);
      const sudahDitutup = target.status_tutup === 'ditutup';

      kartuUtama.appendChild(
        buatElemen('div', { className: 'kepala-kartu' }, [
          buatElemen('div', {}, [
            buatElemen('p', { className: 'kicker-kartu', textContent: 'Langkah 1 dari 3' }),
            buatElemen('h2', { className: 'judul-kartu', textContent: `Syarat Penutupan TA ${target.nama}` })
          ])
        ])
      );

      if (sudahDitutup) {
        kartuUtama.appendChild(
          buatKotakPesan(
            'info',
            `Tahun Ajaran ${target.nama} sudah ditutup pada ${target.ditutup_pada || '-'} oleh ${target.ditutup_oleh || 'Admin'}.${target.dipangkas_pada ? ` Baris nilai aktif telah dipangkas pada ${target.dipangkas_pada}.` : ''}`
          )
        );
      } else if (!semuaSiap) {
        kartuUtama.appendChild(
          buatKotakPesan(
            'peringatan',
            'Seluruh kegiatan penilaian pada Tahun Ajaran ini wajib berstatus "Diarsipkan" dengan snapshot terverifikasi sebelum tahun ajaran dapat ditutup.'
          )
        );
      } else {
        kartuUtama.appendChild(
          buatKotakPesan(
            'sukses',
            `Seluruh ${p.total_kegiatan} kegiatan pada TA ${target.nama} sudah diarsipkan dan snapshot-nya terverifikasi.`
          )
        );
      }

      if (rincian.length === 0) {
        kartuUtama.appendChild(
          buatKotakPesan('info', 'Tidak ada kegiatan penilaian pada Tahun Ajaran ini.')
        );
      } else {
        const tbody = buatElemen('tbody');
        for (const r of rincian) {
          tbody.appendChild(
            buatElemen('tr', {}, [
              buatElemen('td', { textContent: r.nama }),
              buatElemen('td', { textContent: `Semester ${r.semester}` }),
              buatElemen('td', {}, [
                buatElemen('span', {
                  className: `status-kegiatan status-kegiatan-${r.status}`,
                  textContent: r.status
                })
              ]),
              buatElemen('td', {}, [
                buatElemen('span', {
                  className: r.siap ? 'teks-status-sukses' : 'teks-status-bahaya',
                  textContent: r.siap ? 'Siap (Snapshot Terverifikasi)' : 'Belum Diarsipkan'
                })
              ])
            ])
          );
        }
        kartuUtama.appendChild(
          buatElemen('div', { className: 'pembungkus-tabel', style: 'margin-top:14px;' }, [
            buatElemen('table', { className: 'tabel-data' }, [
              buatElemen('thead', {}, [
                buatElemen('tr', {}, [
                  buatElemen('th', { textContent: 'Nama Kegiatan' }),
                  buatElemen('th', { textContent: 'Semester' }),
                  buatElemen('th', { textContent: 'Status Kegiatan' }),
                  buatElemen('th', { textContent: 'Kesiapan Arsip' })
                ])
              ]),
              tbody
            ])
          ])
        );
      }

      kartuUtama.appendChild(
        buatElemen('div', { className: 'kelompok-aksi', style: 'margin-top:16px; justify-content:flex-end;' }, [
          !semuaSiap
            ? buatElemen('button', {
                type: 'button',
                className: 'tombol tombol-sekunder',
                onClick: () => navigasiKe('#arsip')
              }, [ikonLucide('archive'), buatElemen('span', { textContent: 'Arsipkan Kegiatan Dulu' })])
            : null,
          buatElemen('button', {
            type: 'button',
            className: 'tombol tombol-utama',
            disabled: !semuaSiap || sudahDitutup,
            onClick: () => {
              state.langkah = 2;
              gambar();
            }
          }, [buatElemen('span', { textContent: 'Lanjut ke Langkah 2' }), ikonLucide('arrow-right')])
        ])
      );
    } else if (state.langkah === 2) {
      const cbPraBackup = buatElemen('input', { type: 'checkbox', checked: true, disabled: true });
      const cbPangkas = buatElemen('input', {
        type: 'checkbox',
        checked: state.pangkasNilai,
        onChange: () => {
          state.pangkasNilai = cbPangkas.checked;
        }
      });

      kartuUtama.appendChild(
        buatElemen('div', { style: 'display:flex; flex-direction:column; gap:14px;' }, [
          buatElemen('div', { className: 'kepala-kartu' }, [
            buatElemen('div', {}, [
              buatElemen('p', { className: 'kicker-kartu', textContent: 'Langkah 2 dari 3' }),
              buatElemen('h2', { className: 'judul-kartu', textContent: 'Backup Wajib & Opsi Pemangkasan Nilai Aktif' })
            ])
          ]),
          buatElemen('label', { className: 'kotak-opsi-centang' }, [
            cbPraBackup,
            buatElemen('span', { className: 'kotak-opsi-centang-teks' }, [
              buatElemen('strong', { textContent: 'Buat backup database Pra-Operasi otomatis sebelum menutup (Wajib)' }),
              buatElemen('span', { textContent: 'Cadangan ini otomatis dilindungi dari batas retensi penghapusan.' })
            ])
          ]),
          buatElemen('label', { className: 'kotak-opsi-centang' }, [
            cbPangkas,
            buatElemen('span', { className: 'kotak-opsi-centang-teks' }, [
              buatElemen('strong', {
                textContent: `Pangkas ${p.jumlah_baris_nilai_aktif || 0} baris nilai aktif milik TA ${target.nama} (opsional, bawaan mati)`
              }),
              buatElemen('span', {
                textContent: 'Membantu menjaga ukuran Google Sheet aktif tetap ringan bertahun-tahun. Data siswa, kelas, riwayat kelas, arsip snapshot, dan log tetap utuh.'
              })
            ])
          ]),
          buatElemen('div', { className: 'kelompok-aksi', style: 'justify-content:space-between;' }, [
            buatElemen('button', {
              type: 'button',
              className: 'tombol tombol-sekunder',
              onClick: () => {
                state.langkah = 1;
                gambar();
              }
            }, [ikonLucide('arrow-left'), buatElemen('span', { textContent: 'Kembali' })]),
            buatElemen('button', {
              type: 'button',
              className: 'tombol tombol-utama',
              onClick: () => {
                state.langkah = 3;
                gambar();
              }
            }, [buatElemen('span', { textContent: 'Lanjut ke Konfirmasi' }), ikonLucide('arrow-right')])
          ])
        ])
      );
    } else if (state.langkah === 3) {
      const targetKonfirmasi = `TUTUP ${target.nama}`.toUpperCase();
      const wadahPesan = buatElemen('div');
      const inputKonfirmasi = buatElemen('input', {
        type: 'text',
        className: 'kontrol-input',
        placeholder: `Ketik ${targetKonfirmasi}`
      });

      let sedangEksekusi = false;
      const tombolEksekusi = buatElemen('button', {
        type: 'button',
        className: 'tombol tombol-bahaya',
        onClick: async () => {
          if (sedangEksekusi) return;
          bersihkan(wadahPesan);
          if (inputKonfirmasi.value.trim().toUpperCase() !== targetKonfirmasi) {
            wadahPesan.appendChild(
              buatKotakPesan('bahaya', `Ketik tepat "${targetKonfirmasi}" pada kolom konfirmasi.`)
            );
            segarkanIkon(wadahPesan);
            return;
          }
          sedangEksekusi = true;
          tombolEksekusi.disabled = true;
          try {
            const res = await panggilApi(
              'eksekusiTutupTahunAjaran',
              {
                id_ta: target.id_ta,
                pangkas_nilai: state.pangkasNilai,
                konfirmasi: inputKonfirmasi.value.trim()
              },
              ambilToken()
            );
            state.hasilSelesai = res;
            tampilkanToast(`Tahun ajaran ${target.nama} berhasil ditutup.`, 'sukses');
            gambar();
          } catch (err) {
            wadahPesan.appendChild(buatKotakPesan('bahaya', err.message || 'Gagal menutup tahun ajaran.'));
            segarkanIkon(wadahPesan);
            sedangEksekusi = false;
            tombolEksekusi.disabled = false;
          }
        }
      }, [ikonLucide('folder-lock'), buatElemen('span', { textContent: 'Tutup Tahun Ajaran Sekarang' })]);

      kartuUtama.appendChild(
        buatElemen('div', { style: 'display:flex; flex-direction:column; gap:14px;' }, [
          buatElemen('div', { className: 'kepala-kartu' }, [
            buatElemen('div', {}, [
              buatElemen('p', { className: 'kicker-kartu', textContent: 'Langkah 3 dari 3' }),
              buatElemen('h2', { className: 'judul-kartu', textContent: `Konfirmasi Penutupan TA ${target.nama}` })
            ])
          ]),
          wadahPesan,
          buatKotakPesan(
            'peringatan',
            state.pangkasNilai
              ? `Sistem akan membuat backup Pra-Operasi terlebih dahulu, lalu memangkas ${p.jumlah_baris_nilai_aktif || 0} baris nilai aktif TA ${target.nama} (snapshot arsip tetap aman) dan menandai TA ini Ditutup.`
              : `Sistem akan membuat backup Pra-Operasi dan menandai TA ${target.nama} sebagai Ditutup tanpa menghapus baris nilai aktif.`
          ),
          buatElemen('div', { className: 'grup-input' }, [
            buatElemen('label', { className: 'label-input', textContent: `Ketik "${targetKonfirmasi}" untuk mengonfirmasi *` }),
            inputKonfirmasi
          ]),
          buatElemen('div', { className: 'kelompok-aksi', style: 'justify-content:space-between;' }, [
            buatElemen('button', {
              type: 'button',
              className: 'tombol tombol-sekunder',
              onClick: () => {
                state.langkah = 2;
                gambar();
              }
            }, [ikonLucide('arrow-left'), buatElemen('span', { textContent: 'Kembali' })]),
            tombolEksekusi
          ])
        ])
      );
    }

    wadah.appendChild(kartuUtama);
    segarkanIkon(wadah);
  }

  muatPratinjau();
}
