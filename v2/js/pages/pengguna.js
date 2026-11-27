/**
 * Pengguna & guru: daftar dengan pencarian dan filter, tambah, edit,
 * aktif/nonaktif, reset password, dan impor massal dari Excel/CSV
 * dengan pratinjau, validasi baris, dan unduh daftar akun awal.
 */
import { panggil } from '../api.js';
import { ikon, gantiHalaman, toast, escape } from '../ui.js';
import { getMaster, segarkan } from '../master.js';
import { gambarShell } from './beranda.js';
import { bacaBerkasExcel, unduhExcel, unduhTemplatePengguna } from '../excel.js';

const DAFTAR_PERAN = [
  { nilai: 'admin', label: 'Admin' },
  { nilai: 'standar_penilaian', label: 'Standar Penilaian' },
  { nilai: 'guru', label: 'Guru' },
  { nilai: 'kepsek', label: 'Kepala Sekolah' }
];

let filterTeks = '';
let filterPeran = '';
let filterStatus = '';

export async function render() {
  await gambarShell('<div class="memuat-halaman"><div class="spinner"></div><p>Memuat...</p></div>', { judul: 'Pengguna & Guru', aktif: '#/admin/pengguna' });
  await muat();
}

async function muat() {
  let master;
  try { master = await getMaster(); }
  catch (e) { gambarShell(`<div class="pesan-galat">${escape(e.message)}</div>`, { judul: 'Pengguna & Guru', aktif: '#/admin/pengguna' }); return; }

  const semua = master.pengguna || [];
  const tampil = semua.filter((u) => {
    const teks = (String(u.nama_lengkap) + ' ' + String(u.username) + ' ' + String(u.nip || '')).toLowerCase();
    if (filterTeks && teks.indexOf(filterTeks.toLowerCase()) === -1) return false;
    if (filterPeran && String(u.peran).indexOf(filterPeran) === -1) return false;
    if (filterStatus && String(u.status) !== filterStatus) return false;
    return true;
  });

  const opsiPeran = DAFTAR_PERAN.map((p) =>
    `<option value="${p.nilai}" ${filterPeran === p.nilai ? 'selected' : ''}>${p.label}</option>`).join('');

  const baris = tampil.map((u) => `
    <tr>
      <td><strong>${escape(u.nama_lengkap)}</strong><br><span style="font-size:.78rem;color:var(--teks-3)">${escape(u.username)}</span></td>
      <td>${escape(u.nip || '-')}</td>
      <td>${labelPeran(u.peran)}</td>
      <td><span class="lencana ${String(u.status) === 'aktif' ? 'aktif' : 'nonaktif'}">${escape(u.status)}</span></td>
      <td class="aksi-sel">
        <button class="tombol tombol-halus" data-edit="${escape(u.id_pengguna)}" type="button">Edit</button>
        <button class="tombol tombol-halus" data-status="${escape(u.id_pengguna)}" data-status-kini="${escape(u.status)}" type="button">
          ${String(u.status) === 'aktif' ? 'Nonaktifkan' : 'Aktifkan'}
        </button>
        <button class="tombol tombol-halus" data-reset="${escape(u.id_pengguna)}" type="button">Reset password</button>
      </td>
    </tr>`).join('');

  const konten = `
    <div class="kartu">
      <div class="bilah-alat">
        <div class="bidang">
          <label for="cari">Cari nama / username / NIP</label>
          <input type="text" id="cari" value="${escape(filterTeks)}">
        </div>
        <div class="bidang kecil">
          <label for="f-peran">Peran</label>
          <select id="f-peran"><option value="">Semua</option>${opsiPeran}</select>
        </div>
        <div class="bidang kecil">
          <label for="f-status">Status</label>
          <select id="f-status">
            <option value="">Semua</option>
            <option value="aktif" ${filterStatus === 'aktif' ? 'selected' : ''}>Aktif</option>
            <option value="nonaktif" ${filterStatus === 'nonaktif' ? 'selected' : ''}>Nonaktif</option>
          </select>
        </div>
      </div>
      <div class="bilah-alat" style="margin-bottom:0">
        <button class="tombol tombol-utama" id="tombol-tambah" type="button">${ikon('users', 15)} Tambah akun</button>
        <button class="tombol" id="tombol-impor" type="button">Impor massal (Excel/CSV)</button>
        <button class="tombol tombol-halus" id="tombol-template" type="button">Unduh template</button>
      </div>
      <div id="form-wadah"></div>
    </div>
    <div class="kartu">
      <h2 style="margin:0 0 12px;font-size:1.05rem">Daftar Pengguna (${tampil.length} dari ${semua.length})</h2>
      ${tampil.length ? `
        <div class="gulir-tabel"><table class="tabel-data">
          <thead><tr><th>Nama / username</th><th>NIP</th><th>Peran</th><th>Status</th><th></th></tr></thead>
          <tbody>${baris}</tbody>
        </table></div>` : '<p class="kosong">Tidak ada pengguna yang cocok dengan filter.</p>'}
    </div>
    <div id="hasil-impor"></div>`;

  gambarShell(konten, { judul: 'Pengguna & Guru', aktif: '#/admin/pengguna' });

  document.getElementById('cari').addEventListener('input', (e) => { filterTeks = e.target.value; debounce(muat); });
  document.getElementById('f-peran').addEventListener('change', (e) => { filterPeran = e.target.value; muat(); });
  document.getElementById('f-status').addEventListener('change', (e) => { filterStatus = e.target.value; muat(); });
  document.getElementById('tombol-tambah').addEventListener('click', () => formTambahUbah(null));
  document.getElementById('tombol-impor').addEventListener('click', formImpor);
  document.getElementById('tombol-template').addEventListener('click', unduhTemplatePengguna);

  document.querySelectorAll('[data-edit]').forEach((b) => {
    b.addEventListener('click', () => {
      const u = semua.find((x) => String(x.id_pengguna) === b.dataset.edit);
      if (u) formTambahUbah(u);
    });
  });
  document.querySelectorAll('[data-status]').forEach((b) => {
    b.addEventListener('click', async () => {
      const statusBaru = b.dataset.statusKini === 'aktif' ? 'nonaktif' : 'aktif';
      if (!confirm(`Ubah status akun ini menjadi ${statusBaru}?`)) return;
      const u = semua.find((x) => String(x.id_pengguna) === b.dataset.status);
      try {
        await panggil('simpanPengguna', { mode: 'ubah', id_pengguna: b.dataset.status, nama_lengkap: u.nama_lengkap, nip: u.nip || '', peran: String(u.peran).split(','), status: statusBaru });
        toast('Status diubah.', 'sukses'); segarkan(); await muat();
      } catch (err) { toast(err.message, 'gagal'); }
    });
  });
  document.querySelectorAll('[data-reset]').forEach((b) => {
    b.addEventListener('click', async () => {
      if (!confirm('Reset password akun ini? Password baru wajib diganti saat login pertama.')) return;
      try {
        const r = await panggil('simpanPengguna', { mode: 'reset', id_pengguna: b.dataset.reset });
        if (r.akun_awal) tampilAkunAwal([r.akun_awal], true);
        segarkan(); await muat();
      } catch (err) { toast(err.message, 'gagal'); }
    });
  });
}

function labelPeran(peran) {
  const peta = { admin: 'Admin', standar_penilaian: 'Standar Penilaian', guru: 'Guru', kepsek: 'Kepala Sekolah' };
  return String(peran || '').split(',').map((r) => r.trim()).filter(Boolean)
    .map((r) => `<span class="lencana biasa" style="margin:1px 2px 1px 0">${escape(peta[r] || r)}</span>`).join('');
}

function formTambahUbah(u) {
  const wadah = document.getElementById('form-wadah');
  const centangPeran = DAFTAR_PERAN.map((p) => {
    const aktif = u && String(u.peran).split(',').map((x) => x.trim()).includes(p.nilai);
    return `<label style="display:inline-flex;align-items:center;gap:6px;margin:0 14px 6px 0;font-weight:500">
      <input type="checkbox" name="peran" value="${p.nilai}" ${aktif ? 'checked' : ''} style="accent-color:var(--aksen)"> ${p.label}
    </label>`;
  }).join('');

  wadah.innerHTML = `
    <form id="form-pengguna" class="kartu" style="margin-top:14px;border-color:var(--aksen-garis)" novalidate>
      <h3 style="margin:0 0 12px;font-size:1rem">${u ? 'Edit Akun: ' + escape(u.username) : 'Tambah Akun Baru'}</h3>
      <div class="form-grid">
        <div class="bidang">
          <label for="p-nama">Nama lengkap</label>
          <input type="text" id="p-nama" value="${u ? escape(u.nama_lengkap) : ''}">
        </div>
        <div class="bidang">
          <label for="p-nip">NIP (boleh kosong)</label>
          <input type="text" id="p-nip" value="${u ? escape(u.nip || '') : ''}">
        </div>
        ${u ? '' : `
        <div class="bidang">
          <label for="p-username">Username</label>
          <input type="text" id="p-username" autocomplete="off">
          <p class="petunjuk">Kosongkan bila ingin dibuat dari nama secara otomatis.</p>
        </div>`}
      </div>
      <div class="bidang">
        <label>Peran (boleh lebih dari satu)</label>
        ${centangPeran}
      </div>
      <div class="bilah-alat" style="margin-bottom:0">
        <button class="tombol tombol-utama" type="submit">${ikon('check', 15)} Simpan</button>
        <button class="tombol" type="button" id="p-batal">Batal</button>
      </div>
    </form>`;

  document.getElementById('p-batal').addEventListener('click', () => { wadah.innerHTML = ''; });
  document.getElementById('form-pengguna').addEventListener('submit', async (e) => {
    e.preventDefault();
    const peran = [...document.querySelectorAll('#form-pengguna input[name="peran"]:checked')].map((c) => c.value);
    if (!peran.length) { toast('Pilih minimal satu peran.', 'gagal'); return; }
    const data = {
      mode: u ? 'ubah' : 'tambah',
      id_pengguna: u ? u.id_pengguna : undefined,
      nama_lengkap: document.getElementById('p-nama').value.trim(),
      nip: document.getElementById('p-nip').value.trim(),
      peran: peran,
      username: u ? undefined : (document.getElementById('p-username') || { value: '' }).value.trim()
    };
    try {
      const r = await panggil('simpanPengguna', data);
      wadah.innerHTML = '';
      if (r.akun_awal) tampilAkunAwal([r.akun_awal], true);
      else toast('Pengguna disimpan.', 'sukses');
      segarkan(); await muat();
    } catch (err) { toast(err.message, 'gagal'); }
  });
}

function formImpor() {
  const wadah = document.getElementById('form-wadah');
  wadah.innerHTML = `
    <div class="kartu" style="margin-top:14px;border-color:var(--aksen-garis)">
      <h3 style="margin:0 0 8px;font-size:1rem">Impor Massal Akun</h3>
      <p style="margin:0 0 10px;font-size:.86rem;color:var(--teks-2)">
        Kolom: <strong>nama_lengkap, nip, username (opsional), peran</strong> (dipisah koma, misal: guru, kepsek).
        Semua baris divalidasi dulu; bila ada satu saja bermasalah, tidak ada yang disimpan.
      </p>
      <div class="bidang">
        <input type="file" id="file-impor" accept=".xlsx,.xls,.csv">
      </div>
      <div id="pratinjau"></div>
    </div>`;

  document.getElementById('file-impor').addEventListener('change', async (e) => {
    const file = e.target.files && e.target.files[0];
    if (!file) return;
    let baris;
    try { baris = await bacaBerkasExcel(file); }
    catch (err) { toast(err.message, 'gagal'); return; }
    if (!baris.length) { toast('Berkas kosong.', 'gagal'); return; }
    pratinjauImpor(baris);
  });
}

function pratinjauImpor(baris) {
  const wadah = document.getElementById('pratinjau');
  const dipetakan = baris.map((b) => ({
    nama_lengkap: b.nama_lengkap || b['Nama Lengkap'] || b.nama || '',
    nip: b.nip || b.NIP || '',
    username: b.username || b.Username || '',
    peran: b.peran || b.Peran || ''
  }));

  // Validasi lokal untuk penandaan visual; validasi final tetap di server.
  const tanda = dipetakan.map((b) => {
    const masalah = [];
    if (String(b.nama_lengkap).trim().length < 3) masalah.push('nama terlalu pendek');
    const peran = String(b.peran).split(',').map((x) => x.trim().toLowerCase()).filter(Boolean);
    if (!peran.length) masalah.push('peran kosong');
    return masalah;
  });

  const tr = dipetakan.map((b, i) => `
    <tr class="${tanda[i].length ? 'baris-galat' : ''}">
      <td>${escape(b.nama_lengkap)}</td>
      <td>${escape(b.nip || '-')}</td>
      <td>${escape(b.username || '(otomatis)')}</td>
      <td>${escape(b.peran)}</td>
      <td>${tanda[i].length ? `<span class="pesan-galat-baris">${tanda[i].join(', ')}</span>` : '<span class="lencana aktif">siap</span>'}</td>
    </tr>`).join('');

  wadah.innerHTML = `
    <div class="gulir-tabel" style="margin:10px 0"><table class="tabel-data">
      <thead><tr><th>Nama</th><th>NIP</th><th>Username</th><th>Peran</th><th>Status</th></tr></thead>
      <tbody>${tr}</tbody>
    </table></div>
    <button class="tombol tombol-utama" id="kirim-impor" type="button">
      Impor ${dipetakan.length} baris
    </button>
    <button class="tombol" id="batal-impor" type="button">Batal</button>`;

  document.getElementById('batal-impor').addEventListener('click', () => { wadah.innerHTML = ''; });
  document.getElementById('kirim-impor').addEventListener('click', async () => {
    const tombol = document.getElementById('kirim-impor');
    tombol.disabled = true; tombol.textContent = 'Mengimpor...';
    try {
      const r = await panggil('imporPengguna', { baris: dipetakan });
      if (r.galat_baris && r.galat_baris.length) {
        toast(`${r.galat_baris.length} baris ditolak server. Perbaiki lalu impor ulang.`, 'gagal');
        const daftar = r.galat_baris.map((g) => `<li>Baris ${g.baris}: ${escape(g.pesan)}</li>`).join('');
        wadah.insertAdjacentHTML('afterbegin', `<div class="pesan-galat"><strong>Baris bermasalah:</strong><ul style="margin:6px 0 0;padding-left:20px">${daftar}</ul></div>`);
        tombol.disabled = false; tombol.textContent = `Impor ${dipetakan.length} baris`;
      } else {
        toast(`${r.berhasil} akun diimpor.`, 'sukses');
        document.getElementById('form-wadah').innerHTML = '';
        tampilAkunAwal(r.akun_awal, false);
        segarkan(); await muat();
      }
    } catch (err) {
      toast(err.message, 'gagal');
      tombol.disabled = false; tombol.textContent = `Impor ${dipetakan.length} baris`;
    }
  });
}

function tampilAkunAwal(daftar, satuan) {
  const wadah = document.getElementById('hasil-impor');
  if (!wadah) return;
  const baris = daftar.map((a) => [a.username, a.password_awal, a.nama || '']);
  wadah.innerHTML = `
    <div class="kotak-akun-awal">
      <h3>${satuan ? 'Akun Awal' : 'Daftar Akun Awal'}</h3>
      <p>Password awal di bawah ini hanya ditampilkan SEKALI dan tidak disimpan di server. Unduh atau catat sekarang, lalu bagikan ke masing-masing pengguna. Mereka wajib mengganti password saat login pertama.</p>
      <div class="gulir-tabel"><table class="tabel-data">
        <thead><tr><th>Username</th><th>Password awal</th><th>Nama</th></tr></thead>
        <tbody>${baris.map((r) => `<tr><td><strong>${escape(r[0])}</strong></td><td style="font-family:var(--mono)">${escape(r[1])}</td><td>${escape(r[2])}</td></tr>`).join('')}</tbody>
      </table></div>
      <p style="margin:12px 0 0">
        <button class="tombol tombol-utama" id="unduh-akun" type="button">Unduh sebagai Excel</button>
      </p>
    </div>`;

  document.getElementById('unduh-akun').addEventListener('click', () => {
    unduhExcel('akun-awal.xlsx', ['username', 'password_awal', 'nama'], baris);
  });
}

/* Debounce ringan untuk kotak pencarian. */
let pewaktuDebounce = null;
function debounce(fn) {
  clearTimeout(pewaktuDebounce);
  pewaktuDebounce = setTimeout(fn, 300);
}
