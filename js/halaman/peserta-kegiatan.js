// Halaman Peserta Kegiatan: status siswa per kegiatan (ikut / susulan / tidak terdaftar) = aturan turunan + penimpaan manual.
import { panggilApi } from '../api.js';
import { el, segarkanIkon, tampilMemuat, tampilGalat, tampilKosong, toast } from '../ui.js';
import { konfirmasi } from '../dialog.js';
import { muatTA, tentukanTA, elemenPilihTA, jalankan } from '../master-bersama.js';
import { lencanaStatus, LABEL_PESERTA, STATUS_PESERTA, fmtTgl, teksTingkat, teksJadwal, kegiatanDipilih, pilihKegiatan } from '../kegiatan-bersama.js';

export async function renderPesertaKegiatan(wadah) {
  tampilMemuat(wadah);
  let daftarTA;
  try { daftarTA = await muatTA(); } catch (e) { tampilGalat(wadah, e.message, () => renderPesertaKegiatan(wadah)); return; }
  if (!daftarTA.length) { tampilKosong(wadah, 'Belum ada tahun ajaran', 'Tambahkan tahun ajaran terlebih dahulu.', 'calendar'); return; }

  let idTa = tentukanTA(daftarTA);
  let daftarKegiatan = [];
  let idKegiatan = '';
  let d = null;                                   // hasil peserta_daftar
  const ubah = {};                                // id_siswa -> status baru yang dipilih (belum disimpan)
  const saring = { cari: '', kelas: '', status: '' };
  let halaman = 1;
  const ukuran = 50;

  const pilihKegiatanEl = el('select', { id: 'pk-kegiatan', class: 'lebar', onchange: (e) => { idKegiatan = e.target.value; pilihKegiatan(idKegiatan); muatPeserta(); } });
  const isi = el('div');
  wadah.replaceChildren(el('h1', {}, 'Peserta Kegiatan'),
    elemenPilihTA(daftarTA, idTa, (id) => { idTa = id; muatKegiatan(); }),
    el('div', { class: 'bar-ta' }, el('label', { for: 'pk-kegiatan' }, 'Kegiatan'), pilihKegiatanEl), isi);
  await muatKegiatan();

  async function muatKegiatan() {
    try { daftarKegiatan = (await panggilApi('kegiatan_daftar', { id_ta: idTa })).kegiatan; }
    catch (e) { tampilGalat(isi, e.message, muatKegiatan); return; }
    pilihKegiatanEl.replaceChildren(...daftarKegiatan.map((k) => el('option', { value: k.id_kegiatan }, k.nama)));
    if (!daftarKegiatan.length) { idKegiatan = ''; tampilKosong(isi, 'Belum ada kegiatan', 'Buat kegiatan terlebih dahulu pada menu Kegiatan Penilaian.', 'clipboard-list'); return; }
    const pilihan = kegiatanDipilih();
    idKegiatan = daftarKegiatan.some((k) => k.id_kegiatan === pilihan) ? pilihan : daftarKegiatan[0].id_kegiatan;
    pilihKegiatanEl.value = idKegiatan;
    pilihKegiatan(idKegiatan);
    await muatPeserta();
  }

  async function muatPeserta() {
    Object.keys(ubah).forEach((k) => delete ubah[k]);
    halaman = 1; saring.kelas = '';
    tampilMemuat(isi);
    try { d = await panggilApi('peserta_daftar', { id_kegiatan: idKegiatan }); } catch (e) { tampilGalat(isi, e.message, muatPeserta); return; }
    gambarKerangka();
  }

  const tersaring = () => {
    const q = saring.cari.trim().toLowerCase();
    return d.peserta.filter((p) => {
      if (q && ![p.nama, p.nisn, p.nis].some((v) => String(v || '').toLowerCase().includes(q))) return false;
      if (saring.kelas && p.id_kelas !== saring.kelas) return false;
      const efektif = ubah[p.id_siswa] || p.status;
      if (saring.status && efektif !== saring.status) return false;
      return true;
    });
  };

  function gambarKerangka() {
    const k = d.kegiatan;
    const badan = el('tbody');
    const pager = el('div', { class: 'paging' });
    const barUbah = el('div', { class: 'peringatan-kotak', role: 'status' });
    const simpan = el('button', { type: 'button', class: 'tombol', onclick: (ev) => jalankan(ev.currentTarget, simpanPerubahan) }, 'Simpan perubahan');
    const batal = el('button', { type: 'button', class: 'tombol-sekunder', onclick: () => { Object.keys(ubah).forEach((x) => delete ubah[x]); gambarTabel(); } }, 'Batalkan perubahan');

    const pilihKelas = el('select', { 'aria-label': 'Saring kelas', onchange: (e) => { saring.kelas = e.target.value; halaman = 1; gambarTabel(); } },
      el('option', { value: '' }, 'Semua kelas'), d.kelas.map((c) => el('option', { value: c.id_kelas }, c.nama_kelas)));
    const pilihStatus = el('select', { 'aria-label': 'Saring status peserta', onchange: (e) => { saring.status = e.target.value; halaman = 1; gambarTabel(); } },
      el('option', { value: '' }, 'Semua status'), STATUS_PESERTA.map((s) => el('option', { value: s }, LABEL_PESERTA[s])));
    const cari = el('input', { type: 'search', 'aria-label': 'Cari siswa', placeholder: 'Cari nama, NISN, atau NIS',
      oninput: (e) => { saring.cari = e.target.value; halaman = 1; gambarTabel(); } });

    function baris(p, no) {
      const efektif = ubah[p.id_siswa] || p.status;
      const sel = el('select', { 'aria-label': 'Status peserta ' + p.nama, onchange: (e) => {
        if (e.target.value === p.status) delete ubah[p.id_siswa]; else ubah[p.id_siswa] = e.target.value;
        perbaruiBar(); } },
        STATUS_PESERTA.map((s) => el('option', { value: s }, LABEL_PESERTA[s] + (s === p.status_turunan ? ' (aturan)' : ''))));
      sel.value = efektif;
      return el('tr', { class: efektif === 'tidak_terdaftar' ? 'nonaktif' : '' },
        el('td', {}, String(no)),
        el('td', {}, p.nama, p.status_manual ? el('div', {}, el('span', { class: 'lencana' }, 'Penimpaan manual')) : null),
        el('td', {}, p.nisn || '-', el('div', { class: 'petunjuk' }, 'NIS: ' + (p.nis || '-'))),
        el('td', {}, p.nama_kelas),
        el('td', {}, p.status_siswa === 'aktif' ? 'Aktif' : p.status_siswa === 'keluar' ? 'Keluar' : 'Lulus'),
        el('td', {}, LABEL_PESERTA[p.status_turunan]),
        el('td', { class: 'edit-sel' }, sel));
    }

    function perbaruiBar() {
      const n = Object.keys(ubah).length;
      barUbah.hidden = n === 0;
      barUbah.replaceChildren(el('span', {}, n + ' perubahan belum disimpan. '), simpan, ' ', batal);
    }

    function gambarTabel() {
      const tampil = tersaring();
      const maks = Math.max(1, Math.ceil(tampil.length / ukuran));
      if (halaman > maks) halaman = maks;
      const awal = (halaman - 1) * ukuran;
      const potong = tampil.slice(awal, awal + ukuran);
      badan.replaceChildren(...(potong.length ? potong.map((p, i) => baris(p, awal + i + 1)) : [el('tr', {}, el('td', { colspan: 7 }, 'Tidak ada siswa yang cocok.'))]));
      pager.replaceChildren(
        el('span', { class: 'info' }, tampil.length ? 'Menampilkan ' + (awal + 1) + '–' + (awal + potong.length) + ' dari ' + tampil.length : 'Tidak ada data'),
        el('div', { class: 'logo-aksi' },
          el('button', { type: 'button', class: 'tombol-sekunder kecil', disabled: halaman <= 1, onclick: () => { halaman--; gambarTabel(); } }, 'Sebelumnya'),
          el('span', {}, 'Halaman ' + halaman + ' / ' + maks),
          el('button', { type: 'button', class: 'tombol-sekunder kecil', disabled: halaman >= maks, onclick: () => { halaman++; gambarTabel(); } }, 'Berikutnya')));
      perbaruiBar();
      segarkanIkon();
    }

    async function simpanPerubahan() {
      const perubahan = Object.keys(ubah).map((id) => ({ id_siswa: id, status: ubah[id] }));
      if (!perubahan.length) return;
      if (!(await konfirmasi('Simpan perubahan peserta?', perubahan.length + ' siswa diubah statusnya pada "' + k.nama + '". Perubahan dicatat di log.', 'Ya, simpan'))) return;
      const r = await panggilApi('peserta_ubah', { id_kegiatan: idKegiatan, perubahan });
      toast('Tersimpan: ' + r.diubah + ' penimpaan' + (r.dihapus ? ', ' + r.dihapus + ' dikembalikan ke aturan.' : '.'), 'sukses');
      muatPeserta();
    }

    isi.replaceChildren(
      el('div', { class: 'kartu' },
        el('div', {}, lencanaStatus(k.status), el('span', { class: 'lencana' }, k.jenis), el('span', { class: 'lencana' }, teksTingkat(k.tingkat))),
        el('p', { class: 'petunjuk' }, 'Jadwal input: ' + teksJadwal(k.tanggal_buka, k.tanggal_tutup) + (k.waktu_dikunci ? ' · dikunci ' + fmtTgl(k.waktu_dikunci.slice(0, 10)) : '')),
        el('div', { class: 'ringkas-siswa' },
          el('span', {}, 'Ikut: ' + d.hitung.ikut), el('span', {}, 'Susulan: ' + d.hitung.susulan), el('span', {}, 'Tidak terdaftar: ' + d.hitung.tidak_terdaftar),
          el('span', {}, 'Penimpaan manual: ' + d.hitung.manual)),
        el('p', { class: 'petunjuk' }, 'Aturan: siswa aktif kelas peserta = ikut; keluar/lulus sebelum tanggal buka = tidak terdaftar; masuk setelah kegiatan dikunci = tidak terdaftar; masuk saat kegiatan masih dibuka = ikut. "Susulan" ditetapkan manual.')),
      d.tanpa_kelas ? el('div', { class: 'peringatan-kotak', role: 'alert' }, d.tanpa_kelas + ' siswa aktif belum ditempatkan di kelas pada tahun ajaran ini, sehingga belum termasuk daftar peserta. Tempatkan lewat Data Siswa.') : null,
      barUbah,
      el('div', { class: 'bar-alat' }, cari, pilihKelas, pilihStatus),
      el('div', { class: 'tabel-bungkus' }, el('table', { class: 'tabel' },
        el('thead', {}, el('tr', {}, ['No', 'Nama', 'NISN / NIS', 'Kelas', 'Status siswa', 'Aturan', 'Status peserta'].map((h) => el('th', {}, h)))), badan)),
      pager);
    gambarTabel();
  }
}
