// Halaman Data Siswa. Admin mengubah; standar penilaian hanya melihat dan mengekspor (dicek juga di server).
import { panggilApi } from '../api.js';
import { el, ikon, segarkanIkon, medan, tampilMemuat, tampilGalat, tampilKosong, toast } from '../ui.js';
import { bukaDialog, dialogForm, konfirmasi } from '../dialog.js';
import { unduhExcel } from '../excel.js';
import { adalahAdmin, muatTA, tentukanTA, elemenPilihTA, jalankan } from '../master-bersama.js';
import { mulaiImporSiswa } from './siswa-impor.js';

const hariIniLokal = () => new Date().toLocaleDateString('sv-SE');       // yyyy-mm-dd menurut jam perangkat
const fmt = (iso) => (/^\d{4}-\d{2}-\d{2}$/.test(iso || '') ? iso.slice(8, 10) + '/' + iso.slice(5, 7) + '/' + iso.slice(0, 4) : (iso || ''));

function lencanaStatus(s) {
  if (s.status === 'aktif') return el('span', { class: 'lencana ok' }, 'Aktif');
  if (s.status === 'keluar') return el('span', { class: 'lencana peringatan' }, 'Keluar');
  return el('span', { class: 'lencana netral' }, 'Lulus');
}

export async function renderSiswa(wadah, pengguna) {
  const admin = adalahAdmin(pengguna);
  tampilMemuat(wadah);
  let daftarTA;
  try { daftarTA = await muatTA(); } catch (e) { tampilGalat(wadah, e.message, () => renderSiswa(wadah, pengguna)); return; }
  if (!daftarTA.length) {
    tampilKosong(wadah, 'Belum ada tahun ajaran', admin ? 'Tambahkan tahun ajaran terlebih dahulu pada menu Tahun Ajaran.' : 'Hubungi administrator.', 'calendar');
    return;
  }
  let idTa = tentukanTA(daftarTA);
  let data = { siswa: [], kelas: [], opsi_varian: { 7: [], 8: [], 9: [] }, ta_aktif: false };
  const saring = { cari: '', tingkat: '', kelas: '', status: '', varian: '' };
  let halaman = 1, ukuran = 25;
  const isi = el('div');
  const berkas = el('input', { type: 'file', accept: '.xlsx,.xls,.csv', hidden: true, onchange: (e) => {
    const f = e.target.files[0]; e.target.value = '';
    if (f) mulaiImporSiswa({ file: f, idTa, saatSelesai: muat });
  } });

  wadah.replaceChildren(el('h1', {}, 'Data Siswa'),
    admin ? null : el('p', { class: 'petunjuk' }, 'Anda hanya dapat melihat dan mengekspor data ini.'),
    elemenPilihTA(daftarTA, idTa, (id) => { idTa = id; halaman = 1; saring.kelas = ''; muat(); }), isi, berkas);
  await muat();

  async function muat() {
    tampilMemuat(isi);
    try { data = await panggilApi('siswa_daftar', { id_ta: idTa }); }
    catch (e) { tampilGalat(isi, e.message, muat); return; }
    if (saring.kelas && saring.kelas !== '__none' && !data.kelas.some((k) => k.id_kelas === saring.kelas)) saring.kelas = '';
    gambarKerangka();
  }

  const tersaring = () => {
    const q = saring.cari.trim().toLowerCase();
    return data.siswa.filter((s) => {
      if (q && ![s.nama, s.nisn, s.nis].some((v) => String(v || '').toLowerCase().includes(q))) return false;
      if (saring.tingkat && s.tingkat !== saring.tingkat) return false;
      if (saring.kelas === '__none') { if (s.id_kelas) return false; } else if (saring.kelas && s.id_kelas !== saring.kelas) return false;
      if (saring.status && s.status !== saring.status) return false;
      if (saring.varian === '__kosong') { if (s.varian) return false; } else if (saring.varian && s.varian !== saring.varian) return false;
      return true;
    });
  };

  function gambarKerangka() {
    const ringkas = el('div', { class: 'ringkas-siswa', role: 'status' });
    const badan = el('tbody');
    const pager = el('div', { class: 'paging' });
    const peringatan = el('div');

    const pilihTingkat = el('select', { 'aria-label': 'Saring tingkat', onchange: (e) => { saring.tingkat = e.target.value; saring.kelas = ''; halaman = 1; isiPilihanKelas(); gambarTabel(); } },
      el('option', { value: '' }, 'Semua tingkat'), ['7', '8', '9'].map((t) => el('option', { value: t }, 'Kelas ' + t)));
    pilihTingkat.value = saring.tingkat;
    const pilihKelas = el('select', { 'aria-label': 'Saring kelas', onchange: (e) => { saring.kelas = e.target.value; halaman = 1; gambarTabel(); } });
    function isiPilihanKelas() {
      pilihKelas.replaceChildren(el('option', { value: '' }, 'Semua kelas'), el('option', { value: '__none' }, '(belum ditempatkan)'),
        data.kelas.filter((k) => !saring.tingkat || k.tingkat === saring.tingkat).map((k) => el('option', { value: k.id_kelas }, k.nama_kelas)));
      pilihKelas.value = saring.kelas;
    }
    isiPilihanKelas();
    const namaVarian = [...new Set(['7', '8', '9'].flatMap((t) => (data.opsi_varian[t] || []).map((v) => v.nama)))];
    const pilihVarian = el('select', { 'aria-label': 'Saring varian', onchange: (e) => { saring.varian = e.target.value; halaman = 1; gambarTabel(); } },
      el('option', { value: '' }, 'Semua varian'), namaVarian.map((n) => el('option', { value: n }, n)), el('option', { value: '__kosong' }, '(belum diisi)'));
    pilihVarian.value = saring.varian;
    const pilihStatus = el('select', { 'aria-label': 'Saring status', onchange: (e) => { saring.status = e.target.value; halaman = 1; gambarTabel(); } },
      el('option', { value: '' }, 'Semua status'), el('option', { value: 'aktif' }, 'Aktif'), el('option', { value: 'keluar' }, 'Keluar'), el('option', { value: 'lulus' }, 'Lulus'));
    pilihStatus.value = saring.status;
    const cari = el('input', { type: 'search', 'aria-label': 'Cari siswa', placeholder: 'Cari nama, NISN, atau NIS', value: saring.cari,
      oninput: (e) => { saring.cari = e.target.value; halaman = 1; gambarTabel(); } });

    function baris(s, no) {
      const adaOpsi = ((data.opsi_varian[s.tingkat] || []).length > 0);
      return el('tr', { class: s.status === 'aktif' ? '' : 'nonaktif' },
        el('td', {}, String(no)),
        el('td', {}, s.nama, s.catatan ? el('div', { class: 'petunjuk' }, s.catatan) : null),
        el('td', {}, s.nisn || '-', el('div', { class: 'petunjuk' }, 'NIS: ' + (s.nis || '-'))),
        el('td', {}, s.jk || '-'),
        el('td', {}, fmt(s.lahir) || '-'),
        el('td', {}, s.nama_kelas || el('span', { class: 'lencana peringatan' }, 'Belum ditempatkan')),
        el('td', {}, s.varian || (adaOpsi ? el('span', { class: 'lencana peringatan' }, 'Belum diisi') : '-')),
        el('td', {}, lencanaStatus(s), s.keluar ? el('div', { class: 'petunjuk' }, fmt(s.keluar) + (s.alasan ? ' · ' + s.alasan : '')) : null),
        admin ? el('td', { class: 'aksi' },
          el('button', { type: 'button', class: 'tombol-sekunder kecil', onclick: () => dialogSiswa(s, false) }, 'Edit'),
          el('button', { type: 'button', class: 'tombol-sekunder kecil', onclick: () => dialogStatus(s) }, 'Status'),
          el('button', { type: 'button', class: 'tombol-sekunder kecil', onclick: (ev) => hapus(ev.currentTarget, s) }, 'Hapus')) : null);
    }

    function gambarTabel() {
      const tampil = tersaring();
      const maks = Math.max(1, Math.ceil(tampil.length / ukuran));
      if (halaman > maks) halaman = maks;
      const awal = (halaman - 1) * ukuran;
      const potong = tampil.slice(awal, awal + ukuran);
      badan.replaceChildren(...(potong.length ? potong.map((s, i) => baris(s, awal + i + 1))
        : [el('tr', {}, el('td', { colspan: admin ? 9 : 8 }, 'Tidak ada siswa yang cocok.'))]));
      const hitung = (st) => data.siswa.filter((s) => s.status === st).length;
      ringkas.replaceChildren(el('span', {}, tampil.length + ' dari ' + data.siswa.length + ' siswa'),
        el('span', {}, 'Aktif ' + hitung('aktif') + ' · Keluar ' + hitung('keluar') + ' · Lulus ' + hitung('lulus')));
      const tanpaKelas = data.siswa.filter((s) => !s.id_kelas && s.status === 'aktif').length;
      peringatan.replaceChildren(tanpaKelas
        ? el('div', { class: 'peringatan-kotak', role: 'alert' }, tanpaKelas + ' siswa aktif belum ditempatkan di kelas pada tahun ajaran ini. ',
            el('button', { type: 'button', class: 'tombol-sekunder kecil', onclick: () => { saring.kelas = '__none'; saring.tingkat = ''; halaman = 1; isiPilihanKelas(); pilihTingkat.value = ''; gambarTabel(); } }, 'Tampilkan'))
        : null);
      pager.replaceChildren(
        el('span', { class: 'info' }, tampil.length ? 'Menampilkan ' + (awal + 1) + '–' + (awal + potong.length) + ' dari ' + tampil.length : 'Tidak ada data'),
        el('div', { class: 'logo-aksi' },
          el('button', { type: 'button', class: 'tombol-sekunder kecil', disabled: halaman <= 1, onclick: () => { halaman--; gambarTabel(); } }, 'Sebelumnya'),
          el('span', {}, 'Halaman ' + halaman + ' / ' + maks),
          el('button', { type: 'button', class: 'tombol-sekunder kecil', disabled: halaman >= maks, onclick: () => { halaman++; gambarTabel(); } }, 'Berikutnya'),
          (() => { const s = el('select', { 'aria-label': 'Baris per halaman', onchange: (e) => { ukuran = Number(e.target.value); halaman = 1; gambarTabel(); } },
            [25, 50, 100].map((n) => el('option', { value: String(n) }, n + ' per halaman'))); s.value = String(ukuran); return s; })()));
      segarkanIkon();
    }

    const alatAdmin = admin ? el('div', { class: 'pintasan' },
      el('button', { type: 'button', class: 'tombol', onclick: () => dialogSiswa(null, false) }, ikon('plus'), 'Tambah siswa'),
      el('button', { type: 'button', class: 'tombol-sekunder', onclick: () => dialogSiswa(null, true) }, ikon('user-plus'), 'Siswa baru / pindahan'),
      el('button', { type: 'button', class: 'tombol-sekunder', onclick: () => berkas.click() }, ikon('upload'), 'Impor dari Excel'),
      el('button', { type: 'button', class: 'tombol-sekunder', onclick: (ev) => jalankan(ev.currentTarget, unduhTemplate) }, ikon('download'), 'Unduh template'),
      el('button', { type: 'button', class: 'tombol-sekunder', onclick: dialogVarianMassal }, ikon('users'), 'Terapkan varian ke kelas'),
      el('a', { class: 'tombol-sekunder', href: '#/naik-kelas' }, ikon('trending-up'), 'Naik kelas')) : null;

    isi.replaceChildren(alatAdmin, peringatan,
      el('div', { class: 'bar-alat' }, cari, pilihTingkat, pilihKelas, pilihVarian, pilihStatus,
        el('button', { type: 'button', class: 'tombol-sekunder', onclick: (ev) => jalankan(ev.currentTarget, ekspor) }, ikon('download'), 'Ekspor Excel (sesuai filter)')),
      ringkas,
      el('div', { class: 'tabel-bungkus' }, el('table', { class: 'tabel' },
        el('thead', {}, el('tr', {}, ['No', 'Nama', 'NISN / NIS', 'JK', 'Tanggal lahir', 'Kelas', 'Varian', 'Status', admin ? 'Aksi' : null].filter(Boolean).map((h) => el('th', {}, h)))),
        badan)),
      pager);
    gambarTabel();
  }

  // ---------- Ekspor dan template ----------
  async function ekspor() {
    const rows = tersaring();
    await unduhExcel('Daftar_Siswa.xlsx', [{ nama: 'Siswa', lebar: [5, 14, 12, 34, 6, 14, 10, 16, 10],
      baris: [['No', 'NISN', 'NIS', 'Nama', 'JK', 'Tanggal Lahir', 'Kelas', 'Varian', 'Status'],
        ...rows.map((s, i) => [i + 1, s.nisn, s.nis, s.nama, s.jk, fmt(s.lahir), s.nama_kelas || '-', s.varian || '', s.status])] }]);
  }

  function unduhTemplate() {
    return unduhExcel('Template_Impor_Siswa.xlsx', [
      { nama: 'Template', lebar: [14, 10, 32, 14, 16, 10, 22], baris: [
        ['NISN', 'NIS', 'Nama', 'Jenis Kelamin', 'Tanggal Lahir', 'Kelas', 'Varian Seni/Prakarya'],
        ['0051234567', '1234', 'Contoh Siswa Satu', 'L', '15/03/2012', '7A', 'Seni Budaya'],
        ['', '1235', 'Contoh Siswa Dua', 'P', '2012-07-02', '7B', 'Prakarya']] },
      { nama: 'Petunjuk', lebar: [110], baris: [
        ['Hapus dua baris contoh sebelum mengisi data Anda.'],
        ['NISN 10 digit dan NIS: salah satu wajib diisi. Format kolom NISN sebaiknya TEKS agar angka nol di depan tidak hilang.'],
        ['Jenis kelamin: L atau P. Tanggal lahir: dd/mm/yyyy, yyyy-mm-dd, atau tanggal biasa Excel.'],
        ['Kelas: contoh 7A (boleh hanya huruf bila tingkat dipilih saat impor). Kosong = siswa belum ditempatkan.'],
        ['Varian: wajib untuk kelas yang punya mapel berpilihan (mis. Seni Budaya atau Prakarya); bisa juga diatur belakangan lewat "Terapkan varian ke kelas".'],
        ['Siswa yang sudah ada (cocok NISN, lalu NIS) dapat diperbarui; sel kosong tidak menimpa data lama.']] }]);
  }

  // ---------- Tambah / edit / siswa baru ----------
  function dialogSiswa(s, masuk) {
    const edit = !!s;
    const tidakAktif = edit && s.status !== 'aktif';
    const nisn = el('input', { type: 'text', id: 'sw-nisn', inputmode: 'numeric', maxlength: 10, value: s ? s.nisn : '' });
    const nis = el('input', { type: 'text', id: 'sw-nis', maxlength: 20, value: s ? s.nis : '' });
    const nama = el('input', { type: 'text', id: 'sw-nama', maxlength: 100, value: s ? s.nama : '', required: true });
    const jk = el('select', { id: 'sw-jk' }, el('option', { value: '' }, '— pilih —'), el('option', { value: 'L' }, 'Laki-laki'), el('option', { value: 'P' }, 'Perempuan'));
    jk.value = s ? s.jk : '';
    const lahir = el('input', { type: 'date', id: 'sw-lahir', value: s ? s.lahir : '' });
    const kelas = el('select', { id: 'sw-kelas', disabled: tidakAktif, onchange: () => aturVarian() },
      el('option', { value: '' }, '— pilih kelas —'),
      ['7', '8', '9'].map((t) => el('optgroup', { label: 'Kelas ' + t }, data.kelas.filter((k) => k.tingkat === t).map((k) => el('option', { value: k.id_kelas }, k.nama_kelas)))));
    kelas.value = s ? s.id_kelas : '';
    const varian = el('select', { id: 'sw-varian' });
    const blokVarian = medan('Varian Seni / Prakarya', varian);
    function aturVarian() {
      const k = data.kelas.find((x) => x.id_kelas === kelas.value);
      const opsi = k ? (data.opsi_varian[k.tingkat] || []) : [];
      blokVarian.hidden = !opsi.length;
      varian.replaceChildren(el('option', { value: '' }, '— pilih varian —'), opsi.map((o) => el('option', { value: o.nama }, o.nama)));
      varian.value = s && opsi.some((o) => o.nama === s.varian) ? s.varian : '';
    }
    aturVarian();
    const tglMasuk = el('input', { type: 'date', id: 'sw-masuk', value: hariIniLokal() });
    const asal = el('input', { type: 'text', id: 'sw-asal', maxlength: 100, placeholder: 'Nama sekolah asal' });

    dialogForm({
      judul: masuk ? 'Siswa baru / pindahan' : (edit ? 'Edit siswa' : 'Tambah siswa'), lebar: '640px',
      isi: el('div', {},
        el('div', { class: 'grid-2' }, medan('NISN', nisn, '10 digit'), medan('NIS', nis)),
        medan('Nama lengkap', nama),
        el('div', { class: 'grid-2' }, medan('Jenis kelamin', jk), medan('Tanggal lahir', lahir)),
        medan('Kelas', kelas, tidakAktif ? 'Siswa berstatus ' + s.status + ': kelas tidak dapat diubah. Aktifkan kembali bila perlu.' : (edit ? 'Mengubah kelas menambah riwayat rombel; riwayat lama tetap tersimpan.' : null)),
        blokVarian,
        masuk ? el('div', { class: 'grid-2' }, medan('Tanggal masuk', tglMasuk), medan('Sekolah asal (catatan)', asal)) : null,
        el('p', { class: 'petunjuk' }, 'Isi NISN atau NIS (minimal salah satu).')),
      saatSimpan: async (dlg) => {
        if (!nama.value.trim()) throw new Error('Nama lengkap wajib diisi.');
        const muatan = { id_ta: idTa, id_siswa: edit ? s.id_siswa : '', nisn: nisn.value, nis: nis.value, nama: nama.value,
          jenis_kelamin: jk.value, tanggal_lahir: lahir.value, id_kelas: tidakAktif ? '' : kelas.value, varian_pilihan: varian.value };
        if (masuk) { muatan.tanggal_masuk = tglMasuk.value; muatan.sekolah_asal = asal.value; }
        await panggilApi(masuk ? 'siswa_masuk' : 'siswa_simpan', muatan);
        dlg.close(); toast('Data siswa disimpan.', 'sukses'); muat();
      }
    });
    nama.focus();
  }

  // ---------- Status ----------
  function dialogStatus(s) {
    const pilihan = [['keluar', 'Keluar / pindah sekolah'], ['lulus', 'Lulus'], ['aktif', 'Aktif kembali (koreksi)']].filter((p) => p[0] !== s.status);
    const status = el('select', { id: 'st-status', onchange: atur }, pilihan.map((p) => el('option', { value: p[0] }, p[1])));
    const tgl = el('input', { type: 'date', id: 'st-tgl', value: hariIniLokal() });
    const alasan = el('input', { type: 'text', id: 'st-alasan', maxlength: 200 });
    const blokTgl = medan('Tanggal', tgl);
    const blokAlasan = medan('Alasan / keterangan', alasan);
    function atur() { const v = status.value; blokTgl.hidden = v === 'aktif'; blokAlasan.hidden = v === 'aktif'; }
    atur();
    dialogForm({
      judul: 'Ubah status · ' + s.nama, lebar: '480px',
      isi: el('div', {}, medan('Status baru', status, 'Data nilai tidak dihapus oleh perubahan status.'), blokTgl, blokAlasan),
      saatSimpan: async (dlg) => {
        const v = status.value;
        if (v === 'keluar' && !alasan.value.trim()) throw new Error('Alasan keluar wajib diisi.');
        const d = await panggilApi('siswa_status', { id_siswa: s.id_siswa, status: v, tanggal_keluar: tgl.value, alasan: alasan.value });
        dlg.close(); toast(d.pesan, 'sukses'); muat();
      }
    });
  }

  async function hapus(tombol, s) {
    if (!(await konfirmasi('Hapus permanen ' + s.nama + '?', 'Hanya siswa yang salah dimasukkan dan belum punya riwayat rombel atau nilai yang dapat dihapus. Selain itu gunakan perubahan status.', 'Ya, hapus'))) return;
    const d = await jalankan(tombol, () => panggilApi('siswa_hapus', { id_siswa: s.id_siswa }));
    if (d) { toast(d.pesan, 'sukses'); muat(); }
  }

  // ---------- Terapkan varian ke seluruh kelas ----------
  function dialogVarianMassal() {
    const kelasPilihan = data.kelas.filter((k) => (data.opsi_varian[k.tingkat] || []).length);
    if (!kelasPilihan.length) { toast('Belum ada mapel berpilihan (lebih dari satu varian) pada tahun ajaran ini. Atur di menu Mata Pelajaran.', 'info'); return; }
    const nama = [...new Set(kelasPilihan.flatMap((k) => data.opsi_varian[k.tingkat].map((v) => v.nama)))];
    const varian = el('select', { id: 'vm-varian' }, nama.map((n) => el('option', { value: n }, n)));
    const cek = kelasPilihan.map((k) => el('input', { type: 'checkbox', value: k.id_kelas }));
    const hanyaKosong = el('input', { type: 'checkbox', checked: true });
    const jumlah = (k) => data.siswa.filter((s) => s.id_kelas === k.id_kelas && s.status === 'aktif').length;
    dialogForm({
      judul: 'Terapkan varian ke seluruh kelas', lebar: '560px', labelSimpan: 'Terapkan',
      isi: el('div', {},
        medan('Varian', varian, 'Contoh: kelas 7E, 7F, 7G = Seni Budaya; lalu ulangi untuk 7A–7D = Prakarya. Koreksi per siswa lewat tombol Edit.'),
        el('div', { class: 'grid-cek' }, kelasPilihan.map((k, i) => el('label', { class: 'cek' }, cek[i], k.nama_kelas + ' (' + jumlah(k) + ')'))),
        el('div', { class: 'logo-aksi' },
          el('button', { type: 'button', class: 'tombol-sekunder kecil', onclick: () => cek.forEach((c) => { c.checked = true; }) }, 'Pilih semua'),
          el('button', { type: 'button', class: 'tombol-sekunder kecil', onclick: () => cek.forEach((c) => { c.checked = false; }) }, 'Kosongkan')),
        el('label', { class: 'cek', style: 'margin-top:.75rem' }, hanyaKosong, 'Hanya siswa yang varian-nya belum diisi')),
      saatSimpan: async (dlg) => {
        const ids = cek.filter((c) => c.checked).map((c) => c.value);
        if (!ids.length) throw new Error('Pilih minimal satu kelas.');
        const d = await panggilApi('siswa_varian_massal', { id_ta: idTa, id_kelas: ids, varian_pilihan: varian.value, hanya_kosong: hanyaKosong.checked });
        dlg.close(); toast(d.diubah + ' siswa diubah' + (d.dilewati ? ', ' + d.dilewati + ' dilewati.' : '.'), 'sukses'); muat();
      }
    });
  }
}
