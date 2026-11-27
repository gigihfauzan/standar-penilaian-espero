/**
 * Cache master data di memori halaman.
 * Semua halaman data master memanggil getMaster() dari sini supaya
 * tidak berulang kali menembak server, dan setelah simpan apa pun
 * kita panggil segarkan() agar data berikutnya ambil ulang.
 */
import { panggil } from './api.js';

let cache = null;

/** Ambil data master (tahun ajaran, pengguna, kelas, slot, varian, penugasan). */
export async function getMaster(paksa = false) {
  if (cache && !paksa) return cache;
  cache = await panggil('ambilMaster', {});
  return cache;
}

/** Buang cache lokal; panggil setelah aksi simpan berhasil. */
export function segarkan() {
  cache = null;
}

/** Id tahun ajaran aktif (atau yang pertama bila belum ada yang aktif). */
export function pilihTaAktif(master) {
  if (!master || !master.tahun_ajaran || !master.tahun_ajaran.length) return null;
  const aktif = master.tahun_ajaran.find((t) => String(t.aktif).toUpperCase() === 'TRUE');
  return aktif || master.tahun_ajaran[0];
}
