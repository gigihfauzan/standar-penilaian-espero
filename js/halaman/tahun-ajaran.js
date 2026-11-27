import { panggilApi } from '../api.js';
import { el, ikon, segarkanIkon, medan, tampilMemuat, tampilGalat, toast } from '../ui.js';
import { dialogForm, konfirmasi } from '../dialog.js';
import { adalahAdmin, muatTA, jalankan } from '../master-bersama.js';

export async function renderTahunAjaran(wadah, pengguna) {
  const admin = adalahAdmin(pengguna);

  async function gambar() {
    tampilMemuat(wadah);
    let daftar;
    try { daftar = await muatTA(); } catch (e) { tampilGalat(wadah, e.message, gambar); return; }

    const baris = daftar.map((t) => el('tr', {},
      el('td', {}, t.nama),
      el('td', {}, t.aktif === 'ya' ? el('span', { class: 'lencana ok' }, 'Aktif') : '-'),
      admin ? el('td', { class: 'aksi' },
        el('button', { type: 'button', class: 'tombol-sekunder kecil', onclick: () => dialogNama(t) }, 'Ubah nama'),
        t.aktif === 'ya' ? null : el('button', { type: 'button', class: 'tombol kecil', onclick: (ev) => aktifkan(ev.currentTarget, t) }, 'Jadikan aktif')) : null));

    wadah.replaceChildren(
      el('h1', {}, 'Tahun Ajaran'),
      admin ? null : el('p', { class: 'petunjuk' }, 'Anda hanya dapat melihat data ini.'),
      el('p', {}, 'Semua kelas, mapel, dan penugasan terikat pada tahun ajaran. Hanya satu tahun ajaran yang aktif pada satu waktu.'),
      admin ? el('p', {}, el('button', { type: 'button', class: 'tombol', onclick: () => dialogNama(null) }, ikon('plus'), 'Tambah tahun ajaran')) : null,
      daftar.length
        ? el('div', { class: 'tabel-bungkus' }, el('table', { class: 'tabel' },
            el('thead', {}, el('tr', {}, el('th', {}, 'Tahun ajaran'), el('th', {}, 'Status'), admin ? el('th', {}, 'Aksi') : null)),
            el('tbody', {}, baris)))
        : el('p', { class: 'petunjuk' }, 'Belum ada tahun ajaran.'));
    segarkanIkon();
  }

  async function aktifkan(tombol, t) {
    if (!(await konfirmasi('Ganti tahun ajaran aktif?', 'Tahun ajaran aktif menjadi ' + t.nama + '. Kelas perwalian pengguna mengikuti tahun ajaran aktif.', 'Ya, jadikan aktif'))) return;
    const d = await jalankan(tombol, () => panggilApi('ta_aktifkan', { id_ta: t.id_ta }));
    if (d) { toast(d.pesan, 'sukses'); gambar(); }
  }

  function dialogNama(t) {
    const nama = el('input', { type: 'text', id: 'ta-nama', maxlength: 9, placeholder: '2026/2027', value: t ? t.nama : '', required: true });
    dialogForm({
      judul: t ? 'Ubah nama tahun ajaran' : 'Tambah tahun ajaran', lebar: '420px',
      isi: medan('Tahun ajaran', nama, 'Format: 2026/2027'),
      saatSimpan: async (dlg) => {
        await panggilApi('ta_simpan', { id_ta: t ? t.id_ta : '', nama: nama.value });
        dlg.close(); toast('Tahun ajaran disimpan.', 'sukses'); gambar();
      }
    });
    nama.focus();
  }

  gambar();
}