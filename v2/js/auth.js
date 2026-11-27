/**
 * Pengelolaan sesi pengguna di sisi klien.
 * Aturan:
 *   - Password TIDAK PERNAH disimpan.
 *   - Yang disimpan hanya token sesi (sessionStorage) dan profil minimal
 *     (localStorage) agar shell dapat digambar tanpa memanggil server lagi.
 *   - Token dihapus saat logout atau kedaluwarsa.
 */
import { panggil } from './api.js';

const KUNCI_TOKEN = 'enilai_token';
const KUNCI_PROFIL = 'enilai_profil';

let profilSaatIni = null;

/** Membaca token aktif (sessionStorage). */
export function ambilToken() {
  try { return sessionStorage.getItem(KUNCI_TOKEN) || ''; }
  catch (e) { return ''; }
}

/** Menyimpan token baru. */
function setToken(t) {
  try { sessionStorage.setItem(KUNCI_TOKEN, t); } catch (e) { /* mode privat */ }
}

/** Membersihkan sesi dari sisi klien. */
export function bersihkanSesi() {
  try {
    sessionStorage.removeItem(KUNCI_TOKEN);
    localStorage.removeItem(KUNCI_PROFIL);
  } catch (e) { /* abaikan */ }
  profilSaatIni = null;
}

/** Mengembalikan profil tersimpan (dari memori atau localStorage). */
export function profil() {
  if (profilSaatIni) return profilSaatIni;
  try {
    const s = localStorage.getItem(KUNCI_PROFIL);
    if (s) { profilSaatIni = JSON.parse(s); return profilSaatIni; }
  } catch (e) { /* abaikan */ }
  return null;
}

/** true bila pengguna punya salah satu peran yang diminta (hierarki). */
export function punyaPeran(...daftar) {
  const p = profil();
  if (!p || !Array.isArray(p.peran)) return false;
  const milik = new Set(p.peran);
  if (milik.has('standar_penilaian')) { milik.add('guru'); milik.add('kepsek'); }
  if (milik.has('admin')) { milik.add('standar_penilaian'); milik.add('guru'); milik.add('kepsek'); }
  return daftar.some((r) => milik.has(r));
}

/**
 * Login ke server. Bila berhasil, simpan token dan profil.
 * @returns {{wajibGantiPassword:boolean}}
 */
export async function login(username, password) {
  const data = await panggil('login', { username: username, password: password });
  if (!data || !data.token) {
    const e = new Error('Server tidak mengembalikan token.');
    e.kode = 'LOGIN_ANEh';
    throw e;
  }
  setToken(data.token);
  try { localStorage.setItem(KUNCI_PROFIL, JSON.stringify(data.profil)); }
  catch (e) { /* abaikan */ }
  profilSaatIni = data.profil;
  return { wajibGantiPassword: Boolean(data.wajibGantiPassword) };
}

/** Logout: beri tahu server, lalu bersihkan lokal. */
export async function logout() {
  try { await panggil('logout', {}); }
  catch (e) { /* walau gagal di server, tetap bersihkan lokal */ }
  bersihkanSesi();
}

/** Cek apakah sesi masih valid di server (ambil profil). */
export async function cekSesi() {
  if (!ambilToken()) return null;
  try {
    const data = await panggil('ambilProfil', {});
    profilSaatIni = data.profil;
    try { localStorage.setItem(KUNCI_PROFIL, JSON.stringify(data.profil)); }
    catch (e) { /* abaikan */ }
    return data.profil;
  } catch (e) {
    if (e.kode === 'TOKEN_TIDAK_VALID') bersihkanSesi();
    return null;
  }
}

/** Ganti password (wajib pada login pertama atau sukarela). */
export async function gantiPassword(passwordLama, passwordBaru) {
  return panggil('gantiPassword', {
    passwordLama: passwordLama,
    passwordBaru: passwordBaru
  });
}
