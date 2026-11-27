import { el, ikon, segarkanIkon, medan, tombolMemuat } from '../ui.js';
import { masuk } from '../auth.js';

export function renderLogin(akar, { pengaturan, setelahLogin }) {
  const galat = el('div', { class: 'pesan-galat', role: 'alert' });
  const user = el('input', { type: 'text', id: 'f-user', autocomplete: 'username', autocapitalize: 'none', spellcheck: 'false', required: true });
  const sandi = el('input', { type: 'password', id: 'f-sandi', autocomplete: 'current-password', required: true });
  const mata = el('button', { type: 'button', class: 'tombol-sekunder', 'aria-label': 'Tampilkan password',
    onclick: () => {
      const tampil = sandi.type === 'password';
      sandi.type = tampil ? 'text' : 'password';
      mata.setAttribute('aria-label', tampil ? 'Sembunyikan password' : 'Tampilkan password');
    } }, ikon('eye'));
  const kirim = el('button', { type: 'submit', class: 'tombol', style: 'width:100%' }, 'Masuk');

  const form = el('form', { novalidate: true, onsubmit: async (ev) => {
    ev.preventDefault();
    galat.textContent = '';
    if (!user.value.trim() || !sandi.value) { galat.textContent = 'Username dan password wajib diisi.'; return; }
    tombolMemuat(kirim, true);
    try {
      const pengguna = await masuk(user.value.trim(), sandi.value);
      sandi.value = '';
      setelahLogin(pengguna);
    } catch (e) {
      galat.textContent = e.message;
      sandi.value = '';
      sandi.focus();
    } finally { tombolMemuat(kirim, false); }
  } },
    galat,
    medan('Username', user),
    medan('Password', el('div', { class: 'baris-sandi' }, sandi, mata).firstChild ? sandi : sandi),
    kirim);

  // kolom password + tombol mata disusun manual agar label tetap terhubung ke input
  const kolomSandi = el('div', { class: 'medan' },
    el('label', { for: 'f-sandi' }, 'Password'), el('div', { class: 'baris-sandi' }, sandi, mata));
  form.replaceChild(kolomSandi, form.children[2]);

  akar.replaceChildren(el('main', { class: 'halaman-login', id: 'isi' },
    el('div', { class: 'kartu kartu-login' },
      el('div', { class: 'kepala-login' },
        pengaturan.logo ? el('img', { src: pengaturan.logo, alt: 'Logo sekolah' }) : null,
        el('h1', {}, pengaturan.nama_aplikasi || 'E-Nilai'),
        pengaturan.nama_sekolah ? el('p', {}, pengaturan.nama_sekolah) : null),
      form)));
  segarkanIkon();
  user.focus();
}