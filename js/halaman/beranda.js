import { el, ikon, segarkanIkon } from '../ui.js';
import { KARTU, bolehSyarat } from '../menu.js';

export function renderBeranda(wadah, pengguna, pengaturan) {
  const kartu = KARTU.filter((k) => bolehSyarat(pengguna, k.syarat));
  wadah.replaceChildren(
    el('h1', {}, 'Selamat datang, ' + pengguna.nama_lengkap),
    el('p', { class: 'petunjuk' }, pengaturan.nama_sekolah || ''),
    kartu.length
      ? el('div', { class: 'grid-kartu' }, kartu.map((k) =>
          el('a', { class: 'kartu-menu', href: '#' + k.path },
            el('h2', {}, ikon(k.ikon), k.judul),
            el('p', {}, k.teks),
            k.tersedia ? null : el('span', { class: 'lencana' }, 'Tersedia pada tahap berikutnya'))))
      : el('p', {}, 'Belum ada menu untuk akun Anda. Hubungi administrator.'));
  segarkanIkon();
}