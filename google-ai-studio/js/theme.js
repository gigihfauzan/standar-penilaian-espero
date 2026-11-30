/**
 * js/theme.js
 * Pengelolaan palet tema (Light Blue, Teal, Indigo, Slate) dan mode terang/gelap.
 * Pilihan pribadi disimpan di browser; apabila belum memilih, mengikuti tema bawaan sekolah.
 */

const KUNCI_TEMA_PRIBADI = 'enilai_tema_pribadi_v1';
const KUNCI_MODE_PRIBADI = 'enilai_mode_pribadi_v1';

export const DAFTAR_TEMA = [
  { id: 'light-blue', nama: 'Light Blue', warna: '#0369a1' },
  { id: 'teal', nama: 'Teal', warna: '#0f766e' },
  { id: 'indigo', nama: 'Indigo', warna: '#4338ca' },
  { id: 'slate', nama: 'Slate', warna: '#334155' }
];

let bawaanSekolah = {
  tema: 'light-blue',
  mode: 'terang'
};

/**
 * Menerapkan tema dan mode ke elemen <html>.
 */
export function terapkanTemaSekarang() {
  const temaPribadi = localStorage.getItem(KUNCI_TEMA_PRIBADI);
  const modePribadi = localStorage.getItem(KUNCI_MODE_PRIBADI);

  const temaValid = DAFTAR_TEMA.some((t) => t.id === temaPribadi)
    ? temaPribadi
    : bawaanSekolah.tema;

  const modeValid = modePribadi === 'gelap' || modePribadi === 'terang'
    ? modePribadi
    : bawaanSekolah.mode;

  document.documentElement.setAttribute('data-tema', temaValid);
  document.documentElement.setAttribute('data-mode', modeValid);

  return { tema: temaValid, mode: modeValid };
}

/**
 * Mengatur tema bawaan sekolah (dari hasil API pengaturan) lalu menerapkan ulang.
 * @param {string} temaBawaan
 * @param {string} modeGelapBawaan ('ya' | 'tidak')
 */
export function setBawaanSekolah(temaBawaan, modeGelapBawaan) {
  const temaAman = DAFTAR_TEMA.some((t) => t.id === temaBawaan) ? temaBawaan : 'light-blue';
  const modeAman = modeGelapBawaan === 'ya' ? 'gelap' : 'terang';
  bawaanSekolah = { tema: temaAman, mode: modeAman };
  return terapkanTemaSekarang();
}

/**
 * Menyimpan pilihan palet pribadi di browser.
 * @param {string} idTema
 */
export function pilihTemaPribadi(idTema) {
  if (!DAFTAR_TEMA.some((t) => t.id === idTema)) return;
  localStorage.setItem(KUNCI_TEMA_PRIBADI, idTema);
  return terapkanTemaSekarang();
}

/**
 * Mengubah mode terang/gelap pribadi di browser.
 * @param {'terang' | 'gelap'} mode
 */
export function pilihModePribadi(mode) {
  if (mode !== 'terang' && mode !== 'gelap') return;
  localStorage.setItem(KUNCI_MODE_PRIBADI, mode);
  return terapkanTemaSekarang();
}

/**
 * Mengembalikan pilihan tampilan ke bawaan sekolah.
 */
export function resetKeBawaanSekolah() {
  localStorage.removeItem(KUNCI_TEMA_PRIBADI);
  localStorage.removeItem(KUNCI_MODE_PRIBADI);
  return terapkanTemaSekarang();
}

/**
 * Memeriksa apakah pengguna memakai preferensi pribadi.
 * @return {boolean}
 */
export function apakahPakaiPreferensiPribadi() {
  return Boolean(
    localStorage.getItem(KUNCI_TEMA_PRIBADI) || localStorage.getItem(KUNCI_MODE_PRIBADI)
  );
}
