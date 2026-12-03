/**
 * js/pages/backup.js
 * Halaman Backup Database, Ekspor Mentah Excel, Jadwal Backup Otomatis,
 * Mode Pemeliharaan, dan Wizard Pemulihan (Restore) Bertahap per Tab (Tahap 6A).
 * Khusus Admin (otorisasi ditegakkan di server).
 */

import { ambilToken, muatPengaturanPublik, punyaPeran } from '../auth.js';
import { panggilApi } from '../api.js';
import { hasilkanExcelDatabaseMentah } from '../laporan/generator-excel.js';
import { unduhBlobFile } from '../laporan/generator-pdf.js';
import {
  bersihkan,
  buatElemen,
  buatKotakPesan,
  ikonLucide,
  segarkanIkon,
  tampilkanModal,
  tampilkanToast
} from '../ui.js';

const LABEL_JENIS_BACKUP = {
  manual: 'Manual',
  terjadwal: 'Terjadwal',
  sebelum_operasi: 'Pra-Operasi (Dilindungi)'
};

function formatUkuranByte(byte) {
  const n = Number(byte) || 0;
  if (n <= 0) return '-';
  if (n < 1024) return `${n} B`;
  if (n < 1024 * 1024) return `${(n / 1024).toFixed(1)} KB`;
  return `${(n / (1024 * 1024)).toFixed(2)} MB`;
}

function renderStatusMemuat(wadah, pesan = 'Memuat status backup dan pemeliharaan...') {
  bersihkan(wadah);
  wadah.appendChild(
    buatElemen('div', { className: 'kartu', style: 'display:flex; align-items:center; gap:10px;' }, [
      buatElemen('span', { className: 'pemutar pemutar-kecil', 'aria-hidden': 'true' }),
      buatElemen('span', { textContent: pesan })
    ])
  );
}

/**
 * Modal Ekspor Database Mentah Excel dengan perlindungan privasi kredensial bawaan.
 */
function bukaModalEksporDatabaseMentah() {
  const wadahPesan = buatElemen('div');
  const cbKredensial = buatElemen('input', {
    type: 'checkbox',
    checked: false
  });
  const labelProgres = buatElemen('div', {
    className: 'teks-sekunder-kecil',
    textContent: ''
  });

  const isi = buatElemen('div', { style: 'display:flex; flex-direction:column; gap:14px;' }, [
    wadahPesan,
    buatKotakPesan(
      'info',
      'Ekspor ini mengunduh seluruh tab database Spreadsheet ke satu berkas Excel (.xlsx) dengan baris header beku agar mudah disimpan secara luring.'
    ),
    buatElemen('label', { className: 'kotak-opsi-centang' }, [
      cbKredensial,
      buatElemen('span', { className: 'kotak-opsi-centang-teks' }, [
        buatElemen('strong', { textContent: 'Sertakan password_hash, salt, dan pin_hash' }),
        buatElemen('span', {
          textContent: 'Peringatan Keamanan: Bawaan mati ([TERLINDUNGI]). Aktifkan hanya jika berkas ini disimpan di tempat yang sangat rahasia.'
        })
      ])
    ]),
    labelProgres
  ]);

  let sedangProses = false;
  const tombolUnduh = buatElemen('button', {
    type: 'button',
    className: 'tombol tombol-utama',
    onClick: async () => {
      if (sedangProses) return;
      sedangProses = true;
      tombolUnduh.disabled = true;
      bersihkan(wadahPesan);
      labelProgres.textContent = 'Mengambil seluruh tab database dari server...';

      try {
        const res = await panggilApi(
          'eksporDatabaseMentah',
          { sertakan_kredensial: cbKredensial.checked },
          ambilToken()
        );
        const hasilExcel = await hasilkanExcelDatabaseMentah(res, (persen, teks) => {
          labelProgres.textContent = `${persen}% — ${teks}`;
        });
        unduhBlobFile(hasilExcel.blob, hasilExcel.namaFile);
        tampilkanToast(`Ekspor database (${hasilExcel.jumlahSheet} tab) berhasil diunduh.`, 'sukses');
        modal.tutup();
      } catch (err) {
        wadahPesan.appendChild(buatKotakPesan('bahaya', err.message || 'Gagal mengekspor database mentah.'));
        segarkanIkon(wadahPesan);
        labelProgres.textContent = '';
        sedangProses = false;
        tombolUnduh.disabled = false;
      }
    }
  }, [ikonLucide('file-spreadsheet'), buatElemen('span', { textContent: 'Unduh Excel Database' })]);

  const modal = tampilkanModal({
    judul: 'Ekspor Database Mentah (.xlsx)',
    isi,
    kaki: [
      buatElemen('button', {
        type: 'button',
        className: 'tombol tombol-sekunder',
        onClick: () => {
          if (!sedangProses) modal.tutup();
        }
      }, [buatElemen('span', { textContent: 'Batal' })]),
      tombolUnduh
    ]
  });
}

/**
 * Modal Pratinjau & Pemulihan (Restore) Bertahap per Tab.
 */
function bukaModalRestoreBackup({ itemBackup, onSelesai }) {
  const wadahIsi = buatElemen('div', { style: 'display:flex; flex-direction:column; gap:14px;' }, [
    buatElemen('div', { style: 'display:flex; align-items:center; gap:10px;' }, [
      buatElemen('span', { className: 'pemutar pemutar-kecil', 'aria-hidden': 'true' }),
      buatElemen('span', { textContent: `Membaca perbandingan isi cadangan "${itemBackup.nama_file}"...` })
    ])
  ]);

  const tombolTutup = buatElemen('button', {
    type: 'button',
    className: 'tombol tombol-sekunder',
    onClick: () => {
      if (!sedangRestore) modal.tutup();
    }
  }, [buatElemen('span', { textContent: 'Batal' })]);

  const tombolEksekusi = buatElemen('button', {
    type: 'button',
    className: 'tombol tombol-bahaya',
    style: 'display:none;'
  }, [ikonLucide('rotate-ccw'), buatElemen('span', { textContent: 'Pulihkan Database Sekarang' })]);

  let sedangRestore = false;

  const modal = tampilkanModal({
    judul: `Pratinjau & Pemulihan: ${itemBackup.nama_file}`,
    isi: wadahIsi,
    lebar: true,
    kaki: [tombolTutup, tombolEksekusi]
  });

  (async () => {
    try {
      const resPratinjau = await panggilApi(
        'pratinjauRestoreBackup',
        { id_backup: itemBackup.id_backup },
        ambilToken()
      );
      bersihkan(wadahIsi);

      const perbandingan = resPratinjau.perbandingan_tab || [];
      const wadahPesan = buatElemen('div');
      const inputKonfirmasi = buatElemen('input', {
        type: 'text',
        className: 'kontrol-input',
        placeholder: 'Ketik PULIHKAN'
      });
      const cbNonaktifPemeliharaan = buatElemen('input', {
        type: 'checkbox',
        checked: true
      });
      const barProgres = buatElemen('div', { className: 'isi-bar-progres', style: 'width:0%;' });
      const teksProgres = buatElemen('div', {
        className: 'teks-sekunder-kecil',
        textContent: 'Pemulihan akan berjalan tab demi tab agar aman terhadap batas waktu server.'
      });
      const kotakProgres = buatElemen('div', { className: 'kotak-progres-6a', style: 'display:none;' }, [
        buatElemen('div', { className: 'jalur-bar-progres' }, [barProgres]),
        teksProgres
      ]);

      const tbody = buatElemen('tbody');
      for (const p of perbandingan) {
        const selisihTeks = p.selisih === 0 ? '0' : (p.selisih > 0 ? `+${p.selisih}` : String(p.selisih));
        tbody.appendChild(
          buatElemen('tr', {}, [
            buatElemen('td', { textContent: p.nama_tab }),
            buatElemen('td', { className: 'kolom-angka', textContent: String(p.baris_saat_ini) }),
            buatElemen('td', { className: 'kolom-angka', textContent: String(p.baris_cadangan) }),
            buatElemen('td', {
              className: `kolom-angka ${p.selisih !== 0 ? 'teks-status-peringatan' : ''}`,
              textContent: p.ada_di_cadangan ? selisihTeks : 'Tidak ada'
            })
          ])
        );
      }

      wadahIsi.appendChild(wadahPesan);
      wadahIsi.appendChild(
        buatKotakPesan(
          'peringatan',
          'Sebelum menimpa database aktif, sistem otomatis mengaktifkan Mode Pemeliharaan dan membuat cadangan "Pra-Operasi" kondisi sekarang agar Anda tetap bisa membatalkan perubahan bila diperlukan.'
        )
      );
      wadahIsi.appendChild(
        buatElemen('div', { className: 'pembungkus-tabel', style: 'max-height:260px; overflow-y:auto;' }, [
          buatElemen('table', { className: 'tabel-data' }, [
            buatElemen('thead', {}, [
              buatElemen('tr', {}, [
                buatElemen('th', { textContent: 'Nama Tab' }),
                buatElemen('th', { className: 'kolom-angka', textContent: 'Baris Sekarang' }),
                buatElemen('th', { className: 'kolom-angka', textContent: 'Baris Cadangan' }),
                buatElemen('th', { className: 'kolom-angka', textContent: 'Selisih' })
              ])
            ]),
            tbody
          ])
        ])
      );
      wadahIsi.appendChild(
        buatElemen('label', { className: 'kotak-opsi-centang' }, [
          cbNonaktifPemeliharaan,
          buatElemen('span', { className: 'kotak-opsi-centang-teks' }, [
            buatElemen('strong', { textContent: 'Nonaktifkan Mode Pemeliharaan otomatis setelah pemulihan selesai' }),
            buatElemen('span', { textContent: 'Jika dimatikan, halaman tetap dalam Mode Pemeliharaan sampai Anda membukanya secara manual.' })
          ])
        ])
      );
      wadahIsi.appendChild(
        buatElemen('div', { className: 'grup-input' }, [
          buatElemen('label', { className: 'label-input', textContent: 'Ketik "PULIHKAN" untuk menyetujui pemulihan database *' }),
          inputKonfirmasi
        ])
      );
      wadahIsi.appendChild(kotakProgres);

      tombolEksekusi.style.display = '';
      tombolEksekusi.onclick = async () => {
        if (sedangRestore) return;
        bersihkan(wadahPesan);
        if (inputKonfirmasi.value.trim().toUpperCase() !== 'PULIHKAN') {
          wadahPesan.appendChild(buatKotakPesan('bahaya', 'Ketik tepat "PULIHKAN" pada kolom konfirmasi.'));
          segarkanIkon(wadahPesan);
          return;
        }

        sedangRestore = true;
        tombolEksekusi.disabled = true;
        tombolTutup.disabled = true;
        kotakProgres.style.display = '';

        try {
          barProgres.style.width = '5%';
          teksProgres.textContent = 'Mengaktifkan Mode Pemeliharaan & membuat backup pra-operasi...';
          const mulai = await panggilApi(
            'mulaiSesiRestore',
            { id_backup: itemBackup.id_backup, konfirmasi: 'PULIHKAN' },
            ambilToken()
          );

          const daftarTab = mulai.daftar_tab || [];
          for (let i = 0; i < daftarTab.length; i++) {
            const namaTab = daftarTab[i];
            const persen = 10 + Math.round(((i + 0.5) / Math.max(1, daftarTab.length)) * 82);
            barProgres.style.width = `${persen}%`;
            teksProgres.textContent = `Memulihkan tab "${namaTab}" (${i + 1}/${daftarTab.length})...`;
            await panggilApi(
              'prosesLangkahRestoreTab',
              { id_sesi_restore: mulai.id_sesi_restore, nama_tab: namaTab },
              ambilToken()
            );
          }

          barProgres.style.width = '96%';
          teksProgres.textContent = 'Menyelesaikan pemulihan & menyegarkan cache...';
          await panggilApi(
            'selesaikanSesiRestore',
            { nonaktifkan_pemeliharaan: cbNonaktifPemeliharaan.checked },
            ambilToken()
          );
          await muatPengaturanPublik();

          barProgres.style.width = '100%';
          teksProgres.textContent = `Pemulihan selesai! Cadangan pengaman: ${mulai.id_backup_pra_operasi}.`;
          tampilkanToast('Pemulihan database berhasil diselesaikan.', 'sukses');
          sedangRestore = false;
          modal.tutup();
          if (typeof onSelesai === 'function') await onSelesai();
        } catch (err) {
          wadahPesan.appendChild(buatKotakPesan('bahaya', err.message || 'Gagal memproses pemulihan database.'));
          segarkanIkon(wadahPesan);
          sedangRestore = false;
          tombolEksekusi.disabled = false;
          tombolTutup.disabled = false;
        }
      };

      segarkanIkon(wadahIsi);
    } catch (err) {
      bersihkan(wadahIsi);
      wadahIsi.appendChild(buatKotakPesan('bahaya', err.message || 'Gagal memuat pratinjau cadangan.'));
      segarkanIkon(wadahIsi);
    }
  })();
}

/**
 * Titik masuk render halaman #backup.
 */
export async function renderHalamanBackup(wadah) {
  if (!punyaPeran('admin')) {
    bersihkan(wadah);
    wadah.appendChild(buatKotakPesan('bahaya', 'Halaman Backup & Pemulihan hanya dapat diakses oleh Admin.'));
    segarkanIkon(wadah);
    return;
  }

  let dataStatus = null;

  async function muatStatus() {
    renderStatusMemuat(wadah);
    try {
      dataStatus = await panggilApi('ambilStatusBackupDanPemeliharaan', {}, ambilToken());
      gambar();
    } catch (err) {
      bersihkan(wadah);
      wadah.appendChild(buatKotakPesan('bahaya', err.message || 'Gagal memuat status backup.'));
      segarkanIkon(wadah);
    }
  }

  function gambar() {
    bersihkan(wadah);
    if (!dataStatus) return;

    const d = dataStatus;
    const bt = d.backup_terakhir;

    if (d.perlu_pengingat_backup) {
      wadah.appendChild(
        buatElemen('div', { style: 'margin-bottom:16px;' }, [
          buatKotakPesan(
            'peringatan',
            bt
              ? `Cadangan terakhir berusia ${d.umur_hari_backup_terakhir} hari (lebih dari ${d.batas_hari_pengingat} hari). Buat backup database sekarang untuk keamanan data.`
              : 'Belum ada cadangan database yang tercatat. Buat backup pertama Anda sekarang.'
          )
        ])
      );
    }

    // Ringkasan KPI
    wadah.appendChild(
      buatElemen('section', { className: 'grid-kpi' }, [
        buatElemen('article', { className: 'kartu-kpi' }, [
          buatElemen('span', { className: 'label-kpi', textContent: 'Backup Terakhir' }),
          buatElemen('span', {
            className: 'nilai-kpi angka-tabular',
            style: 'font-size:18px;',
            textContent: bt ? bt.waktu : 'Belum Ada'
          }),
          buatElemen('span', {
            className: 'keterangan-kpi',
            textContent: bt ? `${LABEL_JENIS_BACKUP[bt.jenis] || bt.jenis} · ${formatUkuranByte(bt.ukuran)}` : 'Segera buat cadangan pertama'
          })
        ]),
        buatElemen('article', { className: 'kartu-kpi' }, [
          buatElemen('span', { className: 'label-kpi', textContent: 'Pra-Operasi Terlindungi' }),
          buatElemen('span', {
            className: 'nilai-kpi angka-tabular',
            textContent: String(d.jumlah_pra_operasi_terlindungi || 0)
          }),
          buatElemen('span', { className: 'keterangan-kpi', textContent: 'Bebas dari penghapusan retensi otomatis' })
        ]),
        buatElemen('article', { className: 'kartu-kpi' }, [
          buatElemen('span', { className: 'label-kpi', textContent: 'Batas Retensi' }),
          buatElemen('span', { className: 'nilai-kpi angka-tabular', textContent: `${d.retensi_jumlah || 12} berkas` }),
          buatElemen('span', { className: 'keterangan-kpi', textContent: 'Khusus backup manual & terjadwal' })
        ]),
        buatElemen('article', { className: 'kartu-kpi' }, [
          buatElemen('span', { className: 'label-kpi', textContent: 'Mode Pemeliharaan' }),
          buatElemen('span', {
            className: `nilai-kpi ${d.mode_pemeliharaan?.aktif ? 'teks-status-bahaya' : 'teks-status-sukses'}`,
            style: 'font-size:20px;',
            textContent: d.mode_pemeliharaan?.aktif ? 'AKTIF' : 'Nonaktif'
          }),
          buatElemen('span', {
            className: 'keterangan-kpi',
            textContent: d.mode_pemeliharaan?.aktif ? 'Hanya Admin yang dapat masuk' : 'Sistem normal untuk semua peran'
          })
        ])
      ])
    );

    // Grid 3 kartu kontrol: Buat Backup + Ekspor Mentah, Jadwal Otomatis, Mode Pemeliharaan
    const inputCatatanBackup = buatElemen('input', {
      type: 'text',
      className: 'kontrol-input',
      placeholder: 'Contoh: Sebelum pembagian rapor semester 1'
    });
    const tombolBackupSekarang = buatElemen('button', {
      type: 'button',
      className: 'tombol tombol-utama',
      onClick: async () => {
        tombolBackupSekarang.disabled = true;
        try {
          const res = await panggilApi(
            'buatBackupSekarang',
            { catatan: inputCatatanBackup.value.trim() || 'Cadangan manual oleh Admin' },
            ambilToken()
          );
          dataStatus = res;
          tampilkanToast('Cadangan database baru berhasil disimpan di E-Nilai/BACKUP.', 'sukses');
          gambar();
        } catch (err) {
          tampilkanToast(err.message || 'Gagal membuat backup.', 'bahaya');
          tombolBackupSekarang.disabled = false;
        }
      }
    }, [ikonLucide('hard-drive'), buatElemen('span', { textContent: 'Buat Backup Sekarang' })]);

    const kartuBackupManual = buatElemen('article', { className: 'kartu' }, [
      buatElemen('div', { className: 'kepala-kartu' }, [
        buatElemen('div', {}, [
          buatElemen('p', { className: 'kicker-kartu', textContent: 'Cadangan Google Drive & Luring' }),
          buatElemen('h2', { className: 'judul-kartu', textContent: 'Backup & Ekspor Mentah' })
        ])
      ]),
      buatElemen('div', { className: 'grup-input', style: 'margin-bottom:12px;' }, [
        buatElemen('label', { className: 'label-input', textContent: 'Catatan Backup (opsional)' }),
        inputCatatanBackup
      ]),
      buatElemen('div', { className: 'kelompok-aksi' }, [
        tombolBackupSekarang,
        buatElemen('button', {
          type: 'button',
          className: 'tombol tombol-sekunder',
          onClick: () => bukaModalEksporDatabaseMentah()
        }, [ikonLucide('file-spreadsheet'), buatElemen('span', { textContent: 'Ekspor Database Excel' })])
      ])
    ]);

    // Jadwal Backup Otomatis
    const jd = d.jadwal || {};
    const cbJadwalAktif = buatElemen('input', { type: 'checkbox', checked: Boolean(jd.aktif) });
    const selFrek = buatElemen('select', { className: 'kontrol-input' }, [
      buatElemen('option', { value: 'mingguan', textContent: 'Mingguan', selected: jd.frekuensi !== 'harian' }),
      buatElemen('option', { value: 'harian', textContent: 'Harian', selected: jd.frekuensi === 'harian' })
    ]);
    const selHari = buatElemen('select', { className: 'kontrol-input' },
      ['SENIN', 'SELASA', 'RABU', 'KAMIS', 'JUMAT', 'SABTU', 'MINGGU'].map((h) =>
        buatElemen('option', { value: h, textContent: h, selected: (jd.hari || 'MINGGU') === h })
      )
    );
    const inpJam = buatElemen('input', {
      type: 'number',
      min: 0,
      max: 23,
      className: 'kontrol-input angka-tabular',
      value: String(jd.jam !== undefined ? jd.jam : 2)
    });
    const inpRetensi = buatElemen('input', {
      type: 'number',
      min: 3,
      max: 60,
      className: 'kontrol-input angka-tabular',
      value: String(d.retensi_jumlah || 12)
    });

    const tombolSimpanJadwal = buatElemen('button', {
      type: 'button',
      className: 'tombol tombol-utama',
      onClick: async () => {
        tombolSimpanJadwal.disabled = true;
        try {
          const res = await panggilApi(
            'simpanJadwalBackup',
            {
              aktif: cbJadwalAktif.checked,
              frekuensi: selFrek.value,
              hari: selHari.value,
              jam: parseInt(inpJam.value, 10),
              retensi_jumlah: parseInt(inpRetensi.value, 10)
            },
            ambilToken()
          );
          dataStatus = res;
          tampilkanToast('Pengaturan jadwal backup otomatis disimpan.', 'sukses');
          gambar();
        } catch (err) {
          tampilkanToast(err.message || 'Gagal menyimpan jadwal backup.', 'bahaya');
          tombolSimpanJadwal.disabled = false;
        }
      }
    }, [ikonLucide('clock'), buatElemen('span', { textContent: 'Simpan Jadwal' })]);

    const kartuJadwal = buatElemen('article', { className: 'kartu' }, [
      buatElemen('div', { className: 'kepala-kartu' }, [
        buatElemen('div', {}, [
          buatElemen('p', { className: 'kicker-kartu', textContent: 'Trigger Waktu Apps Script' }),
          buatElemen('h2', { className: 'judul-kartu', textContent: 'Jadwal Backup & Retensi' })
        ])
      ]),
      buatElemen('label', { className: 'kotak-opsi-centang', style: 'margin-bottom:12px;' }, [
        cbJadwalAktif,
        buatElemen('span', { className: 'kotak-opsi-centang-teks' }, [
          buatElemen('strong', { textContent: 'Aktifkan backup otomatis terjadwal' }),
          buatElemen('span', { textContent: 'Membuat salinan database secara otomatis ke folder E-Nilai/BACKUP.' })
        ])
      ]),
      buatElemen('div', { className: 'grid-dua-kolom', style: 'margin-bottom:12px;' }, [
        buatElemen('div', { className: 'grup-input' }, [
          buatElemen('label', { className: 'label-input', textContent: 'Frekuensi' }),
          selFrek
        ]),
        buatElemen('div', { className: 'grup-input' }, [
          buatElemen('label', { className: 'label-input', textContent: 'Hari (untuk mingguan)' }),
          selHari
        ]),
        buatElemen('div', { className: 'grup-input' }, [
          buatElemen('label', { className: 'label-input', textContent: 'Jam Pelaksanaan (0–23 WIB)' }),
          inpJam
        ]),
        buatElemen('div', { className: 'grup-input' }, [
          buatElemen('label', { className: 'label-input', textContent: 'Retensi Maksimal (3–60)' }),
          inpRetensi
        ])
      ]),
      tombolSimpanJadwal
    ]);

    // Mode Pemeliharaan
    const mp = d.mode_pemeliharaan || {};
    const cbModePemeliharaan = buatElemen('input', { type: 'checkbox', checked: Boolean(mp.aktif) });
    const txtPesanPemeliharaan = buatElemen('textarea', {
      className: 'kontrol-input',
      rows: 2,
      value: mp.pesan || ''
    });
    const tombolSimpanPemeliharaan = buatElemen('button', {
      type: 'button',
      className: 'tombol tombol-utama',
      onClick: async () => {
        tombolSimpanPemeliharaan.disabled = true;
        try {
          await panggilApi(
            'simpanModePemeliharaan',
            {
              aktif: cbModePemeliharaan.checked,
              pesan: txtPesanPemeliharaan.value.trim()
            },
            ambilToken()
          );
          await muatPengaturanPublik();
          tampilkanToast(
            cbModePemeliharaan.checked
              ? 'Mode Pemeliharaan diaktifkan untuk non-Admin dan portal Cek Nilai.'
              : 'Mode Pemeliharaan dinonaktifkan.',
            'sukses'
          );
          await muatStatus();
        } catch (err) {
          tampilkanToast(err.message || 'Gagal menyimpan mode pemeliharaan.', 'bahaya');
          tombolSimpanPemeliharaan.disabled = false;
        }
      }
    }, [ikonLucide('wrench'), buatElemen('span', { textContent: 'Simpan Mode Pemeliharaan' })]);

    const kartuPemeliharaan = buatElemen('article', { className: 'kartu' }, [
      buatElemen('div', { className: 'kepala-kartu' }, [
        buatElemen('div', {}, [
          buatElemen('p', { className: 'kicker-kartu', textContent: 'Pengamanan Akses Sementara' }),
          buatElemen('h2', { className: 'judul-kartu', textContent: 'Mode Pemeliharaan' })
        ])
      ]),
      buatElemen('label', { className: 'kotak-opsi-centang', style: 'margin-bottom:12px;' }, [
        cbModePemeliharaan,
        buatElemen('span', { className: 'kotak-opsi-centang-teks' }, [
          buatElemen('strong', { textContent: 'Aktifkan Mode Pemeliharaan' }),
          buatElemen('span', { textContent: 'Menampilkan pesan pemeliharaan bagi guru, kepsek, standar penilaian, dan halaman publik Cek Nilai. Admin tetap dapat mengakses sistem.' })
        ])
      ]),
      buatElemen('div', { className: 'grup-input', style: 'margin-bottom:12px;' }, [
        buatElemen('label', { className: 'label-input', textContent: 'Pesan Pemeliharaan untuk Pengguna' }),
        txtPesanPemeliharaan
      ]),
      tombolSimpanPemeliharaan
    ]);

    wadah.appendChild(
      buatElemen('div', { className: 'grid-kartu-backup-6a' }, [
        kartuBackupManual,
        kartuJadwal,
        kartuPemeliharaan
      ])
    );

    // Daftar Backup
    const daftarBackup = d.daftar_backup || [];
    const kartuDaftar = buatElemen('section', { className: 'kartu', style: 'margin-top:20px;' }, [
      buatElemen('div', { className: 'kepala-kartu' }, [
        buatElemen('div', {}, [
          buatElemen('p', { className: 'kicker-kartu', textContent: 'Folder Drive E-Nilai/BACKUP' }),
          buatElemen('h2', { className: 'judul-kartu', textContent: 'Riwayat Cadangan Database & Pemulihan' })
        ])
      ])
    ]);

    if (daftarBackup.length === 0) {
      kartuDaftar.appendChild(buatKotakPesan('info', 'Belum ada berkas cadangan database.'));
    } else {
      const tbody = buatElemen('tbody');
      for (const item of daftarBackup) {
        tbody.appendChild(
          buatElemen('tr', {}, [
            buatElemen('td', {}, [
              buatElemen('strong', { textContent: item.nama_file }),
              buatElemen('div', { className: 'teks-sekunder-kecil', textContent: item.catatan || '-' })
            ]),
            buatElemen('td', {}, [
              buatElemen('span', {
                className: `badge-jenis-backup jenis-${item.jenis}`,
                textContent: LABEL_JENIS_BACKUP[item.jenis] || item.jenis
              })
            ]),
            buatElemen('td', { className: 'angka-tabular', textContent: formatUkuranByte(item.ukuran) }),
            buatElemen('td', {}, [
              buatElemen('div', { className: 'angka-tabular', textContent: item.waktu }),
              buatElemen('div', { className: 'teks-sekunder-kecil', textContent: item.dibuat_oleh || '-' })
            ]),
            buatElemen('td', {}, [
              buatElemen('button', {
                type: 'button',
                className: 'tombol tombol-sekunder tombol-kecil',
                onClick: () =>
                  bukaModalRestoreBackup({
                    itemBackup: item,
                    onSelesai: muatStatus
                  })
              }, [ikonLucide('rotate-ccw'), buatElemen('span', { textContent: 'Pratinjau & Restore' })])
            ])
          ])
        );
      }

      kartuDaftar.appendChild(
        buatElemen('div', { className: 'pembungkus-tabel' }, [
          buatElemen('table', { className: 'tabel-data' }, [
            buatElemen('thead', {}, [
              buatElemen('tr', {}, [
                buatElemen('th', { textContent: 'Nama Cadangan & Catatan' }),
                buatElemen('th', { textContent: 'Jenis' }),
                buatElemen('th', { textContent: 'Ukuran' }),
                buatElemen('th', { textContent: 'Waktu & Pembuat' }),
                buatElemen('th', { textContent: 'Aksi' })
              ])
            ]),
            tbody
          ])
        ])
      );
    }

    wadah.appendChild(kartuDaftar);
    segarkanIkon(wadah);
  }

  muatStatus();
}
