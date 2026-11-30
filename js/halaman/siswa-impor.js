// Impor siswa dari Excel/CSV: (1) pemetaan kolom otomatis + koreksi, (2) pratinjau dengan baris bermasalah
// yang dapat diperbaiki atau dilewati, (3) simpan semua-atau-tidak-sama-sekali untuk baris yang dipilih.
import { panggilApi } from '../api.js';
import { el, segarkanIkon, medan, toast } from '../ui.js';
import { bukaDialog } from '../dialog.js';
import { bacaBerkas, normalKolom } from '../excel.js';
import { jalankan } from '../master-bersama.js';

const BIDANG = [
  { k: 'nisn', label: 'NISN', alias: ['nisn'] },
  { k: 'nis', label: 'NIS', alias: ['nis', 'nomorinduk', 'nomorindukssiswa'] },
  { k: 'nama', label: 'Nama', alias: ['nama', 'namasiswa', 'namalengkap'] },
  { k: 'jk', label: 'Jenis kelamin', alias: ['jeniskelamin', 'jk', 'lp', 'kelamin'] },
  { k: 'lahir', label: 'Tanggal lahir', alias: ['tanggallahir', 'tgllahir', 'lahir'] },
  { k: 'kelas', label: 'Kelas / rombel', alias: ['kelas', 'rombel', 'kelasrombel'] },
  { k: 'varian', label: 'Varian Seni/Prakarya', alias: ['varian', 'varianseniprakarya', 'seniprakarya', 'pilihanseniprakarya', 'mapelpilihan'] }
];
const KUNCI_BARIS = ['no', 'nisn', 'nis', 'nama', 'jk', 'lahir', 'kelas', 'varian'];
const bersihBaris = (s) => Object.fromEntries(KUNCI_BARIS.map((k) => [k, s[k]]));

export async function mulaiImporSiswa({ file, idTa, saatSelesai }) {
  let rows;
  try { rows = await bacaBerkas(file, { mentah: true }); }
  catch (e) { toast(e.message, 'galat'); return; }
  if (rows.length < 2) { toast('Berkas tidak berisi baris data.', 'galat'); return; }
  dialogPemetaan(rows, idTa, saatSelesai);
}

// ---------- Langkah 1: pemetaan kolom ----------
function dialogPemetaan(rows, idTa, saatSelesai) {
  const judul = rows[0].map((x) => String(x ?? ''));
  const huruf = (i) => { let s = '', n = i; do { s = String.fromCharCode(65 + (n % 26)) + s; n = Math.floor(n / 26) - 1; } while (n >= 0); return s; };
  const pilih = {};
  BIDANG.forEach((b) => {
    const s = el('select', { id: 'pt-' + b.k }, el('option', { value: '-1' }, '(tidak ada)'),
      judul.map((j, i) => el('option', { value: String(i) }, 'Kolom ' + huruf(i) + ': ' + (j || '(kosong)'))));
    s.value = String(judul.findIndex((j) => b.alias.map(normalKolom).includes(normalKolom(j))));
    pilih[b.k] = s;
  });
  const perbarui = el('input', { type: 'checkbox', checked: true });
  const tingkat = el('select', { id: 'pt-tingkat' }, el('option', { value: '' }, '(tidak ada: tulis kelas lengkap, mis. 7A)'),
    ['7', '8', '9'].map((t) => el('option', { value: t }, 'Kelas ' + t)));
  const galat = el('div', { class: 'pesan-galat', role: 'alert' });
  const lanjut = el('button', { type: 'button', class: 'tombol', onclick: (ev) => jalankan(ev.currentTarget, async () => {
    galat.textContent = '';
    const idx = Object.fromEntries(BIDANG.map((b) => [b.k, Number(pilih[b.k].value)]));
    if (idx.nama < 0) { galat.textContent = 'Kolom Nama wajib dipetakan.'; return; }
    if (idx.nisn < 0 && idx.nis < 0) { galat.textContent = 'Petakan kolom NISN atau NIS (minimal salah satu).'; return; }
    const baris = [];
    rows.slice(1).forEach((r, i) => {
      const o = { no: i + 2 };
      BIDANG.forEach((b) => { o[b.k] = idx[b.k] >= 0 ? String(r[idx[b.k]] ?? '').trim() : ''; });
      if (BIDANG.some((b) => o[b.k] !== '')) baris.push(o);
    });
    if (!baris.length) { galat.textContent = 'Tidak ada baris data.'; return; }
    if (baris.length > 800) { galat.textContent = 'Maksimal 800 baris per impor.'; return; }
    const opsi = { perbarui: perbarui.checked, tingkat: tingkat.value };
    const hasil = await panggilApi('siswa_impor', { id_ta: idTa, baris, perbarui: opsi.perbarui, tingkat: opsi.tingkat, simulasi: true });
    dlg.close();
    dialogPratinjau({ idTa, baris, opsi, hasilAwal: hasil, saatSelesai });
  }) }, 'Lanjut ke pratinjau');

  const dlg = bukaDialog({ judul: 'Impor siswa: pemetaan kolom', lebar: '720px', isi: el('div', {},
    el('p', { class: 'petunjuk' }, 'Kolom dikenali otomatis dari judulnya. Koreksi bila ada yang keliru. Berkas: ' + rows.length + ' baris termasuk judul.'),
    galat,
    el('div', { class: 'grid-2' }, BIDANG.map((b) => medan(b.label + (b.k === 'nama' ? ' (wajib)' : ''), pilih[b.k]))),
    medan('Tingkat untuk kelas yang hanya berupa huruf', tingkat, 'Contoh: kolom Kelas berisi "A", "B"; pilih Kelas 7 agar dibaca 7A, 7B.'),
    el('label', { class: 'cek' }, perbarui, 'Perbarui siswa yang sudah ada (dicocokkan lewat NISN, lalu NIS). Sel kosong tidak menimpa data lama.'),
    el('div', { class: 'dialog-kaki' }, lanjut)) });
}

// ---------- Langkah 2: pratinjau, perbaikan, simpan ----------
function dialogPratinjau({ idTa, baris, opsi, hasilAwal, saatSelesai }) {
  const state = baris.map((b, i) => ({ ...b, lewati: false, hasil: hasilAwal.baris[i] }));
  let kotor = false;                                   // ada suntingan yang belum diperiksa ulang
  let hanyaMasalah = hasilAwal.jumlah_galat > 0;
  const ringkas = el('div', { role: 'status' });
  const badan = el('tbody');
  const simpan = el('button', { type: 'button', class: 'tombol', onclick: (ev) => jalankan(ev.currentTarget, async () => {
    const kirim = state.filter((s) => !s.lewati).map(bersihBaris);
    const r = await panggilApi('siswa_impor', { id_ta: idTa, baris: kirim, perbarui: opsi.perbarui, tingkat: opsi.tingkat, simulasi: false });
    dlg.close();
    toast(r.baru + ' siswa baru, ' + r.diperbarui + ' diperbarui, ' + r.ditempatkan + ' ditempatkan' + (r.tanpa_kelas ? ', ' + r.tanpa_kelas + ' belum punya kelas.' : '.'), r.tanpa_kelas ? 'info' : 'sukses');
    saatSelesai();
  }) }, 'Simpan');
  const periksa = el('button', { type: 'button', class: 'tombol-sekunder', onclick: (ev) => jalankan(ev.currentTarget, async () => {
    const d = await panggilApi('siswa_impor', { id_ta: idTa, baris: state.map(bersihBaris), perbarui: opsi.perbarui, tingkat: opsi.tingkat, simulasi: true });
    d.baris.forEach((h, i) => { state[i].hasil = h; });
    kotor = false;
    gambar();
  }) }, 'Periksa ulang');
  const saringCek = el('input', { type: 'checkbox', checked: hanyaMasalah, onchange: (e) => { hanyaMasalah = e.target.checked; gambar(); } });

  function perbaruiRingkas() {
    const aktif = state.filter((s) => !s.lewati);
    const galat = aktif.filter((s) => s.hasil.galat.length).length;
    const hitung = (a) => aktif.filter((s) => s.hasil.aksi === a).length;
    const tanpaKelas = aktif.filter((s) => s.hasil.aksi === 'baru' && !s.hasil.id_kelas).length;
    ringkas.replaceChildren(
      galat || kotor
        ? el('div', { class: 'peringatan-kotak', role: 'alert' }, kotor ? 'Ada suntingan yang belum diperiksa. Klik "Periksa ulang".' : galat + ' baris bermasalah. Perbaiki lalu "Periksa ulang", atau centang "Lewati". Tidak ada yang disimpan sebelum semua baris terpilih valid.')
        : el('div', { class: 'catatan' }, 'Semua baris terpilih valid. Siap disimpan.'),
      el('div', { class: 'ringkas-siswa' },
        el('span', {}, 'Baru: ' + hitung('baru')), el('span', {}, 'Diperbarui: ' + hitung('perbarui')),
        el('span', {}, 'Tanpa perubahan: ' + hitung('tanpa_perubahan')), el('span', {}, 'Dilewati: ' + (state.length - aktif.length)),
        tanpaKelas ? el('strong', {}, 'Tanpa kelas (belum ditempatkan): ' + tanpaKelas) : null));
    simpan.disabled = kotor || galat > 0 || aktif.length === 0;
    simpan.textContent = 'Simpan ' + aktif.length + ' baris';
  }

  function sel(s, k, jenis) {                           // sel yang dapat disunting untuk baris bermasalah
    const i = el('input', { type: 'text', 'aria-label': k + ' baris ' + s.no, value: s[k], oninput: (e) => { s[k] = e.target.value; kotor = true; perbaruiRingkas(); } });
    return el('td', { class: 'edit-sel' }, i);
  }

  function gambar() {
    const tampil = state.filter((s) => !hanyaMasalah || s.hasil.galat.length);
    badan.replaceChildren(...(tampil.length ? tampil.map((s) => {
      const h = s.hasil, salah = h.galat.length > 0;
      const tr = el('tr', { class: (salah ? 'baris-galat ' : '') + (s.lewati ? 'baris-lewati' : '') },
        el('td', {}, el('input', { type: 'checkbox', 'aria-label': 'Lewati baris ' + s.no, checked: s.lewati, onchange: (e) => { s.lewati = e.target.checked; tr.classList.toggle('baris-lewati', s.lewati); perbaruiRingkas(); } })),
        el('td', {}, String(s.no)),
        ...(salah ? ['nisn', 'nis', 'nama', 'jk', 'lahir', 'kelas', 'varian'].map((k) => sel(s, k)) : [
          el('td', {}, h.nisn || '-'), el('td', {}, h.nis || '-'), el('td', {}, h.nama), el('td', {}, h.jk || '-'),
          el('td', {}, h.lahir || '-'), el('td', {}, h.nama_kelas || '-'), el('td', {}, h.varian || '-')]),
        el('td', {},
          h.aksi ? el('span', { class: 'lencana ' + (h.aksi === 'baru' ? 'ok' : '') }, h.aksi === 'baru' ? 'Baru' : h.aksi === 'perbarui' ? 'Perbarui' : 'Tanpa perubahan') : null,
          h.galat.map((g) => el('div', { class: 'galat-sel' }, g)),
          h.peringatan.map((g) => el('span', { class: 'peringatan-sel' }, g))));
      return tr;
    }) : [el('tr', {}, el('td', { colspan: 10 }, 'Tidak ada baris yang perlu ditampilkan.'))]));
    perbaruiRingkas();
    segarkanIkon();
  }

  const dlg = bukaDialog({ judul: 'Impor siswa: pratinjau', lebar: '1100px', isi: el('div', {},
    ringkas,
    el('label', { class: 'cek', style: 'margin-bottom:.75rem' }, saringCek, 'Tampilkan hanya baris bermasalah'),
    el('div', { class: 'tabel-bungkus kotak-gulir' }, el('table', { class: 'tabel tabel-kecil' },
      el('thead', {}, el('tr', {}, ['Lewati', 'Baris', 'NISN', 'NIS', 'Nama', 'JK', 'Tgl lahir', 'Kelas', 'Varian', 'Hasil'].map((h) => el('th', {}, h)))), badan)),
    el('div', { class: 'dialog-kaki' }, el('button', { type: 'button', class: 'tombol-sekunder', onclick: () => dlg.close() }, 'Batal'), periksa, simpan)) });
  gambar();
}
