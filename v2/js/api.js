/**
 * Jembatan komunikasi ke web app Apps Script.
 * Semua fetch memiliki batas waktu. Bila server tidak menjawab,
 * permintaan gagal cepat, bukan menggantung dan membuat aplikasi
 * tampak macet di layar memuat.
 */
import { ambilToken } from './auth.js';

const BATAS_WAKTU_MS = 45000;
const BATAS_WAKTU_INFO_MS = 8000;

export async function panggil(aksi, data = {}) {
  const url = window.APP_CONFIG && window.APP_CONFIG.URL_WEB_APP;
  if (!url || url.indexOf('TEMPEL') !== -1 || url.indexOf('/exec') === -1) {
    const e = new Error('URL web app belum diisi di config.js atau tidak berakhiran /exec.');
    e.kode = 'URL_BELUM_DIISI';
    throw e;
  }
  const kendali = new AbortController();
  const pewaktu = setTimeout(() => kendali.abort(), BATAS_WAKTU_MS);
  let respons;
  try {
    respons = await fetch(url, {
      method: 'POST',
      headers: { 'Content-Type': 'text/plain;charset=utf-8' },
      body: JSON.stringify({ aksi: aksi, token: ambilToken(), data: data }),
      redirect: 'follow',
      signal: kendali.signal
    });
  } catch (galat) {
    clearTimeout(pewaktu);
    if (galat.name === 'AbortError') {
      const e = new Error('Tidak ada balasan dari server dalam ' + (BATAS_WAKTU_MS / 1000) + ' detik.');
      e.kode = 'BATAS_WAKTU';
      throw e;
    }
    const e = new Error('Gagal menghubungi server. Periksa koneksi internet atau akses web app.');
    e.kode = 'JARINGAN';
    throw e;
  }
  clearTimeout(pewaktu);

  const teks = await respons.text();
  if (teks.trim().charAt(0) === '<') {
    const e = new Error('Server membalas halaman HTML. Kemungkinan akses web app belum "siapa saja".');
    e.kode = 'BALASAN_HTML';
    throw e;
  }
  let json;
  try { json = JSON.parse(teks); }
  catch (x) {
    const e = new Error('Balasan server tidak dapat dibaca.');
    e.kode = 'BUKAN_JSON';
    throw e;
  }
  if (!json.ok) {
    const err = json.error || { kode: 'GALAT', pesan: 'Permintaan gagal.' };
    const e = new Error(err.pesan || 'Permintaan gagal.');
    e.kode = err.kode || 'GALAT';
    throw e;
  }
  return json.data;
}

/**
 * Info publik (nama sekolah, tema, logo). Memakai timeout pendek 8 detik
 * agar kegagalan jaringan tidak menahan layar memuat.
 */
export async function infoPublik() {
  const url = window.APP_CONFIG && window.APP_CONFIG.URL_WEB_APP;
  if (!url || url.indexOf('TEMPEL') !== -1 || url.indexOf('/exec') === -1) return null;

  const kendali = new AbortController();
  const pewaktu = setTimeout(() => kendali.abort(), BATAS_WAKTU_INFO_MS);

  try {
    const r = await fetch(url + '?ping=1', {
      method: 'GET',
      redirect: 'follow',
      signal: kendali.signal,
      cache: 'no-store'
    });
    clearTimeout(pewaktu);
    if (!r.ok) return null;
    const teks = await r.text();
    if (teks.trim().charAt(0) === '<') return null;
    const json = JSON.parse(teks);
    return (json && json.ok && json.data && json.data.publik) || null;
  } catch (e) {
    clearTimeout(pewaktu);
    /* Gagal mengambil info publik tidak boleh menghentikan aplikasi. */
    return null;
  }
}
