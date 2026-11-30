// Halaman Kegiatan Penilaian. Pengelola (standar penilaian/admin) membuat dan mengelola; guru dan kepsek hanya melihat
// kegiatan yang relevan (penyaringan dilakukan di server).
import { panggilApi } from '../api.js';
import { el, ikon, segarkanIkon, medan, tampilMemuat, tampilGalat, tampilKosong, toast } from '../ui.js';
import { dialogForm, konfirmasi } from '../dialog.js';
import { muatTA, tentukanTA, elemenPilihTA, jalankan } from '../master-bersama.js';
import { lencanaStatus, fmtTgl, teksTingkat, teksJadwal, pilihKegiatan } from '../kegiatan-bersama.js';

export async function renderKegiatan(wadah, pengguna) {
  tampilMemuat(wadah);
  let daftarTA;
  try { daftarTA = await muatTA(); } catch (e) { tampilGalat(wadah, e.message, () => renderKegiatan(wadah, pengguna)); return; }
  if (!daftarTA.length) { tampilKosong(wadah, 'Belum ada tahun ajaran', 'Hubungi administrator.', 'calendar'); return; }
  let idTa = tentukanTA(daftarTA);
  let data = { kegiatan: [], jenis: [], kktp_bawaan: 75, bisa_kelola: false };
  const isi = el('div');
  wadah.replaceChildren(el('h1', {}, 'Kegiatan Penilaian'), elemenPilihTA(daftarTA, idTa, (id) => { idTa = id; muat(); }), isi);
  await muat();

  const namaTa = () => (daftarTA.find((t) => t.id_ta === idTa) || {}).nama || '';

  async function muat() {
    tampilMemuat(isi);
    try { data = await panggilApi('kegiatan_daftar', { id_ta: idTa }); } catch (e) { tampilGalat(isi, e.message, muat); return; }
    gambar();
  }

  function gambar() {
    const kelola = data.bisa_kelola;
    isi.replaceChildren(
      kelola ? el('div', { class: 'pintasan' }, el('button', { type: 'button', class: 'tombol', onclick: () => bukaForm(null) }, ikon('plus'), 'Buat kegiatan'))
             : el('p', { class: 'petunjuk' }, 'Menampilkan kegiatan yang relevan bagi Anda. Anda hanya dapat melihat.'),
      data.kegiatan.length
        ? el('div', { class: 'grid-kegiatan' }, data.kegiatan.map(kartu))
        : el('p', { class: 'petunjuk' }, kelola ? 'Belum ada kegiatan pada tahun ajaran ini. Klik "Buat kegiatan".' : 'Belum ada kegiatan yang relevan bagi Anda pada tahun ajaran ini.'));
    segarkanIkon();
  }

  function baris(label, nilai) { return [el('dt', {}, label), el('dd', {}, nilai)]; }

  function kartu(k) {
    const kelola = data.bisa_kelola;
    const tombolStatus = [];
    if (kelola) {
      if (k.status === 'draft') tombolStatus.push(el('button', { type: 'button', class: 'tombol kecil', onclick: (ev) => ubahStatus(ev.currentTarget, k, 'dibuka') }, 'Buka input'));
      if (k.status === 'dibuka') {
        tombolStatus.push(el('button', { type: 'button', class: 'tombol kecil', onclick: (ev) => ubahStatus(ev.currentTarget, k, 'dikunci') }, ikon('lock'), 'Kunci'));
        tombolStatus.push(el('button', { type: 'button', class: 'tombol-sekunder kecil', onclick: (ev) => ubahStatus(ev.currentTarget, k, 'draft') }, 'Kembalikan ke draft'));
      }
      if (k.status === 'dikunci') tombolStatus.push(el('button', { type: 'button', class: 'tombol kecil', onclick: () => dialogBukaKunci(k) }, ikon('unlock'), 'Buka kunci'));
    }
    return el('div', { class: 'kartu kartu-kegiatan' },
      el('h2', {}, k.nama),
      el('div', {}, lencanaStatus(k.status), el('span', { class: 'lencana' }, k.jenis), el('span', { class: 'lencana' }, 'Semester ' + k.semester),
        k.dipublikasikan ? el('span', { class: 'lencana ok' }, 'Dipublikasikan') : null),
      el('dl', { class: 'rincian' },
        baris('Peserta', teksTingkat(k.tingkat)),
        baris('Jadwal input', teksJadwal(k.tanggal_buka, k.tanggal_tutup)),
        baris('Tanggal dokumen', fmtTgl(k.tanggal_dokumen) || 'Belum diatur'),
        baris('KKTP', k.mode_kktp === 'mapel' ? 'Per mapel (cadangan ' + k.kktp_sekolah + ')' : 'Sekolah: ' + k.kktp_sekolah)),
      kelola ? null : (k.input ? el('div', { class: 'status-input' + (k.input.diizinkan ? '' : ' tutup') },
        k.input.diizinkan ? 'Input nilai: dapat dilakukan sekarang' : 'Input nilai: tidak tersedia. ' + k.input.alasan) : null),
      kelola ? el('div', { class: 'aksi-kartu' },
        el('button', { type: 'button', class: 'tombol-sekunder kecil', onclick: () => bukaForm(k) }, ikon('pencil'), 'Ubah'),
        el('button', { type: 'button', class: 'tombol-sekunder kecil', onclick: () => { pilihKegiatan(k.id_kegiatan); location.hash = '#/peserta-kegiatan'; } }, ikon('users'), 'Peserta'),
        el('button', { type: 'button', class: 'tombol-sekunder kecil', onclick: (ev) => duplikat(ev.currentTarget, k) }, ikon('copy'), 'Duplikat'),
        tombolStatus) : null);
  }

  // ---------- Status ----------
  async function ubahStatus(tombol, k, ke) {
    const pesan = { dibuka: 'Guru dapat menginput nilai sesuai jadwal.', dikunci: 'Input nilai oleh siapa pun ditolak sampai kunci dibuka (wajib beralasan). Siswa yang masuk setelah ini tidak terdaftar pada kegiatan.', draft: 'Kegiatan kembali ke draft; guru tidak dapat menginput.' }[ke];
    if (!(await konfirmasi('Ubah status menjadi "' + ke + '"?', k.nama + '. ' + pesan, 'Ya, ubah'))) return;
    const d = await jalankan(tombol, () => panggilApi('kegiatan_status', { id_kegiatan: k.id_kegiatan, ke }));
    if (!d) return;
    toast(d.pesan, 'sukses');
    if (d.peringatan) toast(d.peringatan, 'info');
    muat();
  }

  function dialogBukaKunci(k) {
    const alasan = el('input', { type: 'text', id: 'bk-alasan', maxlength: 200, required: true });
    dialogForm({
      judul: 'Buka kunci · ' + k.nama, lebar: '480px', labelSimpan: 'Buka kunci',
      isi: medan('Alasan buka kunci (wajib)', alasan, 'Alasan dicatat di log aktivitas. Minimal 5 karakter.'),
      saatSimpan: async (dlg) => {
        if (alasan.value.trim().length < 5) throw new Error('Alasan buka kunci wajib diisi (minimal 5 karakter).');
        const d = await panggilApi('kegiatan_status', { id_kegiatan: k.id_kegiatan, ke: 'dibuka', alasan: alasan.value });
        dlg.close(); toast(d.pesan, 'sukses'); if (d.peringatan) toast(d.peringatan, 'info'); muat();
      }
    });
    alasan.focus();
  }

  async function duplikat(tombol, k) {
    if (!(await konfirmasi('Duplikat kegiatan?', 'Pengaturan "' + k.nama + '" disalin menjadi kegiatan draft baru, tanpa nilai dan tanpa penimpaan peserta.', 'Ya, duplikat'))) return;
    const d = await jalankan(tombol, () => panggilApi('kegiatan_duplikat', { id_kegiatan: k.id_kegiatan }));
    if (d) { toast('Dibuat: ' + d.nama, 'sukses'); muat(); }
  }

  // ---------- Formulir buat / ubah ----------
  async function bukaForm(k) {
    let det = null, slot = [];
    try {
      const [a, b] = await Promise.all([k ? panggilApi('kegiatan_detail', { id_kegiatan: k.id_kegiatan }) : Promise.resolve(null), panggilApi('mapel_daftar', { id_ta: idTa })]);
      det = a; slot = b.slot.filter((s) => s.aktif);
    } catch (e) { toast(e.message, 'galat'); return; }
    const g = det ? det.kegiatan : null;
    if (g && (g.status === 'dikunci' || g.status === 'diarsipkan')) { toast('Kegiatan berstatus ' + g.status + '. Buka kunci terlebih dahulu untuk mengubah.', 'info'); return; }

    const kktpMap = {};
    if (det) det.kktp_mapel.forEach((r) => { kktpMap[r.id_slot] = String(r.kktp); });
    let namaManual = !!g;

    const jenis = el('select', { id: 'kg-jenis', onchange: () => autoNama() });
    const isiJenis = (pilih) => { jenis.replaceChildren(...data.jenis.map((j) => el('option', { value: j }, j))); if (pilih) jenis.value = pilih; };
    isiJenis(g ? g.jenis : data.jenis[0]);
    const semester = el('select', { id: 'kg-semester', onchange: () => autoNama() }, el('option', { value: '1' }, 'Semester 1 (Ganjil)'), el('option', { value: '2' }, 'Semester 2 (Genap)'));
    semester.value = g ? g.semester : '1';
    const nama = el('input', { type: 'text', id: 'kg-nama', maxlength: 100, value: g ? g.nama : '', oninput: () => { namaManual = true; } });
    const tingkat = ['7', '8', '9'].map((t) => el('input', { type: 'checkbox', value: t, checked: g ? g.tingkat.includes(t) : true, onchange: () => gambarKktp() }));
    const buka = el('input', { type: 'date', id: 'kg-buka', value: g ? g.tanggal_buka : '' });
    const tutup = el('input', { type: 'date', id: 'kg-tutup', value: g ? g.tanggal_tutup : '' });
    const dokumen = el('input', { type: 'date', id: 'kg-dok', value: g ? g.tanggal_dokumen : '' });
    const kktpSek = el('input', { type: 'number', id: 'kg-kktp', min: 0, max: 100, step: 1, value: g ? String(g.kktp_sekolah) : String(data.kktp_bawaan), oninput: () => gambarKktp() });
    const mode = ['sekolah', 'mapel'].map((m) => el('input', { type: 'radio', name: 'kg-mode', value: m, checked: (g ? g.mode_kktp : 'sekolah') === m, onchange: () => gambarKktp() }));
    const tabelKktp = el('div');
    const pub = el('input', { type: 'checkbox', checked: g ? g.dipublikasikan : false });
    const pubBuka = el('input', { type: 'date', id: 'kg-pub-buka', value: g ? g.publikasi_buka : '' });
    const pubTutup = el('input', { type: 'date', id: 'kg-pub-tutup', value: g ? g.publikasi_tutup : '' });
    const tpPeringkat = el('input', { type: 'checkbox', checked: g ? g.tampil_peringkat_siswa : false });
    const tpPembanding = el('input', { type: 'checkbox', checked: g ? g.tampil_pembanding_siswa : false });

    function autoNama() { if (!namaManual) nama.value = jenis.value + ' Semester ' + semester.value + ' ' + namaTa(); }
    if (!g) autoNama();

    function gambarKktp() {
      const modeMapel = mode[1].checked;
      const pilih = tingkat.filter((c) => c.checked).map((c) => c.value);
      if (!modeMapel) { tabelKktp.replaceChildren(el('p', { class: 'petunjuk' }, 'Satu angka KKTP berlaku untuk semua mapel.')); return; }
      const bagian = pilih.map((t) => {
        const milik = slot.filter((s) => s.tingkat === t);
        if (!milik.length) return el('p', { class: 'petunjuk' }, 'Kelas ' + t + ': belum ada mapel aktif. Atur di menu Mata Pelajaran.');
        return el('div', {}, el('h3', {}, 'Kelas ' + t), el('div', { class: 'tabel-bungkus' }, el('table', { class: 'tabel tabel-kktp' },
          el('thead', {}, el('tr', {}, el('th', {}, 'Mapel'), el('th', {}, 'KKTP'))),
          el('tbody', {}, milik.map((s) => el('tr', {}, el('td', {}, s.nama),
            el('td', {}, el('input', { type: 'number', min: 0, max: 100, step: 1, 'aria-label': 'KKTP ' + s.nama + ' kelas ' + t, placeholder: kktpSek.value || '', value: kktpMap[s.id_slot] || '',
              oninput: (e) => { kktpMap[s.id_slot] = e.target.value; } }))))))));
      });
      tabelKktp.replaceChildren(el('p', { class: 'petunjuk' }, 'Kosongkan sel untuk memakai KKTP sekolah (cadangan).'), ...bagian);
    }
    gambarKktp();

    const tambahJenis = el('button', { type: 'button', class: 'tombol-sekunder kecil', onclick: dialogJenis }, ikon('plus'), 'Tambah jenis');
    function dialogJenis() {
      const baru = el('input', { type: 'text', id: 'jn-nama', maxlength: 30 });
      dialogForm({ judul: 'Tambah jenis kegiatan', lebar: '420px', isi: medan('Nama jenis', baru, 'Contoh: ASTS, PAS, Ujian Sekolah.'),
        saatSimpan: async (d2) => {
          const r = await panggilApi('jenis_tambah', { nama: baru.value });
          data.jenis = r.jenis; isiJenis(baru.value.trim()); autoNama(); d2.close(); toast('Jenis ditambahkan.', 'sukses');
        } });
      baru.focus();
    }

    dialogForm({
      judul: g ? 'Ubah kegiatan' : 'Buat kegiatan', lebar: '760px', labelSimpan: g ? 'Simpan perubahan' : 'Simpan sebagai draft',
      isi: el('div', {},
        el('p', { class: 'petunjuk' }, 'Tahun ajaran: ' + namaTa() + (g ? ' (tidak dapat diubah; gunakan Duplikat untuk tahun ajaran lain)' : '')),
        el('div', { class: 'grid-2' }, medan('Jenis kegiatan', el('div', { class: 'logo-aksi' }, jenis, tambahJenis)), medan('Semester', semester)),
        medan('Nama kegiatan', nama, 'Terisi otomatis dari jenis, semester, dan tahun ajaran; dapat diedit.'),
        el('fieldset', { class: 'kelompok-form' }, el('legend', {}, 'Tingkat peserta'),
          el('div', { class: 'baris-tingkat' }, ['7', '8', '9'].map((t, i) => el('label', { class: 'cek' }, tingkat[i], 'Kelas ' + t)))),
        el('fieldset', { class: 'kelompok-form' }, el('legend', {}, 'Jadwal'),
          el('div', { class: 'grid-2' }, medan('Tanggal buka input', buka), medan('Tanggal tutup input', tutup)),
          medan('Tanggal dokumen (tanggal pada laporan)', dokumen),
          el('p', { class: 'petunjuk' }, 'Guru hanya dapat menginput bila status "dibuka" dan hari ini berada dalam jadwal (tanggal tutup masih termasuk). Kosong = tanpa batas tanggal.')),
        el('fieldset', { class: 'kelompok-form' }, el('legend', {}, 'KKTP'),
          el('div', { class: 'baris-tingkat' },
            el('label', { class: 'cek' }, mode[0], 'KKTP sekolah (satu angka)'), el('label', { class: 'cek' }, mode[1], 'KKTP per mapel')),
          medan('KKTP sekolah (juga menjadi cadangan)', kktpSek, 'Bilangan bulat 0-100.'), tabelKktp),
        el('fieldset', { class: 'kelompok-form' }, el('legend', {}, 'Publikasi untuk siswa (hanya disimpan; berlaku pada tahap berikutnya)'),
          el('label', { class: 'cek' }, pub, 'Dipublikasikan'),
          el('div', { class: 'grid-2', style: 'margin-top:.6rem' }, medan('Tanggal buka publikasi', pubBuka), medan('Tanggal tutup publikasi', pubTutup)),
          el('label', { class: 'cek', style: 'margin-bottom:.4rem' }, tpPeringkat, 'Tampilkan peringkat kepada siswa'),
          el('label', { class: 'cek' }, tpPembanding, 'Tampilkan pembanding rata-rata kepada siswa'))),
      saatSimpan: async (dlg) => {
        const pilih = tingkat.filter((c) => c.checked).map((c) => c.value);
        if (!pilih.length) throw new Error('Pilih minimal satu tingkat peserta.');
        if (!nama.value.trim()) throw new Error('Nama kegiatan wajib diisi.');
        const modeMapel = mode[1].checked;
        const kktpMapel = modeMapel ? slot.filter((s) => pilih.includes(s.tingkat)).map((s) => ({ id_slot: s.id_slot, kktp: kktpMap[s.id_slot] || '' })) : [];
        await panggilApi('kegiatan_simpan', {
          id_kegiatan: g ? g.id_kegiatan : '', id_ta: idTa, jenis: jenis.value, nama: nama.value, semester: semester.value, tingkat: pilih,
          tanggal_buka: buka.value, tanggal_tutup: tutup.value, tanggal_dokumen: dokumen.value,
          mode_kktp: modeMapel ? 'mapel' : 'sekolah', kktp_sekolah: kktpSek.value, kktp_mapel: kktpMapel,
          dipublikasikan: pub.checked, publikasi_buka: pubBuka.value, publikasi_tutup: pubTutup.value,
          tampil_peringkat_siswa: tpPeringkat.checked, tampil_pembanding_siswa: tpPembanding.checked
        });
        dlg.close(); toast('Kegiatan disimpan.', 'sukses'); muat();
      }
    });
  }
}
