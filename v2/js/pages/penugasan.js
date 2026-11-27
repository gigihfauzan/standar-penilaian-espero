/**
 * Penugasan guru: pilih guru, pilih varian mapel, centang kelas
 * (dengan pintasan "semua kelas tingkat X"), simpan, impor dari Excel,
 * dan lihat ringkasan kelengkapan + beban guru.
 */
import { panggil } from '../api.js';
import { ikon, gantiHalaman, toast, escape } from '../ui.js';
import { getMaster, segarkan, pilihTaAktif } from '../master.js';
import { gambarShell } from './beranda.js';
import { bacaBerkasExcel, unduhTemplatePenugasan } from '../excel.js';

let idTaTerpilih = '';

export async function render() {
  await gambarShell('<div class="memuat-halaman"><div class="spinner"></div><p>Memuat...</p></div>', { judul: 'Penugasan Guru', aktif: '#/admin/penugasan' });
  await muat();
}

async function muat() {
  let master;
  try { master = await getMaster(); }
  catch (e) { gambarShell(`<div class="pesan-galat">${escape(e.message)}</div>`, { judul: 'Penugasan Guru', aktif: '#/admin/penugasan' }); return; }

  if (!idTaTerpilih) { const ta = pilihTaAktif(master); idTaTerpilih = ta ? String(ta.id_ta) : ''; }
  if (!idTaTerpilih) {
    gambarShell('<div class="pesan-info">Tambahkan tahun ajaran terlebih dahulu.</div>', { judul: 'Penugasan Guru', aktif: '#/admin/penugasan' });
    return;
  }

  const opsiTa = master.tahun_ajaran.map((t) =>
    `<option value="${escape(t.id_ta)}" ${String(t.id_ta) === idTaTerpilih ? 'selected' : ''}>${escape(t.nama)}</option>`).join('');

  const guru = (master.pengguna || []).filter((u) =>
    String(u.status) === 'aktif' &&
    (String(u.peran).indexOf('guru') !== -1 || String(u.peran).indexOf('standar_penilaian') !== -1 || String(u.peran).indexOf('admin') !== -1));

  const slot = (master.mapel_slot || []).filter((s) => String(s.id_ta) === idTaTerpilih && String(s.aktif).toUpperCase() === 'TRUE');
  const slotIds = new Set(slot.map((s) => String(s.id_slot)));
  const varian = (master.mapel_varian || []).filter((v) => slotIds.has(String(v.id_slot)));
  const kelas = (master.kelas || []).filter((k) => String(k.id_ta) === idTaTerpilih)
    .sort((a, b) => (a.tingkat - b.tingkat) || String(a.rombel).localeCompare(String(b.rombel)));
  const penugasan = (master.penugasan || []).filter((p) => String(p.id_ta) === idTaTerpilih);

  // Ringkasan kelengkapan: varian x kelas tanpa guru.
  const sudahAda = new Set(penugasan.map((p) => String(p.id_varian) + '|' + String(p.id_kelas)));
  const belum = [];
  varian.forEach((v) => kelas.forEach((k) => {
    if (!sudahAda.has(String(v.id_varian) + '|' + String(k.id_kelas))) {
      const sl = slot.find((s) => String(s.id_slot) === String(v.id_slot));
      belum.push({ slot: sl ? sl.nama : '', varian: v.nama, kelas: k.nama_kelas });
    }
  }));

  // Beban guru.
  const beban = {};
  penugasan.forEach((p) => {
    const u = master.pengguna.find((x) => String(x.id_pengguna) === String(p.id_pengguna));
    const nama = u ? u.nama_lengkap : String(p.id_pengguna);
    beban[nama] = (beban[nama] || 0) + 1;
  });
  const bebanBaris = Object.keys(beban).map((n) => ({ nama: n, jumlah: beban[n] }))
    .sort((a, b) => b.jumlah - a.jumlah);

  // Kelompokkan varian per slot untuk dropdown.
  const grupVarian = slot.map((s) => {
    const vs = varian.filter((v) => String(v.id_slot) === String(s.id_slot));
    if (!vs.length) return '';
    return `<optgroup label="${escape(s.nama)}">${vs.map((v) =>
      `<option value="${escape(v.id_varian)}">${escape(v.nama)}</option>`).join('')}</optgroup>`;
  }).join('');

  const centangKelas = kelas.map((k) =>
    `<label><input type="checkbox" value="${escape(k.id_kelas)}" data-tingkat="${escape(k.tingkat)}"> ${escape(k.nama_kelas)}</label>`).join('');

  const konten = `
    <div class="kartu">
      <div class="bilah-alat">
        <div class="bidang kecil"><label for="pilih-ta">Tahun ajaran</label><select id="pilih-ta">${opsiTa}</select></div>
        <button class="tombol" id="tombol-impor" type="button">Impor dari Excel</button>
        <button class="tombol tombol-halus" id="tombol-template" type="button">Unduh template</button>
      </div>
      <div id="form-wadah"></div>
    </div>

    <div class="kartu">
      <h2 style="margin:0 0 12px;font-size:1.05rem">Ringkasan Kelengkapan</h2>
      ${belum.length ? `
        <div class="pesan-galat" style="margin-bottom:12px"><strong>${belum.length}</strong> kombinasi varian x kelas belum punya guru pengampu.</div>
        <div class="gulir-tabel" style="margin-bottom:12px"><table class="tabel-data">
          <thead><tr><th>Slot</th><th>Varian</th><th>Kelas</th></tr></thead>
          <tbody>${belum.slice(0, 60).map((b) => `<tr><td>${escape(b.slot)}</td><td>${escape(b.varian)}</td><td>${escape(b.kelas)}</td></tr>`).join('')}</tbody>
        </table></div>
        ${belum.length > 60 ? `<p class="petunjuk">Menampilkan 60 pertama dari ${belum.length}.</p>` : ''}`
        : '<div class="pesan-info" style="margin-bottom:0">Semua varian x kelas sudah punya guru. Bagus.</div>'}
    </div>

    <div class="kartu">
      <h2 style="margin:0 0 12px;font-size:1.05rem">Beban Guru</h2>
      ${bebanBaris.length ? `
        <div class="gulir-tabel"><table class="tabel-data">
          <thead><tr><th>Nama</th><th>Jumlah penugasan</th></tr></thead>
          <tbody>${bebanBaris.map((b) => `<tr><td>${escape(b.nama)}</td><td class="angka">${b.jumlah}</td></tr>`).join('')}</tbody>
        </table></div>` : '<p class="kosong">Belum ada penugasan.</p>'}
    </div>`;

  // Panel input penugasan di bagian atas.
  const panel = `
    <div class="kartu" style="border-color:var(--aksen-garis)">
      <h3 style="margin:0 0 12px;font-size:1rem">Tetapkan Penugasan</h3>
      <div class="form-grid">
        <div class="bidang">
          <label for="pilih-guru">Guru</label>
          <select id="pilih-guru">${guru.map((u) => `<option value="${escape(u.id_pengguna)}">${escape(u.nama_lengkap)}</option>`).join('')}</select>
        </div>
        <div class="bidang">
          <label for="pilih-varian">Varian mapel</label>
          <select id="pilih-varian">${grupVarian}</select>
        </div>
      </div>
      <div class="bidang">
        <label>Kelas yang diampu</label>
        <div class="daftar-centang" id="daftar-kelas">${centangKelas}</div>
        <p class="petunjuk">Pintasan:
          <button class="tombol tombol-halus" data-pilih-tingkat="7" type="button">Semua tingkat 7</button>
          <button class="tombol tombol-halus" data-pilih-tingkat="8" type="button">Semua tingkat 8</button>
          <button class="tombol tombol-halus" data-pilih-tingkat="9" type="button">Semua tingkat 9</button>
        </p>
      </div>
      <div class="bilah-alat" style="margin-top:10px;margin-bottom:0">
        <button class="tombol tombol-utama" id="tombol-simpan-tugas" type="button">
          ${ikon('check', 15)} Simpan Penugasan
        </button>
        <button class="tombol tombol-halus" id="tombol-bersih-centang" type="button">Kosongkan pilihan</button>
      </div>
    </div>`;

  gambarShell(konten, { judul: 'Penugasan Guru', aktif: '#/admin/penugasan' });

  const formWadah = document.getElementById('form-wadah');
  if (formWadah) formWadah.innerHTML = panel;

  document.getElementById('pilih-ta').addEventListener('change', (e) => { idTaTerpilih = e.target.value; muat(); });
  document.getElementById('tombol-template').addEventListener('click', unduhTemplatePenugasan);
  document.getElementById('tombol-impor').addEventListener('click', formImpor);

  // Pintasan pilih kelas per tingkat.
  document.querySelectorAll('[data-pilih-tingkat]').forEach((b) => {
    b.addEventListener('click', () => {
      const tingkat = b.dataset.pilihTingkat;
      const kotak = document.querySelectorAll(`#daftar-kelas input[data-tingkat="${tingkat}"]`);
      const semuaTercentang = Array.from(kotak).every((c) => c.checked);
      kotak.forEach((c) => { c.checked = !semuaTercentang; });
    });
  });

  document.getElementById('tombol-bersih-centang').addEventListener('click', () => {
    document.querySelectorAll('#daftar-kelas input').forEach((c) => { c.checked = false; });
  });

  // Prefill penugasan yang sudah ada saat guru/varian berganti.
  const prefill = () => {
    const guruId = document.getElementById('pilih-guru').value;
    const varianId = document.getElementById('pilih-varian').value;
    document.querySelectorAll('#daftar-kelas input').forEach((c) => {
      c.checked = penugasan.some((p) => String(p.id_pengguna) === guruId && String(p.id_varian) === varianId && String(p.id_kelas) === c.value);
    });
  };
  document.getElementById('pilih-guru').addEventListener('change', prefill);
  document.getElementById('pilih-varian').addEventListener('change', prefill);
  prefill();

  document.getElementById('tombol-simpan-tugas').addEventListener('click', async () => {
    const guruId = document.getElementById('pilih-guru').value;
    const varianId = document.getElementById('pilih-varian').value;
    const dipilih = Array.from(document.querySelectorAll('#daftar-kelas input:checked')).map((c) => c.value);
    try {
      const r = await panggil('simpanPenugasan', {
        id_ta: idTaTerpilih, id_pengguna: guruId, id_varian: varianId, id_kelas: dipilih
      });
      toast(`Penugasan disimpan (${r.jumlah} kelas).`, 'sukses');
      segarkan(); await muat();
    } catch (err) { toast(err.message, 'gagal'); }
  });
}

function formImpor() {
  const wadah = document.getElementById('form-wadah');
  wadah.innerHTML = `
    <div class="kartu" style="border-color:var(--aksen-garis)">
      <h3 style="margin:0 0 8px;font-size:1rem">Impor Penugasan dari Excel</h3>
      <p style="margin:0 0 10px;font-size:.86rem;color:var(--teks-2)">
        Kolom: <strong>username (atau NIP), mapel, kelas</strong>.
        Kolom mapel diisi nama varian, misal "Matematika" atau "Seni Budaya".
        Kolom kelas berupa daftar dipisah koma, misal "7A, 7B, 7C".
        Semua baris divalidasi dulu; bila ada satu saja bermasalah, tidak ada yang disimpan.
      </p>
      <div class="bidang">
        <input type="file" id="file-impor-tugas" accept=".xlsx,.xls,.csv">
      </div>
      <div id="pratinjau-tugas"></div>
    </div>`;

  document.getElementById('file-impor-tugas').addEventListener('change', async (e) => {
    const file = e.target.files && e.target.files[0];
    if (!file) return;
    let baris;
    try { baris = await bacaBerkasExcel(file); }
    catch (err) { toast(err.message, 'gagal'); return; }
    if (!baris.length) { toast('Berkas kosong.', 'gagal'); return; }
    pratinjauImporTugas(baris);
  });
}

function pratinjauImporTugas(baris) {
  const wadah = document.getElementById('pratinjau-tugas');
  const dipetakan = baris.map((b) => ({
    username: b.username || b.Username || b.nip || b.NIP || '',
    mapel: b.mapel || b.Mapel || b.varian || b.Varian || '',
    kelas: b.kelas || b.Kelas || ''
  }));

  const tr = dipetakan.map((b) => {
    const masalah = [];
    if (!String(b.username).trim()) masalah.push('username kosong');
    if (!String(b.mapel).trim()) masalah.push('mapel kosong');
    if (!String(b.kelas).trim()) masalah.push('kelas kosong');
    return `
      <tr class="${masalah.length ? 'baris-galat' : ''}">
        <td>${escape(b.username)}</td>
        <td>${escape(b.mapel)}</td>
        <td>${escape(b.kelas)}</td>
        <td>${masalah.length ? `<span class="pesan-galat-baris">${masalah.join(', ')}</span>` : '<span class="lencana aktif">siap</span>'}</td>
      </tr>`;
  }).join('');

  wadah.innerHTML = `
    <div class="gulir-tabel" style="margin:10px 0"><table class="tabel-data">
      <thead><tr><th>Username/NIP</th><th>Mapel/Varian</th><th>Kelas</th><th>Status</th></tr></thead>
      <tbody>${tr}</tbody>
    </table></div>
    <button class="tombol tombol-utama" id="kirim-impor-tugas" type="button">Impor ${dipetakan.length} baris</button>
    <button class="tombol" id="batal-impor-tugas" type="button">Batal</button>`;

  document.getElementById('batal-impor-tugas').addEventListener('click', () => { wadah.innerHTML = ''; });
  document.getElementById('kirim-impor-tugas').addEventListener('click', async () => {
    const tombol = document.getElementById('kirim-impor-tugas');
    tombol.disabled = true; tombol.textContent = 'Mengimpor...';
    try {
      const r = await panggil('imporPenugasan', { id_ta: idTaTerpilih, baris: dipetakan });
      if (r.galat_baris && r.galat_baris.length) {
        toast(`${r.galat_baris.length} baris ditolak server.`, 'gagal');
        const daftar = r.galat_baris.map((g) => `<li>Baris ${g.baris}: ${escape(g.pesan)}</li>`).join('');
        wadah.insertAdjacentHTML('afterbegin', `<div class="pesan-galat"><strong>Baris bermasalah:</strong><ul style="margin:6px 0 0;padding-left:20px">${daftar}</ul></div>`);
        tombol.disabled = false; tombol.textContent = `Impor ${dipetakan.length} baris`;
      } else {
        toast(`${r.berhasil} penugasan diimpor.`, 'sukses');
        document.getElementById('form-wadah').innerHTML = '';
        segarkan(); await muat();
      }
    } catch (err) {
      toast(err.message, 'gagal');
      tombol.disabled = false; tombol.textContent = `Impor ${dipetakan.length} baris`;
    }
  });
}
