/**
 * js/laporan/generator-excel.js
 * Menghasilkan berkas Excel (.xlsx) siap cetak dengan styling lengkap menggunakan ExcelJS:
 * font Times New Roman (12 tebal kop, 11 isi), judul mapel vertikal 90 derajat,
 * border rapi, angka murni tanpa rumus, penanda < KKTP hitam-putih, tanda varian,
 * tata letak kertas A4/F4, printTitlesRow berulang, dan lembar terpisah per kelas.
 */

import {
  ambilSpesifikasiKertas,
  bangunKopLaporan,
  bangunKopLaporanSiswa,
  buatNamaFileGrafik,
  buatNamaFileLaporan,
  buatNamaFileLaporanSiswa,
  labelHeaderSlot,
  susunModelBlokRekap,
  susunModelLaporanSiswa,
  susunModelLembarNilai
} from './model-tata-letak.js';

function jedaFrame() {
  return new Promise((resolve) => setTimeout(resolve, 0));
}

/**
 * Mengonversi indeks kolom 1-based ke huruf kolom Excel (1 -> A, 18 -> R).
 * @param {number} colNum
 * @return {string}
 */
function hurufKolomExcel(colNum) {
  let n = colNum;
  let hasil = '';
  while (n > 0) {
    const sisa = (n - 1) % 26;
    hasil = String.fromCharCode(65 + sisa) + hasil;
    n = Math.floor((n - 1) / 26);
  }
  return hasil || 'A';
}

/**
 * Membersihkan nama sheet agar mematuhi batas 31 karakter & karakter terlarang Excel.
 * @param {string} nama
 * @param {Set<string>} sudahDipakai
 * @return {string}
 */
function buatNamaSheetUnik(nama, sudahDipakai) {
  let dasar = String(nama || 'Sheet')
    .replace(/[\\/?*[\]:]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()
    .slice(0, 31);
  if (!dasar) dasar = 'Lembar';
  let kandidat = dasar;
  let hitung = 2;
  while (sudahDipakai.has(kandidat)) {
    const akhiran = ` (${hitung})`;
    kandidat = `${dasar.slice(0, 31 - akhiran.length)}${akhiran}`;
    hitung += 1;
  }
  sudahDipakai.add(kandidat);
  return kandidat;
}

const BORDER_TIPIS = {
  top: { style: 'thin', color: { argb: 'FF1E293B' } },
  left: { style: 'thin', color: { argb: 'FF1E293B' } },
  bottom: { style: 'thin', color: { argb: 'FF1E293B' } },
  right: { style: 'thin', color: { argb: 'FF1E293B' } }
};

const BORDER_HEADER = {
  top: { style: 'medium', color: { argb: 'FF1E293B' } },
  left: { style: 'thin', color: { argb: 'FF1E293B' } },
  bottom: { style: 'medium', color: { argb: 'FF1E293B' } },
  right: { style: 'thin', color: { argb: 'FF1E293B' } }
};

/**
 * Menambahkan gambar logo Data URI ke workbook dan menempatkannya di kiri kop worksheet.
 */
function sisipkanLogoKeWorksheet(workbook, ws, kop) {
  if (!kop.tampilLogo || !kop.logoDataUri) return;
  const cocok = kop.logoDataUri.match(/^data:image\/(png|jpeg|jpg|webp);base64,(.+)$/i);
  if (!cocok) return;
  const ekstensiRaw = cocok[1].toLowerCase();
  if (ekstensiRaw === 'webp') return; // ExcelJS mendukung png dan jpeg
  const ekstensi = ekstensiRaw === 'jpg' ? 'jpeg' : ekstensiRaw;
  try {
    const imgId = workbook.addImage({
      base64: cocok[2],
      extension: ekstensi
    });
    ws.addImage(imgId, {
      tl: { col: 0.2, row: 0.1 },
      ext: { width: 46, height: 46 }
    });
  } catch {
    // Abaikan jika gambar gagal disisipkan
  }
}

/**
 * Menulis blok Kop 3 baris tengah (+ alamat/stempel opsional) ke bagian atas worksheet.
 * Mengembalikan indeks baris terakhir kop.
 */
function tulisKopWorksheet(workbook, ws, kop, jumlahKolom) {
  const colAkhir = hurufKolomExcel(jumlahKolom);
  sisipkanLogoKeWorksheet(workbook, ws, kop);

  // Baris 1-3 kop tengah
  const barisKop = [kop.baris1, kop.baris2, kop.baris3].filter(Boolean);
  let rowIdx = 1;
  for (const teks of barisKop) {
    ws.mergeCells(`A${rowIdx}:${colAkhir}${rowIdx}`);
    const cell = ws.getCell(`A${rowIdx}`);
    cell.value = teks;
    cell.font = { name: 'Times New Roman', size: 12, bold: true, color: { argb: 'FF0F172A' } };
    cell.alignment = { horizontal: 'center', vertical: 'middle' };
    ws.getRow(rowIdx).height = 18;
    rowIdx += 1;
  }

  if (kop.tampilAlamat && kop.alamatSekolah) {
    ws.mergeCells(`A${rowIdx}:${colAkhir}${rowIdx}`);
    const cellAlamat = ws.getCell(`A${rowIdx}`);
    cellAlamat.value = kop.kontakSekolah ? `${kop.alamatSekolah} · ${kop.kontakSekolah}` : kop.alamatSekolah;
    cellAlamat.font = { name: 'Times New Roman', size: 9.5, italic: true, color: { argb: 'FF334155' } };
    cellAlamat.alignment = { horizontal: 'center', vertical: 'middle' };
    ws.getRow(rowIdx).height = 15;
    rowIdx += 1;
  }

  // Garis pemisah kop
  for (let c = 1; c <= jumlahKolom; c++) {
    ws.getCell(rowIdx - 1, c).border = {
      bottom: { style: 'medium', color: { argb: 'FF1E293B' } }
    };
  }

  // Stempel sudut kanan atas "BELUM FINAL" bila aktif
  if (kop.stempelBelumFinal) {
    const colStempel = Math.max(2, jumlahKolom - 2);
    const rStempel = rowIdx;
    ws.mergeCells(`${hurufKolomExcel(colStempel)}${rStempel}:${colAkhir}${rStempel}`);
    const selStempel = ws.getCell(`${hurufKolomExcel(colStempel)}${rStempel}`);
    selStempel.value = 'BELUM FINAL';
    selStempel.font = { name: 'Times New Roman', size: 9, bold: true, color: { argb: 'FF92400E' } };
    selStempel.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFFEF3C7' } };
    selStempel.alignment = { horizontal: 'center', vertical: 'middle' };
    selStempel.border = BORDER_TIPIS;
  }

  return rowIdx;
}

/**
 * Mengonfigurasi pengaturan cetak kertas (A4/F4, orientasi, margin, judul berulang).
 */
function aturHalamanCetakWorksheet(ws, spec, headerStartRow, headerEndRow, jumlahKolom, lastRow, kop, opsi) {
  const namaKolAkhir = hurufKolomExcel(jumlahKolom);
  ws.pageSetup = {
    paperSize: spec.excelPaperSize,
    orientation: spec.orientasi,
    fitToPage: true,
    fitToWidth: 1,
    fitToHeight: 0,
    horizontalCentered: true,
    verticalCentered: false,
    margins: {
      left: 0.45,
      right: 0.45,
      top: 0.59,
      bottom: 0.55,
      header: 0.25,
      footer: 0.28
    },
    printTitlesRow: `${headerStartRow}:${headerEndRow}`,
    printArea: `A1:${namaKolAkhir}${lastRow}`
  };

  ws.headerFooter = {
    oddFooter: opsi.nomorHalaman !== false ? `&L${kop.baris2}&RHalaman &P dari &N` : ''
  };
  ws.views = [{ showGridLines: true }];
}

/**
 * Menulis satu worksheet Lembar Kelas atau Lembar Paralel ke workbook ExcelJS.
 */
function tulisWorksheetLembarNilai(workbook, namaSheet, model, kop, spec, opsi) {
  const ws = workbook.addWorksheet(namaSheet);
  const isKelas = model.mode === 'kelas';
  const slots = model.slots || [];

  // Susun indeks kolom dinamis
  const colNo = 1;
  const colNama = 2;
  const colKelas = isKelas ? 0 : 3;
  const colSlotStart = isKelas ? 3 : 4;
  const colSlotEnd = colSlotStart + Math.max(1, slots.length) - 1;
  const colJml = colSlotEnd + 1;
  const colRata = colJml + 1;
  const colPktKls = isKelas ? colRata + 1 : 0;
  const colPktPar = isKelas ? colPktKls + 1 : colRata + 1;
  const totalKolom = colPktPar;

  // Lebar kolom terukur
  ws.getColumn(colNo).width = 4.6;
  ws.getColumn(colNama).width = spec.orientasi === 'landscape' ? 32 : 26;
  if (!isKelas) {
    ws.getColumn(colKelas).width = 8.2;
  }
  for (let s = 0; s < slots.length; s++) {
    ws.getColumn(colSlotStart + s).width = slots[s].multi_varian ? 7.2 : 5.4;
  }
  ws.getColumn(colJml).width = 7.4;
  ws.getColumn(colRata).width = 8.2;
  if (isKelas) {
    ws.getColumn(colPktKls).width = 9.2;
  }
  ws.getColumn(colPktPar).width = 9.2;

  let curRow = tulisKopWorksheet(workbook, ws, kop, totalKolom);

  // Baris identitas "KELAS : VII A" / "TINGKAT : KELAS VII"
  ws.mergeCells(`A${curRow}:${hurufKolomExcel(Math.max(2, colSlotStart))}${curRow}`);
  const cellSub = ws.getCell(`A${curRow}`);
  cellSub.value = model.labelSubHeader;
  cellSub.font = { name: 'Times New Roman', size: 11, bold: true, color: { argb: 'FF0F172A' } };
  cellSub.alignment = { horizontal: 'left', vertical: 'middle' };
  ws.getRow(curRow).height = 20;
  curRow += 1;

  // Header 2 baris dengan sel gabungan NILAI & teks mapel vertikal 90 derajat
  const headerStartRow = curRow;
  const headerEndRow = curRow + 1;

  ws.getCell(headerStartRow, colNo).value = 'NO';
  ws.mergeCells(headerStartRow, colNo, headerEndRow, colNo);

  ws.getCell(headerStartRow, colNama).value = 'NAMA SISWA';
  ws.mergeCells(headerStartRow, colNama, headerEndRow, colNama);

  if (!isKelas) {
    ws.getCell(headerStartRow, colKelas).value = 'KELAS';
    ws.mergeCells(headerStartRow, colKelas, headerEndRow, colKelas);
  }

  ws.getCell(headerStartRow, colSlotStart).value = 'NILAI';
  if (colSlotEnd > colSlotStart) {
    ws.mergeCells(headerStartRow, colSlotStart, headerStartRow, colSlotEnd);
  }

  for (let s = 0; s < slots.length; s++) {
    const cellMapel = ws.getCell(headerEndRow, colSlotStart + s);
    cellMapel.value = labelHeaderSlot(slots[s]);
  }

  ws.getCell(headerStartRow, colJml).value = 'JML';
  ws.mergeCells(headerStartRow, colJml, headerEndRow, colJml);

  ws.getCell(headerStartRow, colRata).value = 'RATA-RATA';
  ws.mergeCells(headerStartRow, colRata, headerEndRow, colRata);

  if (isKelas) {
    ws.getCell(headerStartRow, colPktKls).value = 'PERINGKAT KELAS';
    ws.mergeCells(headerStartRow, colPktKls, headerEndRow, colPktKls);
  }

  ws.getCell(headerStartRow, colPktPar).value = 'PERINGKAT PARALEL';
  ws.mergeCells(headerStartRow, colPktPar, headerEndRow, colPktPar);

  ws.getRow(headerStartRow).height = 20;
  ws.getRow(headerEndRow).height = 88;

  for (let r = headerStartRow; r <= headerEndRow; r++) {
    for (let c = 1; c <= totalKolom; c++) {
      const cell = ws.getCell(r, c);
      const isRotasi = r === headerEndRow && c >= colSlotStart && c <= colSlotEnd;
      cell.font = {
        name: 'Times New Roman',
        size: isRotasi ? 10 : 10,
        bold: true,
        color: { argb: 'FF0F172A' }
      };
      cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFF1F5F9' } };
      cell.border = BORDER_HEADER;
      cell.alignment = isRotasi
        ? { textRotation: 90, horizontal: 'center', vertical: 'bottom', wrapText: true }
        : { horizontal: 'center', vertical: 'middle', wrapText: true };
    }
  }

  curRow = headerEndRow + 1;

  // Baris data siswa (seluruh nilai sebagai angka murni)
  for (const sw of model.barisSiswa) {
    const rowObj = ws.getRow(curRow);
    rowObj.height = 17;

    const cNo = ws.getCell(curRow, colNo);
    cNo.value = Number(sw.no);
    cNo.numFmt = '0';
    cNo.alignment = { horizontal: 'center', vertical: 'middle' };

    const cNama = ws.getCell(curRow, colNama);
    cNama.value = sw.namaTampil;
    cNama.alignment = { horizontal: 'left', vertical: 'middle', indent: 0.4 };

    if (!isKelas) {
      const cKls = ws.getCell(curRow, colKelas);
      cKls.value = sw.kelasTeks;
      cKls.alignment = { horizontal: 'center', vertical: 'middle' };
    }

    for (let s = 0; s < sw.selSlot.length; s++) {
      const sel = sw.selSlot[s];
      const cellNilai = ws.getCell(curRow, colSlotStart + s);
      cellNilai.alignment = { horizontal: 'center', vertical: 'middle' };
      if (!sel.kosong && sel.nilai !== null) {
        cellNilai.value = Number(sel.nilai);
        cellNilai.numFmt = sel.tagVarian ? `0" ${sel.tagVarian}"` : '0';
        if (sel.diBawahKktp) {
          cellNilai.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFE5E7EB' } };
          cellNilai.font = {
            name: 'Times New Roman',
            size: 11,
            bold: true,
            underline: true,
            color: { argb: 'FF0F172A' }
          };
        }
      }
    }

    const cJml = ws.getCell(curRow, colJml);
    if (sw.jumlah !== null && sw.jumlah !== undefined) {
      cJml.value = Number(sw.jumlah);
      cJml.numFmt = '0';
    } else {
      cJml.value = '-';
    }
    cJml.alignment = { horizontal: 'center', vertical: 'middle' };

    const cRata = ws.getCell(curRow, colRata);
    if (sw.rataRata !== null && sw.rataRata !== undefined) {
      cRata.value = Number(sw.rataRata);
      cRata.numFmt = '0.00';
    } else {
      cRata.value = '-';
    }
    cRata.alignment = { horizontal: 'center', vertical: 'middle' };

    if (isKelas) {
      const cPktK = ws.getCell(curRow, colPktKls);
      if (sw.peringkatKelas !== null && sw.peringkatKelas !== undefined && !sw.belumLengkap) {
        cPktK.value = Number(sw.peringkatKelas);
        cPktK.numFmt = '0';
      } else {
        cPktK.value = sw.peringkatKelasTeks;
      }
      cPktK.alignment = { horizontal: 'center', vertical: 'middle' };
    }

    const cPktP = ws.getCell(curRow, colPktPar);
    if (sw.peringkatParalel !== null && sw.peringkatParalel !== undefined && !sw.belumLengkap) {
      cPktP.value = Number(sw.peringkatParalel);
      cPktP.numFmt = '0';
    } else {
      cPktP.value = sw.peringkatParalelTeks;
    }
    cPktP.alignment = { horizontal: 'center', vertical: 'middle' };

    for (let c = 1; c <= totalKolom; c++) {
      const cell = ws.getCell(curRow, c);
      if (!cell.font || !cell.font.name) {
        cell.font = {
          name: 'Times New Roman',
          size: 11,
          bold: c === colPktKls || c === colPktPar,
          color: { argb: 'FF0F172A' }
        };
      }
      cell.border = BORDER_TIPIS;
    }

    curRow += 1;
  }

  // Baris statistik bawah tabel (KKTP, Rata-rata kelas/paralel, Tertinggi, Terendah)
  const batasLabelEnd = isKelas ? colNama : colKelas;
  for (const bb of model.barisBawah) {
    ws.getRow(curRow).height = 18;
    ws.mergeCells(curRow, colNo, curRow, batasLabelEnd);
    const cLab = ws.getCell(curRow, colNo);
    cLab.value = bb.label;
    cLab.alignment = { horizontal: 'left', vertical: 'middle', indent: 0.4 };

    for (let s = 0; s < slots.length; s++) {
      const cStat = ws.getCell(curRow, colSlotStart + s);
      const val = bb.nilaiSlot[s];
      if (val !== null && val !== undefined) {
        cStat.value = Number(val);
        cStat.numFmt = bb.id === 'rata_rata' ? '0.00' : '0';
      } else {
        cStat.value = '-';
      }
      cStat.alignment = { horizontal: 'center', vertical: 'middle' };
    }

    const cStatJml = ws.getCell(curRow, colJml);
    if (bb.id === 'rata_rata' && bb.jumlahTeks !== '-') {
      cStatJml.value = Number(bb.jumlahTeks);
      cStatJml.numFmt = '0.00';
    }
    cStatJml.alignment = { horizontal: 'center', vertical: 'middle' };

    const cStatRata = ws.getCell(curRow, colRata);
    if (bb.id === 'rata_rata' && bb.rataTeks !== '-') {
      cStatRata.value = Number(bb.rataTeks);
      cStatRata.numFmt = '0.00';
    } else if (bb.id === 'kktp' && bb.rataTeks) {
      cStatRata.value = Number(bb.rataTeks);
      cStatRata.numFmt = '0';
    }
    cStatRata.alignment = { horizontal: 'center', vertical: 'middle' };

    for (let c = 1; c <= totalKolom; c++) {
      const cell = ws.getCell(curRow, c);
      cell.font = { name: 'Times New Roman', size: 11, bold: true, color: { argb: 'FF0F172A' } };
      cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFF1F5F9' } };
      cell.border = BORDER_TIPIS;
    }

    curRow += 1;
  }

  // Catatan kaki
  if (model.catatanKaki && model.catatanKaki.length > 0) {
    curRow += 1;
    for (const ket of model.catatanKaki) {
      ws.mergeCells(curRow, 1, curRow, totalKolom);
      const cKet = ws.getCell(curRow, 1);
      cKet.value = ket;
      cKet.font = { name: 'Times New Roman', size: 9.5, italic: true, color: { argb: 'FF334155' } };
      ws.getRow(curRow).height = 15;
      curRow += 1;
    }
  }

  // Blok tanda tangan
  curRow += 1;
  const rowTtdMulai = curRow;
  const colTtdKananStart = Math.max(colSlotEnd - 2, totalKolom - 3);

  if (isKelas && model.waliKelas) {
    ws.getCell(rowTtdMulai, colNama).value = 'Mengetahui,';
    ws.getCell(rowTtdMulai + 1, colNama).value = 'Kepala Sekolah,';
    ws.getCell(rowTtdMulai + 5, colNama).value = kop.namaKepsek;
    ws.getCell(rowTtdMulai + 6, colNama).value = kop.nipKepsek;

    ws.getCell(rowTtdMulai, colTtdKananStart).value = kop.tempatTanggal;
    ws.getCell(rowTtdMulai + 1, colTtdKananStart).value = `Wali ${model.labelSubHeader.replace(/^KELAS\s*:\s*/i, 'Kelas ')},`;
    ws.getCell(rowTtdMulai + 5, colTtdKananStart).value = model.waliKelas.nama;
    ws.getCell(rowTtdMulai + 6, colTtdKananStart).value = model.waliKelas.nip;
  } else {
    ws.getCell(rowTtdMulai, colTtdKananStart).value = kop.tempatTanggal;
    ws.getCell(rowTtdMulai + 1, colTtdKananStart).value = 'Kepala Sekolah,';
    ws.getCell(rowTtdMulai + 5, colTtdKananStart).value = kop.namaKepsek;
    ws.getCell(rowTtdMulai + 6, colTtdKananStart).value = kop.nipKepsek;
  }

  for (let r = rowTtdMulai; r <= rowTtdMulai + 6; r++) {
    for (const cPos of [colNama, colTtdKananStart]) {
      const cell = ws.getCell(r, cPos);
      if (cell.value) {
        cell.font = {
          name: 'Times New Roman',
          size: 11,
          bold: r === rowTtdMulai + 5,
          color: { argb: 'FF0F172A' }
        };
      }
    }
  }

  const lastRow = rowTtdMulai + 6;
  aturHalamanCetakWorksheet(ws, spec, headerStartRow, headerEndRow, totalKolom, lastRow, kop, opsi);
}

/**
 * Menulis worksheet Rekapitulasi (seluruh blok tingkat + rincian varian terpisah).
 */
async function tulisWorksheetRekap(workbook, dataLaporan, kop, spec, opsi, onProgress) {
  const ws = workbook.addWorksheet('Rekapitulasi');
  const daftarBlok = dataLaporan.daftar_rekap || [];

  const maxSlots = daftarBlok.reduce(
    (maks, b) => Math.max(maks, (b.slot_mapel || []).length),
    1
  );
  const totalKolom = Math.max(11, 2 + maxSlots);

  ws.getColumn(1).width = 5;
  ws.getColumn(2).width = 27;
  for (let c = 3; c <= totalKolom; c++) {
    ws.getColumn(c).width = 10.5;
  }

  let curRow = tulisKopWorksheet(workbook, ws, kop, totalKolom);
  curRow += 1;

  for (let i = 0; i < daftarBlok.length; i++) {
    const modelBlok = susunModelBlokRekap(daftarBlok[i], dataLaporan);
    const slots = modelBlok.slots || [];
    const kolomBlok = 2 + slots.length;

    ws.mergeCells(curRow, 1, curRow, kolomBlok);
    const cJudul = ws.getCell(curRow, 1);
    cJudul.value = modelBlok.judulBlok;
    cJudul.font = { name: 'Times New Roman', size: 11, bold: true, color: { argb: 'FF0F172A' } };
    ws.getRow(curRow).height = 20;
    curRow += 1;

    // Header tabel blok tingkat
    ws.getCell(curRow, 1).value = 'NO';
    ws.getCell(curRow, 2).value = 'URAIAN';
    for (let s = 0; s < slots.length; s++) {
      ws.getCell(curRow, 3 + s).value = labelHeaderSlot(slots[s]);
    }
    ws.getRow(curRow).height = 24;
    for (let c = 1; c <= kolomBlok; c++) {
      const ch = ws.getCell(curRow, c);
      ch.font = { name: 'Times New Roman', size: 10.5, bold: true, color: { argb: 'FF0F172A' } };
      ch.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFF1F5F9' } };
      ch.alignment = { horizontal: 'center', vertical: 'middle', wrapText: true };
      ch.border = BORDER_HEADER;
    }
    curRow += 1;

    // Baris uraian rekap (angka murni)
    for (let bIdx = 0; bIdx < modelBlok.barisUtama.length; bIdx++) {
      const b = modelBlok.barisUtama[bIdx];
      ws.getRow(curRow).height = 18;
      const cNo = ws.getCell(curRow, 1);
      cNo.value = bIdx + 1;
      cNo.numFmt = '0';
      cNo.alignment = { horizontal: 'center', vertical: 'middle' };

      const cUr = ws.getCell(curRow, 2);
      cUr.value = b.uraian;
      cUr.alignment = { horizontal: 'left', vertical: 'middle', indent: 0.4 };

      for (let s = 0; s < slots.length; s++) {
        const cVal = ws.getCell(curRow, 3 + s);
        const angka = b.nilaiAngka[s];
        if (angka !== null && angka !== undefined) {
          cVal.value = Number(angka);
          cVal.numFmt = b.persen ? '0.0"%"' : (b.desimal ? '0.00' : '0');
        } else {
          cVal.value = '-';
        }
        cVal.alignment = { horizontal: 'center', vertical: 'middle' };
      }

      const tebal = b.id === 'rata_rata' || b.id === 'kktp';
      for (let c = 1; c <= kolomBlok; c++) {
        const cell = ws.getCell(curRow, c);
        cell.font = { name: 'Times New Roman', size: 11, bold: tebal, color: { argb: 'FF0F172A' } };
        cell.border = BORDER_TIPIS;
      }
      curRow += 1;
    }

    // Sub-tabel rincian varian terpisah (Seni Budaya vs Prakarya)
    if (modelBlok.rekapVarian && modelBlok.rekapVarian.length > 0) {
      curRow += 1;
      ws.mergeCells(curRow, 1, curRow, 8);
      const cSubVar = ws.getCell(curRow, 1);
      cSubVar.value = `Rincian Varian Mata Pelajaran (${modelBlok.judulBlok})`;
      cSubVar.font = { name: 'Times New Roman', size: 10.5, bold: true, italic: true, color: { argb: 'FF334155' } };
      curRow += 1;

      const hdrVar = modelBlok.tampilKktp
        ? ['Varian Mapel', 'Slot', 'Peserta', 'Terisi', 'KKTP', 'Tertinggi', 'Terendah', 'Rata-Rata', '>= KKTP', '< KKTP', '% Tuntas']
        : ['Varian Mapel', 'Slot', 'Peserta', 'Terisi', 'Tertinggi', 'Terendah', 'Rata-Rata'];

      for (let h = 0; h < hdrVar.length; h++) {
        const ch = ws.getCell(curRow, 1 + h);
        ch.value = hdrVar[h];
        ch.font = { name: 'Times New Roman', size: 10, bold: true, color: { argb: 'FF0F172A' } };
        ch.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFF1F5F9' } };
        ch.alignment = { horizontal: 'center', vertical: 'middle' };
        ch.border = BORDER_HEADER;
      }
      ws.getRow(curRow).height = 19;
      curRow += 1;

      for (const rv of modelBlok.rekapVarian) {
        const nilaiRow = modelBlok.tampilKktp
          ? [rv.namaVarian, rv.namaSlot, rv.peserta, rv.terisi, rv.kktp, rv.tertinggi, rv.terendah, rv.rataRata, rv.tuntas, rv.belumTuntas, rv.persenTuntas]
          : [rv.namaVarian, rv.namaSlot, rv.peserta, rv.terisi, rv.tertinggi, rv.terendah, rv.rataRata];

        for (let k = 0; k < nilaiRow.length; k++) {
          const cell = ws.getCell(curRow, 1 + k);
          const v = nilaiRow[k];
          if (k >= 2 && v !== null && v !== undefined) {
            cell.value = Number(v);
            const idxRata = modelBlok.tampilKktp ? 7 : 6;
            const idxPersen = modelBlok.tampilKktp ? 10 : -1;
            cell.numFmt = k === idxPersen ? '0.0"%"' : (k === idxRata ? '0.00' : '0');
          } else {
            cell.value = v !== null && v !== undefined ? String(v) : '-';
          }
          cell.font = { name: 'Times New Roman', size: 10.5, bold: k === 0, color: { argb: 'FF0F172A' } };
          cell.alignment = { horizontal: k < 2 ? 'left' : 'center', vertical: 'middle' };
          cell.border = BORDER_TIPIS;
        }
        ws.getRow(curRow).height = 17;
        curRow += 1;
      }
    }

    curRow += 2;
    if (typeof onProgress === 'function') {
      const persen = 25 + Math.round(((i + 1) / Math.max(1, daftarBlok.length)) * 65);
      onProgress(persen, `Menyusun sheet rekap ${modelBlok.judulBlok}...`);
    }
    await jedaFrame();
  }

  // Blok tanda tangan Kepala Sekolah di bawah blok terakhir
  const colTtd = Math.max(3, totalKolom - 3);
  ws.getCell(curRow, colTtd).value = kop.tempatTanggal;
  ws.getCell(curRow + 1, colTtd).value = 'Kepala Sekolah,';
  ws.getCell(curRow + 5, colTtd).value = kop.namaKepsek;
  ws.getCell(curRow + 6, colTtd).value = kop.nipKepsek;
  for (let r = curRow; r <= curRow + 6; r++) {
    const cT = ws.getCell(r, colTtd);
    if (cT.value) {
      cT.font = { name: 'Times New Roman', size: 11, bold: r === curRow + 5, color: { argb: 'FF0F172A' } };
    }
  }

  const lastRow = curRow + 6;
  aturHalamanCetakWorksheet(ws, spec, 1, 4, totalKolom, lastRow, kop, opsi);
}

/**
 * Menghasilkan file Excel (.xlsx) resmi siap cetak dari data server Tahap 5A.
 * @param {Object} dataLaporan
 * @param {Object} opsi
 * @param {Function=} onProgress
 * @return {Promise<{blob: Blob, namaFile: string, jumlahSheet: number}>}
 */
export async function hasilkanExcelLaporan(dataLaporan, opsi, onProgress) {
  if (!window.ExcelJS || !window.ExcelJS.Workbook) {
    throw new Error('Pustaka ExcelJS belum termuat. Periksa koneksi internet lalu muat ulang halaman.');
  }

  if (typeof onProgress === 'function') {
    onProgress(10, 'Menyiapkan buku kerja Excel...');
  }

  const workbook = new window.ExcelJS.Workbook();
  workbook.creator = 'E-Nilai';
  workbook.created = new Date();

  const spec = ambilSpesifikasiKertas(opsi.kertas, opsi.orientasi);
  const kop = bangunKopLaporan(dataLaporan, opsi);
  const jenisLaporan = dataLaporan.jenis_laporan;
  const namaSheetTerpakai = new Set();

  if (jenisLaporan === 'kelas') {
    const daftar = dataLaporan.daftar_lembar || [];
    for (let i = 0; i < daftar.length; i++) {
      const model = susunModelLembarNilai('kelas', daftar[i], dataLaporan, opsi);
      const namaSheet = buatNamaSheetUnik(model.namaSheetExcel, namaSheetTerpakai);
      tulisWorksheetLembarNilai(workbook, namaSheet, model, kop, spec, opsi);
      if (typeof onProgress === 'function') {
        const persen = 20 + Math.round(((i + 1) / Math.max(1, daftar.length)) * 70);
        onProgress(persen, `Menyusun sheet ${namaSheet} (${i + 1}/${daftar.length})...`);
      }
      await jedaFrame();
    }
  } else if (jenisLaporan === 'paralel') {
    const daftar = dataLaporan.daftar_paralel || [];
    for (let i = 0; i < daftar.length; i++) {
      const model = susunModelLembarNilai('paralel', daftar[i], dataLaporan, opsi);
      const namaSheet = buatNamaSheetUnik(model.namaSheetExcel, namaSheetTerpakai);
      tulisWorksheetLembarNilai(workbook, namaSheet, model, kop, spec, opsi);
      if (typeof onProgress === 'function') {
        const persen = 20 + Math.round(((i + 1) / Math.max(1, daftar.length)) * 70);
        onProgress(persen, `Menyusun sheet ${namaSheet} (${i + 1}/${daftar.length})...`);
      }
      await jedaFrame();
    }
  } else {
    await tulisWorksheetRekap(workbook, dataLaporan, kop, spec, opsi, onProgress);
  }

  if (typeof onProgress === 'function') {
    onProgress(95, 'Menyimpan berkas .xlsx...');
  }

  const buffer = await workbook.xlsx.writeBuffer();
  const blob = new Blob([buffer], {
    type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'
  });

  const namaFile = buatNamaFileLaporan({
    kegiatan: dataLaporan.kegiatan,
    jenisLaporan,
    labelCakupan: dataLaporan.label_cakupan,
    tahunAjaranNama: dataLaporan.tahun_ajaran_nama,
    ekstensi: 'xlsx'
  });

  return {
    blob,
    namaFile,
    jumlahSheet: workbook.worksheets.length
  };
}

/**
 * Menulis satu worksheet Grafik Rekapitulasi untuk satu tingkat ke workbook yang sudah ada.
 */
function tulisWorksheetGrafikTingkat(workbook, ws, tg, blok, dataGrafik, paketGambar, kop, spec, opsi) {
  const tampilKktp = Boolean(dataGrafik.kegiatan && dataGrafik.kegiatan.tampil_kktp);
  const gambarTingkat = (paketGambar || []).filter((g) => String(g.tingkat) === String(tg));
  const totalKolom = 7;

  ws.getColumn(1).width = 5;
  ws.getColumn(2).width = 24;
  ws.getColumn(3).width = 11;
  ws.getColumn(4).width = 12;
  ws.getColumn(5).width = 12;
  ws.getColumn(6).width = 13;
  ws.getColumn(7).width = 14;

  let curRow = tulisKopWorksheet(workbook, ws, kop, totalKolom);

  ws.mergeCells(curRow, 1, curRow, totalKolom);
  const cSub = ws.getCell(curRow, 1);
  cSub.value = blok.judul_grafik;
  cSub.font = { name: 'Times New Roman', size: 11, bold: true, color: { argb: 'FF0F172A' } };
  ws.getRow(curRow).height = 20;
  curRow += 1;

  // Sisipkan gambar grafik untuk tingkat ini
  for (const imgItem of gambarTingkat) {
    try {
      const imgId = workbook.addImage({
        base64: imgItem.base64,
        extension: 'png'
      });
      const targetWidthPx = 680;
      const targetHeightPx = Math.round((targetWidthPx * imgItem.height) / Math.max(1, imgItem.width));
      ws.addImage(imgId, {
        tl: { col: 0.1, row: curRow - 1 },
        ext: { width: targetWidthPx, height: targetHeightPx }
      });
      const barisTerpakai = Math.ceil(targetHeightPx / 20) + 2;
      curRow += barisTerpakai;
    } catch {
      // Abaikan jika gagal menyisipkan gambar tertentu
    }
  }

  // Tabel data pendukung (angka murni) di bawah gambar grafik
  const headerTabel = tampilKktp
    ? ['No', 'Mata Pelajaran', 'Singkatan', 'KKTP', 'Tertinggi', 'Terendah', 'Rata-Rata', 'Tuntas (%)']
    : ['No', 'Mata Pelajaran', 'Singkatan', 'Tertinggi', 'Terendah', 'Rata-Rata'];
  if (tampilKktp) {
    ws.getColumn(8).width = 13;
  }

  const headerRowIdx = curRow;
  for (let h = 0; h < headerTabel.length; h++) {
    const ch = ws.getCell(curRow, h + 1);
    ch.value = headerTabel[h];
    ch.font = { name: 'Times New Roman', size: 10.5, bold: true, color: { argb: 'FF0F172A' } };
    ch.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFF1F5F9' } };
    ch.alignment = { horizontal: 'center', vertical: 'middle' };
    ch.border = BORDER_HEADER;
  }
  ws.getRow(curRow).height = 20;
  curRow += 1;

  const slotItems = blok.slot_items || [];
  for (let s = 0; s < slotItems.length; s++) {
    const sl = slotItems[s];
    const nilaiBaris = tampilKktp
      ? [s + 1, sl.nama, sl.singkatan, sl.kktp, sl.tertinggi, sl.terendah, sl.rata_rata, sl.persen_tuntas]
      : [s + 1, sl.nama, sl.singkatan, sl.tertinggi, sl.terendah, sl.rata_rata];

    for (let k = 0; k < nilaiBaris.length; k++) {
      const cell = ws.getCell(curRow, k + 1);
      const v = nilaiBaris[k];
      if ((k === 0 || k >= 3) && v !== null && v !== undefined) {
        cell.value = Number(v);
        const idxRata = tampilKktp ? 6 : 5;
        const idxPersen = tampilKktp ? 7 : -1;
        cell.numFmt = k === idxPersen ? '0.0"%"' : (k === idxRata ? '0.00' : '0');
      } else {
        cell.value = v !== null && v !== undefined ? String(v) : '-';
      }
      cell.font = { name: 'Times New Roman', size: 10.5, color: { argb: 'FF0F172A' } };
      cell.alignment = { horizontal: k === 1 ? 'left' : 'center', vertical: 'middle' };
      cell.border = BORDER_TIPIS;
    }
    ws.getRow(curRow).height = 18;
    curRow += 1;
  }

  if (opsi.sertakanRombel && (blok.rombel_items || []).length > 0) {
    curRow += 1;
    const hdrRombel = ['No', 'Kelas', 'Peserta', 'Rata-Rata Nilai'];
    for (let hr = 0; hr < hdrRombel.length; hr++) {
      const chr = ws.getCell(curRow, hr + 1);
      chr.value = hdrRombel[hr];
      chr.font = { name: 'Times New Roman', size: 10.5, bold: true, color: { argb: 'FF0F172A' } };
      chr.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFF1F5F9' } };
      chr.alignment = { horizontal: 'center', vertical: 'middle' };
      chr.border = BORDER_HEADER;
    }
    ws.getRow(curRow).height = 19;
    curRow += 1;

    for (let rIdx = 0; rIdx < blok.rombel_items.length; rIdx++) {
      const rm = blok.rombel_items[rIdx];
      const rowR = [rIdx + 1, rm.nama_kelas, rm.jumlah_peserta, rm.rata_rata_seluruh_slot];
      for (let k = 0; k < rowR.length; k++) {
        const cell = ws.getCell(curRow, k + 1);
        const v = rowR[k];
        if (k !== 1 && v !== null && v !== undefined) {
          cell.value = Number(v);
          cell.numFmt = k === 3 ? '0.00' : '0';
        } else {
          cell.value = String(v || '-');
        }
        cell.font = { name: 'Times New Roman', size: 10.5, color: { argb: 'FF0F172A' } };
        cell.alignment = { horizontal: k === 1 ? 'left' : 'center', vertical: 'middle' };
        cell.border = BORDER_TIPIS;
      }
      ws.getRow(curRow).height = 18;
      curRow += 1;
    }
  }

  aturHalamanCetakWorksheet(ws, spec, headerRowIdx, headerRowIdx, headerTabel.length, curRow, kop, opsi);
}

/**
 * Menghasilkan berkas Excel (.xlsx) Grafik Rekapitulasi Tipe Gambar:
 * menyisipkan gambar PNG grafik resolusi tinggi beserta tabel data pendukungnya per tingkat.
 * @param {Object} dataGrafik
 * @param {Array<Object>} paketGambar
 * @param {Object} opsi
 * @param {Function=} onProgress
 */
export async function hasilkanExcelGrafikGambar(dataGrafik, paketGambar, opsi, onProgress) {
  if (!window.ExcelJS || !window.ExcelJS.Workbook) {
    throw new Error('Pustaka ExcelJS belum termuat. Periksa koneksi internet lalu muat ulang halaman.');
  }
  if (!Array.isArray(paketGambar) || paketGambar.length === 0) {
    throw new Error('Belum ada gambar grafik yang siap disisipkan ke Excel.');
  }

  if (typeof onProgress === 'function') {
    onProgress(10, 'Menyiapkan workbook grafik Excel...');
  }

  const workbook = new window.ExcelJS.Workbook();
  workbook.creator = 'E-Nilai';
  workbook.created = new Date();

  const spec = ambilSpesifikasiKertas(opsi.kertas || 'F4', 'landscape');
  const kop = bangunKopLaporan(
    {
      jenis_laporan: 'grafik',
      kegiatan: dataGrafik.kegiatan,
      tahun_ajaran_nama: dataGrafik.tahun_ajaran_nama,
      pengaturan_kop: dataGrafik.pengaturan_kop
    },
    opsi
  );
  const namaSheetTerpakai = new Set();
  const tingkatTerpilih = dataGrafik.tingkat_terpilih || [];

  for (let i = 0; i < tingkatTerpilih.length; i++) {
    const tg = tingkatTerpilih[i];
    const blok = dataGrafik.grafik_per_tingkat && dataGrafik.grafik_per_tingkat[tg];
    if (!blok) continue;

    const namaSheet = buatNamaSheetUnik(`Grafik Tingkat ${tg}`, namaSheetTerpakai);
    const ws = workbook.addWorksheet(namaSheet);
    tulisWorksheetGrafikTingkat(workbook, ws, tg, blok, dataGrafik, paketGambar, kop, spec, opsi);

    if (typeof onProgress === 'function') {
      const persen = 25 + Math.round(((i + 1) / Math.max(1, tingkatTerpilih.length)) * 65);
      onProgress(persen, `Menyusun sheet ${namaSheet}...`);
    }
    await jedaFrame();
  }

  if (typeof onProgress === 'function') {
    onProgress(95, 'Menyimpan berkas Excel grafik...');
  }

  const buffer = await workbook.xlsx.writeBuffer();
  const blob = new Blob([buffer], {
    type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'
  });

  const namaFile = buatNamaFileGrafik({
    kegiatan: dataGrafik.kegiatan,
    tipe: 'gambar',
    labelCakupan: dataGrafik.label_cakupan,
    tahunAjaranNama: dataGrafik.tahun_ajaran_nama,
    ekstensi: 'xlsx'
  });

  return {
    blob,
    namaFile,
    jumlahSheet: workbook.worksheets.length
  };
}

/**
 * Menghasilkan berkas Excel (.xlsx) Laporan Hasil per Siswa (1 siswa = 1 worksheet).
 * @param {Object} paketSiswa
 * @param {Object} opsi
 * @param {Function=} onProgress
 */
export async function hasilkanExcelLaporanSiswa(paketSiswa, opsi, onProgress) {
  if (!window.ExcelJS || !window.ExcelJS.Workbook) {
    throw new Error('Pustaka ExcelJS belum termuat. Periksa koneksi internet lalu muat ulang halaman.');
  }
  const daftar = (paketSiswa && paketSiswa.daftar_laporan_siswa) || [];
  if (daftar.length === 0) {
    throw new Error('Tidak ada data laporan siswa untuk diekspor.');
  }

  if (typeof onProgress === 'function') {
    onProgress(8, 'Menyiapkan workbook laporan siswa...');
  }

  const workbook = new window.ExcelJS.Workbook();
  workbook.creator = 'E-Nilai';
  workbook.created = new Date();

  const spec = ambilSpesifikasiKertas(opsi.kertas || 'F4', 'portrait');
  const namaSheetTerpakai = new Set();

  for (let i = 0; i < daftar.length; i++) {
    const lapRaw = daftar[i];
    const kop = bangunKopLaporanSiswa(lapRaw, opsi);
    const model = susunModelLaporanSiswa(lapRaw);

    const namaSheet = buatNamaSheetUnik(
      `${model.identitas.namaKelasAsli || model.identitas.tingkat || 'Siswa'}-${model.identitas.nama}`,
      namaSheetTerpakai
    );
    const ws = workbook.addWorksheet(namaSheet);

    const tampilKktp = model.konteks.tampilKktp;
    const tampilPembanding = model.opsiTampil.tampilPembanding;
    const totalKolom = 4 + (tampilKktp ? 1 : 0) + (tampilPembanding ? 2 : 0);

    ws.getColumn(1).width = 5;
    ws.getColumn(2).width = 28;
    ws.getColumn(3).width = 10;
    let cLebar = 4;
    if (tampilKktp) ws.getColumn(cLebar++).width = 10;
    if (tampilPembanding) {
      ws.getColumn(cLebar++).width = 12;
      ws.getColumn(cLebar++).width = 12;
    }
    ws.getColumn(cLebar).width = 24;

    let curRow = tulisKopWorksheet(workbook, ws, kop, totalKolom);

    if (model.opsiTampil.modeLihatSiswa) {
      ws.mergeCells(curRow, 1, curRow, totalKolom);
      const cMode = ws.getCell(curRow, 1);
      cMode.value = 'PRATINJAU TAMPILAN SISWA (HANYA-LIHAT)';
      cMode.font = { name: 'Times New Roman', size: 9.5, bold: true, color: { argb: 'FF0C4A6E' } };
      cMode.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFE0F2FE' } };
      cMode.alignment = { horizontal: 'center', vertical: 'middle' };
      ws.getRow(curRow).height = 17;
      curRow += 1;
    }

    // Identitas Siswa
    const metaBaris = [
      ['Nama Siswa', model.identitas.nama, 'Kegiatan', model.konteks.namaKegiatan],
      ['NISN / NIS', `${model.identitas.nisn} / ${model.identitas.nis}`, 'Semester / TA', `Semester ${model.konteks.semester}${model.konteks.tahunAjaran ? ` · ${model.konteks.tahunAjaran}` : ''}`],
      ['Kelas', model.identitas.kelasTeks, 'Status', model.identitas.statusPesertaTeks]
    ];
    for (const mb of metaBaris) {
      ws.getCell(curRow, 1).value = mb[0];
      ws.getCell(curRow, 1).font = { name: 'Times New Roman', size: 10.5, bold: true };
      ws.mergeCells(curRow, 2, curRow, 3);
      ws.getCell(curRow, 2).value = `: ${mb[1]}`;
      ws.getCell(curRow, 2).font = { name: 'Times New Roman', size: 10.5 };

      ws.getCell(curRow, 4).value = mb[2];
      ws.getCell(curRow, 4).font = { name: 'Times New Roman', size: 10.5, bold: true };
      if (totalKolom > 5) {
        ws.mergeCells(curRow, 5, curRow, totalKolom);
      }
      ws.getCell(curRow, Math.min(5, totalKolom)).value = `: ${mb[3]}`;
      ws.getCell(curRow, Math.min(5, totalKolom)).font = { name: 'Times New Roman', size: 10.5 };
      ws.getRow(curRow).height = 17;
      curRow += 1;
    }

    curRow += 1;

    // Header tabel mapel
    const headerRowIdx = curRow;
    const hdr = ['No', 'Mata Pelajaran', 'Nilai'];
    if (tampilKktp) hdr.push('KKTP');
    if (tampilPembanding) hdr.push('Rata Kelas', 'Rata Tingkat');
    hdr.push('Keterangan');

    for (let h = 0; h < hdr.length; h++) {
      const ch = ws.getCell(curRow, h + 1);
      ch.value = hdr[h];
      ch.font = { name: 'Times New Roman', size: 10.5, bold: true, color: { argb: 'FF0F172A' } };
      ch.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFF1F5F9' } };
      ch.alignment = { horizontal: h === 1 || h === hdr.length - 1 ? 'left' : 'center', vertical: 'middle' };
      ch.border = BORDER_HEADER;
    }
    ws.getRow(curRow).height = 20;
    curRow += 1;

    // Baris nilai mapel (angka murni)
    for (const m of model.barisMapel) {
      let col = 1;
      const cNo = ws.getCell(curRow, col++);
      cNo.value = Number(m.no);
      cNo.numFmt = '0';
      cNo.alignment = { horizontal: 'center', vertical: 'middle' };

      const cNama = ws.getCell(curRow, col++);
      cNama.value = m.namaTampil;
      cNama.alignment = { horizontal: 'left', vertical: 'middle' };

      const cNil = ws.getCell(curRow, col++);
      if (!m.kosong && m.nilaiAngka !== null) {
        cNil.value = Number(m.nilaiAngka);
        cNil.numFmt = '0';
        if (m.diBawahKktp) {
          cNil.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFE5E7EB' } };
          cNil.font = { name: 'Times New Roman', size: 11, bold: true, underline: true, color: { argb: 'FF0F172A' } };
        }
      } else {
        cNil.value = '-';
      }
      cNil.alignment = { horizontal: 'center', vertical: 'middle' };

      if (tampilKktp) {
        const cKktp = ws.getCell(curRow, col++);
        if (m.kktpAngka !== null) {
          cKktp.value = Number(m.kktpAngka);
          cKktp.numFmt = '0';
        } else {
          cKktp.value = '-';
        }
        cKktp.alignment = { horizontal: 'center', vertical: 'middle' };
      }

      if (tampilPembanding) {
        const cRk = ws.getCell(curRow, col++);
        if (m.rataKelasAngka !== null) {
          cRk.value = Number(m.rataKelasAngka);
          cRk.numFmt = '0.00';
        } else {
          cRk.value = '-';
        }
        cRk.alignment = { horizontal: 'center', vertical: 'middle' };

        const cRt = ws.getCell(curRow, col++);
        if (m.rataTingkatAngka !== null) {
          cRt.value = Number(m.rataTingkatAngka);
          cRt.numFmt = '0.00';
        } else {
          cRt.value = '-';
        }
        cRt.alignment = { horizontal: 'center', vertical: 'middle' };
      }

      const cKet = ws.getCell(curRow, col);
      cKet.value = m.keterangan;
      cKet.alignment = { horizontal: 'left', vertical: 'middle' };

      for (let k = 1; k <= totalKolom; k++) {
        const cell = ws.getCell(curRow, k);
        if (!cell.font || !cell.font.name) {
          cell.font = { name: 'Times New Roman', size: 11, color: { argb: 'FF0F172A' } };
        }
        cell.border = BORDER_TIPIS;
      }
      ws.getRow(curRow).height = 17.5;
      curRow += 1;
    }

    // Ringkasan hasil
    curRow += 1;
    const ringBaris = [
      ['Jumlah Nilai', model.ringkasan.jumlahNilai !== null ? model.ringkasan.jumlahNilai : '-', '0'],
      ['Rata-Rata Nilai', model.ringkasan.rataRata !== null ? model.ringkasan.rataRata : '-', '0.00'],
      ['Kelengkapan', `${model.ringkasan.kelengkapanTeks} (${model.ringkasan.jumlahTerisi}/${model.ringkasan.totalSlot})`, null]
    ];
    if (tampilKktp && model.ringkasan.jumlahDiBawahKktp !== null) {
      ringBaris.push(['Mapel di Bawah KKTP', model.ringkasan.jumlahDiBawahKktp, '0']);
    }
    if (model.opsiTampil.tampilPeringkat) {
      ringBaris.push(['Peringkat Kelas', model.ringkasan.peringkatKelasTeks, null]);
      ringBaris.push(['Peringkat Paralel', model.ringkasan.peringkatParalelTeks, null]);
    }

    for (const [labelR, valR, fmtR] of ringBaris) {
      ws.mergeCells(curRow, 1, curRow, 2);
      const cLbl = ws.getCell(curRow, 1);
      cLbl.value = labelR;
      cLbl.font = { name: 'Times New Roman', size: 10.5, bold: true };
      cLbl.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFF8FAFC' } };
      cLbl.border = BORDER_TIPIS;
      ws.getCell(curRow, 2).border = BORDER_TIPIS;

      ws.mergeCells(curRow, 3, curRow, totalKolom);
      const cVal = ws.getCell(curRow, 3);
      if (fmtR && typeof valR === 'number') {
        cVal.value = valR;
        cVal.numFmt = fmtR;
      } else {
        cVal.value = String(valR);
      }
      cVal.font = { name: 'Times New Roman', size: 10.5, bold: true };
      cVal.alignment = { horizontal: 'left', vertical: 'middle' };
      for (let k = 3; k <= totalKolom; k++) {
        ws.getCell(curRow, k).border = BORDER_TIPIS;
      }
      ws.getRow(curRow).height = 17.5;
      curRow += 1;
    }

    // Catatan status
    if (model.catatanStatus.length > 0) {
      curRow += 1;
      for (const cat of model.catatanStatus) {
        ws.mergeCells(curRow, 1, curRow, totalKolom);
        const cCat = ws.getCell(curRow, 1);
        cCat.value = cat;
        cCat.font = { name: 'Times New Roman', size: 9.5, italic: true, color: { argb: 'FF334155' } };
        ws.getRow(curRow).height = 15;
        curRow += 1;
      }
    }

    // Blok tanda tangan
    if (!model.opsiTampil.modeLihatSiswa) {
      curRow += 1;
      const rTtd = curRow;
      const colKanan = Math.max(4, totalKolom - 1);

      ws.getCell(rTtd, 2).value = 'Mengetahui,';
      ws.getCell(rTtd + 1, 2).value = 'Kepala Sekolah,';
      ws.getCell(rTtd + 5, 2).value = kop.namaKepsek;
      ws.getCell(rTtd + 6, 2).value = kop.nipKepsek;

      ws.getCell(rTtd, colKanan).value = kop.tempatTanggal;
      ws.getCell(rTtd + 1, colKanan).value = `${kop.kelasWaliLabel},`;
      ws.getCell(rTtd + 5, colKanan).value = kop.namaWali;
      ws.getCell(rTtd + 6, colKanan).value = kop.nipWali;

      for (let r = rTtd; r <= rTtd + 6; r++) {
        for (const cp of [2, colKanan]) {
          const cell = ws.getCell(r, cp);
          if (cell.value) {
            cell.font = { name: 'Times New Roman', size: 10.5, bold: r === rTtd + 5, color: { argb: 'FF0F172A' } };
          }
        }
      }
      curRow = rTtd + 6;
    }

    aturHalamanCetakWorksheet(ws, spec, headerRowIdx, headerRowIdx, totalKolom, curRow, kop, opsi);
    ws.pageSetup.fitToHeight = 1;

    if (i % 5 === 0 || i === daftar.length - 1) {
      if (typeof onProgress === 'function') {
        const persen = 15 + Math.round(((i + 1) / daftar.length) * 78);
        onProgress(persen, `Menyusun sheet ${namaSheet} (${i + 1}/${daftar.length})...`);
      }
      await jedaFrame();
    }
  }

  if (typeof onProgress === 'function') {
    onProgress(95, 'Menyimpan berkas Excel laporan siswa...');
  }

  const buffer = await workbook.xlsx.writeBuffer();
  const blob = new Blob([buffer], {
    type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'
  });

  const namaFile = buatNamaFileLaporanSiswa({
    kegiatan: paketSiswa.kegiatan,
    labelCakupan: paketSiswa.label_cakupan,
    tahunAjaranNama: paketSiswa.tahun_ajaran_nama,
    ekstensi: 'xlsx'
  });

  return {
    blob,
    namaFile,
    jumlahSheet: workbook.worksheets.length
  };
}

/**
 * Menghasilkan satu berkas Excel arsip terpadu (.xlsx) untuk satu kegiatan:
 * Lembar Kelas seluruh kelas + Lembar Paralel semua tingkat + Rekapitulasi + Grafik Gambar per tingkat.
 * @param {Object} dataArsipExcel
 * @param {Array<Object>} paketGambar
 * @param {Object=} opsiArg
 * @param {Function=} onProgress
 */
export async function hasilkanExcelArsipTerpadu(dataArsipExcel, paketGambar = [], opsiArg = {}, onProgress) {
  if (!window.ExcelJS || !window.ExcelJS.Workbook) {
    throw new Error('Pustaka ExcelJS belum termuat. Periksa koneksi internet lalu muat ulang halaman.');
  }

  const keg = (dataArsipExcel && dataArsipExcel.kegiatan) || {};
  const kopRaw = (dataArsipExcel && dataArsipExcel.pengaturan_kop) || {};
  const opsi = {
    kertas: opsiArg.kertas || kopRaw.laporan_kertas_default || 'F4',
    tampilLogo: opsiArg.tampilLogo !== undefined ? Boolean(opsiArg.tampilLogo) : Boolean(kopRaw.laporan_tampil_logo_default),
    tampilAlamat: opsiArg.tampilAlamat !== undefined ? Boolean(opsiArg.tampilAlamat) : Boolean(kopRaw.laporan_tampil_alamat_default),
    nomorHalaman: opsiArg.nomorHalaman !== undefined ? Boolean(opsiArg.nomorHalaman) : kopRaw.laporan_nomor_halaman_default !== false,
    tandaVarian: opsiArg.tandaVarian !== undefined ? Boolean(opsiArg.tandaVarian) : kopRaw.laporan_tanda_varian_default !== false,
    tandaBelumFinal: false,
    sertakanRombel: opsiArg.sertakanRombel !== undefined ? Boolean(opsiArg.sertakanRombel) : true
  };

  const workbook = new window.ExcelJS.Workbook();
  workbook.creator = 'E-Nilai (Arsip Kegiatan)';
  workbook.created = new Date();

  const namaSheetTerpakai = new Set();
  const specPortrait = ambilSpesifikasiKertas(opsi.kertas, 'portrait');
  const specLandscape = ambilSpesifikasiKertas(opsi.kertas, 'landscape');

  const daftarLembar = Array.isArray(dataArsipExcel.daftar_lembar) ? dataArsipExcel.daftar_lembar : [];
  const daftarParalel = Array.isArray(dataArsipExcel.daftar_paralel) ? dataArsipExcel.daftar_paralel : [];
  const grafikPerTingkat = (dataArsipExcel && dataArsipExcel.grafik_per_tingkat) || {};
  const tingkatGrafik = Object.keys(grafikPerTingkat);

  const totalLangkah = Math.max(1, daftarLembar.length + daftarParalel.length + 1 + tingkatGrafik.length);
  let selesaiLangkah = 0;

  const laporProgres = (label) => {
    if (typeof onProgress === 'function') {
      const p = 10 + Math.round((selesaiLangkah / totalLangkah) * 80);
      onProgress(p, label);
    }
  };

  // 1. Lembar Nilai per Kelas
  const kopKelas = bangunKopLaporan({ ...dataArsipExcel, jenis_laporan: 'kelas' }, opsi);
  for (const lembar of daftarLembar) {
    const model = susunModelLembarNilai('kelas', lembar, { ...dataArsipExcel, jenis_laporan: 'kelas' }, opsi);
    const namaSheet = buatNamaSheetUnik(model.namaSheetExcel || `Kelas ${lembar.kelas?.nama_kelas || ''}`, namaSheetTerpakai);
    tulisWorksheetLembarNilai(workbook, namaSheet, model, kopKelas, specPortrait, { ...opsi, orientasi: 'portrait' });
    selesaiLangkah += 1;
    laporProgres(`Menyusun lembar ${namaSheet}...`);
    await jedaFrame();
  }

  // 2. Lembar Paralel per Tingkat
  const kopParalel = bangunKopLaporan({ ...dataArsipExcel, jenis_laporan: 'paralel' }, opsi);
  for (const paralel of daftarParalel) {
    const model = susunModelLembarNilai('paralel', paralel, { ...dataArsipExcel, jenis_laporan: 'paralel' }, opsi);
    const namaSheet = buatNamaSheetUnik(model.namaSheetExcel || `Paralel ${paralel.tingkat || ''}`, namaSheetTerpakai);
    tulisWorksheetLembarNilai(workbook, namaSheet, model, kopParalel, specPortrait, { ...opsi, orientasi: 'portrait' });
    selesaiLangkah += 1;
    laporProgres(`Menyusun lembar ${namaSheet}...`);
    await jedaFrame();
  }

  // 3. Rekapitulasi Sekolah
  if (Array.isArray(dataArsipExcel.daftar_rekap) && dataArsipExcel.daftar_rekap.length > 0) {
    const kopRekap = bangunKopLaporan({ ...dataArsipExcel, jenis_laporan: 'rekap' }, opsi);
    namaSheetTerpakai.add('Rekapitulasi');
    await tulisWorksheetRekap(
      workbook,
      { ...dataArsipExcel, jenis_laporan: 'rekap' },
      kopRekap,
      specLandscape,
      { ...opsi, orientasi: 'landscape' }
    );
    selesaiLangkah += 1;
    laporProgres('Menyusun lembar Rekapitulasi...');
    await jedaFrame();
  }

  // 4. Grafik Gambar per Tingkat
  if (tingkatGrafik.length > 0) {
    const kopGrafik = bangunKopLaporan({ ...dataArsipExcel, jenis_laporan: 'grafik' }, opsi);
    const dataGrafik = {
      kegiatan: keg,
      tahun_ajaran_nama: dataArsipExcel.tahun_ajaran_nama || '',
      pengaturan_kop: kopRaw,
      grafik_per_tingkat: grafikPerTingkat
    };
    for (const tg of tingkatGrafik) {
      const blok = grafikPerTingkat[tg];
      if (!blok) continue;
      const namaSheet = buatNamaSheetUnik(`Grafik Tingkat ${tg}`, namaSheetTerpakai);
      const ws = workbook.addWorksheet(namaSheet);
      tulisWorksheetGrafikTingkat(
        workbook,
        ws,
        tg,
        blok,
        dataGrafik,
        paketGambar,
        kopGrafik,
        specLandscape,
        { ...opsi, orientasi: 'landscape' }
      );
      selesaiLangkah += 1;
      laporProgres(`Menyusun lembar ${namaSheet}...`);
      await jedaFrame();
    }
  }

  if (typeof onProgress === 'function') {
    onProgress(95, 'Menyimpan berkas Excel arsip...');
  }

  const buffer = await workbook.xlsx.writeBuffer();
  const blob = new Blob([buffer], {
    type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'
  });

  const taKode = String(dataArsipExcel.tahun_ajaran_nama || '').trim().replace(/\//g, '-');
  const jenisKode = String(keg.jenis || keg.nama || 'ARSIP').trim().toUpperCase().replace(/[^A-Z0-9_-]/g, '_');
  const semKode = String(keg.semester || '1').trim();
  const namaFile = `${jenisKode}_SEMESTER ${semKode}_TAHUN AJARAN ${taKode || 'ARSIP'}.xlsx`;

  return {
    blob,
    namaFile,
    jumlahSheet: workbook.worksheets.length
  };
}

/**
 * Menghasilkan berkas Excel cadangan database mentah (1 sheet per tab Spreadsheet).
 * @param {Object} eksporData Payload dari aksi eksporDatabaseMentah
 * @param {Function=} onProgress
 */
export async function hasilkanExcelDatabaseMentah(eksporData, onProgress) {
  if (!window.ExcelJS || !window.ExcelJS.Workbook) {
    throw new Error('Pustaka ExcelJS belum termuat. Periksa koneksi internet lalu muat ulang halaman.');
  }

  const tabs = (eksporData && eksporData.tabs) || {};
  const daftarNamaTab = Object.keys(tabs);
  if (daftarNamaTab.length === 0) {
    throw new Error('Tidak ada tab database untuk diekspor.');
  }

  const workbook = new window.ExcelJS.Workbook();
  workbook.creator = 'E-Nilai (Ekspor Database)';
  workbook.created = new Date();
  const namaSheetTerpakai = new Set();

  for (let i = 0; i < daftarNamaTab.length; i++) {
    const namaTab = daftarNamaTab[i];
    const isiTab = tabs[namaTab] || {};
    const kolom = Array.isArray(isiTab.kolom) ? isiTab.kolom : [];
    const baris = Array.isArray(isiTab.baris) ? isiTab.baris : [];

    const namaSheet = buatNamaSheetUnik(namaTab, namaSheetTerpakai);
    const ws = workbook.addWorksheet(namaSheet);

    if (kolom.length > 0) {
      for (let c = 0; c < kolom.length; c++) {
        const ch = ws.getCell(1, c + 1);
        ch.value = kolom[c];
        ch.font = { name: 'Calibri', size: 11, bold: true, color: { argb: 'FF0F172A' } };
        ch.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFE8F1FA' } };
        ch.border = BORDER_TIPIS;
        ws.getColumn(c + 1).width = Math.max(14, Math.min(34, kolom[c].length + 6));
      }
      ws.views = [{ state: 'frozen', ySplit: 1 }];
    }

    for (let r = 0; r < baris.length; r++) {
      const rowObj = baris[r] || {};
      for (let c = 0; c < kolom.length; c++) {
        const val = rowObj[kolom[c]];
        const cell = ws.getCell(r + 2, c + 1);
        cell.value = val !== undefined && val !== null ? val : '';
        cell.font = { name: 'Calibri', size: 10.5, color: { argb: 'FF0F172A' } };
      }
    }

    if (typeof onProgress === 'function') {
      const persen = Math.round(((i + 1) / daftarNamaTab.length) * 90);
      onProgress(persen, `Menyusun tab ${namaTab} (${i + 1}/${daftarNamaTab.length})...`);
    }
    if (i % 4 === 0) await jedaFrame();
  }

  if (typeof onProgress === 'function') {
    onProgress(95, 'Menyimpan berkas Excel database...');
  }

  const buffer = await workbook.xlsx.writeBuffer();
  const blob = new Blob([buffer], {
    type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'
  });

  return {
    blob,
    namaFile: eksporData.nama_file || 'CADANGAN_DATABASE_ENILAI.xlsx',
    jumlahSheet: workbook.worksheets.length
  };
}

