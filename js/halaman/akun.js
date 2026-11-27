import { panggilApi } from '../api.js';
import { el, ikon, segarkanIkon, medan, tampilMemuat, tampilGalat, toast } from '../ui.js';
import { bukaDialog, dialogForm, konfirmasi } from '../dialog.js';
import { bacaBerkas, petakanKolom, unduhExcel } from '../excel.js';
import { LABEL_PERAN, SEMUA_PERAN, jalankan } from '../master-bersama.js';

const KOLOM_IMPOR = { nama: ['nama lengkap', 'nama'], nip: ['nip'], username: ['username', 'nama pengguna'], peran: ['peran'] };

export async function renderAkun(wadah, pengguna) {
  tampilMemuat(wadah);
  let daftar;
  try { daftar = (await panggilApi('pengguna_daftar')).daftar; }
  catch (e) { tampilGalat(wadah, e.message, () => renderAkun(wadah, pengguna)); return; }

  const saring = { cari: '', peran: '', status: '' };
  const badan = el('tbody');
  const ringkas = el('p', { class: 'petunjuk', role: 'status' });

  const lolos = (p) => {
    const q = saring.cari.trim().toLowerCase();
    if (q && ![p.nama_lengkap, p.username, p.nip].some((v) => String(v).toLowerCase().includes(q))) return false;
    if (saring.peran && !p.peran.includes(saring.peran)) return false;
    if (saring.status && p.status !== saring.status) return false;
    return true;
  };

  function gambarTabel() {
    const tampil = daftar.filter(lolos);
    badan.replaceChildren(...(tampil.length ? tampil.map(barisAkun)
      : [el('tr', {}, el('td', { colspan: 6 }, 'Tidak ada akun yang cocok.'))]));
    ringkas.textContent = tampil.length + ' dari ' + daftar.length + ' akun';
    segarkanIkon();
  }

  async function muat() {
    try { daftar = (await panggilApi('pengguna_daftar')).daftar; gambarTabel(); }
    catch (e) { toast(e.message, 'galat'); }
  }

  function barisAkun(p) {
    const aktif = p.status === 'aktif';
    const saya = p.id_pengguna === pengguna.id_pengguna;
    return el('tr', { class: aktif ? '' : 'nonaktif' },
      el('td', {}, p.nama_lengkap, p.wajib_ganti ? el('div', { class: 'petunjuk' }, 'Belum mengganti password awal') : null),
      el('td', {}, p.username),
      el('td', {}, p.nip || '-'),
      el('td', {}, p.peran.map((r) => el('span', { class: 'lencana' }, LABEL_PERAN[r]))),
      el('td', {}, aktif ? el('span', { class: 'lencana ok' }, 'Aktif') : el('span', { class: 'lencana peringatan' }, 'Nonaktif')),
      el('td', { class: 'aksi' },
        el('button', { type: 'button', class: 'tombol-sekunder kecil', onclick: () => dialogAkun(p) }, 'Edit'),
        saya ? null : el('button', { type: 'button', class: 'tombol-sekunder kecil', onclick: (ev) => ubahStatus(ev.currentTarget, p) }, aktif ? 'Nonaktifkan' : 'Aktifkan'),
        saya ? null : el('button', { type: 'button', class: 'tombol-sekunder kecil', onclick: (ev) => resetSandi(ev.currentTarget, p) }, 'Reset password')));
  }

  async function ubahStatus(tombol, p) {
    const ke = p.status === 'aktif' ? 'nonaktif' : 'aktif';
    if (ke === 'nonaktif' && !(await konfirmasi('Nonaktifkan akun?', p.nama_lengkap + ' tidak akan dapat masuk. Penugasannya tetap tersimpan.', 'Ya, nonaktifkan'))) return;
    const d = await jalankan(tombol, () => panggilApi('pengguna_status', { id_pengguna: p.id_pengguna, status: ke }));
    if (d) { toast(d.pesan, 'sukses'); muat(); }
  }

  async function resetSandi(tombol, p) {
    if (!(await konfirmasi('Reset password?', 'Password baru dibuat acak untuk ' + p.nama_lengkap + '. Password lama tidak berlaku dan sesinya dikeluarkan.', 'Ya, reset'))) return;
    const d = await jalankan(tombol, () => panggilApi('pengguna_reset_password', { id_pengguna: p.id_pengguna }));
    if (d) { muat(); dialogAkunAwal([d], 'Password baru'); }
  }

  // ----- Tambah / edit satu akun -----
  function dialogAkun(p) {
    const baru = !p;
    const nama = el('input', { type: 'text', id: 'a-nama', maxlength: 100, value: p ? p.nama_lengkap : '', required: true });
    const nip = el('input', { type: 'text', id: 'a-nip', inputmode: 'numeric', maxlength: 30, value: p ? p.nip : '' });
    const user = el('input', { type: 'text', id: 'a-user', maxlength: 30, value: p ? p.username : '', disabled: !baru, autocapitalize: 'none' });
    const cek = SEMUA_PERAN.map((r) => el('input', { type: 'checkbox', value: r, checked: p ? p.peran.includes(r) : r === 'guru' }));
    dialogForm({
      judul: baru ? 'Tambah akun' : 'Edit akun',
      isi: el('div', {},
        medan('Nama lengkap (beserta gelar)', nama),
        medan('NIP', nip, 'Boleh dikosongkan. Hanya angka.'),
        medan('Username', user, baru ? 'Kosongkan agar dibuat otomatis dari nama.' : 'Username tidak dapat diubah.'),
        el('fieldset', { class: 'kelompok' }, el('legend', {}, 'Peran'),
          SEMUA_PERAN.map((r, i) => el('label', { class: 'cek', style: 'margin-bottom:.4rem' }, cek[i], LABEL_PERAN[r])),
          el('div', { class: 'petunjuk' }, 'Admin otomatis memiliki hak Standar Penilaian, Guru, dan Kepala Sekolah. Standar Penilaian otomatis memiliki hak Guru dan Kepala Sekolah.'))),
      saatSimpan: async (dlg) => {
        const peran = cek.filter((c) => c.checked).map((c) => c.value);
        if (!nama.value.trim()) throw new Error('Nama lengkap wajib diisi.');
        if (!peran.length) throw new Error('Pilih minimal satu peran.');
        const d = await panggilApi('pengguna_simpan', { id_pengguna: p ? p.id_pengguna : '', nama_lengkap: nama.value, nip: nip.value, username: user.value, peran });
        dlg.close();
        await muat();
        if (baru) dialogAkunAwal([d], 'Akun dibuat');
        else toast(d.sesi_dicabut ? 'Akun diperbarui. Peran berubah, pengguna perlu masuk ulang.' : 'Akun diperbarui.', 'sukses');
      }
    });
    nama.focus();
  }

  // ----- Daftar akun awal (ditampilkan SEKALI) -----
  function dialogAkunAwal(akun, judul) {
    const unduh = el('button', { type: 'button', class: 'tombol', onclick: (ev) => jalankan(ev.currentTarget, () => unduhExcel('Daftar_Akun_Awal.xlsx', [{
      nama: 'Akun Awal', lebar: [32, 22, 22, 16, 28],
      baris: [['Nama', 'NIP', 'Username', 'Password awal', 'Peran'], ...akun.map((a) => [a.nama, a.nip, a.username, a.password_awal, a.peran])]
    }])) }, ikon('download'), 'Unduh Excel');
    bukaDialog({ judul, lebar: '820px', isi: el('div', {},
      el('div', { class: 'catatan' }, 'Catat atau unduh sekarang. Password awal hanya ditampilkan sekali ini dan tidak dapat dilihat lagi. Pengguna wajib menggantinya saat masuk pertama kali.'),
      el('div', { class: 'tabel-bungkus' }, el('table', { class: 'tabel' },
        el('thead', {}, el('tr', {}, ['Nama', 'NIP', 'Username', 'Password awal', 'Peran'].map((h) => el('th', {}, h)))),
        el('tbody', {}, akun.map((a) => el('tr', {}, el('td', {}, a.nama), el('td', {}, a.nip || '-'), el('td', {}, a.username),
          el('td', {}, el('code', {}, a.password_awal)), el('td', {}, a.peran)))))),
      el('div', { class: 'dialog-kaki' }, unduh)) });
  }

  // ----- Impor massal -----
  function unduhTemplate(tombol) {
    return jalankan(tombol, () => unduhExcel('Template_Impor_Akun.xlsx', [
      { nama: 'Template', lebar: [34, 22, 22, 26], baris: [
        ['Nama Lengkap', 'NIP', 'Username (opsional)', 'Peran'],
        ['Contoh Nama, S.Pd.', '198501012010011001', '', 'guru'],
        ['Contoh Dua, M.Pd.', '', 'contoh.dua', 'guru, standar_penilaian']] },
      { nama: 'Petunjuk', lebar: [100], baris: [
        ['Hapus dua baris contoh sebelum mengisi data Anda.'],
        ['Nama Lengkap wajib. NIP boleh kosong; kolom NIP harus berformat TEKS agar angka tidak berubah.'],
        ['Username boleh kosong: dibuat otomatis dari nama dan dijamin unik.'],
        ['Peran: guru, standar_penilaian, kepsek, admin. Beberapa peran dipisah koma. Kosong = guru.'],
        ['Semua baris diperiksa dahulu. Jika ada satu baris bermasalah, tidak ada akun yang disimpan.']] }]));
  }

  async function prosesBerkas(file) {
    let baris;
    try {
      const rows = await bacaBerkas(file);
      baris = petakanKolom(rows, KOLOM_IMPOR, ['nama']);
      if (!baris.length) throw new Error('Tidak ada baris data pada berkas.');
      if (baris.length > 300) throw new Error('Maksimal 300 baris per impor.');
    } catch (e) { toast(e.message, 'galat'); return; }
    try {
      const hasil = await panggilApi('pengguna_impor', { baris, simulasi: true });
      pratinjau(baris, hasil);
    } catch (e) { toast(e.message, 'galat'); }
  }

  function pratinjau(baris, hasil) {
    const bermasalah = hasil.jumlah_galat;
    const simpan = el('button', { type: 'button', class: 'tombol', disabled: bermasalah > 0, onclick: async (ev) => {
      const d = await jalankan(ev.currentTarget, () => panggilApi('pengguna_impor', { baris, simulasi: false }));
      if (d) { dlg.close(); await muat(); dialogAkunAwal(d.akun, 'Daftar akun awal'); }
    } }, 'Simpan semua (' + hasil.baris.length + ' akun)');
    const dlg = bukaDialog({ judul: 'Pratinjau impor akun', lebar: '980px', isi: el('div', {},
      bermasalah
        ? el('div', { class: 'peringatan-kotak', role: 'alert' }, bermasalah + ' baris bermasalah (ditandai merah). Tidak ada akun yang disimpan. Perbaiki berkas Excel lalu unggah ulang.')
        : el('div', { class: 'catatan' }, 'Semua ' + hasil.baris.length + ' baris valid. Periksa lalu klik Simpan semua.'),
      el('div', { class: 'tabel-bungkus' }, el('table', { class: 'tabel' },
        el('thead', {}, el('tr', {}, ['Baris', 'Nama', 'NIP', 'Username', 'Peran', 'Keterangan'].map((h) => el('th', {}, h)))),
        el('tbody', {}, hasil.baris.map((r) => el('tr', { class: r.galat.length ? 'baris-galat' : '' },
          el('td', {}, String(r.no)), el('td', {}, r.nama), el('td', {}, r.nip || '-'), el('td', {}, r.username),
          el('td', {}, r.peran.map((x) => LABEL_PERAN[x]).join(', ')),
          el('td', {}, r.galat.length ? el('span', { class: 'galat-sel' }, r.galat.join(' ')) : el('span', { class: 'ok-sel' }, 'OK'))))))),
      el('div', { class: 'dialog-kaki' }, el('button', { type: 'button', class: 'tombol-sekunder', onclick: () => dlg.close() }, 'Tutup'), simpan)) });
  }

  const berkas = el('input', { type: 'file', accept: '.xlsx,.xls,.csv', hidden: true, onchange: (e) => {
    const f = e.target.files[0]; e.target.value = ''; if (f) prosesBerkas(f);
  } });

  wadah.replaceChildren(
    el('h1', {}, 'Akun Pengguna'),
    el('div', { class: 'pintasan' },
      el('button', { type: 'button', class: 'tombol', onclick: () => dialogAkun(null) }, ikon('plus'), 'Tambah akun'),
      el('button', { type: 'button', class: 'tombol-sekunder', onclick: () => berkas.click() }, ikon('upload'), 'Impor dari Excel'),
      el('button', { type: 'button', class: 'tombol-sekunder', onclick: (ev) => unduhTemplate(ev.currentTarget) }, ikon('download'), 'Unduh template'),
      berkas),
    el('div', { class: 'bar-alat' },
      el('input', { type: 'search', id: 'cari-akun', 'aria-label': 'Cari akun', placeholder: 'Cari nama, username, atau NIP', oninput: (e) => { saring.cari = e.target.value; gambarTabel(); } }),
      el('select', { 'aria-label': 'Saring peran', onchange: (e) => { saring.peran = e.target.value; gambarTabel(); } },
        el('option', { value: '' }, 'Semua peran'), SEMUA_PERAN.map((r) => el('option', { value: r }, LABEL_PERAN[r]))),
      el('select', { 'aria-label': 'Saring status', onchange: (e) => { saring.status = e.target.value; gambarTabel(); } },
        el('option', { value: '' }, 'Semua status'), el('option', { value: 'aktif' }, 'Aktif'), el('option', { value: 'nonaktif' }, 'Nonaktif'))),
    ringkas,
    el('div', { class: 'tabel-bungkus' }, el('table', { class: 'tabel' },
      el('thead', {}, el('tr', {}, ['Nama', 'Username', 'NIP', 'Peran', 'Status', 'Aksi'].map((h) => el('th', {}, h)))), badan)));
  gambarTabel();
}