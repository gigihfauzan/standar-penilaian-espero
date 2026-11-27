/**
 * Sistem tema.
 * - Bawaan sekolah diambil dari pengaturan (server), disimpan di localStorage
 *   agar halaman berikutnya tidak perlu memanggil server untuk tema.
 * - Pilihan pribadi (pengguna mengganti dropdown) mengalahkan bawaan sekolah.
 * - Mode gelap terpisah dari warna, memakai atribut data-gelap.
 */
const KUNCI_TEMA = 'enilai_tema';
const KUNCI_GELAP = 'enilai_gelap';

const DAFTAR_TEMA = ['light-blue', 'teal', 'indigo', 'slate'];

let temaSekarang = 'light-blue';
let gelapSekarang = false;

function terapkan() {
  const akar = document.documentElement;
  akar.setAttribute('data-tema', temaSekarang);
  if (gelapSekarang) akar.setAttribute('data-gelap', '1');
  else akar.removeAttribute('data-gelap');
}

/** Mengambil nilai dari penyimpanan lokal. */
function bacaPenyimpanan(kunci) {
  try { return localStorage.getItem(kunci); } catch (e) { return null; }
}
function simpanPenyimpanan(kunci, nilai) {
  try { localStorage.setItem(kunci, nilai); } catch (e) { /* abaikan */ }
}

/** Menyiapkan tema awal saat aplikasi dimuat. */
export function mulaiTema(temaBawaanSekolah, gelapBawaan) {
  const temaPribadi = bacaPenyimpanan(KUNCI_TEMA);
  if (temaPribadi && DAFTAR_TEMA.includes(temaPribadi)) {
    temaSekarang = temaPribadi;
  } else if (temaBawaanSekolah && DAFTAR_TEMA.includes(temaBawaanSekolah)) {
    temaSekarang = temaBawaanSekolah;
  }

  const gelapPribadi = bacaPenyimpanan(KUNCI_GELAP);
  if (gelapPribadi === '1') gelapSekarang = true;
  else if (gelapPribadi === '0') gelapSekarang = false;
  else if (gelapBawaan) gelapSekarang = true;

  terapkan();
}

/** Mengubah tema warna. Disimpan sebagai pilihan pribadi. */
export function aturTema(nama) {
  if (!DAFTAR_TEMA.includes(nama)) return;
  temaSekarang = nama;
  simpanPenyimpanan(KUNCI_TEMA, nama);
  terapkan();
}

/** Mengubah mode gelap terang. */
export function aturGelap(aktif) {
  gelapSekarang = Boolean(aktif);
  simpanPenyimpanan(KUNCI_GELAP, gelapSekarang ? '1' : '0');
  terapkan();
}

/** Mengembalikan status saat ini untuk dropdown. */
export function statusTema() {
  return { tema: temaSekarang, gelap: gelapSekarang, daftar: DAFTAR_TEMA.slice() };
}
