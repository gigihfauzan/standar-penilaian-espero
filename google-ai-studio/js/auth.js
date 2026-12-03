/**
 * js/auth.js
 * Pengelola status autentikasi di memori JavaScript.
 * Kata sandi tidak pernah disimpan; token sesi hanya disimpan di memori selama tab terbuka
 * dan langsung dihapus ketika pengguna keluar atau sesi kedaluwarsa.
 */

import { panggilApi, aturPenanganSesiHabis } from './api.js';
import { setBawaanSekolah } from './theme.js';

const KUNCI_TOKEN_SESI = 'enilai_token_sesi_v1';

function simpanTokenSesi(token) {
  try {
    if (token) {
      sessionStorage.setItem(KUNCI_TOKEN_SESI, token);
    } else {
      sessionStorage.removeItem(KUNCI_TOKEN_SESI);
    }
  } catch {
    // Abaikan bila browser memblokir sessionStorage
  }
}

function bacaTokenSesi() {
  try {
    return sessionStorage.getItem(KUNCI_TOKEN_SESI) || '';
  } catch {
    return '';
  }
}

const statusAuth = {
  token: bacaTokenSesi(),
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
    jenis_kegiatan: 'ASLM,ASAS,ASAT,Lainnya',
    laporan_kertas_default: 'F4',
    laporan_tampil_logo_default: 'tidak',
    laporan_tampil_alamat_default: 'tidak',
    laporan_nomor_halaman_default: 'ya',
    laporan_tanda_varian_default: 'ya',
    laporan_tampil_peringkat_siswa_default: 'ya',
    laporan_tampil_pembanding_siswa_default: 'ya',
    wajib_pin_siswa: 'tidak',
    mode_pemeliharaan: false,
    pesan_pemeliharaan: ''
  }
};

const pendengar = new Set();

export function berlanggananAuth(fn) {
  pendengar.add(fn);
  return () => pendengar.delete(fn);
}

function beritahuPerubahan(kejadian = { jenis: 'sesi' }) {
  for (const fn of pendengar) {
    fn(kejadian);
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

export function bersihkanSesi(beritahu = true) {
  statusAuth.token = '';
  statusAuth.pengguna = null;
  simpanTokenSesi('');
  if (beritahu) {
    beritahuPerubahan({ jenis: 'sesi' });
  }
}

export function perbaruiPengaturanLokal(pengaturanBaru, beritahu = false) {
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
  if (beritahu) {
    beritahuPerubahan({ jenis: 'pengaturan' });
  }
}

export async function muatPengaturanPublik() {
  const data = await panggilApi('ambilPengaturanPublik', {}, '');
  perbaruiPengaturanLokal(data, false);
  return statusAuth.pengaturan;
}

export async function muatPengaturanLengkap(beritahu = false) {
  const data = await panggilApi('ambilPengaturan', {}, statusAuth.token);
  perbaruiPengaturanLokal(data, beritahu);
  return statusAuth.pengaturan;
}

export async function simpanPengaturanSekolah(payload) {
  const data = await panggilApi('simpanPengaturan', payload, statusAuth.token);
  perbaruiPengaturanLokal(data, true);
  return statusAuth.pengaturan;
}

/**
 * Memulihkan sesi dari token di sessionStorage saat halaman dimuat ulang (refresh).
 * Token divalidasi langsung ke server melalui aksi cekSesi.
 * @return {Promise<boolean>}
 */
export async function pulihkanSesi() {
  const tokenTersimpan = bacaTokenSesi();
  if (!tokenTersimpan) {
    bersihkanSesi(false);
    return false;
  }

  statusAuth.token = tokenTersimpan;
  try {
    const hasil = await panggilApi('cekSesi', {}, tokenTersimpan);
    statusAuth.pengguna = hasil.pengguna || null;
    if (!statusAuth.pengguna) {
      bersihkanSesi(false);
      return false;
    }
    if (!statusAuth.pengguna.wajib_ganti_password) {
      try {
        await muatPengaturanLengkap(false);
      } catch {
        // Tetap lanjutkan sesi jika pengaturan tambahan gagal dimuat sementara
      }
    }
    return true;
  } catch {
    bersihkanSesi(false);
    return false;
  }
}

export async function masukDenganKredensial(username, password) {
  const hasil = await panggilApi('login', { username, password }, '');
  statusAuth.token = hasil.token || '';
  statusAuth.pengguna = hasil.pengguna || null;
  simpanTokenSesi(statusAuth.token);

  if (statusAuth.pengguna && !statusAuth.pengguna.wajib_ganti_password) {
    try {
      await muatPengaturanLengkap(false);
    } catch {
      // Tetap lanjutkan masuk jika pengaturan tambahan gagal dimuat sementara
    }
  }
  beritahuPerubahan({ jenis: 'sesi' });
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
    await muatPengaturanLengkap(false);
  } catch {
    // Abaikan jika gagal sementara
  }
  beritahuPerubahan({ jenis: 'sesi' });
  return hasil;
}

export async function keluarAplikasi() {
  const tokenSaatIni = statusAuth.token;
  bersihkanSesi(true);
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
    bersihkanSesi(true);
    if (typeof onKedaluwarsa === 'function') {
      onKedaluwarsa(pesan);
    }
  });
}
