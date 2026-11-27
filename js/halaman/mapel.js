import { panggilApi } from '../api.js';
import { el, ikon, segarkanIkon, medan, tampilMemuat, tampilGalat, tampilKosong, toast } from '../ui.js';
import { dialogForm, konfirmasi } from '../dialog.js';
import { adalahAdmin, muatTA, tentukanTA, elemenPilihTA, jalankan } from '../master-bersama.js';

export async function renderMapel(wadah, pengguna) {
  const admin = adalahAdmin(pengguna);
  tampilMemuat(wadah);
  let daftarTA;
  try { daftarTA = await muatTA(); } catch (e) { tampilGalat(wadah, e.message, () => renderMapel(wadah, pengguna)); return; }
  if (!daftarTA.length) {
    tampilKosong(wadah, 'Belum ada tahun ajaran', admin ? 'Tambahkan tahun ajaran terlebih dahulu pada menu Tahun Ajaran.' : 'Hubungi administrator.', 'calendar');
    return;
  }
  let idTa = tentukanTA(daftarTA);
  let tingkat = '7';
  let slot = [];
  const isi = el('div');
  wadah.replaceChildren(
    el('h1', {}, 'Mata Pelajaran'),
    admin ? null : el('p', { class: 'petunjuk' }, 'Anda hanya dapat melihat data ini.'),
    elemenPilihTA(daftarTA, idTa, (id) => { idTa = id; muat(); }), isi);
  await muat();

  async function muat() {
    tampilMemuat(isi);
    try { slot = (await panggilApi('mapel_daftar', { id_ta: idTa })).slot; }
    catch (e) { tampilGalat(isi, e.message, muat); return; }
    gambar();
  }

  function gambar() {
    const tab = el('div', { class: 'tab-bar', role: 'tablist', 'aria-label': 'Tingkat' }, ['7', '8', '9'].map((t) =>
      el('button', { type: 'button', role: 'tab', 'aria-selected': String(t === tingkat), onclick: () => { tingkat = t; gambar(); } },
        'Kelas ' + t + ' (' + slot.filter((s) => s.tingkat === t).length + ')')));
    const milik = slot.filter((s) => s.tingkat === tingkat);

    const alat = admin ? el('div', { class: 'pintasan' },
      el('button', { type: 'button', class: 'tombol', onclick: () => dialogSlot(null) }, ikon('plus'), 'Tambah mapel'),
      el('button', { type: 'button', class: 'tombol-sekunder', onclick: (ev) => muatContoh(ev.currentTarget) }, ikon('list-plus'), 'Muat contoh 11 slot'),
      el('button', { type: 'button', class: 'tombol-sekunder', onclick: dialogSalin }, ikon('copy'), 'Salin dari tahun ajaran lain')) : null;

    isi.replaceChildren(tab, alat,
      milik.length
        ? el('div', { class: 'tabel-bungkus' }, el('table', { class: 'tabel' },
            el('thead', {}, el('tr', {}, ['Urut', 'Kode', 'Mata pelajaran', 'Varian', 'Status', admin ? 'Aksi' : null].filter(Boolean).map((h) => el('th', {}, h)))),
            el('tbody', {}, milik.map(barisSlot))))
        : el('p', { class: 'petunjuk' }, 'Belum ada mapel untuk kelas ' + tingkat + '.' + (admin ? ' Gunakan "Tambah mapel", "Muat contoh 11 slot", atau salin dari tahun ajaran lain.' : '')));
    segarkanIkon();
  }

  function barisSlot(s) {
    const banyak = s.varian.length > 1;
    return el('tr', { class: s.aktif ? '' : 'nonaktif' },
      el('td', {}, String(s.urutan)), el('td', {}, s.kode),
      el('td', {}, s.nama, el('div', { class: 'petunjuk' }, 'Singkatan: ' + s.singkatan)),
      el('td', {}, s.varian.map((v) => el('span', { class: 'chip' }, v.nama,
        admin ? el('button', { type: 'button', 'aria-label': 'Ubah varian ' + v.nama, onclick: () => dialogVarian(s, v) }, ikon('pencil')) : null,
        admin && banyak ? el('button', { type: 'button', 'aria-label': 'Hapus varian ' + v.nama, onclick: () => hapusVarian(v) }, ikon('x')) : null)),
        admin ? el('button', { type: 'button', class: 'tombol-sekunder kecil', onclick: () => dialogVarian(s, null) }, ikon('plus'), 'Varian') : null),
      el('td', {}, s.aktif ? el('span', { class: 'lencana ok' }, 'Aktif') : el('span', { class: 'lencana peringatan' }, 'Nonaktif')),
      admin ? el('td', { class: 'aksi' },
        el('button', { type: 'button', class: 'tombol-sekunder kecil', onclick: () => dialogSlot(s) }, 'Ubah'),
        el('button', { type: 'button', class: 'tombol-sekunder kecil', onclick: (ev) => hapusSlot(ev.currentTarget, s) }, 'Hapus')) : null);
  }

  // ----- Slot -----
  function dialogSlot(s) {
    const kode = el('input', { type: 'text', id: 's-kode', maxlength: 12, value: s ? s.kode : '' });
    const nama = el('input', { type: 'text', id: 's-nama', maxlength: 60, value: s ? s.nama : '' });
    const sing = el('input', { type: 'text', id: 's-sing', maxlength: 15, value: s ? s.singkatan : '' });
    const urut = el('input', { type: 'number', id: 's-urut', min: 1, max: 99, value: s ? s.urutan : String(slot.filter((x) => x.tingkat === tingkat).length + 1) });
    const aktif = el('input', { type: 'checkbox', checked: s ? s.aktif : true });
    dialogForm({
      judul: s ? 'Ubah mapel (kelas ' + tingkat + ')' : 'Tambah mapel (kelas ' + tingkat + ')',
      isi: el('div', {}, medan('Kode', kode, 'Huruf/angka tanpa spasi, contoh: MTK.'), medan('Nama mata pelajaran', nama), medan('Singkatan', sing, 'Dipakai pada kolom lembar nilai.'),
        medan('Urutan', urut), el('label', { class: 'cek' }, aktif, 'Aktif (dihitung pada rata-rata)'),
        s ? null : el('p', { class: 'petunjuk' }, 'Satu varian bawaan dengan nama yang sama dibuat otomatis. Tambahkan varian lain bila mapel berpilihan.')),
      saatSimpan: async (dlg) => {
        await panggilApi('slot_simpan', { id_slot: s ? s.id_slot : '', id_ta: idTa, tingkat, kode: kode.value, nama: nama.value, singkatan: sing.value, urutan: urut.value, aktif: aktif.checked });
        dlg.close(); toast('Mapel disimpan.', 'sukses'); muat();
      }
    });
    kode.focus();
  }

  async function hapusSlot(tombol, s) {
    if (!(await konfirmasi('Hapus mapel ' + s.nama + '?', 'Seluruh variannya ikut terhapus. Mapel yang masih memiliki penugasan tidak dapat dihapus.', 'Ya, hapus'))) return;
    const d = await jalankan(tombol, () => panggilApi('slot_hapus', { id_slot: s.id_slot }));
    if (d) { toast(d.pesan, 'sukses'); muat(); }
  }

  // ----- Varian -----
  function dialogVarian(s, v) {
    const nama = el('input', { type: 'text', id: 'v-nama', maxlength: 60, value: v ? v.nama : '' });
    const sing = el('input', { type: 'text', id: 'v-sing', maxlength: 15, value: v ? v.singkatan : '' });
    dialogForm({
      judul: (v ? 'Ubah varian' : 'Tambah varian') + ' · ' + s.nama, lebar: '460px',
      isi: el('div', {}, medan('Nama varian', nama, 'Contoh: Seni Budaya atau Prakarya.'), medan('Singkatan', sing)),
      saatSimpan: async (dlg) => {
        await panggilApi('varian_simpan', { id_varian: v ? v.id_varian : '', id_slot: s.id_slot, nama: nama.value, singkatan: sing.value });
        dlg.close(); toast('Varian disimpan.', 'sukses'); muat();
      }
    });
    nama.focus();
  }

  async function hapusVarian(v) {
    if (!(await konfirmasi('Hapus varian ' + v.nama + '?', 'Varian yang masih memiliki penugasan tidak dapat dihapus.', 'Ya, hapus'))) return;
    try { const d = await panggilApi('varian_hapus', { id_varian: v.id_varian }); toast(d.pesan, 'sukses'); muat(); }
    catch (e) { toast(e.message, 'galat'); }
  }

  // ----- Contoh dan salin -----
  async function muatContoh(tombol) {
    if (!(await konfirmasi('Muat contoh 11 slot?', 'Contoh 11 mapel dibuat untuk semua tingkat yang masih kosong pada tahun ajaran ini. Isinya dapat diedit setelahnya.', 'Ya, muat'))) return;
    const d = await jalankan(tombol, () => panggilApi('mapel_muat_contoh', { id_ta: idTa, tingkat: 'semua' }));
    if (!d) return;
    toast((d.dibuat.length ? 'Dibuat untuk tingkat ' + d.dibuat.join(', ') + '. ' : '') + (d.dilewati.length ? 'Dilewati (sudah ada isi): tingkat ' + d.dilewati.join(', ') + '.' : ''), d.dibuat.length ? 'sukses' : 'info');
    muat();
  }

  function dialogSalin() {
    const lain = daftarTA.filter((t) => t.id_ta !== idTa);
    if (!lain.length) { toast('Belum ada tahun ajaran lain untuk disalin.', 'info'); return; }
    const pilih = el('select', { id: 'salin-dari' }, lain.map((t) => el('option', { value: t.id_ta }, t.nama)));
    dialogForm({
      judul: 'Salin mapel dari tahun ajaran lain', lebar: '480px', labelSimpan: 'Salin',
      isi: el('div', {}, medan('Salin dari', pilih, 'Slot dan variannya disalin ke tahun ajaran yang sedang dipilih. Tingkat yang sudah ada isinya dilewati.')),
      saatSimpan: async (dlg) => {
        const d = await panggilApi('mapel_salin_ta', { dari_ta: pilih.value, ke_ta: idTa });
        dlg.close();
        toast((d.disalin.length ? 'Disalin: tingkat ' + d.disalin.join(', ') + '. ' : '') + (d.dilewati.length ? 'Dilewati: ' + d.dilewati.join(', ') + '. ' : '') + (d.kosong.length ? 'Kosong di sumber: ' + d.kosong.join(', ') + '.' : ''), d.disalin.length ? 'sukses' : 'info');
        muat();
      }
    });
  }
}