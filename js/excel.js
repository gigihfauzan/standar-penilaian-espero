// Baca/tulis Excel memakai SheetJS dari CDN (versi dipatok), dimuat hanya saat dibutuhkan.
const URL_XLSX = 'https://cdnjs.cloudflare.com/ajax/libs/xlsx/0.18.5/xlsx.full.min.js';
let janji = null;

export function muatXlsx() {
  if (window.XLSX) return Promise.resolve(window.XLSX);
  if (!janji) {
    janji = new Promise((ok, gagal) => {
      const s = document.createElement('script');
      s.src = URL_XLSX;
      s.onload = () => ok(window.XLSX);
      s.onerror = () => { janji = null; gagal(new Error('Pustaka Excel gagal dimuat. Periksa koneksi internet.')); };
      document.head.append(s);
    });
  }
  return janji;
}

// Membaca berkas .xlsx/.xls/.csv -> larik baris (baris pertama = judul kolom).
// mentah=false (bawaan): semua nilai berupa teks sesuai tampilan di Excel.
// mentah=true: angka dan tanggal Excel dibaca apa adanya (tanggal menjadi NOMOR SERI); dipakai impor siswa
//              agar tanggal lahir tidak salah tafsir (mm/dd vs dd/mm). CSV selalu dibaca sebagai teks.
export async function bacaBerkas(file, { mentah = false } = {}) {
  if (file.size > 2 * 1024 * 1024) throw new Error('Berkas terlalu besar (maksimal 2 MB).');
  const X = await muatXlsx();
  const csv = /\.csv$/i.test(file.name);
  const wb = X.read(await file.arrayBuffer(), { type: 'array', codepage: 65001, raw: csv });
  const ws = wb.Sheets[wb.SheetNames[0]];
  if (!ws) throw new Error('Berkas tidak berisi lembar kerja.');
  return X.utils.sheet_to_json(ws, { header: 1, raw: mentah, defval: '' });
}

const normal = (s) => String(s ?? '').toLowerCase().replace(/[^a-z0-9]/g, '');
export { normal as normalKolom };

// definisi: { kunci: ['judul alias 1', 'alias 2'] }. wajib: kunci yang harus ada kolomnya.
// Hasil: [{no: nomor baris di Excel, kunci: teks, ...}], baris kosong dilewati.
export function petakanKolom(rows, definisi, wajib = []) {
  if (!rows.length) throw new Error('Berkas kosong.');
  const judul = rows[0].map(normal);
  const indeks = {};
  for (const [kunci, alias] of Object.entries(definisi)) indeks[kunci] = judul.findIndex((j) => alias.map(normal).includes(j));
  const hilang = wajib.filter((k) => indeks[k] < 0);
  if (hilang.length) throw new Error('Kolom tidak ditemukan: ' + hilang.map((k) => definisi[k][0]).join(', ') + '. Gunakan template yang disediakan.');
  const data = [];
  rows.slice(1).forEach((baris, i) => {
    const o = { no: i + 2 };
    for (const k of Object.keys(definisi)) o[k] = indeks[k] >= 0 ? String(baris[indeks[k]] ?? '').trim() : '';
    if (Object.keys(definisi).some((k) => o[k] !== '')) data.push(o);
  });
  return data;
}

// lembar: [{nama, baris: [[...], ...], lebar: [kolom...]}]. Mengunduh berkas .xlsx.
export async function unduhExcel(namaBerkas, lembar) {
  const X = await muatXlsx();
  const wb = X.utils.book_new();
  lembar.forEach((l) => {
    const ws = X.utils.aoa_to_sheet(l.baris);
    if (l.lebar) ws['!cols'] = l.lebar.map((w) => ({ wch: w }));
    X.utils.book_append_sheet(wb, ws, l.nama);
  });
  X.writeFile(wb, namaBerkas);
}
