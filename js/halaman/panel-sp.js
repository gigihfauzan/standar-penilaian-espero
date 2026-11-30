// Panel Standar Penilaian: ringkasan kegiatan pada tahun ajaran aktif dan tautan cepat.
// Progres input nilai per mapel/kelas akan ditambahkan pada Tahap 3B.
import { panggilApi } from '../api.js';
import { el, ikon, segarkanIkon, tampilMemuat, tampilGalat } from '../ui.js';
import { lencanaStatus, teksTingkat, teksJadwal, pilihKegiatan } from '../kegiatan-bersama.js';

function kartuStat(angka, label, peringatan) {
  return el('div', { class: 'kartu-stat' + (peringatan ? ' peringatan' : '') }, el('div', { class: 'angka' }, String(angka)), el('div', { class: 'label' }, label));
}

export async function renderPanelSp(wadah) {
  tampilMemuat(wadah);
  let d;
  try { d = await panggilApi('panel_sp'); } catch (e) { tampilGalat(wadah, e.message, () => renderPanelSp(wadah)); return; }

  const pintasan = el('div', { class: 'pintasan' },
    el('a', { class: 'tombol', href: '#/kegiatan' }, ikon('clipboard-list'), 'Kegiatan penilaian'),
    el('a', { class: 'tombol-sekunder', href: '#/peserta-kegiatan' }, ikon('users'), 'Peserta kegiatan'),
    el('a', { class: 'tombol-sekunder', href: '#/siswa' }, ikon('graduation-cap'), 'Data siswa'),
    el('a', { class: 'tombol-sekunder', href: '#/penugasan' }, ikon('user-check'), 'Penugasan guru'));

  if (!d.ta_aktif) {
    wadah.replaceChildren(el('h1', {}, 'Panel Standar Penilaian'),
      el('div', { class: 'peringatan-kotak', role: 'alert' }, 'Belum ada tahun ajaran aktif. Minta administrator menetapkannya di menu Tahun Ajaran.'), pintasan);
    segarkanIkon();
    return;
  }
  const h = d.hitung;
  wadah.replaceChildren(
    el('h1', {}, 'Panel Standar Penilaian'),
    el('p', { class: 'petunjuk' }, 'Tahun ajaran aktif: ' + d.ta_aktif.nama),
    el('div', { class: 'grid-kartu' }, kartuStat(h.dibuka, 'Kegiatan dibuka'), kartuStat(h.draft, 'Draft'), kartuStat(h.dikunci, 'Dikunci'), kartuStat(h.diarsipkan, 'Diarsipkan')),
    pintasan,
    el('h2', {}, 'Kegiatan pada tahun ajaran ini'),
    d.kegiatan.length
      ? el('div', { class: 'tabel-bungkus' }, el('table', { class: 'tabel' },
          el('thead', {}, el('tr', {}, ['Kegiatan', 'Status', 'Peserta', 'Jadwal input', 'Jumlah peserta', 'Aksi'].map((x) => el('th', {}, x)))),
          el('tbody', {}, d.kegiatan.map((k) => el('tr', {},
            el('td', {}, k.nama, el('div', { class: 'petunjuk' }, k.jenis + ' · Semester ' + k.semester)),
            el('td', {}, lencanaStatus(k.status), k.terlambat ? el('div', { class: 'galat-sel' }, 'Jadwal lewat, masih dibuka') : null),
            el('td', {}, teksTingkat(k.tingkat)),
            el('td', {}, teksJadwal(k.tanggal_buka, k.tanggal_tutup)),
            el('td', {}, k.jumlah_peserta === null ? '-' : String(k.jumlah_peserta)),
            el('td', { class: 'aksi' }, el('button', { type: 'button', class: 'tombol-sekunder kecil', onclick: () => { pilihKegiatan(k.id_kegiatan); location.hash = '#/peserta-kegiatan'; } }, 'Peserta')))))))
      : el('p', { class: 'petunjuk' }, 'Belum ada kegiatan pada tahun ajaran aktif.'),
    el('div', { class: 'kartu' }, el('h2', {}, 'Progres input nilai'),
      el('p', { class: 'petunjuk' }, 'Tersedia pada tahap berikutnya (Tahap 3B): progres input per mapel dan kelas.')));
  segarkanIkon();
}
