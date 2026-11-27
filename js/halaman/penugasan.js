import { panggilApi } from '../api.js';
import { el, ikon, segarkanIkon, medan, tampilMemuat, tampilGalat, tampilKosong, toast } from '../ui.js';
import { bukaDialog, konfirmasi } from '../dialog.js';
import { bacaBerkas, petakanKolom, unduhExcel } from '../excel.js';
import { adalahAdmin, muatTA, tentukanTA, elemenPilihTA, labelVarian, jalankan } from '../master-bersama.js';

const KOLOM_IMPOR = { pengenal: ['username atau nip', 'username/nip', 'username', 'nip'], mapel: ['mapel atau varian', 'mapel/varian', 'mapel', 'varian'], kelas: ['kelas', 'daftar kelas'] };

export async function renderPenugasan(wadah, pengguna) {
  const admin = adalahAdmin(pengguna);
  tampilMemuat(wadah);
  let daftarTA;
  try { daftarTA = await muatTA(); } catch (e) { tampilGalat(wadah, e.message, () => renderPenugasan(wadah, pengguna)); return; }
  if (!daftarTA.length) {
    tampilKosong(wadah, 'Belum ada tahun ajaran', admin ? 'Tambahkan tahun ajaran terlebih dahulu.' : 'Hubungi administrator.', 'calendar');
    return;
  }
  let idTa = tentukanTA(daftarTA);
  const isi = el('div');
  wadah.replaceChildren(
    el('h1', {}, 'Penugasan Guru'),
    admin ? null : el('p', { class: 'petunjuk' }, 'Anda hanya dapat melihat data ini.'),
    elemenPilihTA(daftarTA, idTa, (id) => { idTa = id; muat(); }), isi);
  await muat();

  async function muat() {
    tampilMemuat(isi);
    let d;
    try { d = await panggilApi('penugasan_data', { id_ta: idTa }); } catch (e) { tampilGalat(isi, e.message, muat); return; }
    gambar(d);
  }

  function gambar(d) {
    // ----- indeks -----
    const kelasById = {}, guruById = {}, info = {}, pemegang = {};
    d.kelas.forEach((k) => { kelasById[k.id_kelas] = k; });
    d.pengguna.forEach((g) => { guruById[g.id_pengguna] = g; });
    d.slot.forEach((s) => s.varian.forEach((v) => { info[v.id_varian] = { slot: s, varian: v, label: labelVarian(s, v) }; }));
    d.penugasan.forEach((p) => { pemegang[p.id_varian + '|' + p.id_kelas] = p.id_pengguna; });
    const namaKelas = (id) => (kelasById[id] || {}).nama_kelas || '?';

    // ----- kelengkapan -----
    const terisi = d.total_kombinasi - d.belum.length;
    const perVarian = {};
    d.belum.forEach((b) => { (perVarian[b.id_varian] = perVarian[b.id_varian] || []).push(namaKelas(b.id_kelas)); });
    const kelengkapan = el('div', { class: 'kartu' }, el('h2', {}, 'Kelengkapan penugasan'),
      d.total_kombinasi
        ? [el('p', {}, terisi + ' dari ' + d.total_kombinasi + ' kombinasi mapel × kelas sudah punya guru.'),
           el('progress', { value: terisi, max: d.total_kombinasi, 'aria-label': 'Kelengkapan penugasan' }),
           d.belum.length
             ? el('div', { class: 'peringatan-kotak', style: 'margin-top:.8rem' }, el('strong', {}, 'Belum punya guru:'),
                 el('ul', { class: 'daftar-lengkap' }, Object.keys(perVarian).map((id) => el('li', {}, (info[id] ? info[id].label : '?') + ': ' + perVarian[id].join(', ')))))
             : el('p', { class: 'ok-sel' }, 'Semua kombinasi sudah memiliki guru.')]
        : el('p', { class: 'petunjuk' }, 'Belum ada kelas atau mapel aktif pada tahun ajaran ini.'));

    // ----- rincian per guru + beban -----
    const perGuru = {};
    d.penugasan.forEach((p) => {
      const g = (perGuru[p.id_pengguna] = perGuru[p.id_pengguna] || { varian: {}, pasang: 0 });
      (g.varian[p.id_varian] = g.varian[p.id_varian] || []).push(p.id_kelas);
      g.pasang++;
    });
    const urutGuru = Object.keys(perGuru).sort((a, b) => ((guruById[a] || {}).nama_lengkap || '').localeCompare((guruById[b] || {}).nama_lengkap || '', 'id'));
    const rincian = urutGuru.length
      ? el('div', { class: 'tabel-bungkus' }, el('table', { class: 'tabel' },
          el('thead', {}, el('tr', {}, ['Guru', 'Beban', 'Mapel dan kelas'].map((h) => el('th', {}, h)))),
          el('tbody', {}, urutGuru.map((id) => {
            const g = perGuru[id], gu = guruById[id];
            return el('tr', { class: gu && gu.status === 'aktif' ? '' : 'nonaktif' },
              el('td', {}, gu ? gu.nama_lengkap : '(akun dihapus)', gu && gu.status !== 'aktif' ? el('div', { class: 'galat-sel' }, 'Nonaktif') : null),
              el('td', {}, Object.keys(g.varian).length + ' mapel · ' + g.pasang + ' kelas-mapel'),
              el('td', {}, Object.keys(g.varian).map((vid) => el('div', {},
                (info[vid] ? info[vid].label : '?') + ': ' + g.varian[vid].map(namaKelas).sort().join(', '),
                admin ? [' ', el('button', { type: 'button', class: 'tombol-sekunder kecil', onclick: () => { pilihGuru.value = id; pilihMapel.value = vid; isiGrid(); formulir.scrollIntoView({ behavior: 'smooth' }); } }, 'Ubah')] : null))));
          }))))
      : el('p', { class: 'petunjuk' }, 'Belum ada penugasan.');

    // ----- formulir penugasan (admin) -----
    const guruAktif = d.pengguna.filter((g) => g.status === 'aktif' && g.bisa_mengajar);
    const pilihGuru = el('select', { id: 'pg-guru', onchange: () => isiGrid() }, el('option', { value: '' }, '— pilih guru —'), guruAktif.map((g) => el('option', { value: g.id_pengguna }, g.nama_lengkap)));
    const pilihMapel = el('select', { id: 'pg-mapel', onchange: () => isiGrid() }, el('option', { value: '' }, '— pilih mapel —'),
      ['7', '8', '9'].map((t) => el('optgroup', { label: 'Kelas ' + t }, d.slot.filter((s) => s.tingkat === t && s.aktif)
        .flatMap((s) => s.varian.map((v) => el('option', { value: v.id_varian }, s.varian.length > 1 ? s.nama + ' – ' + v.nama : s.nama))))));
    const grid = el('div', { class: 'grid-cek' });
    const semua = el('button', { type: 'button', class: 'tombol-sekunder kecil', onclick: () => grid.querySelectorAll('input').forEach((c) => { c.checked = true; }) }, 'Pilih semua kelas tingkat ini');
    const kosong = el('button', { type: 'button', class: 'tombol-sekunder kecil', onclick: () => grid.querySelectorAll('input').forEach((c) => { c.checked = false; }) }, 'Kosongkan');

    function isiGrid() {
      grid.replaceChildren();
      const v = info[pilihMapel.value];
      if (!v || !pilihGuru.value) { grid.append(el('p', { class: 'petunjuk' }, 'Pilih guru dan mapel terlebih dahulu.')); return; }
      const kelas = d.kelas.filter((k) => k.tingkat === v.slot.tingkat);
      if (!kelas.length) { grid.append(el('p', { class: 'petunjuk' }, 'Belum ada kelas tingkat ' + v.slot.tingkat + '.')); return; }
      kelas.forEach((k) => {
        const pem = pemegang[v.varian.id_varian + '|' + k.id_kelas];
        grid.append(el('label', { class: 'cek' },
          el('input', { type: 'checkbox', value: k.id_kelas, checked: pem === pilihGuru.value }), k.nama_kelas,
          pem && pem !== pilihGuru.value ? el('span', { class: 'petunjuk' }, ' (' + ((guruById[pem] || {}).nama_lengkap || 'guru lain') + ')') : null));
      });
    }

    async function kirim(tombol, ambilAlih) {
      const ids = [...grid.querySelectorAll('input:checked')].map((c) => c.value);
      const hasil = await jalankanTanpaToastKonflik(tombol, ids, ambilAlih);
      if (hasil) { toast(hasil.pesan, 'sukses'); muat(); }
    }
    async function jalankanTanpaToastKonflik(tombol, ids, ambilAlih) {
      tombol.disabled = true;
      try { return await panggilApi('penugasan_simpan', { id_ta: idTa, id_pengguna: pilihGuru.value, id_varian: pilihMapel.value, id_kelas: ids, ambil_alih: ambilAlih }); }
      catch (e) {
        if (e.kode === 'KONFLIK_PENUGASAN' && !ambilAlih) {
          tombol.disabled = false;
          if (await konfirmasi('Ambil alih penugasan?', e.message, 'Ya, ambil alih')) return jalankanTanpaToastKonflik(tombol, ids, true);
          return null;
        }
        toast(e.message, 'galat'); return null;
      } finally { tombol.disabled = false; }
    }

    const simpan = el('button', { type: 'button', class: 'tombol', onclick: (ev) => {
      if (!pilihGuru.value || !pilihMapel.value) { toast('Pilih guru dan mapel terlebih dahulu.', 'galat'); return; }
      kirim(ev.currentTarget, false);
    } }, ikon('check-circle'), 'Simpan penugasan');

    const formulir = el('div', { class: 'kartu' }, el('h2', {}, 'Tetapkan penugasan'),
      el('div', { class: 'grid-2' }, medan('Guru', pilihGuru), medan('Mata pelajaran / varian', pilihMapel)),
      el('p', { class: 'petunjuk' }, 'Centang kelas yang diampu guru untuk mapel ini. Mengosongkan semua centang menghapus penugasan itu.'),
      grid, el('div', { class: 'logo-aksi' }, semua, kosong), el('div', { style: 'margin-top:1rem' }, simpan));
    isiGrid();

    // ----- impor -----
    const berkas = el('input', { type: 'file', accept: '.xlsx,.xls,.csv', hidden: true, onchange: (e) => { const f = e.target.files[0]; e.target.value = ''; if (f) prosesBerkas(f); } });
    const impor = el('div', { class: 'kartu' }, el('h2', {}, 'Impor penugasan dari Excel'),
      el('p', { class: 'petunjuk' }, 'Kolom: Username atau NIP, Mapel atau Varian, Kelas (contoh "7A, 7B" atau "semua 7"). Impor hanya menambah penugasan; semua baris diperiksa lebih dulu.'),
      el('div', { class: 'logo-aksi' },
        el('button', { type: 'button', class: 'tombol', onclick: () => berkas.click() }, ikon('upload'), 'Impor dari Excel'),
        el('button', { type: 'button', class: 'tombol-sekunder', onclick: (ev) => jalankan(ev.currentTarget, unduhTemplate) }, ikon('download'), 'Unduh template'), berkas));

    function unduhTemplate() {
      return unduhExcel('Template_Impor_Penugasan.xlsx', [
        { nama: 'Template', lebar: [26, 28, 30], baris: [
          ['Username atau NIP', 'Mapel atau Varian', 'Kelas'],
          ['contoh.guru', 'Matematika', '7A, 7B, 7C'],
          ['contoh.dua', 'Seni Budaya', 'semua 7']] },
        { nama: 'Petunjuk', lebar: [100], baris: [
          ['Hapus baris contoh sebelum mengisi.'],
          ['Mapel/Varian: nama mapel, singkatan, atau (untuk mapel berpilihan) nama variannya.'],
          ['Kelas: pisahkan dengan koma, atau tulis "semua 7" / "semua 8" / "semua 9".'],
          ['Satu kombinasi mapel × kelas hanya boleh diampu satu guru.']] }]);
    }

    async function prosesBerkas(file) {
      let baris;
      try {
        baris = petakanKolom(await bacaBerkas(file), KOLOM_IMPOR, ['pengenal', 'mapel', 'kelas']);
        if (!baris.length) throw new Error('Tidak ada baris data pada berkas.');
        if (baris.length > 500) throw new Error('Maksimal 500 baris per impor.');
      } catch (e) { toast(e.message, 'galat'); return; }
      try { pratinjau(baris, await panggilApi('penugasan_impor', { id_ta: idTa, baris, simulasi: true })); }
      catch (e) { toast(e.message, 'galat'); }
    }

    function pratinjau(baris, hasil) {
      const bermasalah = hasil.jumlah_galat;
      const baru = hasil.baris.reduce((n, r) => n + r.jumlah_baru, 0);
      const simpanImpor = el('button', { type: 'button', class: 'tombol', disabled: bermasalah > 0, onclick: async (ev) => {
        const r = await jalankan(ev.currentTarget, () => panggilApi('penugasan_impor', { id_ta: idTa, baris, simulasi: false }));
        if (r) { dlg.close(); toast(r.jumlah + ' penugasan ditambahkan.', 'sukses'); muat(); }
      } }, 'Simpan semua (' + baru + ' penugasan baru)');
      const dlg = bukaDialog({ judul: 'Pratinjau impor penugasan', lebar: '980px', isi: el('div', {},
        bermasalah
          ? el('div', { class: 'peringatan-kotak', role: 'alert' }, bermasalah + ' baris bermasalah (ditandai merah). Tidak ada penugasan yang disimpan. Perbaiki berkas lalu unggah ulang.')
          : el('div', { class: 'catatan' }, 'Semua ' + hasil.baris.length + ' baris valid: ' + baru + ' penugasan baru akan ditambahkan.'),
        el('div', { class: 'tabel-bungkus' }, el('table', { class: 'tabel' },
          el('thead', {}, el('tr', {}, ['Baris', 'Guru', 'Mapel', 'Kelas', 'Baru / sudah ada', 'Keterangan'].map((h) => el('th', {}, h)))),
          el('tbody', {}, hasil.baris.map((r) => el('tr', { class: r.galat.length ? 'baris-galat' : '' },
            el('td', {}, String(r.no)), el('td', {}, r.nama_guru || r.pengenal), el('td', {}, r.mapel), el('td', {}, r.kelas),
            el('td', {}, r.jumlah_baru + ' / ' + r.jumlah_ada),
            el('td', {}, r.galat.length ? el('span', { class: 'galat-sel' }, r.galat.join(' ')) : el('span', { class: 'ok-sel' }, 'OK'))))))),
        el('div', { class: 'dialog-kaki' }, el('button', { type: 'button', class: 'tombol-sekunder', onclick: () => dlg.close() }, 'Tutup'), simpanImpor)) });
    }

    isi.replaceChildren(kelengkapan, admin ? formulir : null, el('h2', {}, 'Penugasan saat ini'), rincian, admin ? impor : null);
    segarkanIkon();
  }
}