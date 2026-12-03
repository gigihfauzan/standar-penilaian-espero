/**
 * js/pages/kepemilikan.js
 * Halaman Kepemilikan & Akses Folder Drive (Tahap 6A):
 * Menampilkan akun pemilik/eksekutor Apps Script, Spreadsheet database,
 * serta folder E-Nilai, E-Nilai/ARSIP, dan E-Nilai/BACKUP beserta pengelolaan
 * email kolaborator (Editor/Viewer) agar tidak terjadi titik kegagalan tunggal.
 */

import { ambilToken, punyaPeran } from '../auth.js';
import { panggilApi } from '../api.js';
import {
  bersihkan,
  buatElemen,
  buatKotakPesan,
  ikonLucide,
  segarkanIkon,
  tampilkanToast
} from '../ui.js';

function renderStatusMemuat(wadah, pesan = 'Memuat informasi kepemilikan dan akses Drive...') {
  bersihkan(wadah);
  wadah.appendChild(
    buatElemen('div', { className: 'kartu', style: 'display:flex; align-items:center; gap:10px;' }, [
      buatElemen('span', { className: 'pemutar pemutar-kecil', 'aria-hidden': 'true' }),
      buatElemen('span', { textContent: pesan })
    ])
  );
}

export async function renderHalamanKepemilikan(wadah) {
  if (!punyaPeran('admin')) {
    bersihkan(wadah);
    wadah.appendChild(buatKotakPesan('bahaya', 'Halaman Kepemilikan & Akses hanya dapat diakses oleh Admin.'));
    segarkanIkon(wadah);
    return;
  }

  let dataInfo = null;

  async function muatInfo() {
    renderStatusMemuat(wadah);
    try {
      dataInfo = await panggilApi('ambilInfoKepemilikanDanAkses', {}, ambilToken());
      gambar();
    } catch (err) {
      bersihkan(wadah);
      wadah.appendChild(buatKotakPesan('bahaya', err.message || 'Gagal memuat informasi kepemilikan Drive.'));
      segarkanIkon(wadah);
    }
  }

  async function cabutAksesEmail(email, target) {
    try {
      dataInfo = await panggilApi(
        'kelolaAksesFolderBackupArsip',
        { email, operasi: 'hapus', peran_drive: 'editor', target },
        ambilToken()
      );
      tampilkanToast(`Akses ${email} pada folder ${target.toUpperCase()} telah dicabut.`, 'sukses');
      gambar();
    } catch (err) {
      tampilkanToast(err.message || 'Gagal mencabut akses.', 'bahaya');
    }
  }

  function buatKartuEntitas(judul, subjudul, entitas, targetCabut = '') {
    if (!entitas) return null;
    const editors = entitas.editors || [];
    const viewers = entitas.viewers || [];

    const buatDaftarEmail = (daftar, peranLabel) => {
      if (daftar.length === 0) {
        return buatElemen('span', { className: 'teks-sekunder-kecil', textContent: `Belum ada ${peranLabel} tambahan.` });
      }
      return buatElemen(
        'div',
        { className: 'daftar-kolaborator-drive' },
        daftar.map((em) =>
          buatElemen('div', { className: 'item-kolaborator-drive' }, [
            buatElemen('span', { textContent: em }),
            targetCabut
              ? buatElemen('button', {
                  type: 'button',
                  className: 'tombol tombol-halus tombol-kecil',
                  'aria-label': `Cabut akses ${em}`,
                  onClick: () => cabutAksesEmail(em, targetCabut)
                }, [ikonLucide('user-minus'), buatElemen('span', { textContent: 'Cabut' })])
              : null
          ])
        )
      );
    };

    return buatElemen('article', { className: 'kartu' }, [
      buatElemen('div', { className: 'kepala-kartu' }, [
        buatElemen('div', {}, [
          buatElemen('p', { className: 'kicker-kartu', textContent: subjudul }),
          buatElemen('h2', { className: 'judul-kartu', textContent: judul })
        ])
      ]),
      buatElemen('div', { className: 'rincian-kartu-kegiatan', style: 'border-top:none; padding-top:0;' }, [
        buatElemen('div', { className: 'item-rincian-kegiatan' }, [
          buatElemen('span', { className: 'label-rincian-kegiatan', textContent: 'Nama di Drive' }),
          buatElemen('span', { className: 'nilai-rincian-kegiatan', textContent: entitas.nama || '-' })
        ]),
        buatElemen('div', { className: 'item-rincian-kegiatan' }, [
          buatElemen('span', { className: 'label-rincian-kegiatan', textContent: 'Pemilik Utama' }),
          buatElemen('span', { className: 'nilai-rincian-kegiatan', textContent: entitas.pemilik || dataInfo.akun_eksekutor || '-' })
        ]),
        buatElemen('div', { className: 'item-rincian-kegiatan', style: 'grid-column: 1 / -1;' }, [
          buatElemen('span', { className: 'label-rincian-kegiatan', textContent: 'ID Resource Drive' }),
          buatElemen('span', { className: 'nilai-rincian-kegiatan angka-tabular', style: 'word-break:break-all;', textContent: entitas.id || '-' })
        ])
      ]),
      buatElemen('div', { style: 'display:flex; flex-direction:column; gap:10px; margin-top:6px;' }, [
        buatElemen('div', {}, [
          buatElemen('div', { className: 'label-rincian-kegiatan', style: 'margin-bottom:4px;', textContent: 'Daftar Editor' }),
          buatDaftarEmail(editors, 'editor')
        ]),
        buatElemen('div', {}, [
          buatElemen('div', { className: 'label-rincian-kegiatan', style: 'margin-bottom:4px;', textContent: 'Daftar Viewer (Hanya Lihat)' }),
          buatDaftarEmail(viewers, 'viewer')
        ])
      ])
    ]);
  }

  function gambar() {
    bersihkan(wadah);
    if (!dataInfo) return;

    wadah.appendChild(
      buatElemen('div', { style: 'margin-bottom:16px;' }, [
        buatKotakPesan(
          'peringatan',
          `Akun eksekutor web app saat ini: ${dataInfo.akun_eksekutor || 'Akun belajar.id Pemilik'}. Pastikan folder ARSIP dan BACKUP dibagikan ke minimal satu akun wakil/operator sekolah cadangan (Editor atau Viewer) agar data arsip tetap aman bila akun utama berpindah tugas.`
        )
      ])
    );

    // Formulir tambah kolaborator
    const inpEmail = buatElemen('input', {
      type: 'email',
      className: 'kontrol-input',
      placeholder: 'contoh: waka.kurikulum@smp.belajar.id'
    });
    const selPeran = buatElemen('select', { className: 'kontrol-input' }, [
      buatElemen('option', { value: 'editor', textContent: 'Editor (Dapat mengelola isi folder)' }),
      buatElemen('option', { value: 'viewer', textContent: 'Viewer (Hanya lihat & unduh)' })
    ]);
    const selTarget = buatElemen('select', { className: 'kontrol-input' }, [
      buatElemen('option', { value: 'keduanya', textContent: 'Folder ARSIP & BACKUP' }),
      buatElemen('option', { value: 'arsip', textContent: 'Hanya Folder ARSIP' }),
      buatElemen('option', { value: 'backup', textContent: 'Hanya Folder BACKUP' })
    ]);

    const tombolTambah = buatElemen('button', {
      type: 'button',
      className: 'tombol tombol-utama',
      onClick: async () => {
        const email = inpEmail.value.trim();
        if (!email) {
          tampilkanToast('Masukkan alamat email belajar.id atau Google terlebih dahulu.', 'bahaya');
          return;
        }
        tombolTambah.disabled = true;
        try {
          dataInfo = await panggilApi(
            'kelolaAksesFolderBackupArsip',
            {
              email,
              operasi: 'tambah',
              peran_drive: selPeran.value,
              target: selTarget.value
            },
            ambilToken()
          );
          tampilkanToast(`Akses ${selPeran.value} untuk ${email} berhasil ditambahkan.`, 'sukses');
          gambar();
        } catch (err) {
          tampilkanToast(err.message || 'Gagal memperbarui akses folder Drive.', 'bahaya');
          tombolTambah.disabled = false;
        }
      }
    }, [ikonLucide('user-plus'), buatElemen('span', { textContent: 'Tambahkan Akses Folder' })]);

    wadah.appendChild(
      buatElemen('section', { className: 'kartu', style: 'margin-bottom:20px;' }, [
        buatElemen('div', { className: 'kepala-kartu' }, [
          buatElemen('div', {}, [
            buatElemen('p', { className: 'kicker-kartu', textContent: 'Mitigasi Titik Kegagalan Tunggal' }),
            buatElemen('h2', { className: 'judul-kartu', textContent: 'Kelola Kolaborator Folder Arsip & Backup' })
          ])
        ]),
        buatElemen('div', { className: 'grid-tiga-kolom-6a', style: 'margin-bottom:14px;' }, [
          buatElemen('div', { className: 'grup-input' }, [
            buatElemen('label', { className: 'label-input', textContent: 'Email Akun Google / belajar.id *' }),
            inpEmail
          ]),
          buatElemen('div', { className: 'grup-input' }, [
            buatElemen('label', { className: 'label-input', textContent: 'Tingkat Akses' }),
            selPeran
          ]),
          buatElemen('div', { className: 'grup-input' }, [
            buatElemen('label', { className: 'label-input', textContent: 'Folder Tujuan' }),
            selTarget
          ])
        ]),
        tombolTambah
      ])
    );

    wadah.appendChild(
      buatElemen('div', { className: 'grid-dua-kolom' }, [
        buatKartuEntitas('Database Spreadsheet Utama', 'Google Sheets Database', dataInfo.spreadsheet, ''),
        buatKartuEntitas('Folder Induk E-Nilai', 'Induk Drive Otomatis', dataInfo.folder_induk, ''),
        buatKartuEntitas('Folder Arsip Kegiatan', 'E-Nilai/ARSIP', dataInfo.folder_arsip, 'arsip'),
        buatKartuEntitas('Folder Cadangan Database', 'E-Nilai/BACKUP', dataInfo.folder_backup, 'backup')
      ])
    );

    segarkanIkon(wadah);
  }

  muatInfo();
}
