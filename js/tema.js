// Tema: bawaan sekolah (dari pengaturan) + pilihan pribadi yang disimpan di browser ini.
const KUNCI = 'enilai_tema';
export const DAFTAR_TEMA = [
  { id: 'light-blue', nama: 'Light Blue' }, { id: 'teal', nama: 'Teal' },
  { id: 'indigo', nama: 'Indigo' }, { id: 'slate', nama: 'Slate' }, { id: 'gelap', nama: 'Mode gelap' }
];
const valid = (t) => DAFTAR_TEMA.some((x) => x.id === t);
let bawaanSekolah = 'light-blue';

export function pilihanPribadi() {
  try { const t = localStorage.getItem(KUNCI) || ''; return valid(t) ? t : ''; } catch { return ''; }
}
function terapkan() {
  document.documentElement.dataset.tema = pilihanPribadi() || (valid(bawaanSekolah) ? bawaanSekolah : 'light-blue');
}
export function setBawaanSekolah(t) { bawaanSekolah = t; terapkan(); }
export function setPilihanPribadi(t) {
  try { if (t) localStorage.setItem(KUNCI, t); else localStorage.removeItem(KUNCI); } catch { /* diabaikan */ }
  terapkan();
}