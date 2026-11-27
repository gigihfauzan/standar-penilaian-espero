import { panggilApi } from '../api.js';
import { el, ikon, segarkanIkon, medan, tombolMemuat, toast, tampilMemuat, tampilGalat } from '../ui.js';
import { DAFTAR_TEMA } from '../tema.js';

const BULAN = ['Januari', 'Februari', 'Maret', 'April', 'Mei', 'Juni', 'Juli', 'Agustus', 'September', 'Oktober', 'November', 'Desember'];
const BATAS_LOGO = 45000; // karakter data URI (server menerima sampai 49.000)

const BIDANG = [
  { k: 'nama_aplikasi', label: 'Nama aplikasi', maks: 40, petunjuk: 'Tampil di halaman login dan menu.' },
  { k: 'nama_sekolah', label: 'Nama sekolah', maks: 100 },
  { k: 'nama_dinas', label: 'Nama dinas / yayasan (untuk kop)', maks: 100 },
  { k: 'alamat', label: 'Alamat', maks: 200 },
  { k: 'kontak', label: 'Kontak (telepon, surel, situs)', maks: 150 },
  { k: 'nama_kepsek', label: 'Nama kepala sekolah', maks: 100 },
  { k: 'nip_kepsek', label: 'NIP kepala sekolah', maks: 30 },
  { k: 'tempat_ttd', label: 'Tempat penandatanganan', maks: 60, petunjuk: 'Contoh: nama kota atau kecamatan.' }
];

function contohTanggal(format) {
  const d = new Date();
  if (format === 'pendek') return String(d.getDate()).padStart(2, '0') + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + d.getFullYear();
  return d.getDate() + ' ' + BULAN[d.getMonth()] + ' ' + d.getFullYear();
}

// Mengecilkan logo di browser, lalu mengubahnya menjadi data URI yang muat di satu sel Sheet
async function kecilkanLogo(file) {
  if (!/^image\/(png|jpeg|webp)$/.test(file.type)) throw new Error('Gunakan gambar PNG, JPEG, atau WebP.');
  const gambar = await createImageBitmap(file);
  const percobaan = [['image/png', 200], ['image/png', 150], ['image/png', 110], ['image/jpeg', 160], ['image/jpeg', 110], ['image/jpeg', 80]];
  for (const [jenis, maks] of percobaan) {
    const skala = Math.min(1, maks / Math.max(gambar.width, gambar.height));
    const c = document.createElement('canvas');
    c.width = Math.max(1, Math.round(gambar.width * skala));
    c.height = Math.max(1, Math.round(gambar.height * skala));
    const g = c.getContext('2d');
    if (jenis === 'image/jpeg') { g.fillStyle = '#fff'; g.fillRect(0, 0, c.width, c.height); }
    g.drawImage(gambar, 0, 0, c.width, c.height);
    const uri = c.toDataURL(jenis, 0.85);
    if (uri.length <= BATAS_LOGO) return uri;
  }
  throw new Error('Gambar terlalu rumit untuk dikecilkan. Gunakan logo yang lebih sederhana.');
}

function buatPratinjau() {
  const logo = el('img', { class: 'kop-logo', alt: 'Logo sekolah' });
  const dinas = el('div', { class: 'kop-dinas' });
  const sekolah = el('div', { class: 'kop-sekolah' });
  const alamat = el('div', { class: 'kop-alamat' });
  const kontak = el('div', { class: 'kop-alamat' });
  const ttd = el('div', { class: 'ttd-pratinjau' });
  const akar = el('div', { class: 'kop-bungkus', role: 'group', 'aria-label': 'Pratinjau kop dokumen' },
    el('div', { class: 'kop' }, logo, el('div', { class: 'kop-teks' }, dinas, sekolah, alamat, kontak)), ttd);
  function perbarui(n) {
    if (n.logo) { logo.src = n.logo; logo.hidden = false; } else { logo.hidden = true; logo.removeAttribute('src'); }
    dinas.textContent = (n.nama_dinas || 'Nama Dinas / Yayasan').toUpperCase();
    sekolah.textContent = (n.nama_sekolah || 'Nama Sekolah').toUpperCase();
    alamat.textContent = n.alamat || 'Alamat sekolah';
    kontak.textContent = n.kontak || 'Kontak sekolah';
    ttd.replaceChildren(
      el('div', {}, (n.tempat_ttd || 'Tempat') + ', ' + contohTanggal(n.format_tanggal)),
      el('div', {}, 'Kepala Sekolah'),
      el('div', { class: 'ttd-nama' }, n.nama_kepsek || 'Nama Kepala Sekolah'),
      el('div', {}, 'NIP. ' + (n.nip_kepsek || '...')));
  }
  return { akar, perbarui };
}

export async function renderPengaturan(wadah, { setelahSimpan }) {
  tampilMemuat(wadah, 'Memuat pengaturan…');
  let awal;
  try { awal = await panggilApi('pengaturan_ambil'); }
  catch (e) { tampilGalat(wadah, e.message, () => renderPengaturan(wadah, { setelahSimpan })); return; }

  const nilai = { ...awal };
  const pratinjau = buatPratinjau();
  const galat = el('div', { class: 'pesan-galat', role: 'alert' });

  // Isian teks
  const kolom = BIDANG.map((b) => medan(b.label, el('input', {
    type: 'text', id: 'p-' + b.k, maxlength: b.maks, value: nilai[b.k] || '',
    oninput: (ev) => { nilai[b.k] = ev.target.value; pratinjau.perbarui(nilai); }
  }), b.petunjuk));

  // Format tanggal, KKTP, tema bawaan
  const contoh = el('div', { class: 'petunjuk' });
  const fmt = el('select', { id: 'p-format_tanggal', onchange: (ev) => { nilai.format_tanggal = ev.target.value; ubahContoh(); pratinjau.perbarui(nilai); } },
    el('option', { value: 'panjang' }, 'Panjang (27 November 2026)'), el('option', { value: 'pendek' }, 'Pendek (27-11-2026)'));
  fmt.value = nilai.format_tanggal || 'panjang';
  const ubahContoh = () => { contoh.textContent = 'Contoh: ' + contohTanggal(nilai.format_tanggal); };
  ubahContoh();
  const kktp = el('input', { type: 'number', id: 'p-kktp_sekolah', min: 0, max: 100, step: 1, value: nilai.kktp_sekolah || '75',
    oninput: (ev) => { nilai.kktp_sekolah = ev.target.value; } });
  const tema = el('select', { id: 'p-tema_bawaan', onchange: (ev) => { nilai.tema_bawaan = ev.target.value; } },
    DAFTAR_TEMA.map((t) => el('option', { value: t.id }, t.nama)));
  tema.value = nilai.tema_bawaan || 'light-blue';

  // Logo
  const berkas = el('input', { type: 'file', id: 'p-logo', accept: 'image/png,image/jpeg,image/webp',
    onchange: async (ev) => {
      const f = ev.target.files[0];
      if (!f) return;
      galat.textContent = '';
      try { nilai.logo = await kecilkanLogo(f); pratinjau.perbarui(nilai); }
      catch (e) { galat.textContent = e.message; }
      ev.target.value = '';
    } });
  const hapusLogo = el('button', { type: 'button', class: 'tombol-sekunder', onclick: () => { nilai.logo = ''; pratinjau.perbarui(nilai); } }, 'Hapus logo');

  const simpan = el('button', { type: 'submit', class: 'tombol' }, ikon('check-circle'), 'Simpan pengaturan');
  const form = el('form', { novalidate: true, onsubmit: async (ev) => {
    ev.preventDefault();
    galat.textContent = '';
    if (!String(nilai.nama_aplikasi || '').trim()) { galat.textContent = 'Nama aplikasi wajib diisi.'; return; }
    if (!/^\d{1,3}$/.test(String(nilai.kktp_sekolah)) || Number(nilai.kktp_sekolah) > 100) { galat.textContent = 'KKTP harus bilangan bulat 0-100.'; return; }
    tombolMemuat(simpan, true);
    try {
      const payload = {};
      [...BIDANG.map((b) => b.k), 'format_tanggal', 'kktp_sekolah', 'tema_bawaan', 'logo'].forEach((k) => { payload[k] = nilai[k] ?? ''; });
      const hasil = await panggilApi('pengaturan_simpan', { pengaturan: payload });
      toast('Pengaturan tersimpan.', 'sukses');
      setelahSimpan(hasil);
    } catch (e) { galat.textContent = e.message; }
    finally { tombolMemuat(simpan, false); }
  } },
    galat,
    el('div', { class: 'grid-2' }, kolom),
    el('div', { class: 'grid-2' },
      el('div', {}, medan('Format tanggal dokumen (bawaan)', fmt), contoh),
      medan('KKTP sekolah bawaan', kktp, 'Bilangan bulat 0-100.')),
    medan('Tema bawaan sekolah', tema, 'Pengguna tetap bisa memilih tema sendiri dari bilah atas.'),
    medan('Logo sekolah', el('div', { class: 'logo-aksi' }, berkas, hapusLogo),
      'Dikecilkan otomatis di browser. Hasil akhir harus muat dalam satu sel Sheet.'),
    simpan);

  wadah.replaceChildren(
    el('h1', {}, 'Pengaturan Sekolah'),
    el('h2', {}, 'Pratinjau kop dokumen'), pratinjau.akar,
    el('div', { class: 'kartu' }, form));
  pratinjau.perbarui(nilai);
  segarkanIkon();
}