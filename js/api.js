// Satu-satunya tempat yang berbicara dengan server. Token sesi disimpan di sessionStorage
// (hilang saat tab ditutup) dan dihapus saat logout atau sesi berakhir.
import { URL_WEB_APP, WAKTU_TUNGGU_MS } from '../config.js';

const KUNCI_TOKEN = 'enilai_token';
export const token = {
  ambil() { try { return sessionStorage.getItem(KUNCI_TOKEN) || ''; } catch { return ''; } },
  simpan(t) { try { sessionStorage.setItem(KUNCI_TOKEN, t); } catch { /* diabaikan */ } },
  hapus() { try { sessionStorage.removeItem(KUNCI_TOKEN); } catch { /* diabaikan */ } }
};

export class GalatApi extends Error {
  constructor(kode, pesan) { super(pesan); this.kode = kode; }
}

let penangSesiHabis = () => {};
export function aturPenangSesiHabis(fn) { penangSesiHabis = fn; }

/**
 * Memanggil aksi di server. POST bertipe text/plain agar tidak memicu preflight CORS.
 * opsi.denganToken=false untuk aksi publik; opsi.senyap=true agar sesi habis tidak memicu penanganan global.
 */
export async function panggilApi(aksi, data = {}, { denganToken = true, senyap = false } = {}) {
  const kontrol = new AbortController();
  const penghitung = setTimeout(() => kontrol.abort(), WAKTU_TUNGGU_MS);
  let balasan;
  try {
    const resp = await fetch(URL_WEB_APP, {
      method: 'POST',
      headers: { 'Content-Type': 'text/plain;charset=utf-8' },
      body: JSON.stringify({ aksi, token: denganToken ? token.ambil() : '', data }),
      signal: kontrol.signal
    });
    const teks = await resp.text();
    try { balasan = JSON.parse(teks); }
    catch { throw new GalatApi('BALASAN_TIDAK_VALID', 'Server memberi balasan yang tidak dikenali. Periksa URL di config.js dan akses deployment ("Siapa saja").'); }
  } catch (err) {
    if (err instanceof GalatApi) throw err;
    if (err.name === 'AbortError') throw new GalatApi('WAKTU_HABIS', 'Server terlalu lama menjawab. Coba lagi.');
    throw new GalatApi('JARINGAN', 'Tidak dapat terhubung ke server. Periksa koneksi internet Anda.');
  } finally {
    clearTimeout(penghitung);
  }

  if (!balasan.ok) {
    const g = balasan.error || {};
    if (g.kode === 'SESI_HABIS' || g.kode === 'SESI_TIDAK_VALID') {
      token.hapus();
      if (!senyap) penangSesiHabis(g.pesan);
    }
    throw new GalatApi(g.kode || 'GALAT', g.pesan || 'Terjadi kesalahan.');
  }
  return balasan.data;
}