// Pembantu yang dipakai bersama oleh halaman data master.
import { panggilApi } from './api.js';
import { el, tombolMemuat, toast } from './ui.js';

export const LABEL_PERAN = { admin: 'Admin', standar_penilaian: 'Standar Penilaian', guru: 'Guru', kepsek: 'Kepala Sekolah' };
export const SEMUA_PERAN = ['admin', 'standar_penilaian', 'guru', 'kepsek'];

// Hanya KOSMETIK (menampilkan tombol ubah). Pengecekan sebenarnya dilakukan server.
export const adalahAdmin = (pengguna) => pengguna.peran_efektif.includes('admin');

export const labelVarian = (slot, varian) =>
  'Kelas ' + slot.tingkat + ' · ' + (slot.varian.length > 1 ? slot.nama + ' – ' + varian.nama : slot.nama);

// ----- Tahun ajaran terpilih (diingat selama halaman tidak dimuat ulang) -----
let idTaTerakhir = '';

export async function muatTA() { return (await panggilApi('ta_daftar')).daftar; }

export function tentukanTA(daftar) {
  if (idTaTerakhir && daftar.some((t) => t.id_ta === idTaTerakhir)) return idTaTerakhir;
  const aktif = daftar.find((t) => t.aktif === 'ya');
  idTaTerakhir = (aktif || daftar[0] || {}).id_ta || '';
  return idTaTerakhir;
}

export function elemenPilihTA(daftar, idDipilih, saatBerubah) {
  const sel = el('select', { id: 'pilih-ta', onchange: (e) => { idTaTerakhir = e.target.value; saatBerubah(e.target.value); } },
    daftar.map((t) => el('option', { value: t.id_ta }, t.nama + (t.aktif === 'ya' ? ' (aktif)' : ''))));
  sel.value = idDipilih;
  return el('div', { class: 'bar-ta' }, el('label', { for: 'pilih-ta' }, 'Tahun ajaran'), sel);
}

// Menjalankan pekerjaan async pada sebuah tombol: tombol sibuk selama berjalan, galat tampil sebagai toast.
export async function jalankan(tombol, fn) {
  tombolMemuat(tombol, true);
  try { return await fn(); } catch (e) { toast(e.message, 'galat'); } finally { tombolMemuat(tombol, false); }
}