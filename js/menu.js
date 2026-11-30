// Definisi menu dan kartu beranda. Penyembunyian menu hanya KOSMETIK; hak akses sebenarnya dicek server.
// "syarat": peran efektif yang dibutuhkan, atau 'wali' (menjadi wali kelas). tahap: rencana tahap pengerjaan.
export const MENU = [
  // Kegiatan Penilaian terbuka bagi semua peran; isi daftarnya disaring di server menurut peran
  { kelompok: 'Umum', syarat: null, butir: [
    { path: '/beranda', label: 'Beranda', ikon: 'home' },
    { path: '/kegiatan', label: 'Kegiatan Penilaian', ikon: 'clipboard-list' } ] },
  { kelompok: 'Guru', syarat: 'guru', butir: [
    { path: '/tugas-mengajar', label: 'Tugas Mengajar Saya', ikon: 'book-open', tahap: '3B' } ] },
  { kelompok: 'Perwalian', syarat: 'wali', butir: [
    { path: '/perwalian', label: 'Kelas Perwalian', ikon: 'users', tahap: '4' } ] },
  { kelompok: 'Standar Penilaian', syarat: 'standar_penilaian', butir: [
    { path: '/panel-sp', label: 'Panel Standar Penilaian', ikon: 'clipboard-check' },
    { path: '/peserta-kegiatan', label: 'Peserta Kegiatan', ikon: 'users' },
    { path: '/pemantauan', label: 'Pemantauan Nilai', ikon: 'layout-dashboard', tahap: '4' },
    { path: '/laporan', label: 'Laporan', ikon: 'file-text', tahap: '5A' } ] },
  // Data master: standar penilaian (dan admin lewat hierarki) boleh MELIHAT; hanya admin yang boleh mengubah (dicek server)
  { kelompok: 'Data Master', syarat: 'standar_penilaian', butir: [
    { path: '/tahun-ajaran', label: 'Tahun Ajaran', ikon: 'calendar' },
    { path: '/kelas', label: 'Kelas dan Wali', ikon: 'school' },
    { path: '/mapel', label: 'Mata Pelajaran', ikon: 'book-marked' },
    { path: '/penugasan', label: 'Penugasan Guru', ikon: 'user-check' },
    { path: '/siswa', label: 'Data Siswa', ikon: 'graduation-cap' } ] },
  { kelompok: 'Kepala Sekolah', syarat: 'kepsek', butir: [
    { path: '/kepsek', label: 'Pemantauan Kepala Sekolah', ikon: 'eye', tahap: '4' } ] },
  { kelompok: 'Administrasi', syarat: 'admin', butir: [
    { path: '/pengaturan', label: 'Pengaturan Sekolah', ikon: 'settings' },
    { path: '/akun', label: 'Akun Pengguna', ikon: 'user' },
    { path: '/naik-kelas', label: 'Naik Kelas', ikon: 'trending-up' },
    { path: '/backup', label: 'Arsip dan Backup', ikon: 'database', tahap: '6A' } ] }
];

export const KARTU = [
  { syarat: 'guru', ikon: 'book-open', judul: 'Tugas Mengajar Saya', teks: 'Input nilai untuk mapel dan kelas yang Anda ampu.', path: '/tugas-mengajar' },
  { syarat: 'wali', ikon: 'users', judul: 'Kelas Perwalian', teks: 'Lihat nilai dan laporan kelas perwalian Anda.', path: '/perwalian' },
  { syarat: 'standar_penilaian', ikon: 'clipboard-check', judul: 'Panel Standar Penilaian', teks: 'Kelola kegiatan, pantau progres, dan unduh laporan.', path: '/panel-sp', tersedia: true },
  { syarat: 'admin', ikon: 'settings', judul: 'Administrasi', teks: 'Pengaturan sekolah, akun, data master, dan cadangan.', path: '/pengaturan', tersedia: true },
  { syarat: 'kepsek', ikon: 'eye', judul: 'Pemantauan Kepala Sekolah', teks: 'Pantau perolehan nilai seluruh kelas (hanya lihat).', path: '/kepsek' }
];

export function bolehSyarat(pengguna, syarat) {
  if (!syarat) return true;
  if (syarat === 'wali') return pengguna.wali_kelas.length > 0;
  return pengguna.peran_efektif.includes(syarat);
}

export const menuUntuk = (pengguna) => MENU.filter((k) => bolehSyarat(pengguna, k.syarat));
