// Dialog modal memakai elemen <dialog> bawaan browser: halaman di belakang dikunci, fokus terkurung,
// tombol Esc / gestur kembali menutup, dan fokus dikembalikan ke tombol pemicu secara otomatis.
import { el, ikon, segarkanIkon, tombolMemuat } from './ui.js';

let nomor = 0;

export function bukaDialog({ judul, isi, lebar = '560px' }) {
  const idJudul = 'dlg-judul-' + (++nomor);
  const dlg = el('dialog', { class: 'dialog', 'aria-labelledby': idJudul });
  dlg.style.width = 'min(' + lebar + ', 96vw)';
  dlg.append(
    el('div', { class: 'dialog-kepala' },
      el('h1', { id: idJudul }, judul),
      el('button', { type: 'button', class: 'tombol-sekunder kecil', 'aria-label': 'Tutup', onclick: () => dlg.close() }, ikon('x'))),
    el('div', { class: 'dialog-isi' }, isi));
  dlg.addEventListener('close', () => dlg.remove());
  document.body.append(dlg);
  dlg.showModal();
  segarkanIkon();
  return dlg;
}

// Dialog berformulir. saatSimpan(dlg) boleh melempar Error: pesannya tampil di dalam dialog.
// Bila berhasil, saatSimpan sendiri yang menutup dialog (dlg.close()).
export function dialogForm({ judul, isi, labelSimpan = 'Simpan', saatSimpan, lebar }) {
  const galat = el('div', { class: 'pesan-galat', role: 'alert' });
  const simpan = el('button', { type: 'submit', class: 'tombol' }, labelSimpan);
  const form = el('form', { novalidate: true, onsubmit: async (ev) => {
    ev.preventDefault();
    galat.textContent = '';
    tombolMemuat(simpan, true);
    try { await saatSimpan(dlg); } catch (e) { galat.textContent = e.message; } finally { tombolMemuat(simpan, false); }
  } },
    galat, isi,
    el('div', { class: 'dialog-kaki' },
      el('button', { type: 'button', class: 'tombol-sekunder', onclick: () => dlg.close() }, 'Batal'), simpan));
  const dlg = bukaDialog({ judul, isi: form, lebar });
  return dlg;
}

// Pertanyaan ya/tidak. Mengembalikan Promise<boolean>. Fokus awal pada tombol Batal (aksi yang aman).
export function konfirmasi(judul, pesan, labelYa = 'Ya, lanjutkan') {
  return new Promise((selesai) => {
    let hasil = false;
    const dlg = bukaDialog({ judul, lebar: '460px', isi: el('div', {},
      el('p', {}, pesan),
      el('div', { class: 'dialog-kaki' },
        el('button', { type: 'button', class: 'tombol-sekunder', autofocus: true, onclick: () => dlg.close() }, 'Batal'),
        el('button', { type: 'button', class: 'tombol', onclick: () => { hasil = true; dlg.close(); } }, labelYa))) });
    dlg.addEventListener('close', () => selesai(hasil));
  });
}
