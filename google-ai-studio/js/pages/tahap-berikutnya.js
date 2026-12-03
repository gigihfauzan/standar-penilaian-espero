/**
 * js/pages/tahap-berikutnya.js
 * Keadaan kosong rapi untuk menu-menu yang baru diaktifkan pada Tahap 2 sampai Tahap 6.
 */

import { navigasiKe } from '../router.js';
import {
  bersihkan,
  buatElemen,
  ikonLucide,
  segarkanIkon
} from '../ui.js';

const INFO_MODUL = {
  'input-nilai': {
    judul: 'Input Nilai Guru',
    tahap: 'Tahap 3B',
    keterangan: 'Tabel pengisian nilai per kelas dan mata pelajaran, simpan draft lokal, serta kirim final.'
  },
  'impor-nilai': {
    judul: 'Impor Nilai dari Excel Guru',
    tahap: 'Tahap 3B',
    keterangan: 'Unggah nilai dari lembar Excel guru dengan validasi dan pembulatan otomatis.'
  },
  'nilai-perwalian': {
    judul: 'Lihat Nilai Kelas Perwalian',
    tahap: 'Tahap 4',
    keterangan: 'Lembar nilai kelas perwalian hanya-lihat bagi wali kelas.'
  },
  'laporan-perwalian': {
    judul: 'Laporan Kelas Perwalian',
    tahap: 'Tahap 5A & 5B',
    keterangan: 'Unduh PDF dan Excel siap cetak (A4 / F4) untuk kelas perwalian Anda.'
  },
  kegiatan: {
    judul: 'Kelola Kegiatan Penilaian',
    tahap: 'Tahap 3A',
    keterangan: 'Pembuatan kegiatan asesmen (ASLM, ASAS, ASAT), jadwal input, mode KKTP, dan penguncian.'
  },
  progres: {
    judul: 'Pemantauan Progres Input',
    tahap: 'Tahap 3B',
    keterangan: 'Pantau status pengisian nilai seluruh guru per kelas dan mata pelajaran.'
  },
  laporan: {
    judul: 'Rekap & Laporan Resmi',
    tahap: 'Tahap 5A & 5B',
    keterangan: 'Lembar nilai kelas, lembar paralel, rekapitulasi, grafik dua tipe, dan laporan per siswa.'
  },
  'arsip-backup': {
    judul: 'Arsip & Cadangan Database',
    tahap: 'Tahap 6A & 6B',
    keterangan: 'Snapshot arsip kegiatan, backup Google Drive, restore, dan log aktivitas sistem.'
  },
  'pemantauan-nilai': {
    judul: 'Lembar Kelas & Paralel',
    tahap: 'Tahap 4',
    keterangan: 'Tampilan pemantauan nilai seluruh kelas dan peringkat paralel oleh Kepala Sekolah.'
  },
  'grafik-rekap': {
    judul: 'Grafik & Rekapitulasi Sekolah',
    tahap: 'Tahap 4',
    keterangan: 'Ringkasan rata-rata tingkat, ketercapaian KKTP, dan daftar siswa remedial.'
  }
};

export function renderHalamanTahapBerikutnya(wadah, kodeModul) {
  if (kodeModul === 'data-siswa') {
    navigasiKe('#siswa/daftar');
    return;
  }
  if (kodeModul === 'kegiatan') {
    navigasiKe('#kegiatan/daftar');
    return;
  }
  if (kodeModul === 'input-nilai') {
    navigasiKe('#nilai/input');
    return;
  }
  if (kodeModul === 'progres') {
    navigasiKe('#progres');
    return;
  }
  if (kodeModul === 'impor-nilai') {
    navigasiKe('#impor-nilai');
    return;
  }
  if (kodeModul === 'nilai-perwalian' || kodeModul === 'pemantauan-nilai') {
    navigasiKe('#pemantauan/kelas');
    return;
  }
  if (kodeModul === 'grafik-rekap') {
    navigasiKe('#pemantauan/grafik');
    return;
  }
  if (kodeModul === 'laporan') {
    navigasiKe('#laporan');
    return;
  }
  if (kodeModul === 'laporan-perwalian') {
    navigasiKe('#laporan/kelas');
    return;
  }
  if (kodeModul === 'arsip-backup') {
    navigasiKe('#arsip');
    return;
  }
  bersihkan(wadah);
  const info = INFO_MODUL[kodeModul] || {
    judul: 'Modul Lanjutan',
    tahap: 'Tahap Berikutnya',
    keterangan: 'Fitur ini akan diaktifkan pada tahap pengembangan berikutnya.'
  };

  const kotak = buatElemen('section', { className: 'keadaan-kosong' }, [
    buatElemen('div', { className: 'ikon-keadaan-kosong' }, [
      ikonLucide('layers', 'ikon-besar')
    ]),
    buatElemen('h2', { textContent: info.judul }),
    buatElemen('p', {
      textContent: `Tersedia pada tahap berikutnya (${info.tahap}). ${info.keterangan}`
    }),
    buatElemen('button', {
      type: 'button',
      className: 'tombol tombol-utama',
      onClick: () => navigasiKe('#beranda')
    }, [
      ikonLucide('arrow-left'),
      buatElemen('span', { textContent: 'Kembali ke Beranda' })
    ])
  ]);

  wadah.appendChild(kotak);
  segarkanIkon(kotak);
}
