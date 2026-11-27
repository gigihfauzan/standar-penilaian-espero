/**
 * Tahun ajaran: daftar, tambah (format 2026/2027), ubah nama,
 * tetapkan satu tahun aktif.
 */
import { panggil } from '../api.js';
import { ikon, gantiHalaman, toast, escape } from '../ui.js';
import { getMaster, segarkan } from '../master.js';
import { gambarShell } from './beranda.js';

export async function render() {
  await gambarShell('<div class="memuat-halaman"><div class="spinner"></div><p>Memuat...</p></div>', { judul: 'Tahun Ajaran', aktif: '#/admin/tahun-ajaran' });
  await muat();
}

async function muat() {
  let master;
  try { master = await getMaster(true); }
  catch (e) { gambarShell(`<div class="pesan-galat">${escape(e.message)}</div>`, { judul: 'Tahun Ajaran', aktif: '#/admin/tahun-ajaran' }); return; }

  const daftar = master.tahun_ajaran || [];
  const baris = daftar.map((t) => {
    const aktif = String(t.aktif).toUpperCase() === 'TRUE';
    return `
      <tr>
        <td><strong>${escape(t.nama)}</strong></td>
        <td>${aktif ? '<span class="lencana aktif">Aktif</span>' : '<span class="lencana biasa">Nonaktif</span>'}</td>
        <td class="aksi-sel">
          ${aktif ? '' : `<button class="tombol tombol-halus" data-aktifkan="${escape(t.id_ta)}" type="button">Jadikan aktif</button>`}
          <button class="tombol tombol-halus" data-ubah="${escape(t.id_ta)}" data-nama="${escape(t.nama)}" type="button">Ubah nama</button>
        </td>
      </tr>`;
  }).join('');

  const konten = `
    <div class="kartu">
      <h2 style="margin:0 0 12px;font-size:1.05rem">Tambah Tahun Ajaran</h2>
      <form id="form-tambah" class="bilah-alat" novalidate>
        <div class="bidang kecil">
          <label for="ta-nama">Format "2026/2027"</label>
          <input type="text" id="ta-nama" placeholder="2026/2027" pattern="\\d{4}/\\d{4}">
        </div>
        <button class="tombol tombol-utama" type="submit">${ikon('check', 15)} Tambah</button>
      </form>
    </div>
    <div class="kartu">
      <h2 style="margin:0 0 12px;font-size:1.05rem">Daftar Tahun Ajaran</h2>
      ${daftar.length ? `
        <div class="gulir-tabel"><table class="tabel-data">
          <thead><tr><th>Nama</th><th>Status</th><th></th></tr></thead>
          <tbody>${baris}</tbody>
        </table></div>` : '<p class="kosong">Belum ada tahun ajaran. Tambahkan satu untuk memulai.</p>'}
    </div>`;

  gambarShell(konten, { judul: 'Tahun Ajaran', aktif: '#/admin/tahun-ajaran' });

  document.getElementById('form-tambah').addEventListener('submit', async (e) => {
    e.preventDefault();
    const nama = document.getElementById('ta-nama').value.trim();
    if (!/^\d{4}\/\d{4}$/.test(nama)) { toast('Format harus "2026/2027".', 'gagal'); return; }
    try {
      await panggil('simpanTahunAjaran', { mode: 'tambah', nama: nama });
      toast('Tahun ajaran ditambahkan.', 'sukses');
      segarkan(); await muat();
    } catch (err) { toast(err.message, 'gagal'); }
  });

  document.querySelectorAll('[data-aktifkan]').forEach((b) => {
    b.addEventListener('click', async () => {
      try {
        await panggil('simpanTahunAjaran', { mode: 'aktifkan', id_ta: b.dataset.aktifkan });
        toast('Tahun ajaran aktif diubah.', 'sukses');
        segarkan(); await muat();
      } catch (err) { toast(err.message, 'gagal'); }
    });
  });

  document.querySelectorAll('[data-ubah]').forEach((b) => {
    b.addEventListener('click', async () => {
      const namaBaru = prompt('Nama baru (format 2026/2027):', b.dataset.nama);
      if (!namaBaru) return;
      try {
        await panggil('simpanTahunAjaran', { mode: 'ubah', id_ta: b.dataset.ubah, nama: namaBaru.trim() });
        toast('Nama diubah.', 'sukses');
        segarkan(); await muat();
      } catch (err) { toast(err.message, 'gagal'); }
    });
  });
}
