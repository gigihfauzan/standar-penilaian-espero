import { panggilApi } from '../api.js';
import { el, ikon, segarkanIkon } from '../ui.js';
import { KARTU, bolehSyarat } from '../menu.js';

function kartuStat(angka, label, keterangan, peringatan) {
  return el('div', { class: 'kartu-stat' + (peringatan ? ' peringatan' : '') },
    el('div', { class: 'angka' }, String(angka)), el('div', { class: 'label' }, label),
    keterangan ? el('div', { class: 'petunjuk' }, keterangan) : null);
}

// Ringkasan admin: dimuat terpisah agar kartu menu langsung tampil
async function muatRingkasan(wadah) {
  wadah.replaceChildren(el('h2', {}, 'Ringkasan data master'), el('p', { class: 'petunjuk', role: 'status' }, 'Memuat ringkasan…'));
  try {
    const d = await panggilApi('dasbor_admin');
    const s = d.slot_per_tingkat;
    wadah.replaceChildren(
      el('h2', {}, 'Ringkasan data master' + (d.ta_aktif ? ' · ' + d.ta_aktif.nama : '')),
      d.ta_aktif ? null : el('div', { class: 'peringatan-kotak' }, 'Belum ada tahun ajaran aktif. ',
        el('a', { href: '#/tahun-ajaran' }, 'Tambahkan tahun ajaran')),
      el('div', { class: 'grid-kartu' },
        kartuStat(d.pengguna_aktif, 'Pengguna aktif'),
        kartuStat(d.kelas, 'Kelas'),
        kartuStat(s['7'] + ' · ' + s['8'] + ' · ' + s['9'], 'Slot mapel aktif', 'Tingkat 7 · 8 · 9'),
        kartuStat(d.belum_lengkap, 'Penugasan belum lengkap',
          d.total_kombinasi ? 'dari ' + d.total_kombinasi + ' kombinasi mapel × kelas' : 'Belum ada kelas atau mapel', d.belum_lengkap > 0)),
      el('div', { class: 'pintasan' },
        el('a', { class: 'tombol', href: '#/akun' }, ikon('user'), 'Kelola akun'),
        el('a', { class: 'tombol-sekunder', href: '#/kelas' }, ikon('school'), 'Kelas'),
        el('a', { class: 'tombol-sekunder', href: '#/mapel' }, ikon('book-marked'), 'Mapel'),
        el('a', { class: 'tombol-sekunder', href: '#/penugasan' }, ikon('user-check'), 'Penugasan')));
  } catch (e) {
    wadah.replaceChildren(el('h2', {}, 'Ringkasan data master'), el('p', { class: 'petunjuk' }, 'Ringkasan tidak dapat dimuat: ' + e.message));
  }
  segarkanIkon();
}

export function renderBeranda(wadah, pengguna, pengaturan) {
  const kartu = KARTU.filter((k) => bolehSyarat(pengguna, k.syarat));
  const ringkasan = el('div');
  wadah.replaceChildren(
    el('h1', {}, 'Selamat datang, ' + pengguna.nama_lengkap),
    el('p', { class: 'petunjuk' }, pengaturan.nama_sekolah || ''),
    ringkasan,
    kartu.length
      ? el('div', { class: 'grid-kartu' }, kartu.map((k) =>
          el('a', { class: 'kartu-menu', href: '#' + k.path },
            el('h2', {}, ikon(k.ikon), k.judul),
            el('p', {}, k.teks),
            k.tersedia ? null : el('span', { class: 'lencana' }, 'Tersedia pada tahap berikutnya'))))
      : el('p', {}, 'Belum ada menu untuk akun Anda. Hubungi administrator.'));
  if (pengguna.peran_efektif.includes('admin')) muatRingkasan(ringkasan);
  segarkanIkon();
}