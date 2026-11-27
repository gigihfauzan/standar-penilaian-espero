/**
 * Mapel & varian: slot per tahun ajaran dan tingkat, varian per slot,
 * muat contoh 11 slot, dan salin dari tahun ajaran sebelumnya.
 */
import { panggil } from '../api.js';
import { ikon, gantiHalaman, toast, escape } from '../ui.js';
import { getMaster, segarkan, pilihTaAktif } from '../master.js';
import { gambarShell } from './beranda.js';

let idTaTerpilih = '';
let tingkatTerpilih = 7;

export async function render() {
  await gambarShell('<div class="memuat-halaman"><div class="spinner"></div><p>Memuat...</p></div>', { judul: 'Mapel & Varian', aktif: '#/admin/mapel' });
  await muat();
}

async function muat() {
  let master;
  try { master = await getMaster(); }
  catch (e) { gambarShell(`<div class="pesan-galat">${escape(e.message)}</div>`, { judul: 'Mapel & Varian', aktif: '#/admin/mapel' }); return; }

  if (!idTaTerpilih) { const ta = pilihTaAktif(master); idTaTerpilih = ta ? String(ta.id_ta) : ''; }
  if (!idTaTerpilih) {
    gambarShell('<div class="pesan-info">Tambahkan tahun ajaran terlebih dahulu di menu Tahun Ajaran.</div>', { judul: 'Mapel & Varian', aktif: '#/admin/mapel' });
    return;
  }

  const opsiTa = master.tahun_ajaran.map((t) =>
    `<option value="${escape(t.id_ta)}" ${String(t.id_ta) === idTaTerpilih ? 'selected' : ''}>${escape(t.nama)}</option>`).join('');

  const slot = (master.mapel_slot || [])
    .filter((s) => String(s.id_ta) === idTaTerpilih && Number(s.tingkat) === tingkatTerpilih)
    .sort((a, b) => (a.urutan - b.urutan));
  const varian = master.mapel_varian || [];

  const baris = slot.map((s) => {
    const vs = varian.filter((v) => String(v.id_slot) === String(s.id_slot));
    const chips = vs.map((v) => `
      <span class="chip-varian">${escape(v.nama)}
        <button data-hapus-varian="${escape(v.id_varian)}" data-id-slot="${escape(s.id_slot)}" title="Hapus varian" type="button">x</button>
      </span>`).join('');
    const varianLain = varian.some((v) => String(v.id_slot) === String(s.id_slot));
    return `
      <tr>
        <td><strong>${escape(s.kode)}</strong></td>
        <td>${escape(s.nama)}</td>
        <td>${escape(s.singkatan)}</td>
        <td class="angka">${escape(s.urutan)}</td>
        <td><span class="lencana ${String(s.aktif).toUpperCase() === 'TRUE' ? 'aktif' : 'nonaktif'}">${String(s.aktif).toUpperCase() === 'TRUE' ? 'aktif' : 'nonaktif'}</span></td>
        <td>
          <div class="panel-varian">${chips || '<span class="kosong">belum ada varian</span>'}</div>
          <form class="bilah-alat" style="margin:8px 0 0" data-form-varian="${escape(s.id_slot)}">
            <div class="bidang kecil" style="flex:1">
              <input type="text" placeholder="Nama varian baru" aria-label="Nama varian baru">
            </div>
            <button class="tombol tombol-halus" type="submit">Tambah varian</button>
          </form>
        </td>
        <td class="aksi-sel">
          <button class="tombol tombol-halus" data-edit-slot="${escape(s.id_slot)}" type="button">Edit</button>
        </td>
      </tr>`;
  }).join('');

  const konten = `
    <div class="kartu">
      <div class="bilah-alat">
        <div class="bidang kecil"><label for="pilih-ta">Tahun ajaran</label><select id="pilih-ta">${opsiTa}</select></div>
        <div class="bidang kecil"><label for="pilih-tingkat">Tingkat</label>
          <select id="pilih-tingkat">${[7, 8, 9].map((t) => `<option value="${t}" ${t === tingkatTerpilih ? 'selected' : ''}>${t}</option>`).join('')}</select>
        </div>
        <button class="tombol" id="tombol-contoh" type="button">Muat contoh 11 slot</button>
        <button class="tombol" id="tombol-salin" type="button">Salin dari tahun ajaran lain</button>
        <button class="tombol tombol-utama" id="tombol-tambah-slot" type="button" style="margin-left:auto">Tambah slot</button>
      </div>
      <div id="form-wadah"></div>
    </div>
    <div class="kartu">
      <h2 style="margin:0 0 12px;font-size:1.05rem">Slot Mapel Tingkat ${tingkatTerpilih} (${slot.length})</h2>
      ${slot.length ? `
        <div class="gulir-tabel"><table class="tabel-data">
          <thead><tr><th>Kode</th><th>Nama</th><th>Singkatan</th><th>Urutan</th><th>Status</th><th>Varian</th><th></th></tr></thead>
          <tbody>${baris}</tbody>
        </table></div>` : '<p class="kosong">Belum ada slot pada tingkat ini. Gunakan "Muat contoh 11 slot" atau tambah manual.</p>'}
    </div>`;

  gambarShell(konten, { judul: 'Mapel & Varian', aktif: '#/admin/mapel' });

  document.getElementById('pilih-ta').addEventListener('change', (e) => { idTaTerpilih = e.target.value; muat(); });
  document.getElementById('pilih-tingkat').addEventListener('change', (e) => { tingkatTerpilih = Number(e.target.value); muat(); });
  document.getElementById('tombol-tambah-slot').addEventListener('click', () => formSlot(null));
  document.getElementById('tombol-contoh').addEventListener('click', async () => {
    if (!confirm(`Pasang contoh 11 slot pada tingkat ${tingkatTerpilih}? Slot yang sudah ada tidak diubah.`)) return;
    try {
      const r = await panggil('muatContohSlot', { id_ta: idTaTerpilih, tingkat: tingkatTerpilih });
      toast(`${r.slot_dibuat} slot & ${r.varian_dibuat} varian dibuat.`, 'sukses');
      segarkan(); await muat();
    } catch (err) { toast(err.message, 'gagal'); }
  });
  document.getElementById('tombol-salin').addEventListener('click', async () => {
    const asal = prompt('Salin dari tahun ajaran (nama, misal 2025/2026):');
    if (!asal) return;
    const sumber = master.tahun_ajaran.find((t) => String(t.nama) === asal.trim());
    if (!sumber) { toast('Tahun ajaran asal tidak ditemukan.', 'gagal'); return; }
    try {
      const r = await panggil('salinMapel', { dari_ta: String(sumber.id_ta), ke_ta: idTaTerpilih, tingkat: tingkatTerpilih });
      toast(`${r.slot_dibuat} slot & ${r.varian_dibuat} varian disalin.`, 'sukses');
      segarkan(); await muat();
    } catch (err) { toast(err.message, 'gagal'); }
  });

  document.querySelectorAll('[data-edit-slot]').forEach((b) => {
    b.addEventListener('click', () => {
      const s = slot.find((x) => String(x.id_slot) === b.dataset.editSlot);
      if (s) formSlot(s);
    });
  });

  document.querySelectorAll('[data-form-varian]').forEach((f) => {
    f.addEventListener('submit', async (e) => {
      e.preventDefault();
      const input = f.querySelector('input');
      if (!input.value.trim()) return;
      try {
        await panggil('simpanMapel', { mode: 'simpan_varian', id_slot: f.dataset.formVarian, nama: input.value.trim() });
        toast('Varian ditambahkan.', 'sukses'); segarkan(); await muat();
      } catch (err) { toast(err.message, 'gagal'); }
    });
  });

  document.querySelectorAll('[data-hapus-varian]').forEach((b) => {
    b.addEventListener('click', async () => {
      if (!confirm('Hapus varian ini?')) return;
      try {
        await panggil('simpanMapel', { mode: 'hapus_varian', id_varian: b.dataset.hapusVarian, id_slot: b.dataset.idSlot });
        toast('Varian dihapus.', 'sukses'); segarkan(); await muat();
      } catch (err) { toast(err.message, 'gagal'); }
    });
  });
}

function formSlot(s) {
  const wadah = document.getElementById('form-wadah');
  wadah.innerHTML = `
    <form id="form-slot" class="kartu" style="margin-top:14px;border-color:var(--aksen-garis)" novalidate>
      <h3 style="margin:0 0 12px;font-size:1rem">${s ? 'Edit Slot: ' + escape(s.nama) : 'Tambah Slot Mapel'}</h3>
      <div class="form-grid">
        <div class="bidang"><label for="s-kode">Kode</label><input type="text" id="s-kode" value="${s ? escape(s.kode) : ''}"></div>
        <div class="bidang"><label for="s-nama">Nama lengkap</label><input type="text" id="s-nama" value="${s ? escape(s.nama) : ''}"></div>
        <div class="bidang"><label for="s-singkatan">Singkatan</label><input type="text" id="s-singkatan" value="${s ? escape(s.singkatan) : ''}"></div>
        <div class="bidang"><label for="s-urutan">Urutan tampil</label><input type="number" id="s-urutan" value="${s ? escape(s.urutan) : slotBerikutnya()}"></div>
      </div>
      <div class="bidang">
        <label style="display:inline-flex;align-items:center;gap:8px;font-weight:500">
          <input type="checkbox" id="s-aktif" ${!s || String(s.aktif).toUpperCase() === 'TRUE' ? 'checked' : ''} style="accent-color:var(--aksen)"> Slot aktif
        </label>
      </div>
      ${s ? '' : '<p class="petunjuk">Slot baru otomatis mendapat satu varian bawaan senama dengan slot.</p>'}
      <div class="bilah-alat" style="margin-bottom:0">
        <button class="tombol tombol-utama" type="submit">${ikon('check', 15)} Simpan</button>
        <button class="tombol" type="button" id="s-batal">Batal</button>
      </div>
    </form>`;

  function slotBerikutnya() { return 1; }
  document.getElementById('s-batal').addEventListener('click', () => { wadah.innerHTML = ''; });
  document.getElementById('form-slot').addEventListener('submit', async (e) => {
    e.preventDefault();
    try {
      await panggil('simpanMapel', {
        mode: 'simpan_slot',
        id_slot: s ? s.id_slot : undefined,
        id_ta: idTaTerpilih, tingkat: tingkatTerpilih,
        kode: document.getElementById('s-kode').value.trim(),
        nama: document.getElementById('s-nama').value.trim(),
        singkatan: document.getElementById('s-singkatan').value.trim(),
        urutan: Number(document.getElementById('s-urutan').value || 0),
        aktif: document.getElementById('s-aktif').checked
      });
      toast('Slot disimpan.', 'sukses'); wadah.innerHTML = ''; segarkan(); await muat();
    } catch (err) { toast(err.message, 'gagal'); }
  });
}
