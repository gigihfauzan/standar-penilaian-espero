// Wizard Naik Kelas (khusus admin; dicek juga di server). Selalu: pratinjau -> konfirmasi -> jalankan -> (dapat dibatalkan).
import { panggilApi } from '../api.js';
import { el, ikon, segarkanIkon, medan, tampilMemuat, tampilGalat, tampilKosong, toast } from '../ui.js';
import { konfirmasi } from '../dialog.js';
import { bacaBerkas, petakanKolom } from '../excel.js';
import { muatTA, jalankan } from '../master-bersama.js';

const MODE = [
  { id: 'tujuh_ke_delapan', label: 'Kelas 7 → 8', ket: 'Penempatan rombel baru dari berkas Excel (NISN/NIS dan rombel baru). Varian Seni/Prakarya tidak berubah.' },
  { id: 'delapan_ke_sembilan', label: 'Kelas 8 → 9', ket: 'Dikembalikan persis ke rombel kelas 7 (7A menjadi 9A) berdasarkan riwayat kelas. Siswa tanpa riwayat kelas 7 (pindahan) masuk daftar "perlu ditempatkan manual".' },
  { id: 'lulus', label: 'Kelas 9 → Lulus', ket: 'Status siswa aktif kelas 9 menjadi lulus. Data nilai tidak dihapus.' },
  { id: 'manual', label: 'Manual (kasus khusus)', ket: 'Tempatkan siswa tertentu ke kelas pada tahun ajaran tujuan (pindahan, tinggal kelas, dan sebagainya).' }
];
const NAMA_JENIS = Object.fromEntries(MODE.map((m) => [m.id, m.label]));
const hariIniLokal = () => new Date().toLocaleDateString('sv-SE');

export async function renderNaikKelas(wadah) {
  tampilMemuat(wadah);
  let daftarTA;
  try { daftarTA = await muatTA(); } catch (e) { tampilGalat(wadah, e.message, () => renderNaikKelas(wadah)); return; }
  if (!daftarTA.length) { tampilKosong(wadah, 'Belum ada tahun ajaran', 'Tambahkan tahun ajaran terlebih dahulu.', 'calendar'); return; }

  const aktif = daftarTA.find((t) => t.aktif === 'ya') || daftarTA[0];
  const st = {
    mode: 'tujuh_ke_delapan', taAsal: aktif.id_ta,
    taTujuan: (daftarTA.find((t) => t.nama > aktif.nama) || daftarTA.find((t) => t.id_ta !== aktif.id_ta) || aktif).id_ta,
    baris: null, namaBerkas: '', tanggalLulus: hariIniLokal(),
    kandidat: [], kelasTujuan: [], kelasManual: '', pilih: new Set(), cari: ''
  };
  const kartuAtur = el('div', { class: 'kartu' });
  const kartuHasil = el('div');
  const kartuBatch = el('div', { class: 'kartu' });
  wadah.replaceChildren(el('h1', {}, 'Naik Kelas dan Perpindahan Rombel'),
    el('p', {}, 'Riwayat rombel tidak pernah dihapus. Setiap operasi mendapat nomor batch dan dapat dibatalkan selama belum ada data nilai di tahun ajaran tujuan.'),
    kartuAtur, kartuHasil, kartuBatch);
  gambarAtur();
  muatBatch();

  const opsiTA = () => daftarTA.map((t) => el('option', { value: t.id_ta }, t.nama + (t.aktif === 'ya' ? ' (aktif)' : '')));

  // ---------- Pengaturan ----------
  function gambarAtur() {
    const pakaiAsal = st.mode !== 'manual';
    const pakaiTujuan = st.mode !== 'lulus';
    const selAsal = el('select', { id: 'nk-asal', onchange: (e) => { st.taAsal = e.target.value; kartuHasil.replaceChildren(); } }, opsiTA());
    selAsal.value = st.taAsal;
    const selTujuan = el('select', { id: 'nk-tujuan', onchange: (e) => { st.taTujuan = e.target.value; kartuHasil.replaceChildren(); if (st.mode === 'manual') muatManual(); } }, opsiTA());
    selTujuan.value = st.taTujuan;

    let khusus = null;
    if (st.mode === 'tujuh_ke_delapan') {
      const berkas = el('input', { type: 'file', accept: '.xlsx,.xls,.csv', hidden: true, onchange: async (e) => {
        const f = e.target.files[0]; e.target.value = ''; if (!f) return;
        try {
          const rows = await bacaBerkas(f, { mentah: true });
          st.baris = petakanKolom(rows, { kunci: ['nisn', 'nis', 'nisn/nis', 'nisn atau nis'], rombel: ['rombel baru', 'rombel', 'kelas baru', 'kelas'] }, ['kunci', 'rombel']);
          if (!st.baris.length) throw new Error('Tidak ada baris data pada berkas.');
          st.namaBerkas = f.name; kartuHasil.replaceChildren(); gambarAtur();
        } catch (err) { st.baris = null; st.namaBerkas = ''; toast(err.message, 'galat'); gambarAtur(); }
      } });
      khusus = el('div', {}, medan('Berkas penempatan baru', el('div', { class: 'logo-aksi' },
        el('button', { type: 'button', class: 'tombol-sekunder', onclick: () => berkas.click() }, ikon('upload'), 'Pilih berkas Excel'),
        el('span', {}, st.baris ? st.namaBerkas + ' (' + st.baris.length + ' baris)' : 'Belum ada berkas'), berkas),
        'Kolom: NISN (atau NIS) dan Rombel baru (mis. 8C atau cukup C). Siswa kelas 7 yang tidak ada di berkas masuk daftar pengecualian.'));
    } else if (st.mode === 'lulus') {
      const tgl = el('input', { type: 'date', id: 'nk-lulus', value: st.tanggalLulus, onchange: (e) => { st.tanggalLulus = e.target.value; } });
      khusus = medan('Tanggal lulus', tgl);
    } else if (st.mode === 'manual') {
      khusus = el('div', { id: 'nk-manual' }, el('p', { class: 'petunjuk' }, 'Memuat…'));
    }

    kartuAtur.replaceChildren(el('h2', {}, '1. Pilih operasi'),
      el('div', { class: 'pilihan-mode', role: 'radiogroup', 'aria-label': 'Mode naik kelas' }, MODE.map((m) =>
        el('label', { class: 'cek' }, el('input', { type: 'radio', name: 'mode', value: m.id, checked: st.mode === m.id,
          onchange: () => { st.mode = m.id; kartuHasil.replaceChildren(); gambarAtur(); } }),
          el('span', {}, el('strong', {}, m.label), el('div', { class: 'petunjuk' }, m.ket))))),
      el('div', { class: 'grid-2' }, pakaiAsal ? medan('Tahun ajaran asal', selAsal) : null, pakaiTujuan ? medan('Tahun ajaran tujuan', selTujuan) : null),
      khusus,
      el('div', { style: 'margin-top:1rem' }, el('button', { type: 'button', class: 'tombol', onclick: (ev) => jalankan(ev.currentTarget, buatPratinjau) }, ikon('search'), '2. Buat pratinjau')));
    if (st.mode === 'manual') muatManual();
    segarkanIkon();
  }

  // ---------- Mode manual: daftar kandidat ----------
  async function muatManual() {
    const wadahManual = document.getElementById('nk-manual');
    if (!wadahManual) return;
    try {
      const [k, c] = await Promise.all([panggilApi('naik_kandidat', { ta_tujuan: st.taTujuan }), panggilApi('kelas_daftar', { id_ta: st.taTujuan })]);
      st.kandidat = k.daftar; st.kelasTujuan = c.daftar;
      if (!st.kelasTujuan.some((x) => x.id_kelas === st.kelasManual)) st.kelasManual = '';
      st.pilih = new Set([...st.pilih].filter((id) => st.kandidat.some((x) => x.id_siswa === id)));
      gambarManual();
    } catch (e) { wadahManual.replaceChildren(el('div', { class: 'pesan-galat', role: 'alert' }, e.message)); }
  }

  function gambarManual() {
    const wadahManual = document.getElementById('nk-manual');
    if (!wadahManual) return;
    const kelas = el('select', { id: 'nk-kelas', onchange: (e) => { st.kelasManual = e.target.value; } },
      el('option', { value: '' }, '— pilih kelas tujuan —'),
      ['7', '8', '9'].map((t) => el('optgroup', { label: 'Kelas ' + t }, st.kelasTujuan.filter((k) => k.tingkat === t).map((k) => el('option', { value: k.id_kelas }, k.nama_kelas)))));
    kelas.value = st.kelasManual;
    const daftar = el('div', { class: 'kotak-gulir' });
    const info = el('div', { class: 'petunjuk', role: 'status' });
    function isiDaftar() {
      const q = st.cari.trim().toLowerCase();
      const tampil = st.kandidat.filter((s) => !q || [s.nama, s.nisn, s.nis].some((v) => String(v || '').toLowerCase().includes(q)));
      daftar.replaceChildren(...(tampil.length ? tampil.slice(0, 200).map((s) => el('label', { class: 'cek', style: 'margin-bottom:.3rem' },
        el('input', { type: 'checkbox', checked: st.pilih.has(s.id_siswa), onchange: (e) => { if (e.target.checked) st.pilih.add(s.id_siswa); else st.pilih.delete(s.id_siswa); info.textContent = st.pilih.size + ' siswa dipilih'; } }),
        s.nama + ' · ' + (s.nisn || s.nis || '-') + ' · kelas terakhir: ' + s.kelas_terakhir))
        : [el('p', { class: 'petunjuk' }, 'Tidak ada siswa aktif yang belum ditempatkan pada tahun ajaran tujuan.')]));
      info.textContent = st.pilih.size + ' siswa dipilih' + (tampil.length > 200 ? ' · menampilkan 200 pertama, gunakan pencarian' : '');
    }
    wadahManual.replaceChildren(
      medan('Kelas tujuan', kelas),
      el('div', { class: 'bar-alat' }, el('input', { type: 'search', 'aria-label': 'Cari siswa', placeholder: 'Cari nama, NISN, atau NIS', value: st.cari, oninput: (e) => { st.cari = e.target.value; isiDaftar(); } })),
      daftar, info);
    isiDaftar();
  }

  // ---------- Pratinjau dan jalankan ----------
  function muatan() {
    const p = { mode: st.mode, ta_asal: st.mode === 'manual' ? '' : st.taAsal, ta_tujuan: st.mode === 'lulus' ? '' : st.taTujuan };
    if (st.mode === 'tujuh_ke_delapan') p.baris = st.baris;
    if (st.mode === 'lulus') p.tanggal_lulus = st.tanggalLulus;
    if (st.mode === 'manual') p.penempatan = [...st.pilih].map((id) => ({ id_siswa: id, id_kelas: st.kelasManual }));
    return p;
  }

  async function buatPratinjau() {
    if (st.mode !== 'manual' && st.mode !== 'lulus' && st.taAsal === st.taTujuan) { toast('Tahun ajaran asal dan tujuan harus berbeda.', 'galat'); return; }
    if (st.mode === 'tujuh_ke_delapan' && !st.baris) { toast('Pilih berkas penempatan terlebih dahulu.', 'galat'); return; }
    if (st.mode === 'manual' && (!st.kelasManual || !st.pilih.size)) { toast('Pilih kelas tujuan dan minimal satu siswa.', 'galat'); return; }
    const d = await panggilApi('naik_pratinjau', muatan());
    tampilPratinjau(d);
  }

  const tabelHitung = (judul, daftar) => el('div', {}, el('h3', {}, judul),
    el('div', { class: 'tabel-bungkus' }, el('table', { class: 'tabel tabel-kecil' },
      el('thead', {}, el('tr', {}, el('th', {}, 'Kelas'), el('th', {}, 'Jumlah'))),
      el('tbody', {}, daftar.length ? daftar.map((x) => el('tr', {}, el('td', {}, x.nama), el('td', {}, String(x.jumlah)))) : [el('tr', {}, el('td', { colspan: 2 }, '-'))]))));

  function tampilPratinjau(d) {
    const jalan = el('button', { type: 'button', class: 'tombol', disabled: d.jumlah === 0, onclick: (ev) => jalankanBatch(ev.currentTarget, d) }, ikon('check-circle'), '3. Jalankan');
    kartuHasil.replaceChildren(el('div', { class: 'kartu' }, el('h2', {}, 'Pratinjau: ' + NAMA_JENIS[d.mode]),
      el('p', { role: 'status' }, el('strong', {}, d.jumlah + ' siswa'), ' akan diproses' + (d.sudah ? ' · ' + d.sudah + ' sudah ditempatkan di tahun ajaran tujuan (dilewati)' : '') + '.'),
      el('div', { class: 'dua-kolom' }, tabelHitung('Dari kelas', d.ringkas.asal), tabelHitung('Ke kelas', d.ringkas.tujuan)),
      d.pengecualian.length ? el('div', { class: 'peringatan-kotak', role: 'alert' },
        el('strong', {}, d.pengecualian.length + ' siswa TIDAK akan ditempatkan (perlu ditempatkan manual):'),
        el('ul', { class: 'daftar-lengkap' }, d.pengecualian.map((x) => el('li', {}, x.nama + ' (' + x.kelas_asal + '): ' + x.alasan)))) : null,
      d.galat_berkas.length ? el('div', { class: 'peringatan-kotak', role: 'alert' },
        el('strong', {}, d.galat_berkas.length + ' baris berkas bermasalah (dilewati):'),
        el('ul', { class: 'daftar-lengkap' }, d.galat_berkas.map((x) => el('li', {}, 'Baris ' + x.no + ': ' + x.pesan)))) : null,
      d.peringatan.length ? el('div', { class: 'catatan' },
        el('strong', {}, d.peringatan.length + ' siswa tetap ditempatkan tetapi perlu dilengkapi:'),
        el('ul', { class: 'daftar-lengkap' }, d.peringatan.map((x) => el('li', {}, x.nama + ': ' + x.alasan)))) : null,
      el('details', {}, el('summary', {}, 'Lihat daftar lengkap (' + d.rencana.length + ')'),
        el('div', { class: 'tabel-bungkus kotak-gulir' }, el('table', { class: 'tabel tabel-kecil' },
          el('thead', {}, el('tr', {}, ['Nama', 'Dari', 'Ke'].map((h) => el('th', {}, h)))),
          el('tbody', {}, d.rencana.map((x) => el('tr', {}, el('td', {}, x.nama), el('td', {}, x.dari), el('td', {}, x.ke))))))),
      el('div', { style: 'margin-top:1rem' }, jalan)));
    kartuHasil.scrollIntoView({ behavior: 'smooth' });
    segarkanIkon();
  }

  async function jalankanBatch(tombol, d) {
    const pesan = d.jumlah + ' siswa akan diproses.' + (d.pengecualian.length ? ' ' + d.pengecualian.length + ' siswa TIDAK ditempatkan dan perlu ditempatkan manual.' : '') +
      ' Operasi ini dapat dibatalkan selama belum ada data nilai di tahun ajaran tujuan.';
    if (!(await konfirmasi('Jalankan ' + NAMA_JENIS[d.mode] + '?', pesan, 'Ya, jalankan'))) return;
    const r = await jalankan(tombol, () => panggilApi('naik_jalankan', { ...muatan(), konfirmasi: true }));
    if (!r) return;
    toast('Selesai: ' + r.jumlah + ' siswa diproses (batch ' + r.id_batch + ').', 'sukses');
    kartuHasil.replaceChildren(el('div', { class: 'catatan', role: 'status' }, 'Selesai. ' + r.jumlah + ' siswa diproses. ' +
      (r.pengecualian ? r.pengecualian + ' siswa belum ditempatkan: buka Data Siswa > filter "(belum ditempatkan)". ' : '') +
      (r.peringatan ? r.peringatan + ' siswa perlu dilengkapi varian-nya.' : '')));
    muatBatch();
  }

  // ---------- Riwayat batch ----------
  async function muatBatch() {
    kartuBatch.replaceChildren(el('h2', {}, 'Riwayat operasi'), el('p', { class: 'petunjuk' }, 'Memuat…'));
    try {
      const d = await panggilApi('naik_batch_daftar');
      kartuBatch.replaceChildren(el('h2', {}, 'Riwayat operasi'),
        d.daftar.length ? el('div', { class: 'tabel-bungkus' }, el('table', { class: 'tabel tabel-kecil' },
          el('thead', {}, el('tr', {}, ['Waktu', 'Operasi', 'Tahun ajaran', 'Jumlah', 'Status', 'Oleh', 'Aksi'].map((h) => el('th', {}, h)))),
          el('tbody', {}, d.daftar.map((b) => el('tr', { class: b.status === 'aktif' ? '' : 'nonaktif' },
            el('td', {}, b.waktu), el('td', {}, NAMA_JENIS[b.jenis] || b.jenis),
            el('td', {}, (b.ta_asal || '-') + (b.ta_tujuan ? ' → ' + b.ta_tujuan : '')), el('td', {}, String(b.jumlah)),
            el('td', {}, b.status === 'aktif' ? el('span', { class: 'lencana ok' }, 'Aktif') : el('span', { class: 'lencana peringatan' }, 'Dibatalkan')),
            el('td', {}, b.dibuat_oleh),
            el('td', { class: 'aksi' }, b.status === 'aktif'
              ? (b.bisa_batal ? el('button', { type: 'button', class: 'tombol-sekunder kecil', onclick: (ev) => batalkan(ev.currentTarget, b) }, 'Batalkan')
                : el('span', { class: 'petunjuk' }, 'Sudah ada nilai')) : null))))))
        : el('p', { class: 'petunjuk' }, 'Belum ada operasi.'));
    } catch (e) { kartuBatch.replaceChildren(el('h2', {}, 'Riwayat operasi'), el('p', { class: 'galat-sel' }, e.message)); }
  }

  async function batalkan(tombol, b) {
    if (!(await konfirmasi('Batalkan operasi ini?', NAMA_JENIS[b.jenis] + ' (' + b.jumlah + ' siswa) akan dibatalkan. Penempatan batch ini dihapus; riwayat sebelumnya tidak berubah.', 'Ya, batalkan'))) return;
    const d = await jalankan(tombol, () => panggilApi('naik_batalkan', { id_batch: b.id_batch }));
    if (d) { toast(d.pesan, 'sukses'); kartuHasil.replaceChildren(); muatBatch(); }
  }
}
