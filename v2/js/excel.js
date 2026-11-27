/**
 * Baca tulis Excel lewat SheetJS (CDN dipatok di index.html).
 * Semua pemanggilan aman bila pustaka belum selesai dimuat.
 */
function pastikanXLSX(){
  if(window.XLSX)return window.XLSX;
  throw new Error('Pustaka Excel belum termuat. Periksa koneksi internet lalu muat ulang.');
}

/** Membaca berkas Excel/CSV menjadi larik objek (header baris pertama). */
export async function bacaBerkasExcel(file){
  const XLSX=pastikanXLSX();
  const buf=await file.arrayBuffer();
  const wb=XLSX.read(buf,{type:'array',cellDates:false});
  const ws=wb.Sheets[wb.SheetNames[0]];
  const json=XLSX.utils.sheet_to_json(ws,{defval:'',raw:false});
  return json;
}

/** Mengunduh larik objek/header sebagai .xlsx. */
export function unduhExcel(namaFile, header, baris){
  const XLSX=pastikanXLSX();
  const data=[header].concat(baris);
  const ws=XLSX.utils.aoa_to_sheet(data);
  ws['!cols']=header.map((h,i)=>({wch:Math.max(14,String(h).length+2)}));
  const wb=XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(wb,ws,'Sheet1');
  XLSX.writeFile(wb,namaFile);
}

/** Template impor pengguna. */
export function unduhTemplatePengguna(){
  unduhExcel('template-impor-pengguna.xlsx',
    ['nama_lengkap','nip','username','peran'],
    [
      ['Contoh Guru','198001012005011001','guru.contoh','guru'],
      ['Contoh Standar','198501012010012001','','standar_penilaian']
    ]);
}

/** Template impor penugasan. */
export function unduhTemplatePenugasan(){
  unduhExcel('template-impor-penugasan.xlsx',
    ['username','mapel','kelas'],
    [
      ['guru.contoh','Matematika','7A, 7B, 7C'],
      ['guru.contoh','Seni Budaya','8A, 8B']
    ]);
}
