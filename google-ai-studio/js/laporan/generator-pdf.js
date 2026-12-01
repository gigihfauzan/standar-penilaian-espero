/**
 * js/laporan/generator-pdf.js
 * Menghasilkan berkas PDF siap cetak untuk Lembar Kelas, Lembar Paralel, dan Rekapitulasi
 * menggunakan jsPDF + jsPDF-AutoTable dan font serif metrik Times New Roman (Liberation Serif).
 */

import {
  MARGIN_LAPORAN_MM,
  ambilSpesifikasiKertas,
  bangunKopLaporan,
  bangunKopLaporanSiswa,
  buatNamaFileGrafik,
  buatNamaFileLaporan,
  buatNamaFileLaporanSiswa,
  formatDuaDesimalLaporan,
  formatPersenLaporan,
  labelHeaderSlot,
  susunModelBlokRekap,
  susunModelLaporanSiswa,
  susunModelLembarNilai
} from './model-tata-letak.js';

const CACHE_FONT_BASE64 = {
  dimuat: false,
  berhasil: false,
  regular: '',
  bold: '',
  italic: '',
  bolditalic: ''
};

/**
 * Mengonversi ArrayBuffer berkas font menjadi string Base64 secara aman tanpa melebihi batas call stack.
 * @param {ArrayBuffer} buffer
 * @return {string}
 */
function arrayBufferKeBase64(buffer) {
  const bytes = new Uint8Array(buffer);
  const chunkSize = 0x8000;
  const bagian = [];
  for (let i = 0; i < bytes.length; i += chunkSize) {
    bagian.push(String.fromCharCode.apply(null, bytes.subarray(i, i + chunkSize)));
  }
  return btoa(bagian.join(''));
}

/**
 * Memuat font lokal Liberation Serif (setara metrik Times New Roman) sekali dan menyimpannya di cache.
 * Jika fetch gagal (mis. mode offline tertentu), fallback otomatis ke font bawaan 'times'.
 * @return {Promise<string>} Nama keluarga font yang siap dipakai di jsPDF
 */
async function muatFontSerifUntukPdf() {
  if (CACHE_FONT_BASE64.dimuat) {
    return CACHE_FONT_BASE64.berhasil ? 'LiberationSerif' : 'times';
  }
  CACHE_FONT_BASE64.dimuat = true;

  try {
    const berkas = [
      ['regular', 'fonts/LiberationSerif-Regular.ttf'],
      ['bold', 'fonts/LiberationSerif-Bold.ttf'],
      ['italic', 'fonts/LiberationSerif-Italic.ttf'],
      ['bolditalic', 'fonts/LiberationSerif-BoldItalic.ttf']
    ];
    const hasil = await Promise.all(
      berkas.map(async ([kunci, url]) => {
        const res = await fetch(url);
        if (!res.ok) throw new Error(`HTTP ${res.status} saat memuat ${url}`);
        const buf = await res.arrayBuffer();
        return [kunci, arrayBufferKeBase64(buf)];
      })
    );
    for (const [kunci, b64] of hasil) {
      CACHE_FONT_BASE64[kunci] = b64;
    }
    CACHE_FONT_BASE64.berhasil = true;
    return 'LiberationSerif';
  } catch {
    CACHE_FONT_BASE64.berhasil = false;
    return 'times';
  }
}

/**
 * Mendaftarkan font Liberation Serif ke instance jsPDF aktif.
 * @param {Object} doc
 * @param {string} keluargaFont
 */
function daftarkanFontKeDokumen(doc, keluargaFont) {
  if (keluargaFont !== 'LiberationSerif' || !CACHE_FONT_BASE64.berhasil) {
    doc.setFont('times', 'normal');
    return 'times';
  }
  doc.addFileToVFS('LiberationSerif-Regular.ttf', CACHE_FONT_BASE64.regular);
  doc.addFont('LiberationSerif-Regular.ttf', 'LiberationSerif', 'normal');
  doc.addFileToVFS('LiberationSerif-Bold.ttf', CACHE_FONT_BASE64.bold);
  doc.addFont('LiberationSerif-Bold.ttf', 'LiberationSerif', 'bold');
  doc.addFileToVFS('LiberationSerif-Italic.ttf', CACHE_FONT_BASE64.italic);
  doc.addFont('LiberationSerif-Italic.ttf', 'LiberationSerif', 'italic');
  doc.addFileToVFS('LiberationSerif-BoldItalic.ttf', CACHE_FONT_BASE64.bolditalic);
  doc.addFont('LiberationSerif-BoldItalic.ttf', 'LiberationSerif', 'bolditalic');
  doc.setFont('LiberationSerif', 'normal');
  return 'LiberationSerif';
}

/**
 * Menjaga antarmuka tetap responsif pada ekspor berhalaman banyak (21 kelas / seluruh sekolah).
 */
function jedaFrame() {
  return new Promise((resolve) => setTimeout(resolve, 0));
}

/**
 * Menggambar kop dokumen resmi 3 baris tengah + logo/alamat opsional.
 * Mengembalikan posisi Y berikutnya setelah garis pemisah kop.
 */
function gambarKopDokumen(doc, fontName, kop, spec) {
  const xKiri = MARGIN_LAPORAN_MM.kiri;
  const xTengah = spec.lebarHalamanMm / 2;
  const xKanan = spec.lebarHalamanMm - MARGIN_LAPORAN_MM.kanan;
  let y = MARGIN_LAPORAN_MM.atas;

  if (kop.tampilLogo && kop.logoDataUri) {
    try {
      const formatImg = kop.logoDataUri.startsWith('data:image/png') ? 'PNG' : 'JPEG';
      doc.addImage(kop.logoDataUri, formatImg, xKiri, y - 2, 13, 13);
    } catch {
      // Abaikan jika gambar tidak didukung decoder jsPDF
    }
  }

  doc.setTextColor(15, 23, 42);
  doc.setFont(fontName, 'bold');
  doc.setFontSize(12);
  doc.text(kop.baris1, xTengah, y + 2, { align: 'center', maxWidth: spec.lebarKontenMm - (kop.tampilLogo ? 28 : 0) });
  y += 5.2;
  doc.text(kop.baris2, xTengah, y + 2, { align: 'center' });
  y += 5.2;
  if (kop.baris3) {
    doc.text(kop.baris3, xTengah, y + 2, { align: 'center' });
    y += 4.6;
  }

  if (kop.tampilAlamat && kop.alamatSekolah) {
    doc.setFont(fontName, 'italic');
    doc.setFontSize(8.5);
    const infoAlamat = kop.kontakSekolah ? `${kop.alamatSekolah} · ${kop.kontakSekolah}` : kop.alamatSekolah;
    doc.text(infoAlamat, xTengah, y + 1.8, { align: 'center', maxWidth: spec.lebarKontenMm - 20 });
    y += 4.2;
  }

  y += 1.5;
  doc.setDrawColor(30, 41, 59);
  doc.setLineWidth(0.5);
  doc.line(xKiri, y, xKanan, y);
  doc.setLineWidth(0.2);
  doc.line(xKiri, y + 0.9, xKanan, y + 0.9);

  return y + 4.5;
}

/**
 * Menggambar stempel kecil "BELUM FINAL" di sudut kanan atas setiap halaman bila aktif.
 */
function gambarStempelBelumFinal(doc, fontName, spec) {
  const lebarKotak = 27;
  const tinggiKotak = 5.4;
  const x = spec.lebarHalamanMm - MARGIN_LAPORAN_MM.kanan - lebarKotak;
  const y = 6.2;

  doc.saveGraphicsState();
  doc.setDrawColor(180, 83, 9);
  doc.setFillColor(254, 243, 199);
  doc.setLineWidth(0.3);
  doc.rect(x, y, lebarKotak, tinggiKotak, 'FD');
  doc.setFont(fontName, 'bold');
  doc.setFontSize(7);
  doc.setTextColor(146, 64, 14);
  doc.text('BELUM FINAL', x + lebarKotak / 2, y + 3.8, { align: 'center' });
  doc.restoreGraphicsState();
}

/**
 * Menambahkan footer nomor halaman di bagian bawah seluruh halaman.
 */
function terapkanHeaderFooterSemuaHalaman(doc, fontName, kop, opsi, spec) {
  const totalHalaman = doc.getNumberOfPages();
  for (let p = 1; p <= totalHalaman; p++) {
    doc.setPage(p);
    if (kop.stempelBelumFinal) {
      gambarStempelBelumFinal(doc, fontName, spec);
    }
    if (opsi.nomorHalaman !== false) {
      doc.setFont(fontName, 'italic');
      doc.setFontSize(8);
      doc.setTextColor(100, 116, 139);
      doc.text(
        `Halaman ${p} dari ${totalHalaman}`,
        spec.lebarHalamanMm - MARGIN_LAPORAN_MM.kanan,
        spec.tinggiHalamanMm - 6.5,
        { align: 'right' }
      );
      doc.setFont(fontName, 'normal');
      doc.text(
        kop.baris2,
        MARGIN_LAPORAN_MM.kiri,
        spec.tinggiHalamanMm - 6.5,
        { align: 'left' }
      );
    }
  }
}

/**
 * Menghitung pembagian lebar kolom yang proporsional untuk Lembar Kelas & Paralel.
 */
function hitungLebarKolomLembar(mode, slots, spec) {
  const totalLebar = spec.lebarKontenMm;
  const lebarNo = 7.5;
  const lebarKelas = mode === 'paralel' ? 13 : 0;
  const lebarJml = 11.5;
  const lebarRata = 12.5;
  const lebarPktKls = mode === 'kelas' ? 11 : 0;
  const lebarPktPar = 11.5;

  const lebarNamaMinimal = spec.orientasi === 'landscape' ? 56 : 42;
  const sisaUntukMapel = totalLebar - (lebarNo + lebarKelas + lebarJml + lebarRata + lebarPktKls + lebarPktPar + lebarNamaMinimal);

  const bobotSlot = slots.map((sl) => (sl.multi_varian ? 1.24 : 1));
  const totalBobot = bobotSlot.reduce((acc, b) => acc + b, 0) || 1;
  const lebarSlots = bobotSlot.map((b) => Math.max(6.8, Number(((sisaUntukMapel * b) / totalBobot).toFixed(2))));
  const totalLebarSlots = lebarSlots.reduce((acc, w) => acc + w, 0);

  const lebarNama = Math.max(
    36,
    Number((totalLebar - (lebarNo + lebarKelas + totalLebarSlots + lebarJml + lebarRata + lebarPktKls + lebarPktPar)).toFixed(2))
  );

  const columnStyles = {};
  let colIdx = 0;
  columnStyles[colIdx++] = { cellWidth: lebarNo, halign: 'center' };
  columnStyles[colIdx++] = { cellWidth: lebarNama, halign: 'left' };
  if (mode === 'paralel') {
    columnStyles[colIdx++] = { cellWidth: lebarKelas, halign: 'center' };
  }
  for (const wSlot of lebarSlots) {
    columnStyles[colIdx++] = { cellWidth: wSlot, halign: 'center' };
  }
  columnStyles[colIdx++] = { cellWidth: lebarJml, halign: 'center' };
  columnStyles[colIdx++] = { cellWidth: lebarRata, halign: 'center' };
  if (mode === 'kelas') {
    columnStyles[colIdx++] = { cellWidth: lebarPktKls, halign: 'center' };
  }
  columnStyles[colIdx++] = { cellWidth: lebarPktPar, halign: 'center' };

  return columnStyles;
}

/**
 * Menggambar catatan kaki dan blok tanda tangan sambil memastikan tanda tangan tidak terpotong halaman.
 */
function gambarCatatanDanTandaTangan(doc, fontName, yAwal, model, kop, spec, duaKolomTtd) {
  let y = yAwal + 3.5;
  const batasBawah = spec.tinggiHalamanMm - MARGIN_LAPORAN_MM.bawah - 4;

  // Catatan kaki
  if (model && model.catatanKaki && model.catatanKaki.length > 0) {
    doc.setFont(fontName, 'italic');
    doc.setFontSize(8);
    doc.setTextColor(51, 65, 85);
    for (const barisKet of model.catatanKaki) {
      const barisSplit = doc.splitTextToSize(barisKet, spec.lebarKontenMm);
      const tinggiButuh = barisSplit.length * 3.6;
      if (y + tinggiButuh > batasBawah) {
        doc.addPage();
        y = MARGIN_LAPORAN_MM.atas;
      }
      doc.text(barisSplit, MARGIN_LAPORAN_MM.kiri, y);
      y += tinggiButuh + 0.8;
    }
    y += 2;
  }

  // Blok tanda tangan (~28 mm) — pindahkan ke halaman baru jika ruang tidak cukup
  const tinggiTtd = 29;
  if (y + tinggiTtd > batasBawah) {
    doc.addPage();
    y = MARGIN_LAPORAN_MM.atas + 2;
  }

  const xKiri = MARGIN_LAPORAN_MM.kiri + 8;
  const xKanan = spec.lebarHalamanMm - MARGIN_LAPORAN_MM.kanan - 62;

  doc.setTextColor(15, 23, 42);
  doc.setFont(fontName, 'normal');
  doc.setFontSize(10);

  if (duaKolomTtd && model && model.waliKelas) {
    // Kiri: Mengetahui, Kepala Sekolah
    doc.text('Mengetahui,', xKiri, y + 4);
    doc.text('Kepala Sekolah,', xKiri, y + 8.5);
    doc.setFont(fontName, 'bold');
    doc.text(kop.namaKepsek, xKiri, y + 23.5);
    doc.setFont(fontName, 'normal');
    doc.text(kop.nipKepsek, xKiri, y + 27.5);

    // Kanan: [tempat], [tanggal] / Wali Kelas
    doc.text(kop.tempatTanggal, xKanan, y + 4);
    doc.text(`Wali ${model.labelSubHeader.replace(/^KELAS\s*:\s*/i, 'Kelas ')},`, xKanan, y + 8.5);
    doc.setFont(fontName, 'bold');
    doc.text(model.waliKelas.nama, xKanan, y + 23.5);
    doc.setFont(fontName, 'normal');
    doc.text(model.waliKelas.nip, xKanan, y + 27.5);
  } else {
    // Paralel & Rekap: Kepala Sekolah rata kanan
    doc.text(kop.tempatTanggal, xKanan, y + 4);
    doc.text('Kepala Sekolah,', xKanan, y + 8.5);
    doc.setFont(fontName, 'bold');
    doc.text(kop.namaKepsek, xKanan, y + 23.5);
    doc.setFont(fontName, 'normal');
    doc.text(kop.nipKepsek, xKanan, y + 27.5);
  }
}

/**
 * Merender satu Lembar Kelas atau Lembar Paralel ke dalam dokumen jsPDF aktif.
 */
function renderSatuLembarNilaiPdf(doc, fontName, model, kop, spec, halamanPertamaDokumen) {
  if (!halamanPertamaDokumen) {
    doc.addPage();
  }
  const nomorHalamanMulai = doc.getNumberOfPages();
  let y = gambarKopDokumen(doc, fontName, kop, spec);

  // Baris identitas kelas / tingkat
  doc.setFont(fontName, 'bold');
  doc.setFontSize(11);
  doc.setTextColor(15, 23, 42);
  doc.text(model.labelSubHeader, MARGIN_LAPORAN_MM.kiri, y);
  y += 2.5;

  const isKelas = model.mode === 'kelas';
  const slots = model.slots || [];

  const headRow1 = [
    { content: 'NO', rowSpan: 2, styles: { valign: 'middle', halign: 'center' } },
    { content: 'NAMA SISWA', rowSpan: 2, styles: { valign: 'middle', halign: 'center' } }
  ];
  if (!isKelas) {
    headRow1.push({ content: 'KELAS', rowSpan: 2, styles: { valign: 'middle', halign: 'center' } });
  }
  headRow1.push({ content: 'NILAI', colSpan: Math.max(1, slots.length), styles: { halign: 'center', valign: 'middle' } });
  headRow1.push({ content: 'JML', rowSpan: 2, styles: { valign: 'middle', halign: 'center' } });
  headRow1.push({ content: 'RATA-\nRATA', rowSpan: 2, styles: { valign: 'middle', halign: 'center' } });
  if (isKelas) {
    headRow1.push({ content: 'PERINGKAT\nKELAS', rowSpan: 2, styles: { valign: 'middle', halign: 'center' } });
  }
  headRow1.push({ content: 'PERINGKAT\nPARALEL', rowSpan: 2, styles: { valign: 'middle', halign: 'center' } });

  const headRow2 = slots.map((sl) => ({
    content: '',
    slotLabel: labelHeaderSlot(sl),
    styles: { minCellHeight: 28, valign: 'bottom', halign: 'center' }
  }));

  const bodyRows = model.barisSiswa.map((sw) => {
    const row = [
      { content: String(sw.no), styles: { halign: 'center' } },
      { content: sw.namaTampil, styles: { halign: 'left' } }
    ];
    if (!isKelas) {
      row.push({ content: sw.kelasTeks, styles: { halign: 'center' } });
    }
    for (const sel of sw.selSlot) {
      if (sel.kosong) {
        row.push({ content: '' });
      } else {
        row.push({
          content: sel.tagVarian ? `${sel.nilai} ${sel.tagVarian}` : String(sel.nilai),
          diBawahKktp: sel.diBawahKktp,
          tagVarian: sel.tagVarian,
          nilaiAngka: String(sel.nilai),
          styles: sel.diBawahKktp
            ? { fillColor: [229, 231, 235], fontStyle: 'bold', textColor: [15, 23, 42] }
            : {}
        });
      }
    }
    row.push({ content: sw.jumlahTeks, styles: { halign: 'center' } });
    row.push({ content: sw.rataRataTeks, styles: { halign: 'center' } });
    if (isKelas) {
      row.push({ content: sw.peringkatKelasTeks, styles: { halign: 'center', fontStyle: 'bold' } });
    }
    row.push({ content: sw.peringkatParalelTeks, styles: { halign: 'center', fontStyle: 'bold' } });
    return row;
  });

  // Baris statistik bawah di dalam body agar ikut menyatu rapat seperti Excel lama
  for (const bb of model.barisBawah) {
    const rowStat = [
      {
        content: bb.label,
        colSpan: isKelas ? 2 : 3,
        styles: { halign: 'left', fontStyle: 'bold', fillColor: [241, 245, 249] }
      }
    ];
    for (const teks of bb.teksSlot) {
      rowStat.push({
        content: teks,
        styles: { halign: 'center', fontStyle: 'bold', fillColor: [241, 245, 249] }
      });
    }
    rowStat.push({
      content: bb.jumlahTeks,
      styles: { halign: 'center', fontStyle: 'bold', fillColor: [241, 245, 249] }
    });
    rowStat.push({
      content: bb.rataTeks,
      styles: { halign: 'center', fontStyle: 'bold', fillColor: [241, 245, 249] }
    });
    if (isKelas) {
      rowStat.push({ content: bb.peringkatKelasTeks, styles: { fillColor: [241, 245, 249] } });
    }
    rowStat.push({ content: bb.peringkatParalelTeks, styles: { fillColor: [241, 245, 249] } });
    bodyRows.push(rowStat);
  }

  const columnStyles = hitungLebarKolomLembar(model.mode, slots, spec);

  doc.autoTable({
    startY: y,
    head: [headRow1, headRow2],
    body: bodyRows,
    theme: 'grid',
    showHead: 'everyPage',
    rowPageBreak: 'avoid',
    margin: {
      top: MARGIN_LAPORAN_MM.atas + 6,
      right: MARGIN_LAPORAN_MM.kanan,
      bottom: MARGIN_LAPORAN_MM.bawah + 6,
      left: MARGIN_LAPORAN_MM.kiri
    },
    tableWidth: spec.lebarKontenMm,
    styles: {
      font: fontName,
      fontSize: 8.5,
      textColor: [15, 23, 42],
      lineColor: [30, 41, 59],
      lineWidth: 0.2,
      cellPadding: { top: 1.1, right: 0.9, bottom: 1.1, left: 0.9 },
      overflow: 'linebreak'
    },
    headStyles: {
      font: fontName,
      fontSize: 8,
      fontStyle: 'bold',
      fillColor: [241, 245, 249],
      textColor: [15, 23, 42],
      lineColor: [30, 41, 59],
      lineWidth: 0.25
    },
    columnStyles,
    willDrawPage(hookData) {
      if (doc.getNumberOfPages() > nomorHalamanMulai || hookData.pageNumber > 1) {
        if (hookData.cursor && hookData.pageNumber > 1) {
          doc.setFont(fontName, 'bold');
          doc.setFontSize(9.5);
          doc.setTextColor(15, 23, 42);
          doc.text(`${model.labelSubHeader} (Lanjutan)`, MARGIN_LAPORAN_MM.kiri, MARGIN_LAPORAN_MM.atas + 2);
        }
      }
    },
    didDrawCell(hookData) {
      // Putar nama mata pelajaran 90 derajat pada baris header kedua
      if (
        hookData.section === 'head' &&
        hookData.row.index === 1 &&
        hookData.cell.raw &&
        hookData.cell.raw.slotLabel
      ) {
        const label = String(hookData.cell.raw.slotLabel);
        const cx = hookData.cell.x + hookData.cell.width / 2;
        const bottomY = hookData.cell.y + hookData.cell.height - 2;
        const maxPanjang = hookData.cell.height - 3.8;

        doc.saveGraphicsState();
        doc.setFont(fontName, 'bold');
        doc.setTextColor(15, 23, 42);
        let ukuran = 8;
        doc.setFontSize(ukuran);
        if (doc.getTextWidth(label) > maxPanjang) {
          ukuran = 6.8;
          doc.setFontSize(ukuran);
        }
        const teksFinal = doc.getTextWidth(label) > maxPanjang
          ? `${label.slice(0, 18)}…`
          : label;
        doc.text(teksFinal, cx + 1.05, bottomY, { angle: 90 });
        doc.restoreGraphicsState();
      }

      // Garis bawah penanda nilai < KKTP agar tetap jelas saat dicetak hitam-putih
      if (
        hookData.section === 'body' &&
        hookData.cell.raw &&
        hookData.cell.raw.diBawahKktp
      ) {
        const x1 = hookData.cell.x + 1.2;
        const x2 = hookData.cell.x + hookData.cell.width - 1.2;
        const yGaris = hookData.cell.y + hookData.cell.height - 1.2;
        doc.saveGraphicsState();
        doc.setDrawColor(15, 23, 42);
        doc.setLineWidth(0.28);
        doc.line(x1, yGaris, x2, yGaris);
        doc.restoreGraphicsState();
      }
    }
  });

  const finalY = doc.lastAutoTable ? doc.lastAutoTable.finalY : y + 20;
  gambarCatatanDanTandaTangan(doc, fontName, finalY, model, kop, spec, isKelas);
}

/**
 * Merender seluruh blok tingkat pada laporan Rekapitulasi ke dokumen jsPDF aktif.
 */
async function renderRekapitulasiPdf(doc, fontName, dataLaporan, kop, spec, onProgress) {
  const daftarBlok = dataLaporan.daftar_rekap || [];
  let y = gambarKopDokumen(doc, fontName, kop, spec);

  for (let i = 0; i < daftarBlok.length; i++) {
    const modelBlok = susunModelBlokRekap(daftarBlok[i], dataLaporan);
    const batasBawah = spec.tinggiHalamanMm - MARGIN_LAPORAN_MM.bawah - 6;

    // Jika sisa halaman terlalu sempit untuk memulai blok tingkat baru, pindahkan ke halaman baru
    if (i > 0 && y + 58 > batasBawah) {
      doc.addPage();
      y = MARGIN_LAPORAN_MM.atas + 2;
    }

    doc.setFont(fontName, 'bold');
    doc.setFontSize(11);
    doc.setTextColor(15, 23, 42);
    doc.text(modelBlok.judulBlok, MARGIN_LAPORAN_MM.kiri, y);
    y += 2.5;

    const slots = modelBlok.slots || [];
    const lebarNo = 8;
    const lebarUraian = 46;
    const lebarPerMapel = Math.max(12, Number(((spec.lebarKontenMm - lebarNo - lebarUraian) / Math.max(1, slots.length)).toFixed(2)));
    const lebarSisaUraian = Math.max(lebarUraian, Number((spec.lebarKontenMm - lebarNo - lebarPerMapel * slots.length).toFixed(2)));

    const colStyles = {
      0: { cellWidth: lebarNo, halign: 'center' },
      1: { cellWidth: lebarSisaUraian, halign: 'left' }
    };
    for (let s = 0; s < slots.length; s++) {
      colStyles[s + 2] = { cellWidth: lebarPerMapel, halign: 'center' };
    }

    const headRekap = [[
      { content: 'NO', styles: { halign: 'center', valign: 'middle' } },
      { content: 'URAIAN', styles: { halign: 'center', valign: 'middle' } },
      ...slots.map((sl) => ({
        content: labelHeaderSlot(sl),
        styles: { halign: 'center', valign: 'middle', minCellHeight: 9 }
      }))
    ]];

    const bodyRekap = modelBlok.barisUtama.map((b, idx) => [
      { content: String(idx + 1), styles: { halign: 'center' } },
      { content: b.uraian, styles: { halign: 'left', fontStyle: b.id === 'rata_rata' ? 'bold' : 'normal' } },
      ...b.teksSel.map((t) => ({
        content: t,
        styles: { halign: 'center', fontStyle: b.id === 'rata_rata' || b.id === 'kktp' ? 'bold' : 'normal' }
      }))
    ]);

    doc.autoTable({
      startY: y,
      head: headRekap,
      body: bodyRekap,
      theme: 'grid',
      showHead: 'everyPage',
      rowPageBreak: 'avoid',
      margin: {
        top: MARGIN_LAPORAN_MM.atas + 4,
        right: MARGIN_LAPORAN_MM.kanan,
        bottom: MARGIN_LAPORAN_MM.bawah + 6,
        left: MARGIN_LAPORAN_MM.kiri
      },
      tableWidth: spec.lebarKontenMm,
      styles: {
        font: fontName,
        fontSize: 8.5,
        textColor: [15, 23, 42],
        lineColor: [30, 41, 59],
        lineWidth: 0.2,
        cellPadding: { top: 1.3, right: 1.2, bottom: 1.3, left: 1.2 }
      },
      headStyles: {
        font: fontName,
        fontSize: 8,
        fontStyle: 'bold',
        fillColor: [241, 245, 249],
        textColor: [15, 23, 42],
        lineColor: [30, 41, 59],
        lineWidth: 0.25
      },
      columnStyles: colStyles
    });

    y = (doc.lastAutoTable ? doc.lastAutoTable.finalY : y + 30) + 2.5;

    // Sub-tabel pemisahan statistik varian (mis. Seni Budaya & Prakarya)
    if (modelBlok.rekapVarian && modelBlok.rekapVarian.length > 0) {
      if (y + 26 > batasBawah) {
        doc.addPage();
        y = MARGIN_LAPORAN_MM.atas + 2;
      }
      doc.setFont(fontName, 'bolditalic');
      doc.setFontSize(8.5);
      doc.setTextColor(51, 65, 85);
      doc.text(`Rincian Varian Mata Pelajaran (${modelBlok.judulBlok}):`, MARGIN_LAPORAN_MM.kiri, y + 2);
      y += 3.5;

      const headVarian = [[
        'Varian Mapel',
        'Slot',
        'Peserta',
        'Terisi',
        ...(modelBlok.tampilKktp ? ['KKTP'] : []),
        'Tertinggi',
        'Terendah',
        'Rata-Rata',
        ...(modelBlok.tampilKktp ? ['≥ KKTP', '< KKTP', '% Tuntas'] : [])
      ]];

      const bodyVarian = modelBlok.rekapVarian.map((rv) => [
        { content: rv.namaVarian, styles: { halign: 'left', fontStyle: 'bold' } },
        { content: rv.namaSlot, styles: { halign: 'left' } },
        { content: String(rv.peserta), styles: { halign: 'center' } },
        { content: String(rv.terisi), styles: { halign: 'center' } },
        ...(modelBlok.tampilKktp ? [{ content: rv.kktp !== null ? String(rv.kktp) : '-', styles: { halign: 'center' } }] : []),
        { content: rv.tertinggi !== null ? String(rv.tertinggi) : '-', styles: { halign: 'center' } },
        { content: rv.terendah !== null ? String(rv.terendah) : '-', styles: { halign: 'center' } },
        { content: formatDuaDesimalLaporan(rv.rataRata), styles: { halign: 'center', fontStyle: 'bold' } },
        ...(modelBlok.tampilKktp
          ? [
              { content: String(rv.tuntas || 0), styles: { halign: 'center' } },
              { content: String(rv.belumTuntas || 0), styles: { halign: 'center' } },
              { content: formatPersenLaporan(rv.persenTuntas), styles: { halign: 'center' } }
            ]
          : [])
      ]);

      doc.autoTable({
        startY: y,
        head: headVarian,
        body: bodyVarian,
        theme: 'grid',
        rowPageBreak: 'avoid',
        margin: {
          top: MARGIN_LAPORAN_MM.atas + 4,
          right: MARGIN_LAPORAN_MM.kanan,
          bottom: MARGIN_LAPORAN_MM.bawah + 6,
          left: MARGIN_LAPORAN_MM.kiri
        },
        tableWidth: spec.lebarKontenMm,
        styles: {
          font: fontName,
          fontSize: 8,
          textColor: [15, 23, 42],
          lineColor: [30, 41, 59],
          lineWidth: 0.2,
          cellPadding: { top: 1, right: 1.2, bottom: 1, left: 1.2 }
        },
        headStyles: {
          font: fontName,
          fontSize: 7.5,
          fontStyle: 'bold',
          fillColor: [241, 245, 249],
          textColor: [15, 23, 42]
        }
      });

      y = (doc.lastAutoTable ? doc.lastAutoTable.finalY : y + 18) + 4;
    } else {
      y += 4;
    }

    if (typeof onProgress === 'function') {
      const persen = 25 + Math.round(((i + 1) / Math.max(1, daftarBlok.length)) * 65);
      onProgress(persen, `Menyusun blok rekap ${modelBlok.judulBlok}...`);
    }
    await jedaFrame();
  }

  gambarCatatanDanTandaTangan(doc, fontName, y, null, kop, spec, false);
}

/**
 * Menghasilkan file PDF resmi siap cetak dari data server Tahap 5A.
 * @param {Object} dataLaporan
 * @param {Object} opsi
 * @param {Function=} onProgress
 * @return {Promise<{blob: Blob, namaFile: string, jumlahHalaman: number}>}
 */
export async function hasilkanPdfLaporan(dataLaporan, opsi, onProgress) {
  if (!window.jspdf || !window.jspdf.jsPDF) {
    throw new Error('Pustaka PDF (jsPDF) belum termuat. Periksa koneksi internet lalu muat ulang halaman.');
  }

  if (typeof onProgress === 'function') {
    onProgress(10, 'Memuat font serif cetak...');
  }
  const fontDiminta = await muatFontSerifUntukPdf();

  const spec = ambilSpesifikasiKertas(opsi.kertas, opsi.orientasi);
  const { jsPDF } = window.jspdf;
  const doc = new jsPDF({
    orientation: spec.orientasi,
    unit: 'mm',
    format: [spec.lebarHalamanMm, spec.tinggiHalamanMm],
    compress: true
  });

  if (typeof doc.autoTable !== 'function') {
    throw new Error('Plugin jsPDF-AutoTable belum termuat.');
  }

  const fontName = daftarkanFontKeDokumen(doc, fontDiminta);
  const kop = bangunKopLaporan(dataLaporan, opsi);
  const jenisLaporan = dataLaporan.jenis_laporan;

  if (jenisLaporan === 'kelas') {
    const daftar = dataLaporan.daftar_lembar || [];
    for (let i = 0; i < daftar.length; i++) {
      const model = susunModelLembarNilai('kelas', daftar[i], dataLaporan, opsi);
      renderSatuLembarNilaiPdf(doc, fontName, model, kop, spec, i === 0);
      if (typeof onProgress === 'function') {
        const persen = 20 + Math.round(((i + 1) / Math.max(1, daftar.length)) * 70);
        onProgress(persen, `Menyusun PDF ${model.labelSubHeader} (${i + 1}/${daftar.length})...`);
      }
      await jedaFrame();
    }
  } else if (jenisLaporan === 'paralel') {
    const daftar = dataLaporan.daftar_paralel || [];
    for (let i = 0; i < daftar.length; i++) {
      const model = susunModelLembarNilai('paralel', daftar[i], dataLaporan, opsi);
      renderSatuLembarNilaiPdf(doc, fontName, model, kop, spec, i === 0);
      if (typeof onProgress === 'function') {
        const persen = 20 + Math.round(((i + 1) / Math.max(1, daftar.length)) * 70);
        onProgress(persen, `Menyusun PDF ${model.labelSubHeader} (${i + 1}/${daftar.length})...`);
      }
      await jedaFrame();
    }
  } else {
    await renderRekapitulasiPdf(doc, fontName, dataLaporan, kop, spec, onProgress);
  }

  if (typeof onProgress === 'function') {
    onProgress(95, 'Menambahkan nomor halaman & menyelesaikan PDF...');
  }
  terapkanHeaderFooterSemuaHalaman(doc, fontName, kop, opsi, spec);

  const namaFile = buatNamaFileLaporan({
    kegiatan: dataLaporan.kegiatan,
    jenisLaporan,
    labelCakupan: dataLaporan.label_cakupan,
    tahunAjaranNama: dataLaporan.tahun_ajaran_nama,
    ekstensi: 'pdf'
  });

  const blob = doc.output('blob');
  return {
    blob,
    namaFile,
    jumlahHalaman: doc.getNumberOfPages()
  };
}

/**
 * Menghasilkan PDF Landscape siap cetak berisi Grafik Rekapitulasi (PNG Chart.js).
 * @param {Object} dataGrafik
 * @param {Array<Object>} paketGambar
 * @param {Object} opsi
 * @param {Function=} onProgress
 */
export async function hasilkanPdfGrafik(dataGrafik, paketGambar, opsi, onProgress) {
  if (!window.jspdf || !window.jspdf.jsPDF) {
    throw new Error('Pustaka PDF (jsPDF) belum termuat. Periksa koneksi internet lalu muat ulang halaman.');
  }
  if (!Array.isArray(paketGambar) || paketGambar.length === 0) {
    throw new Error('Belum ada gambar grafik yang siap dimasukkan ke PDF.');
  }

  if (typeof onProgress === 'function') {
    onProgress(12, 'Memuat font serif cetak...');
  }
  const fontDiminta = await muatFontSerifUntukPdf();

  const spec = ambilSpesifikasiKertas(opsi.kertas || 'F4', 'landscape');
  const { jsPDF } = window.jspdf;
  const doc = new jsPDF({
    orientation: 'landscape',
    unit: 'mm',
    format: [spec.lebarHalamanMm, spec.tinggiHalamanMm],
    compress: true
  });

  const fontName = daftarkanFontKeDokumen(doc, fontDiminta);
  const kop = bangunKopLaporan(
    {
      jenis_laporan: 'grafik',
      kegiatan: dataGrafik.kegiatan,
      tahun_ajaran_nama: dataGrafik.tahun_ajaran_nama,
      pengaturan_kop: dataGrafik.pengaturan_kop
    },
    opsi
  );

  for (let i = 0; i < paketGambar.length; i++) {
    const item = paketGambar[i];
    if (i > 0) doc.addPage();

    let y = gambarKopDokumen(doc, fontName, kop, spec);

    doc.setFont(fontName, 'bold');
    doc.setFontSize(10.5);
    doc.setTextColor(15, 23, 42);
    const subLabel = `TINGKAT ${item.tingkat} · ${String(item.labelJenis || '').toUpperCase()}${dataGrafik.hanya_final ? ' · HANYA NILAI FINAL' : ''}`;
    doc.text(subLabel, MARGIN_LAPORAN_MM.kiri, y);
    y += 3.5;

    const ruangTinggiMaks = spec.tinggiHalamanMm - y - MARGIN_LAPORAN_MM.bawah - 8;
    const rasio = item.height / Math.max(1, item.width);
    let lebarImg = spec.lebarKontenMm;
    let tinggiImg = lebarImg * rasio;
    if (tinggiImg > ruangTinggiMaks) {
      tinggiImg = ruangTinggiMaks;
      lebarImg = tinggiImg / rasio;
    }
    const posX = MARGIN_LAPORAN_MM.kiri + Math.max(0, (spec.lebarKontenMm - lebarImg) / 2);

    doc.setDrawColor(203, 213, 225);
    doc.setLineWidth(0.25);
    doc.rect(posX, y, lebarImg, tinggiImg);
    doc.addImage(item.dataUrl, 'PNG', posX, y, lebarImg, tinggiImg);

    if (typeof onProgress === 'function') {
      const persen = 25 + Math.round(((i + 1) / paketGambar.length) * 65);
      onProgress(persen, `Menyusun halaman grafik (${i + 1}/${paketGambar.length})...`);
    }
    await jedaFrame();
  }

  terapkanHeaderFooterSemuaHalaman(doc, fontName, kop, opsi, spec);

  const namaFile = buatNamaFileGrafik({
    kegiatan: dataGrafik.kegiatan,
    tipe: 'gambar',
    labelCakupan: dataGrafik.label_cakupan,
    tahunAjaranNama: dataGrafik.tahun_ajaran_nama,
    ekstensi: 'pdf'
  });

  return {
    blob: doc.output('blob'),
    namaFile,
    jumlahHalaman: doc.getNumberOfPages()
  };
}

/**
 * Merender satu halaman Laporan Hasil per Siswa (dijamin pas 1 halaman portrait A4/F4).
 */
function renderSatuHalamanLaporanSiswaPdf(doc, fontName, laporanRaw, opsi, spec, renderGrafikSiswaFn, halamanPertama) {
  if (!halamanPertama) {
    doc.addPage();
  }

  const kop = bangunKopLaporanSiswa(laporanRaw, opsi);
  const model = susunModelLaporanSiswa(laporanRaw);

  // Gunakan margin sedikit lebih rapat agar seluruh elemen + grafik pembanding + ttd muat 1 halaman A4
  const marginKiri = MARGIN_LAPORAN_MM.kiri;
  const marginKanan = MARGIN_LAPORAN_MM.kanan;
  const lebarKonten = spec.lebarKontenMm;
  let y = gambarKopDokumen(doc, fontName, kop, spec);

  if (model.opsiTampil.modeLihatSiswa) {
    doc.saveGraphicsState();
    doc.setFillColor(224, 242, 254);
    doc.setDrawColor(14, 116, 144);
    doc.setLineWidth(0.25);
    doc.rect(marginKiri, y - 1, lebarKonten, 5.5, 'FD');
    doc.setFont(fontName, 'bold');
    doc.setFontSize(8);
    doc.setTextColor(12, 74, 110);
    doc.text('PRATINJAU TAMPILAN SISWA (HANYA-LIHAT)', spec.lebarHalamanMm / 2, y + 2.8, { align: 'center' });
    doc.restoreGraphicsState();
    y += 7;
  }

  // Blok identitas siswa (2 kolom rapi)
  const kolomKananX = marginKiri + lebarKonten * 0.54;
  doc.setFont(fontName, 'normal');
  doc.setFontSize(9.5);
  doc.setTextColor(15, 23, 42);

  const barisIdKiri = [
    ['Nama Siswa', `: ${model.identitas.nama}`],
    ['NISN / NIS', `: ${model.identitas.nisn} / ${model.identitas.nis}`],
    ['Kelas', `: ${model.identitas.kelasTeks}`]
  ];
  const barisIdKanan = [
    ['Kegiatan', `: ${model.konteks.namaKegiatan}`],
    ['Semester / TA', `: Semester ${model.konteks.semester}${model.konteks.tahunAjaran ? ` · ${model.konteks.tahunAjaran}` : ''}`],
    ['Status Peserta', `: ${model.identitas.statusPesertaTeks}`]
  ];

  for (let b = 0; b < 3; b++) {
    const yb = y + b * 4.4;
    doc.setFont(fontName, 'bold');
    doc.text(barisIdKiri[b][0], marginKiri, yb);
    doc.setFont(fontName, 'normal');
    doc.text(barisIdKiri[b][1], marginKiri + 24, yb, { maxWidth: lebarKonten * 0.36 });

    doc.setFont(fontName, 'bold');
    doc.text(barisIdKanan[b][0], kolomKananX, yb);
    doc.setFont(fontName, 'normal');
    doc.text(barisIdKanan[b][1], kolomKananX + 26, yb, { maxWidth: lebarKonten * 0.30 });
  }
  y += 14.5;

  // Tabel nilai mata pelajaran
  const tampilKktp = model.konteks.tampilKktp;
  const tampilPembanding = model.opsiTampil.tampilPembanding;

  const headMapel = [
    { content: 'NO', styles: { halign: 'center' } },
    { content: 'MATA PELAJARAN', styles: { halign: 'left' } },
    { content: 'NILAI', styles: { halign: 'center' } }
  ];
  if (tampilKktp) headMapel.push({ content: 'KKTP', styles: { halign: 'center' } });
  if (tampilPembanding) {
    headMapel.push({ content: 'RATA\nKELAS', styles: { halign: 'center' } });
    headMapel.push({ content: 'RATA\nTINGKAT', styles: { halign: 'center' } });
  }
  headMapel.push({ content: 'KETERANGAN', styles: { halign: 'left' } });

  const bodyMapel = model.barisMapel.map((m) => {
    const row = [
      { content: String(m.no), styles: { halign: 'center' } },
      { content: m.namaTampil, styles: { halign: 'left' } },
      {
        content: m.nilaiTeks,
        diBawahKktp: m.diBawahKktp,
        styles: m.diBawahKktp
          ? { halign: 'center', fillColor: [229, 231, 235], fontStyle: 'bold' }
          : { halign: 'center', fontStyle: m.kosong ? 'normal' : 'bold' }
      }
    ];
    if (tampilKktp) {
      row.push({ content: m.kktpTeks, styles: { halign: 'center' } });
    }
    if (tampilPembanding) {
      row.push({ content: m.rataKelasTeks, styles: { halign: 'center' } });
      row.push({ content: m.rataTingkatTeks, styles: { halign: 'center' } });
    }
    row.push({ content: m.keterangan, styles: { halign: 'left' } });
    return row;
  });

  const lebarNo = 8;
  const lebarNilai = 14;
  const lebarKktp = tampilKktp ? 13 : 0;
  const lebarRata = tampilPembanding ? 16 : 0;
  const lebarKet = tampilPembanding ? 42 : 48;
  const lebarMapel = Math.max(46, lebarKonten - lebarNo - lebarNilai - lebarKktp - lebarRata * 2 - lebarKet);

  const colStyles = {};
  let ci = 0;
  colStyles[ci++] = { cellWidth: lebarNo, halign: 'center' };
  colStyles[ci++] = { cellWidth: lebarMapel, halign: 'left' };
  colStyles[ci++] = { cellWidth: lebarNilai, halign: 'center' };
  if (tampilKktp) colStyles[ci++] = { cellWidth: lebarKktp, halign: 'center' };
  if (tampilPembanding) {
    colStyles[ci++] = { cellWidth: lebarRata, halign: 'center' };
    colStyles[ci++] = { cellWidth: lebarRata, halign: 'center' };
  }
  colStyles[ci++] = { cellWidth: lebarKet, halign: 'left' };

  doc.autoTable({
    startY: y,
    head: [headMapel],
    body: bodyMapel,
    theme: 'grid',
    rowPageBreak: 'avoid',
    margin: { top: y, right: marginKanan, bottom: 10, left: marginKiri },
    tableWidth: lebarKonten,
    styles: {
      font: fontName,
      fontSize: 8.5,
      textColor: [15, 23, 42],
      lineColor: [30, 41, 59],
      lineWidth: 0.2,
      cellPadding: { top: 0.9, right: 1.2, bottom: 0.9, left: 1.2 }
    },
    headStyles: {
      font: fontName,
      fontSize: 8,
      fontStyle: 'bold',
      fillColor: [241, 245, 249],
      textColor: [15, 23, 42],
      lineColor: [30, 41, 59],
      lineWidth: 0.25
    },
    columnStyles: colStyles,
    didDrawCell(hookData) {
      if (hookData.section === 'body' && hookData.cell.raw && hookData.cell.raw.diBawahKktp) {
        const x1 = hookData.cell.x + 2;
        const x2 = hookData.cell.x + hookData.cell.width - 2;
        const yg = hookData.cell.y + hookData.cell.height - 1;
        doc.saveGraphicsState();
        doc.setDrawColor(15, 23, 42);
        doc.setLineWidth(0.25);
        doc.line(x1, yg, x2, yg);
        doc.restoreGraphicsState();
      }
    }
  });

  y = (doc.lastAutoTable ? doc.lastAutoTable.finalY : y + 55) + 3;

  // Tabel ringkasan hasil & peringkat (opsional)
  const itemRingkasan = [
    ['Jumlah Nilai', model.ringkasan.jumlahNilaiTeks],
    ['Rata-Rata Nilai', model.ringkasan.rataRataTeks],
    ['Kelengkapan', `${model.ringkasan.kelengkapanTeks} (${model.ringkasan.jumlahTerisi}/${model.ringkasan.totalSlot})`]
  ];
  if (tampilKktp && model.ringkasan.jumlahDiBawahKktp !== null) {
    itemRingkasan.push(['Mapel < KKTP', String(model.ringkasan.jumlahDiBawahKktp)]);
  }
  if (model.opsiTampil.tampilPeringkat) {
    itemRingkasan.push(['Peringkat Kelas', model.ringkasan.peringkatKelasTeks]);
    itemRingkasan.push(['Peringkat Paralel', model.ringkasan.peringkatParalelTeks]);
  }

  const lebarKotak = lebarKonten / itemRingkasan.length;
  const tinggiKotak = 11.5;
  doc.setDrawColor(30, 41, 59);
  doc.setLineWidth(0.22);
  for (let k = 0; k < itemRingkasan.length; k++) {
    const xk = marginKiri + k * lebarKotak;
    doc.setFillColor(248, 250, 252);
    doc.rect(xk, y, lebarKotak, tinggiKotak, 'FD');
    doc.setFont(fontName, 'normal');
    doc.setFontSize(7.2);
    doc.setTextColor(71, 85, 105);
    doc.text(itemRingkasan[k][0], xk + lebarKotak / 2, y + 4, { align: 'center', maxWidth: lebarKotak - 2 });
    doc.setFont(fontName, 'bold');
    doc.setFontSize(8.8);
    doc.setTextColor(15, 23, 42);
    doc.text(itemRingkasan[k][1], xk + lebarKotak / 2, y + 9, { align: 'center', maxWidth: lebarKotak - 2 });
  }
  y += tinggiKotak + 3;

  // Grafik ringkas perbandingan siswa vs rata-rata kelas (bila tampilkan_pembanding aktif)
  if (tampilPembanding && typeof renderGrafikSiswaFn === 'function') {
    const ruangSisaUntukGrafik = spec.tinggiHalamanMm - y - 44; // Sisakan ruang untuk catatan & ttd
    if (ruangSisaUntukGrafik >= 28) {
      const imgChart = renderGrafikSiswaFn(laporanRaw);
      if (imgChart && imgChart.dataUrl) {
        const tinggiGrafikMm = Math.min(40, ruangSisaUntukGrafik - 2);
        const lebarGrafikMm = Math.min(lebarKonten, (tinggiGrafikMm * imgChart.width) / Math.max(1, imgChart.height));
        const xg = marginKiri + (lebarKonten - lebarGrafikMm) / 2;
        doc.setDrawColor(203, 213, 225);
        doc.setLineWidth(0.2);
        doc.rect(xg, y, lebarGrafikMm, tinggiGrafikMm);
        doc.addImage(imgChart.dataUrl, 'PNG', xg, y, lebarGrafikMm, tinggiGrafikMm);
        y += tinggiGrafikMm + 3;
      }
    }
  }

  // Catatan status (tidak terdaftar / belum lengkap / di bawah KKTP)
  if (model.catatanStatus.length > 0) {
    doc.setFont(fontName, 'italic');
    doc.setFontSize(7.8);
    doc.setTextColor(51, 65, 85);
    for (const cat of model.catatanStatus) {
      const split = doc.splitTextToSize(cat, lebarKonten);
      doc.text(split, marginKiri, y + 2.5);
      y += split.length * 3.2 + 0.5;
    }
    y += 1.5;
  }

  // Blok tanda tangan resmi (atau catatan info pada mode pratinjau tampilan siswa)
  if (model.opsiTampil.modeLihatSiswa) {
    doc.setFont(fontName, 'italic');
    doc.setFontSize(8.2);
    doc.setTextColor(71, 85, 105);
    doc.text(
      `Dokumen pratinjau tampilan siswa · ${kop.tempatTanggal} · ${kop.baris2}`,
      spec.lebarHalamanMm / 2,
      Math.min(y + 6, spec.tinggiHalamanMm - 15),
      { align: 'center' }
    );
  } else {
    const yTtd = Math.min(y + 2, spec.tinggiHalamanMm - 39);
    const xKiri = marginKiri + 6;
    const xKanan = spec.lebarHalamanMm - marginKanan - 58;

    doc.setTextColor(15, 23, 42);
    doc.setFont(fontName, 'normal');
    doc.setFontSize(9.5);

    doc.text('Mengetahui,', xKiri, yTtd + 3.5);
    doc.text('Kepala Sekolah,', xKiri, yTtd + 7.5);
    doc.setFont(fontName, 'bold');
    doc.text(kop.namaKepsek, xKiri, yTtd + 21);
    doc.setFont(fontName, 'normal');
    doc.text(kop.nipKepsek, xKiri, yTtd + 24.8);

    doc.text(kop.tempatTanggal, xKanan, yTtd + 3.5);
    doc.text(`${kop.kelasWaliLabel},`, xKanan, yTtd + 7.5);
    doc.setFont(fontName, 'bold');
    doc.text(kop.namaWali, xKanan, yTtd + 21);
    doc.setFont(fontName, 'normal');
    doc.text(kop.nipWali, xKanan, yTtd + 24.8);
  }
}

/**
 * Menghasilkan PDF Laporan Hasil per Siswa (1 siswa = 1 halaman portrait).
 * @param {Object} paketSiswa Payload dari ambilDataLaporanSiswaBatch
 * @param {Object} opsi
 * @param {Function=} renderGrafikSiswaFn
 * @param {Function=} onProgress
 */
export async function hasilkanPdfLaporanSiswa(paketSiswa, opsi, renderGrafikSiswaFn, onProgress) {
  if (!window.jspdf || !window.jspdf.jsPDF) {
    throw new Error('Pustaka PDF (jsPDF) belum termuat. Periksa koneksi internet lalu muat ulang halaman.');
  }
  const daftar = (paketSiswa && paketSiswa.daftar_laporan_siswa) || [];
  if (daftar.length === 0) {
    throw new Error('Tidak ada data laporan siswa yang dapat dicetak.');
  }

  if (typeof onProgress === 'function') {
    onProgress(8, 'Memuat font serif cetak...');
  }
  const fontDiminta = await muatFontSerifUntukPdf();

  const spec = ambilSpesifikasiKertas(opsi.kertas || 'F4', 'portrait');
  const { jsPDF } = window.jspdf;
  const doc = new jsPDF({
    orientation: 'portrait',
    unit: 'mm',
    format: [spec.lebarHalamanMm, spec.tinggiHalamanMm],
    compress: true
  });

  if (typeof doc.autoTable !== 'function') {
    throw new Error('Plugin jsPDF-AutoTable belum termuat.');
  }

  const fontName = daftarkanFontKeDokumen(doc, fontDiminta);

  for (let i = 0; i < daftar.length; i++) {
    renderSatuHalamanLaporanSiswaPdf(doc, fontName, daftar[i], opsi, spec, renderGrafikSiswaFn, i === 0);
    if (i % 4 === 0 || i === daftar.length - 1) {
      if (typeof onProgress === 'function') {
        const persen = 15 + Math.round(((i + 1) / daftar.length) * 78);
        onProgress(persen, `Menyusun laporan siswa ${i + 1}/${daftar.length} (${daftar[i].identitas_siswa.nama})...`);
      }
      await jedaFrame();
    }
  }

  const kopContoh = bangunKopLaporanSiswa(daftar[0], opsi);
  terapkanHeaderFooterSemuaHalaman(doc, fontName, kopContoh, opsi, spec);

  const namaFile = buatNamaFileLaporanSiswa({
    kegiatan: paketSiswa.kegiatan,
    labelCakupan: paketSiswa.label_cakupan,
    tahunAjaranNama: paketSiswa.tahun_ajaran_nama,
    ekstensi: 'pdf'
  });

  return {
    blob: doc.output('blob'),
    namaFile,
    jumlahHalaman: doc.getNumberOfPages()
  };
}

/**
 * Mengunduh Blob sebagai berkas di browser secara aman.
 * @param {Blob} blob
 * @param {string} namaFile
 */
export function unduhBlobFile(blob, namaFile) {
  const url = URL.createObjectURL(blob);
  const tautan = document.createElement('a');
  tautan.href = url;
  tautan.download = namaFile;
  document.body.appendChild(tautan);
  tautan.click();
  document.body.removeChild(tautan);
  setTimeout(() => URL.revokeObjectURL(url), 1500);
}
