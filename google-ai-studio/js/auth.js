/**
 * js/auth.js
 * Pengelola status autentikasi di memori JavaScript.
 * Kata sandi tidak pernah disimpan; token sesi hanya disimpan di memori selama tab terbuka
 * dan langsung dihapus ketika pengguna keluar atau sesi kedaluwarsa.
 */

import { panggilApi, aturPenanganSesiHabis } from './api.js';
import { setBawaanSekolah } from './theme.js';

const statusAuth = {
  token: '',
  pengguna: null,
  pengaturan: {
    nama_aplikasi: 'E-Nilai',
    nama_sekolah: 'Sekolah',
    nama_dinas: '',
    alamat_sekolah: '',
    kontak_sekolah: '',
    nama_kepsek: '',
    nip_kepsek: '',
    tempat_ttd: '',
    format_tanggal_default: 'DD MMMM YYYY',
    kktp_sekolah_default: '75',
    tema_bawaan: 'light-blue',
    mode_gelap_bawaan: 'tidak',
    logo_data_uri: '',
    jenis_kegiatan: 'ASLM,ASAS,ASAT,Lainnya'
  }
};

const pendengar = new Set();

export function berlanggananAuth(fn) {
  pendengar.add(fn);
  return () => pendengar.delete(fn);
}

function beritahuPerubahan() {
  for (const fn of pendengar) {
    fn();
  }
}

export function ambilToken() {
  return statusAuth.token;
}

export function ambilPengguna() {
  return statusAuth.pengguna;
}

export function ambilPengaturanSekolah() {
  return statusAuth.pengaturan;
}

export function sudahMasuk() {
  return Boolean(statusAuth.token && statusAuth.pengguna);
}

/**
 * Memeriksa apakah pengguna memiliki peran tertentu (berdasarkan peran efektif dari server).
 * @param {string} peran
 * @return {boolean}
 */
export function punyaPeran(peran) {
  if (!statusAuth.pengguna) return false;
  const daftar = statusAuth.pengguna.peran_efektif || [];
  return daftar.includes(peran);
}

/**
 * Memeriksa apakah pengguna memiliki salah satu dari daftar peran.
 * @param {Array<string>} daftarPeran
 * @return {boolean}
 */
export function punyaSalahSatuPeran(daftarPeran) {
  return daftarPeran.some((p) => punyaPeran(p));
}

export function bersihkanSesi() {
  statusAuth.token = '';
  statusAuth.pengguna = null;
  beritahuPerubahan();
}

export function perbaruiPengaturanLokal(pengaturanBaru) {
  statusAuth.pengaturan = {
    ...statusAuth.pengaturan,
    ...(pengaturanBaru || {})
  };
  setBawaanSekolah(
    statusAuth.pengaturan.tema_bawaan,
    statusAuth.pengaturan.mode_gelap_bawaan
  );
  if (statusAuth.pengaturan.nama_aplikasi) {
    document.title = `${statusAuth.pengaturan.nama_aplikasi} — ${statusAuth.pengaturan.nama_sekolah || 'Sistem Pengolahan Nilai'}`;
  }
  beritahuPerubahan();
}

export async function muatPengaturanPublik() {
  const data = await panggilApi('ambilPengaturanPublik', {}, '');
  perbaruiPengaturanLokal(data);
  return statusAuth.pengaturan;
}

export async function muatPengaturanLengkap() {
  const data = await panggilApi('ambilPengaturan', {}, statusAuth.token);
  perbaruiPengaturanLokal(data);
  return statusAuth.pengaturan;
}

export async function simpanPengaturanSekolah(payload) {
  const data = await panggilApi('simpanPengaturan', payload, statusAuth.token);
  perbaruiPengaturanLokal(data);
  return statusAuth.pengaturan;
}

export async function masukDenganKredensial(username, password) {
  const hasil = await panggilApi('login', { username, password }, '');
  statusAuth.token = hasil.token || '';
  statusAuth.pengguna = hasil.pengguna || null;

  if (statusAuth.pengguna && !statusAuth.pengguna.wajib_ganti_password) {
    try {
      await muatPengaturanLengkap();
    } catch {
      // Tetap lanjutkan masuk jika pengaturan tambahan gagal dimuat sementara
    }
  }
  beritahuPerubahan();
  return statusAuth.pengguna;
}

export async function kirimGantiPassword(passwordLama, passwordBaru, konfirmasiPassword) {
  const hasil = await panggilApi(
    'gantiPassword',
    {
      password_lama: passwordLama,
      password_baru: passwordBaru,
      konfirmasi_password: konfirmasiPassword
    },
    statusAuth.token
  );
  statusAuth.pengguna = hasil.pengguna || statusAuth.pengguna;
  try {
    await muatPengaturanLengkap();
  } catch {
    // Abaikan jika gagal sementara
  }
  beritahuPerubahan();
  return hasil;
}

export async function keluarAplikasi() {
  const tokenSaatIni = statusAuth.token;
  bersihkanSesi();
  if (tokenSaatIni) {
    try {
      await panggilApi('logout', {}, tokenSaatIni);
    } catch {
      // Abaikan error jaringan saat logout; sesi lokal sudah bersih
    }
  }
}

export function inisialisasiPenanganSesiHabis(onKedaluwarsa) {
  aturPenanganSesiHabis((pesan) => {
    bersihkanSesi();
    if (typeof onKedaluwarsa === 'function') {
      onKedaluwarsa(pesan);
    }
  });
}
