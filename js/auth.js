// Status login di sisi browser. Password tidak pernah disimpan; hanya dikirim saat login.
import { panggilApi, token } from './api.js';

let pengguna = null;
export const penggunaSaatIni = () => pengguna;

// Dipanggil saat halaman dibuka: bila ada token, minta profil dari server.
export async function pulihkanSesi() {
  if (!token.ambil()) return null;
  try {
    pengguna = await panggilApi('sesi_saya', {}, { senyap: true });
    return pengguna;
  } catch (e) {
    if (e.kode === 'SESI_HABIS' || e.kode === 'SESI_TIDAK_VALID') { pengguna = null; return null; }
    throw e;
  }
}

export async function masuk(username, password) {
  const d = await panggilApi('login', { username, password }, { denganToken: false });
  token.simpan(d.token);
  pengguna = d.pengguna;
  return pengguna;
}

export async function keluar() {
  try { await panggilApi('keluar', {}, { senyap: true }); } catch { /* tetap keluar di sisi browser */ }
  token.hapus();
  pengguna = null;
}

export async function gantiPassword(lama, baru) {
  await panggilApi('ganti_password', { password_lama: lama, password_baru: baru });
  if (pengguna) pengguna.wajib_ganti = false;
}