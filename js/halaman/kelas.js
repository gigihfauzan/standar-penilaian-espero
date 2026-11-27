import { panggilApi } from '../api.js';
import { el, ikon, segarkanIkon, medan, tampilMemuat, tampilGalat, tampilKosong, toast } from '../ui.js';
import { dialogForm, konfirmasi } from '../dialog.js';
import { adalahAdmin, muatTA, tentukanTA, elemenPilihTA, jalankan } from '../master-bersama.js';

export async function renderKelas(wadah, pengguna) {
  const admin = adalahAdmin(pengguna);
  tampilMemuat(wadah);
  let daftarTA;
  try { daftarTA = await muatTA(); } catch (e) { tampilGalat(wadah, e.message, () => renderKelas(wadah, pengguna)); return; }
  if (!daftarTA.length) {
    tampilKosong(wadah, 'Belum ada tahun ajaran', admin ? 'Tambahkan tahun ajaran terlebih dahulu pada menu Tahun Ajaran.' : 'Hubungi administrator.', 'calendar');
    return;
  }
  let idTa = tentukanTA(daftarTA);
  const isi = el('div');
  wadah.replaceChildren(
    el('h1', {}, 'Kelas dan Wali Kelas'),
    admin ? null : el('p', { class: 'petunjuk' }, 'Anda hanya dapat melihat data ini.'),
    elemenPilihTA(daftarTA, idTa, (id) => { idTa = id; muat(); }), isi);
  await muat();

  async function muat() {
    tampilMemuat(isi);
    let kelas, guru = [];
    try {
      const [a, b] = await Promise.all([
        panggilApi('kelas_daftar', { id_ta: idTa }),
        admin ? panggilApi('pengguna_ringkas') : Promise.resolve({ daftar: [] })]);
      kelas = a.daftar;
      guru = b.daftar.filter((g) => g.status === 'aktif' && g.bisa_mengajar);
    } catch (e) { tampilGalat(isi, e.message, muat); return; }
    isi.replaceChildren(admin ? panelBuat() : null, tabelKelas(kelas, guru));
    segarkanIkon();
  }

  // Pembuat cepat rombel
  function panelBuat() {
    const tingkat = el('select', { id: 'kb-tingkat' }, ['7', '8', '9'].map((t) => el('option', { value: t }, 'Kelas ' + t)));
    const dari = el('input', { type: 'text', id: 'kb-dari', maxlength: 1, value: 'A', style: 'width:5rem' });
    const sampai = el('input', { type: 'text', id: 'kb-sampai', maxlength: 1, value: 'G', style: 'width:5rem' });
    const tombol = el('button', { type: 'button', class: 'tombol', onclick: async (ev) => {
      const d = await jalankan(ev.currentTarget, () => panggilApi('kelas_buat_cepat', { id_ta: idTa, tingkat: tingkat.value, dari: dari.value, sampai: sampai.value }));
      if (!d) return;
      toast('Dibuat: ' + (d.dibuat.join(', ') || '-') + (d.dilewati.length ? ' · sudah ada: ' + d.dilewati.join(', ') : ''), 'sukses');
      muat();
    } }, ikon('plus'), 'Buat rombel');
    return el('div', { class: 'kartu' }, el('h2', {}, 'Pembuat cepat rombel'),
      el('div', { class: 'bar-alat' },
        medan('Tingkat', tingkat), medan('Dari huruf', dari), medan('Sampai huruf', sampai), el('div', { style: 'margin-bottom:1rem' }, tombol)),
      el('div', { class: 'petunjuk' }, 'Contoh: Kelas 7, A sampai G membuat 7A, 7B, … 7G. Kelas yang sudah ada dilewati.'));
  }

  function tabelKelas(kelas, guru) {
    if (!kelas.length) return el('p', { class: 'petunjuk' }, 'Belum ada kelas pada tahun ajaran ini.');
    return el('div', {}, ['7', '8', '9'].map((t) => {
      const milik = kelas.filter((k) => k.tingkat === t);
      if (!milik.length) return null;
      return el('div', {}, el('h2', {}, 'Kelas ' + t),
        el('div', { class: 'tabel-bungkus' }, el('table', { class: 'tabel' },
          el('thead', {}, el('tr', {}, el('th', {}, 'Kelas'), el('th', {}, 'Wali kelas'), admin ? el('th', {}, 'Aksi') : null)),
          el('tbody', {}, milik.map((k) => el('tr', {},
            el('td', {}, k.nama_kelas),
            el('td', {}, k.nama_wali || el('span', { class: 'petunjuk' }, 'Belum ditetapkan')),
            admin ? el('td', { class: 'aksi' },
              el('button', { type: 'button', class: 'tombol-sekunder kecil', onclick: () => dialogWali(k, guru) }, 'Ubah wali'),
              el('button', { type: 'button', class: 'tombol-sekunder kecil', onclick: (ev) => hapus(ev.currentTarget, k) }, 'Hapus')) : null))))));
    }));
  }

  function dialogWali(k, guru) {
    const pilih = el('select', { id: 'wali-pilih' },
      el('option', { value: '' }, '(tanpa wali kelas)'), guru.map((g) => el('option', { value: g.id_pengguna }, g.nama_lengkap)));
    pilih.value = k.id_wali || '';
    dialogForm({
      judul: 'Wali kelas ' + k.nama_kelas, lebar: '460px',
      isi: medan('Wali kelas', pilih, 'Nama wali dipakai sebagai paraf pada laporan. Satu guru hanya dapat menjadi wali satu kelas per tahun ajaran.'),
      saatSimpan: async (dlg) => {
        await panggilApi('kelas_set_wali', { id_kelas: k.id_kelas, id_wali: pilih.value });
        dlg.close(); toast('Wali kelas disimpan.', 'sukses'); muat();
      }
    });
  }

  async function hapus(tombol, k) {
    if (!(await konfirmasi('Hapus kelas ' + k.nama_kelas + '?', 'Kelas yang masih memiliki penugasan guru tidak dapat dihapus.', 'Ya, hapus'))) return;
    const d = await jalankan(tombol, () => panggilApi('kelas_hapus', { id_kelas: k.id_kelas }));
    if (d) { toast(d.pesan, 'sukses'); muat(); }
  }
}