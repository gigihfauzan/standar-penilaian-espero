// Titik masuk aplikasi: memuat pengaturan publik, memulihkan sesi, lalu menampilkan login atau kerangka aplikasi.
import { aturPenangSesiHabis, panggilApi } from './api.js';
import { pulihkanSesi, keluar, penggunaSaatIni } from './auth.js';
import { mulaiRouter } from './router.js';
import { el, ikon, segarkanIkon, toast, tampilMemuat, tampilGalat, tampilKosong } from './ui.js';
import { DAFTAR_TEMA, setBawaanSekolah, pilihanPribadi, setPilihanPribadi } from './tema.js';
import { MENU, menuUntuk, bolehSyarat } from './menu.js';
import { renderLogin } from './halaman/login.js';
import { renderGantiPassword } from './halaman/ganti-password.js';
import { renderBeranda } from './halaman/beranda.js';
import { renderPengaturan } from './halaman/pengaturan.js';
import { renderTersedia } from './halaman/tersedia.js';
import { renderTahunAjaran } from './halaman/tahun-ajaran.js';
import { renderAkun } from './halaman/akun.js';
import { renderKelas } from './halaman/kelas.js';
import { renderMapel } from './halaman/mapel.js';
import { renderPenugasan } from './halaman/penugasan.js';
import { renderSiswa } from './halaman/siswa.js';
import { renderNaikKelas } from './halaman/naik-kelas.js';
import { renderKegiatan } from './halaman/kegiatan.js';
import { renderPesertaKegiatan } from './halaman/peserta-kegiatan.js';
import { renderPanelSp } from './halaman/panel-sp.js';

const akar = document.getElementById('aplikasi');
let pengaturan = {};          // pengaturan publik (nama, logo, tema bawaan)
let hentikanRouter = null;
let perbaruiMerek = () => {};

// Halaman yang sudah tersedia (selain beranda, ganti password, dan pengaturan yang ditangani khusus)
const HALAMAN = {
  '/tahun-ajaran': renderTahunAjaran,
  '/akun': renderAkun,
  '/kelas': renderKelas,
  '/mapel': renderMapel,
  '/penugasan': renderPenugasan,
  '/siswa': renderSiswa,
  '/naik-kelas': renderNaikKelas,
  '/kegiatan': renderKegiatan,
  '/peserta-kegiatan': renderPesertaKegiatan,
  '/panel-sp': renderPanelSp
};

function terapkanPengaturan(p) {
  pengaturan = { ...pengaturan, ...p };
  setBawaanSekolah(pengaturan.tema_bawaan);
  document.title = pengaturan.nama_aplikasi || 'E-Nilai';
}

// ---------- Login ----------
function tampilLogin() {
  if (hentikanRouter) { hentikanRouter(); hentikanRouter = null; }
  history.replaceState(null, '', location.pathname + location.search);
  renderLogin(akar, { pengaturan, setelahLogin: tampilAplikasi });
}

async function keluarDanLogin() {
  await keluar();
  tampilLogin();
}

// ---------- Aplikasi ----------
function tampilAplikasi(pengguna) {
  if (pengguna.wajib_ganti) {   // login pertama: wajib ganti password dulu
    const kartu = el('div', { class: 'kartu kartu-login' });
    akar.replaceChildren(el('main', { class: 'halaman-login', id: 'isi' }, kartu));
    renderGantiPassword(kartu, { wajib: true, selesai: () => tampilAplikasi(penggunaSaatIni()), keluarFn: keluarDanLogin });
    return;
  }
  bangunShell(pengguna);
}

function bangunShell(pengguna) {
  const semuaRute = {};
  MENU.forEach((k) => k.butir.forEach((b) => { semuaRute[b.path] = { ...b, syarat: k.syarat }; }));

  // Sidebar
  const merek = el('div', { class: 'merek' });
  perbaruiMerek = () => merek.replaceChildren(
    pengaturan.logo ? el('img', { class: 'merek-logo', src: pengaturan.logo, alt: '' }) : null,
    el('span', {}, pengaturan.nama_aplikasi || 'E-Nilai'));
  perbaruiMerek();

  const tautan = [];
  const nav = el('nav', { class: 'nav', 'aria-label': 'Menu utama' }, menuUntuk(pengguna).map((k) => [
    k.kelompok === 'Umum' ? null : el('div', { class: 'nav-judul' }, k.kelompok),
    k.butir.map((b) => { const a = el('a', { class: 'nav-link', href: '#' + b.path, 'data-path': b.path }, ikon(b.ikon), b.label); tautan.push(a); return a; })
  ]));
  const tautGanti = el('a', { class: 'nav-link', href: '#/ganti-password', 'data-path': '/ganti-password' }, ikon('lock'), 'Ganti Password');
  tautan.push(tautGanti);
  const sidebar = el('aside', { class: 'sidebar', id: 'sidebar' }, merek, nav, el('div', { class: 'nav-kaki' }, tautGanti));

  // Bilah atas
  const overlay = el('div', { class: 'overlay', onclick: () => tutupDrawer() });
  const hamburger = el('button', { class: 'tombol-sekunder hamburger', type: 'button', 'aria-label': 'Buka menu',
    'aria-controls': 'sidebar', 'aria-expanded': 'false', onclick: () => bukaDrawer() }, ikon('menu'));
  const pilihTema = el('select', { id: 'pilih-tema', onchange: (ev) => setPilihanPribadi(ev.target.value) },
    el('option', { value: '' }, 'Tema: bawaan sekolah'), DAFTAR_TEMA.map((t) => el('option', { value: t.id }, 'Tema: ' + t.nama)));
  pilihTema.value = pilihanPribadi();
  const topbar = el('header', { class: 'topbar' }, hamburger, el('div', { class: 'ruang' }),
    el('label', { for: 'pilih-tema', class: 'sr-saja' }, 'Tema tampilan'), pilihTema,
    el('span', { class: 'nama-pengguna' }, pengguna.nama_lengkap),
    el('button', { class: 'tombol-sekunder', type: 'button', onclick: keluarDanLogin }, ikon('log-out'), 'Keluar'));

  const isi = el('main', { class: 'isi', id: 'isi', tabindex: '-1' });
  akar.replaceChildren(el('div', { class: 'shell' }, overlay, sidebar, el('div', { class: 'utama' }, topbar, isi)));

  function bukaDrawer() { sidebar.classList.add('terbuka'); overlay.classList.add('terbuka'); hamburger.setAttribute('aria-expanded', 'true'); }
  function tutupDrawer() { sidebar.classList.remove('terbuka'); overlay.classList.remove('terbuka'); hamburger.setAttribute('aria-expanded', 'false'); }
  document.onkeydown = (ev) => { if (ev.key === 'Escape') tutupDrawer(); };

  function tampilkanRute(path) {
    tautan.forEach((a) => (a.dataset.path === path ? a.setAttribute('aria-current', 'page') : a.removeAttribute('aria-current')));
    tutupDrawer();
    const wadah = el('div');          // wadah baru tiap navigasi: hasil lambat dari halaman lama tak menimpa halaman baru
    isi.replaceChildren(wadah);
    const butir = semuaRute[path];
    const judul = path === '/ganti-password' ? 'Ganti Password' : (butir ? butir.label : 'Halaman tidak ditemukan');
    document.title = judul + ' · ' + (pengaturan.nama_aplikasi || 'E-Nilai');

    if (path === '/beranda') renderBeranda(wadah, pengguna, pengaturan);
    else if (path === '/ganti-password') renderGantiPassword(wadah, { wajib: false });
    else if (!butir) tampilKosong(wadah, 'Halaman tidak ditemukan', 'Periksa alamat atau kembali ke Beranda.', 'search');
    else if (!bolehSyarat(pengguna, butir.syarat)) tampilKosong(wadah, 'Tidak ada akses', 'Akun Anda tidak memiliki hak untuk halaman ini.', 'lock');
    else if (path === '/pengaturan') {
      renderPengaturan(wadah, { setelahSimpan: (p) => { terapkanPengaturan(p); perbaruiMerek(); segarkanIkon(); } });
    } else if (HALAMAN[path]) HALAMAN[path](wadah, pengguna);
    else renderTersedia(wadah, butir);

    segarkanIkon();
    isi.focus({ preventScroll: true });
    window.scrollTo(0, 0);
  }

  hentikanRouter = mulaiRouter(tampilkanRute);
}

// ---------- Mulai ----------
aturPenangSesiHabis((pesan) => { tampilLogin(); toast(pesan || 'Sesi berakhir. Silakan masuk lagi.', 'info'); });

async function mulai() {
  tampilMemuat(akar, 'Memuat aplikasi…');
  try {
    const [p, pengguna] = await Promise.all([panggilApi('pengaturan_publik', {}, { denganToken: false }), pulihkanSesi()]);
    terapkanPengaturan(p);
    if (pengguna) tampilAplikasi(pengguna); else tampilLogin();
  } catch (e) {
    tampilGalat(akar, e.message, mulai);
  }
}
mulai();
