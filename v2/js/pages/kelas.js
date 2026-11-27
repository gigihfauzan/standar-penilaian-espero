/**
 * Kelas: pembuat cepat rombel per tingkat (rentang huruf),
 * daftar kelas, dan penetapan wali kelas dari daftar pengguna.
 */
import { panggil } from '../api.js';
import { ikon, gantiHalaman, toast, escape } from '../ui.js';
import { getMaster, segarkan, pilihTaAktif } from '../master.js';
import { gambarShell } from './beranda.js';

let idTaTerpilih = '';

export async function render() {
  await gambarShell('<div class="memuat-halaman"><div class="spinner"></div><p>Memuat...</p></div>', { judul: 'Kelas & Wali', aktif: '#/admin/kelas' });
  await muat();
}

async function muat() {
  let master;
  try { master = await getMaster(); }
  catch (e) { gambarShell(`<div class="pesan-galat">${escape(e.message)}</div>`, { judul: 'Kelas & Wali', aktif: '#/admin/kelas' }); return; }

  if (!idTaTerpilih) { const ta = pilihTaAktif(master); idTaTerpilih = ta ? String(ta.id_ta) : ''; }
  if (!idTaTerpilih) {
    gambarShell('<div class="pesan-info">Tambahkan tahun ajaran terlebih dahulu di menu Tahun Ajaran.</div>', { judul: 'Kelas & Wali', aktif: '#/admin/kelas' });
    return;
  }

  const opsiTa = master.tahun_ajaran.map((t) =>
    `<option value="${escape(t.id_ta)}" ${String(t.id_ta) === idTaTerpilih ? 'selected' : ''}>${escape(t.nama)}</option>`).join('');

  const kelas = (master.kelas || []).filter((k) => String(k.id_ta) === idTaTerpilih)
    .sort((a, b) => (a.tingkat - b.tingkat) || String(a.rombel).localeCompare(String(b.rombel)));
  const pengguna = master.pengguna || [];

  const baris = kelas.map((k) => {
    const wali = pengguna.find((u) => String(u.id_pengguna) === String(k.id_wali));
    const opsiWali = pengguna.filter((u) => String(u.status) === 'aktif').map((u) =>
      `<option value="${escape(u.id_pengguna)}" ${String(u.id_pengguna) === String(k.id_wali) ? 'selected' : ''}>${escape(u.nama_lengkap)}</option>`).join('');
    return `
      <tr>
        <td><strong>${escape(k.nama_kelas)}</strong></td>
        <td>${escape(k.tingkat)}</td>
        <td>
          <select data-wali-kelas="${escape(k.id_kelas)}" class="pilihan-tema" style="min-width:180px">
            <option value="">(belum ada wali)</option>
            ${opsiWali}
          </select>
          ${wali ? `<div style="font-size:.76rem;color:var(--teks-3);margin-top:2px">Nama dipakai sebagai paraf laporan</div>` : ''}
        </td>
      </tr>`;
  }).join('');

  const konten = `
    <div class="kartu">
      <div class="bilah-alat">
        <div class="bidang kecil">
          <label for="pilih-ta">Tahun ajaran</label>
          <select id="pilih-ta">${opsiTa}</select>
        </div>
      </div>
      <h3 style="margin:14px 0 10px;font-size:1rem">Pembuat Cepat Rombel</h3>
      <form id="form-cepat" class="bilah-alat" novalidate>
        <div class="bidang kecil">
          <label for="tingkat">Tingkat</label>
          <select id="tingkat"><option value="7">7</option><option value="8">8</option><option value="9">9</option></select>
        </div>
        <div class="bidang kecil">
          <label for="dari">Dari rombel</label>
          <select id="dari">${'ABCDEFG'.split('').map((h) => `<option value="${h}">${h}</option>`).join('')}</select>
        </div>
        <div class="bidang kecil">
          <label for="sampai">Sampai rombel</label>
          <select id="sampai"><option>G</option><option>A</option><option>B</option><option>C</option><option>D</option><option>E</option><option>F</option></select>
        </div>
        <button class="tombol tombol-utama" type="submit">${ikon('check', 15)} Buat kelas</button>
      </form>
      <p class="petunjuk">Rombel yang sudah ada pada tingkat yang sama dilewati, tidak diduplikat.</p>
    </div>
    <div class="kartu">
      <h2 style="margin:0 0 12px;font-size:1.05rem">Daftar Kelas (${kelas.length})</h2>
      ${kelas.length ? `
        <div class="gulir-tabel"><table class="tabel-data">
          <thead><tr><th>Kelas</th><th>Tingkat</th><th>Wali kelas</th></tr></thead>
          <tbody>${baris}</tbody>
        </table></div>` : '<p class="kosong">Belum ada kelas pada tahun ajaran ini.</p>'}
    </div>`;

  gambarShell(konten, { judul: 'Kelas & Wali', aktif: '#/admin/kelas' });

  document.getElementById('pilih-ta').addEventListener('change', (e) => { idTaTerpilih = e.target.value; muat(); });
  document.getElementById('form-cepat').addEventListener('submit', async (e) => {
    e.preventDefault();
    try {
      const r = await panggil('simpanKelas', {
        mode: 'cepat', id_ta: idTaTerpilih,
        tingkat: Number(document.getElementById('tingkat').value),
        dari: document.getElementById('dari').value,
        sampai: document.getElementById('sampai').value
      });
      toast(`${r.dibuat} kelas dibuat${r.dilewati ? `, ${r.dilewati} sudah ada` : ''}.`, 'sukses');
      segarkan(); await muat();
    } catch (err) { toast(err.message, 'gagal'); }
  });

  document.querySelectorAll('[data-wali-kelas]').forEach((sel) => {
    sel.addEventListener('change', async () => {
      try {
        await panggil('simpanKelas', { mode: 'ubah_wali', id_kelas: sel.dataset.waliKelas, id_wali: sel.value });
        toast('Wali kelas disimpan.', 'sukses'); segarkan();
      } catch (err) { toast(err.message, 'gagal'); muat(); }
    });
  });
}
