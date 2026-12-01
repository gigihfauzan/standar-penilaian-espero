/**
 * js/laporan/model-tata-letak.js
 * Model tata letak tunggal bersama untuk Pratinjau Cetak, Generator PDF, dan Generator Excel.
 * Seluruh angka diambil langsung dari payload mesin perhitungan terpusat (Tahap 4)
 * tanpa melakukan penghitungan ulang di frontend.
 */

import { apakahLogoDataUriAman, formatTanggalIndonesia } from '../ui.js';

export const UKURAN_KERTAS = {
  F4: {
    id: 'F4',
    label: 'F4 / Folio (215 × 330 mm)',
    lebarMm: 215,
    tinggiMm: 330,
    excelPaperSize: 14 // Folio (8.5 x 13 inci, setara F4)
  },
  A4: {
    id: 'A4',
    label: 'A4 (210 × 297 mm)',
    lebarMm: 210,
    tinggiMm: 297,
    excelPaperSize: 9 // A4 (210 x 297 mm)
  }
};

export const MARGIN_LAPORAN_MM = {
  atas: 15,
  kanan: 12,
  bawah: 14,
  kiri: 12
};

/**
 * Mengembalikan spesifikasi dimensi kertas (mm) dan orientasi efektif.
 * @param {'F4'|'A4'} kertas
 * @param {'portrait'|'landscape'} orientasi
 */
export function ambilSpesifikasiKertas(kertas, orientasi) {
  const k = UKURAN_KERTAS[String(kertas || 'F4').toUpperCase()] || UKURAN_KERTAS.F4;
  const or = String(orientasi || 'portrait').toLowerCase() === 'landscape' ? 'landscape' : 'portrait';
  const lebarHalamanMm = or === 'landscape' ? k.tinggiMm : k.lebarMm;
  const tinggiHalamanMm = or === 'landscape' ? k.lebarMm : k.tinggiMm;
  return {
    id: k.id,
    label: k.label,
    orientasi: or,
    excelPaperSize: k.excelPaperSize,
    lebarHalamanMm,
    tinggiHalamanMm,
    lebarKontenMm: lebarHalamanMm - MARGIN_LAPORAN_MM.kiri - MARGIN_LAPORAN_MM.kanan
  };
}

/**
 * Mengonversi tingkat angka ("7","8","9") menjadi Romawi ("VII","VIII","IX").
 * @param {string|number} tingkat
 * @return {string}
 */
export function angkaRomawiTingkat(tingkat) {
  const t = String(tingkat || '').trim();
  if (t === '7') return 'VII';
  if (t === '8') return 'VIII';
  if (t === '9') return 'IX';
  return t;
}

/**
 * Memformat nama kelas ke format Excel lama (mis. "7A" -> "VII A").
 * @param {Object|string} kelasAtauNama
 * @return {string}
 */
export function formatNamaKelasRomawi(kelasAtauNama) {
  if (!kelasAtauNama) return '';
  if (typeof kelasAtauNama === 'string') {
    const teks = kelasAtauNama.trim();
    const cocok = teks.match(/^(7|8|9)\s*([A-Za-z0-9]+)?$/);
    if (!cocok) return teks;
    return cocok[2] ? `${angkaRomawiTingkat(cocok[1])} ${cocok[2].toUpperCase()}` : angkaRomawiTingkat(cocok[1]);
  }
  const romawi = angkaRomawiTingkat(kelasAtauNama.tingkat);
  let rombel = String(kelasAtauNama.rombel || '').trim();
  if (!rombel) {
    rombel = String(kelasAtauNama.nama_kelas || '').replace(/^(7|8|9)\s*/, '').trim();
  }
  return rombel ? `${romawi} ${rombel.toUpperCase()}` : String(kelasAtauNama.nama_kelas || romawi);
}

/**
 * Memformat angka desimal dengan 2 angka di belakang koma (koma Indonesia atau titik standar).
 * @param {number|null|undefined} angka
 * @return {string}
 */
export function formatDuaDesimalLaporan(angka) {
  if (angka === null || angka === undefined || angka === '' || Number.isNaN(Number(angka))) {
    return '-';
  }
  return Number(angka).toFixed(2);
}

/**
 * Memformat angka persentase 1 angka di belakang koma.
 * @param {number|null|undefined} angka
 * @return {string}
 */
export function formatPersenLaporan(angka) {
  if (angka === null || angka === undefined || angka === '' || Number.isNaN(Number(angka))) {
    return '-';
  }
  return `${Number(angka).toFixed(1)}%`;
}

/**
 * Menghasilkan tag varian ringkas huruf kecil untuk sel multi-varian (mis. "Seni Budaya" -> "sb", "Prakarya" -> "pk").
 * @param {string} namaVarian
 * @param {string=} singkatanVarian
 * @return {string}
 */
export function buatTagVarian(namaVarian, singkatanVarian) {
  const nama = String(namaVarian || '').trim().toLowerCase();
  const singk = String(singkatanVarian || '').trim().toLowerCase();

  if (nama.includes('seni budaya') || nama === 'senbud' || singk === 'sb') return 'sb';
  if (nama.includes('prakarya') || singk === 'pk' || singk === 'pkw') return 'pk';

  if (singk && singk.length <= 3) return singk.replace(/[^a-z0-9]/g, '');

  const kata = nama.split(/\s+/).filter(Boolean);
  if (kata.length >= 2) {
    return kata.slice(0, 3).map((k) => k[0]).join('');
  }
  if (kata.length === 1) {
    return kata[0].slice(0, 2);
  }
  return '';
}

/**
 * Memparsing tanggal dokumen aman (YYYY-MM-DD) tanpa pergeseran zona waktu.
 * @param {Object} kegiatan
 * @return {Date}
 */
export function ambilTanggalDokumenDate(kegiatan) {
  const kandidat = String((kegiatan && (kegiatan.tanggal_dokumen || kegiatan.tanggal_tutup)) || '').trim();
  const cocok = kandidat.match(/^(\d{4})-(\d{2})-(\d{2})/);
  if (cocok) {
    return new Date(Number(cocok[1]), Number(cocok[2]) - 1, Number(cocok[3]));
  }
  return new Date();
}

/**
 * Menyusun data kop dokumen 3 baris tengah + logo/alamat opsional.
 * @param {Object} dataLaporan
 * @param {Object} opsi
 */
export function bangunKopLaporan(dataLaporan, opsi) {
  const keg = (dataLaporan && dataLaporan.kegiatan) || {};
  const kop = (dataLaporan && dataLaporan.pengaturan_kop) || {};
  const jenisLaporan = String((dataLaporan && dataLaporan.jenis_laporan) || 'kelas');

  const namaKegAtas = String(keg.nama || keg.jenis || 'PENILAIAN').trim().toUpperCase();
  let baris1 = '';
  if (jenisLaporan === 'rekap') {
    baris1 = namaKegAtas.startsWith('REKAPITULASI') ? namaKegAtas : `REKAPITULASI NILAI ${namaKegAtas}`;
  } else if (jenisLaporan === 'grafik') {
    baris1 = namaKegAtas.startsWith('GRAFIK') ? namaKegAtas : `GRAFIK REKAPITULASI NILAI ${namaKegAtas}`;
  } else if (jenisLaporan === 'siswa') {
    baris1 = keg.judul_laporan
      ? String(keg.judul_laporan).trim().toUpperCase()
      : (namaKegAtas.startsWith('LAPORAN HASIL') ? namaKegAtas : `LAPORAN HASIL ${namaKegAtas}`);
  } else {
    baris1 = namaKegAtas.startsWith('DAFTAR NILAI') ? namaKegAtas : `DAFTAR NILAI ${namaKegAtas}`;
  }

  const baris2 = String(kop.nama_sekolah || 'SEKOLAH MENENGAH PERTAMA').trim().toUpperCase();
  const taTeks = String((dataLaporan && dataLaporan.tahun_ajaran_nama) || '').trim().toUpperCase();
  const baris3 = taTeks
    ? (taTeks.startsWith('TAHUN AJARAN') ? taTeks : `TAHUN AJARAN ${taTeks}`)
    : '';

  const tampilLogo = Boolean(opsi && opsi.tampilLogo) && apakahLogoDataUriAman(kop.logo_data_uri);
  const tampilAlamat = Boolean(opsi && opsi.tampilAlamat) && Boolean(String(kop.alamat_sekolah || '').trim());

  const tanggalTeks = formatTanggalIndonesia(
    ambilTanggalDokumenDate(keg),
    kop.format_tanggal_default || 'DD MMMM YYYY'
  );
  const tempat = String(kop.tempat_ttd || 'Jakarta').trim();

  return {
    baris1,
    baris2,
    baris3,
    tampilLogo,
    logoDataUri: tampilLogo ? String(kop.logo_data_uri).trim() : '',
    tampilAlamat,
    alamatSekolah: tampilAlamat ? String(kop.alamat_sekolah || '').trim() : '',
    kontakSekolah: tampilAlamat ? String(kop.kontak_sekolah || '').trim() : '',
    tempatTanggal: `${tempat}, ${tanggalTeks}`,
    namaKepsek: String(kop.nama_kepsek || '').trim() || '.................................',
    nipKepsek: String(kop.nip_kepsek || '').trim()
      ? `NIP. ${String(kop.nip_kepsek).trim()}`
      : 'NIP. -',
    stempelBelumFinal: Boolean(opsi && opsi.tandaBelumFinal)
  };
}

/**
 * Menyusun kop & penandatangan khusus untuk satu dokumen Laporan Hasil per Siswa.
 * @param {Object} laporanSiswa
 * @param {Object} opsi
 */
export function bangunKopLaporanSiswa(laporanSiswa, opsi) {
  const konteksKeg = (laporanSiswa && laporanSiswa.konteks_kegiatan) || {};
  const kop = (laporanSiswa && laporanSiswa.pengaturan_kop) || {};
  const ttd = (laporanSiswa && laporanSiswa.penandatangan) || {};

  const kopDasar = bangunKopLaporan(
    {
      jenis_laporan: 'siswa',
      kegiatan: konteksKeg,
      tahun_ajaran_nama: konteksKeg.tahun_ajaran || '',
      pengaturan_kop: kop
    },
    opsi
  );

  const namaWali = String(ttd.nama_wali || '').trim() || '.................................';
  const nipWali = String(ttd.nip_wali || '').trim()
    ? `NIP. ${String(ttd.nip_wali).trim()}`
    : 'NIP. -';

  return {
    ...kopDasar,
    namaKepsek: String(ttd.nama_kepsek || kopDasar.namaKepsek).trim() || '.................................',
    nipKepsek: String(ttd.nip_kepsek || '').trim()
      ? `NIP. ${String(ttd.nip_kepsek).trim()}`
      : kopDasar.nipKepsek,
    namaWali,
    nipWali,
    kelasWaliLabel: String(ttd.kelas_wali_label || 'Wali Kelas').trim()
  };
}

/**
 * Membersihkan teks menjadi bagian nama berkas yang aman lintas sistem operasi.
 * @param {string} teks
 * @return {string}
 */
export function bersihkanBagianNamaFile(teks) {
  return String(teks || '')
    .trim()
    .replace(/[/\\:*?"<>|]+/g, '-')
    .replace(/\s+/g, ' ')
    .trim();
}

/**
 * Membuat nama file standar resmi (mis. "ASLM_LEMBAR KELAS VII A_SEMESTER 1_TAHUN AJARAN 2026-2027.pdf").
 * @param {{kegiatan: Object, jenisLaporan: string, labelCakupan: string, tahunAjaranNama: string, ekstensi: 'pdf'|'xlsx'}} param
 * @return {string}
 */
export function buatNamaFileLaporan({ kegiatan, jenisLaporan, labelCakupan, tahunAjaranNama, ekstensi }) {
  const kegKode = bersihkanBagianNamaFile(
    (kegiatan && (kegiatan.jenis || kegiatan.nama)) || 'LAPORAN'
  ).toUpperCase();

  let labelJenis = 'LEMBAR KELAS';
  if (jenisLaporan === 'paralel') labelJenis = 'LEMBAR PARALEL';
  else if (jenisLaporan === 'rekap') labelJenis = 'REKAPITULASI';
  else if (jenisLaporan === 'grafik') labelJenis = 'GRAFIK REKAPITULASI';
  else if (jenisLaporan === 'siswa') labelJenis = 'LAPORAN HASIL SISWA';

  const cakupanBersih = bersihkanBagianNamaFile(labelCakupan || '').toUpperCase();
  const semesterNum = bersihkanBagianNamaFile((kegiatan && kegiatan.semester) || '1');
  const taBersih = bersihkanBagianNamaFile(tahunAjaranNama || '').replace(/\s+/g, '-');

  const bagian = [
    kegKode,
    cakupanBersih ? `${labelJenis} ${cakupanBersih}` : labelJenis,
    `SEMESTER ${semesterNum}`,
    taBersih ? `TAHUN AJARAN ${taBersih}` : ''
  ].filter(Boolean);

  return `${bagian.join('_')}.${ekstensi === 'xlsx' ? 'xlsx' : 'pdf'}`;
}

/**
 * Membuat nama berkas unduhan Grafik Rekapitulasi (PDF / Excel Gambar).
 */
export function buatNamaFileGrafik({ kegiatan, tipe = 'gambar', labelCakupan, tahunAjaranNama, ekstensi }) {
  const kegKode = bersihkanBagianNamaFile(
    (kegiatan && (kegiatan.jenis || kegiatan.nama)) || 'GRAFIK'
  ).toUpperCase();
  const cakupanBersih = bersihkanBagianNamaFile(labelCakupan || 'SEMUA TINGKAT').toUpperCase();
  const sem = bersihkanBagianNamaFile((kegiatan && kegiatan.semester) || '1');
  const ta = bersihkanBagianNamaFile(tahunAjaranNama || '').replace(/\s+/g, '-');
  const labelTipe = tipe === 'editable' ? 'GRAFIK EDITABLE' : 'GRAFIK REKAPITULASI';

  const bagian = [
    kegKode,
    `${labelTipe} ${cakupanBersih}`,
    `SEMESTER ${sem}`,
    ta ? `TAHUN AJARAN ${ta}` : ''
  ].filter(Boolean);
  return `${bagian.join('_')}.${ekstensi === 'xlsx' ? 'xlsx' : 'pdf'}`;
}

/**
 * Membuat nama berkas unduhan Laporan Hasil per Siswa (PDF / Excel).
 */
export function buatNamaFileLaporanSiswa({ kegiatan, labelCakupan, tahunAjaranNama, ekstensi }) {
  const kegKode = bersihkanBagianNamaFile(
    (kegiatan && (kegiatan.jenis || kegiatan.nama)) || 'KEGIATAN'
  ).toUpperCase();
  const cakupanBersih = bersihkanBagianNamaFile(labelCakupan || 'SISWA').toUpperCase();
  const sem = bersihkanBagianNamaFile((kegiatan && kegiatan.semester) || '1');
  const ta = bersihkanBagianNamaFile(tahunAjaranNama || '').replace(/\s+/g, '-');

  const bagian = [
    kegKode,
    `LAPORAN HASIL ${cakupanBersih}`,
    `SEMESTER ${sem}`,
    ta ? `TAHUN AJARAN ${ta}` : ''
  ].filter(Boolean);
  return `${bagian.join('_')}.${ekstensi === 'xlsx' ? 'xlsx' : 'pdf'}`;
}

/**
 * Menyusun label kolom header untuk setiap slot mata pelajaran (mengutamakan singkatan yang jelas).
 * @param {Object} slot
 * @return {string}
 */
export function labelHeaderSlot(slot) {
  const singk = String((slot && slot.singkatan) || '').trim();
  const nama = String((slot && slot.nama) || '').trim();
  if (singk) return singk;
  return nama;
}

/**
 * Menyusun model terstruktur untuk satu Lembar Kelas atau satu Lembar Paralel
 * (dipakai identik oleh Pratinjau, PDF, dan Excel).
 * @param {'kelas'|'paralel'} mode
 * @param {Object} blokData
 * @param {Object} dataLaporan
 * @param {Object} opsi
 */
export function susunModelLembarNilai(mode, blokData, dataLaporan, opsi) {
  const keg = dataLaporan.kegiatan || {};
  const tampilKktp = Boolean(keg.tampil_kktp);
  const tampilVarianTag = opsi.tandaVarian !== false;
  const slots = blokData.slot_mapel || [];
  const barisSiswa = blokData.baris_siswa || [];
  const statistikSlot = blokData.statistik_slot || {};
  const ringkasan = blokData.ringkasan || {};

  let adaBelumLengkap = false;
  let adaBelumAdaNilai = false;
  const petaLegendaVarian = new Map();

  const daftarBaris = barisSiswa.map((sw, idx) => {
    const belumLengkap = sw.status_kelengkapan === 'belum_lengkap';
    const belumAdaNilai = sw.status_kelengkapan === 'belum_ada_nilai';
    if (belumLengkap) adaBelumLengkap = true;
    if (belumAdaNilai) adaBelumAdaNilai = true;

    const penanda = belumAdaNilai ? '**' : (belumLengkap ? '*' : '');
    const namaTampil = penanda ? `${sw.nama} ${penanda}` : String(sw.nama || '');

    const selSlot = slots.map((sl) => {
      const sel = sw.nilai_per_slot && sw.nilai_per_slot[sl.id_slot];
      if (!sel || sel.kosong) {
        return {
          kosong: true,
          nilai: null,
          teks: '',
          tagVarian: '',
          diBawahKktp: false
        };
      }
      let tagVarian = '';
      if (sl.multi_varian && tampilVarianTag && sel.nama_varian) {
        const vrCocok = (sl.varian || []).find((v) => v.id_varian === sel.id_varian);
        tagVarian = buatTagVarian(sel.nama_varian, vrCocok ? vrCocok.singkatan : '');
        if (tagVarian && !petaLegendaVarian.has(tagVarian)) {
          petaLegendaVarian.set(tagVarian, sel.nama_varian);
        }
      }
      return {
        kosong: false,
        nilai: Number(sel.nilai),
        teks: tagVarian ? `${sel.nilai} (${tagVarian})` : String(sel.nilai),
        tagVarian,
        diBawahKktp: Boolean(tampilKktp && sel.di_bawah_kktp)
      };
    });

    const peringkatKelasTeks = sw.peringkat_kelas !== null && sw.peringkat_kelas !== undefined
      ? (belumLengkap ? `${sw.peringkat_kelas}*` : String(sw.peringkat_kelas))
      : '-';
    const peringkatParalelTeks = sw.peringkat_paralel !== null && sw.peringkat_paralel !== undefined
      ? (belumLengkap ? `${sw.peringkat_paralel}*` : String(sw.peringkat_paralel))
      : '-';

    return {
      no: idx + 1,
      nama: String(sw.nama || ''),
      namaTampil,
      kelasTeks: formatNamaKelasRomawi(sw.nama_kelas || ''),
      penanda,
      belumLengkap,
      belumAdaNilai,
      selSlot,
      jumlah: sw.ada_nilai ? Number(sw.jumlah) : null,
      jumlahTeks: sw.ada_nilai ? String(sw.jumlah) : '-',
      rataRata: sw.ada_nilai && sw.rata_rata !== null ? Number(sw.rata_rata) : null,
      rataRataTeks: sw.ada_nilai ? formatDuaDesimalLaporan(sw.rata_rata) : '-',
      peringkatKelas: sw.peringkat_kelas,
      peringkatKelasTeks,
      peringkatParalel: sw.peringkat_paralel,
      peringkatParalelTeks
    };
  });

  // Baris statistik bawah tabel (mengikuti Excel lama + baris KKTP bila aktif)
  const barisBawah = [];
  if (tampilKktp) {
    barisBawah.push({
      id: 'kktp',
      label: keg.mode_kktp === 'per_mapel' ? 'KKTP Mapel' : `KKTP (${keg.kktp_sekolah})`,
      nilaiSlot: slots.map((sl) => (sl.kktp !== null && sl.kktp !== undefined ? Number(sl.kktp) : null)),
      teksSlot: slots.map((sl) => (sl.kktp !== null && sl.kktp !== undefined ? String(sl.kktp) : '-')),
      jumlahTeks: '',
      rataTeks: keg.mode_kktp === 'sekolah' ? String(keg.kktp_sekolah || '') : '',
      peringkatKelasTeks: '',
      peringkatParalelTeks: ''
    });
  }

  barisBawah.push(
    {
      id: 'rata_rata',
      label: mode === 'kelas' ? 'Rata-rata kelas' : 'Rata-rata paralel',
      nilaiSlot: slots.map((sl) => {
        const st = statistikSlot[sl.id_slot];
        return st && st.rata_rata !== null ? Number(st.rata_rata) : null;
      }),
      teksSlot: slots.map((sl) => {
        const st = statistikSlot[sl.id_slot];
        return st && st.rata_rata !== null ? formatDuaDesimalLaporan(st.rata_rata) : '-';
      }),
      jumlahTeks: ringkasan.rata_rata_jumlah !== null && ringkasan.rata_rata_jumlah !== undefined
        ? formatDuaDesimalLaporan(ringkasan.rata_rata_jumlah)
        : '-',
      rataTeks: ringkasan.rata_rata_seluruh_slot !== null && ringkasan.rata_rata_seluruh_slot !== undefined
        ? formatDuaDesimalLaporan(ringkasan.rata_rata_seluruh_slot)
        : '-',
      peringkatKelasTeks: '',
      peringkatParalelTeks: ''
    },
    {
      id: 'tertinggi',
      label: 'Nilai Tertinggi',
      nilaiSlot: slots.map((sl) => {
        const st = statistikSlot[sl.id_slot];
        return st && st.tertinggi !== null ? Number(st.tertinggi) : null;
      }),
      teksSlot: slots.map((sl) => {
        const st = statistikSlot[sl.id_slot];
        return st && st.tertinggi !== null ? String(st.tertinggi) : '-';
      }),
      jumlahTeks: '',
      rataTeks: '',
      peringkatKelasTeks: '',
      peringkatParalelTeks: ''
    },
    {
      id: 'terendah',
      label: 'Nilai Terendah',
      nilaiSlot: slots.map((sl) => {
        const st = statistikSlot[sl.id_slot];
        return st && st.terendah !== null ? Number(st.terendah) : null;
      }),
      teksSlot: slots.map((sl) => {
        const st = statistikSlot[sl.id_slot];
        return st && st.terendah !== null ? String(st.terendah) : '-';
      }),
      jumlahTeks: '',
      rataTeks: '',
      peringkatKelasTeks: '',
      peringkatParalelTeks: ''
    }
  );

  // Keterangan kaki dokumen (hanya muncul bila ada data terkait)
  const catatanKaki = [];
  if (petaLegendaVarian.size > 0) {
    const daftarKet = Array.from(petaLegendaVarian.entries()).map(([kode, nama]) => `${kode} = ${nama}`);
    catatanKaki.push(`Keterangan varian: ${daftarKet.join(', ')}.`);
  }
  if (tampilKktp) {
    catatanKaki.push('Penandaan nilai di bawah KKTP: sel diarsir abu-abu, cetak tebal, dan bergaris bawah.');
  }
  if (adaBelumLengkap) {
    catatanKaki.push('* Nilai belum lengkap (pembagi rata-rata tetap penuh sejumlah slot mapel aktif).');
  }
  if (adaBelumAdaNilai) {
    catatanKaki.push('** Siswa belum memiliki satu pun nilai pada kegiatan ini (tidak diberi peringkat).');
  }

  const labelSubHeader = mode === 'kelas'
    ? `KELAS : ${formatNamaKelasRomawi(blokData.kelas)}`
    : `TINGKAT : KELAS ${angkaRomawiTingkat(blokData.tingkat)}`;

  const kelasObj = blokData.kelas || null;

  return {
    mode,
    labelSubHeader,
    namaSheetExcel: mode === 'kelas'
      ? formatNamaKelasRomawi(kelasObj)
      : `Paralel ${angkaRomawiTingkat(blokData.tingkat)}`,
    kelas: kelasObj,
    tingkat: mode === 'kelas' ? (kelasObj ? kelasObj.tingkat : '') : blokData.tingkat,
    slots,
    barisSiswa: daftarBaris,
    barisBawah,
    catatanKaki,
    tampilKktp,
    waliKelas: kelasObj
      ? {
          nama: String(kelasObj.nama_wali || '').trim() || '.................................',
          nip: String(kelasObj.nip_wali || '').trim()
            ? `NIP. ${String(kelasObj.nip_wali).trim()}`
            : 'NIP. -'
        }
      : null
  };
}

/**
 * Menyusun model tabel untuk satu blok tingkat pada Rekapitulasi.
 * @param {Object} blokRekap
 * @param {Object} dataLaporan
 */
export function susunModelBlokRekap(blokRekap, dataLaporan) {
  const keg = dataLaporan.kegiatan || {};
  const tampilKktp = Boolean(keg.tampil_kktp);
  const slots = blokRekap.slot_mapel || [];
  const statistikSlot = blokRekap.statistik_slot || {};
  const rekapVarian = blokRekap.rekap_varian || [];

  const barisUtama = [];
  if (tampilKktp) {
    barisUtama.push({
      id: 'kktp',
      uraian: 'KKTP',
      nilaiAngka: slots.map((sl) => (sl.kktp !== null && sl.kktp !== undefined ? Number(sl.kktp) : null)),
      teksSel: slots.map((sl) => (sl.kktp !== null && sl.kktp !== undefined ? String(sl.kktp) : '-')),
      desimal: false
    });
  }

  barisUtama.push(
    {
      id: 'tertinggi',
      uraian: 'Nilai Tertinggi',
      nilaiAngka: slots.map((sl) => {
        const st = statistikSlot[sl.id_slot];
        return st && st.tertinggi !== null ? Number(st.tertinggi) : null;
      }),
      teksSel: slots.map((sl) => {
        const st = statistikSlot[sl.id_slot];
        return st && st.tertinggi !== null ? String(st.tertinggi) : '-';
      }),
      desimal: false
    },
    {
      id: 'terendah',
      uraian: 'Nilai Terendah',
      nilaiAngka: slots.map((sl) => {
        const st = statistikSlot[sl.id_slot];
        return st && st.terendah !== null ? Number(st.terendah) : null;
      }),
      teksSel: slots.map((sl) => {
        const st = statistikSlot[sl.id_slot];
        return st && st.terendah !== null ? String(st.terendah) : '-';
      }),
      desimal: false
    },
    {
      id: 'rata_rata',
      uraian: 'Nilai Rata-Rata',
      nilaiAngka: slots.map((sl) => {
        const st = statistikSlot[sl.id_slot];
        return st && st.rata_rata !== null ? Number(st.rata_rata) : null;
      }),
      teksSel: slots.map((sl) => {
        const st = statistikSlot[sl.id_slot];
        return st && st.rata_rata !== null ? formatDuaDesimalLaporan(st.rata_rata) : '-';
      }),
      desimal: true
    }
  );

  if (tampilKktp) {
    barisUtama.push(
      {
        id: 'tuntas',
        uraian: 'Peserta Bernilai ≥ KKTP',
        nilaiAngka: slots.map((sl) => {
          const st = statistikSlot[sl.id_slot];
          return st && st.terisi > 0 ? Number(st.tuntas) : null;
        }),
        teksSel: slots.map((sl) => {
          const st = statistikSlot[sl.id_slot];
          return st && st.terisi > 0 ? String(st.tuntas) : '-';
        }),
        desimal: false
      },
      {
        id: 'belum_tuntas',
        uraian: 'Peserta Bernilai < KKTP',
        nilaiAngka: slots.map((sl) => {
          const st = statistikSlot[sl.id_slot];
          return st && st.terisi > 0 ? Number(st.belum_tuntas) : null;
        }),
        teksSel: slots.map((sl) => {
          const st = statistikSlot[sl.id_slot];
          return st && st.terisi > 0 ? String(st.belum_tuntas) : '-';
        }),
        desimal: false
      },
      {
        id: 'persen_tuntas',
        uraian: 'Ketuntasan (%)',
        nilaiAngka: slots.map((sl) => {
          const st = statistikSlot[sl.id_slot];
          return st && st.persen_tuntas !== null ? Number(st.persen_tuntas) : null;
        }),
        teksSel: slots.map((sl) => {
          const st = statistikSlot[sl.id_slot];
          return st && st.persen_tuntas !== null ? formatPersenLaporan(st.persen_tuntas) : '-';
        }),
        desimal: true,
        persen: true
      }
    );
  }

  return {
    tingkat: blokRekap.tingkat,
    judulBlok: `KELAS ${angkaRomawiTingkat(blokRekap.tingkat)}`,
    slots,
    tampilKktp,
    barisUtama,
    rekapVarian: rekapVarian.map((rv) => ({
      namaSlot: rv.nama_slot,
      namaVarian: rv.nama_varian,
      kktp: rv.kktp,
      peserta: rv.total_peserta,
      terisi: rv.terisi,
      tertinggi: rv.tertinggi,
      terendah: rv.terendah,
      rataRata: rv.rata_rata,
      tuntas: rv.tuntas,
      belumTuntas: rv.belum_tuntas,
      persenTuntas: rv.persen_tuntas
    }))
  };
}

/**
 * Menyusun model tata letak terstruktur untuk satu Laporan Hasil per Siswa
 * yang dipakai identik oleh Pratinjau Cetak, PDF (1 siswa = 1 halaman), dan Excel (1 siswa = 1 sheet).
 * @param {Object} laporanSiswa
 */
export function susunModelLaporanSiswa(laporanSiswa) {
  const iden = (laporanSiswa && laporanSiswa.identitas_siswa) || {};
  const keg = (laporanSiswa && laporanSiswa.konteks_kegiatan) || {};
  const opsiTampil = (laporanSiswa && laporanSiswa.opsi_tampil) || {};
  const ring = (laporanSiswa && laporanSiswa.ringkasan) || {};
  const daftarMapel = (laporanSiswa && laporanSiswa.daftar_mapel) || [];

  const tampilKktp = Boolean(keg.tampil_kktp);
  const tampilPeringkat = Boolean(opsiTampil.tampilkan_peringkat);
  const tampilPembanding = Boolean(opsiTampil.tampilkan_pembanding);
  const modeLihatSiswa = Boolean(opsiTampil.mode_lihat_siswa);

  const labelKelengkapanMap = {
    lengkap: 'Lengkap',
    'belum lengkap': 'Belum lengkap',
    'belum ada nilai': 'Belum ada nilai',
    'tidak ada data': 'Tidak terdaftar pada kegiatan ini'
  };
  const kelengkapanTeks = labelKelengkapanMap[ring.status_kelengkapan] || String(ring.status_kelengkapan || '-');

  const labelStatusPesertaMap = {
    ikut: 'Peserta Reguler',
    susulan: 'Peserta Susulan',
    tidak_terdaftar: 'Tidak Terdaftar pada Kegiatan Ini'
  };
  const statusPesertaTeks = labelStatusPesertaMap[iden.status_peserta] || String(iden.status_peserta || '-');

  const barisMapel = daftarMapel.map((m, idx) => {
    const nilaiAngka = !m.kosong && m.nilai !== null && m.nilai !== undefined ? Number(m.nilai) : null;
    const kktpAngka = tampilKktp && m.kktp !== null && m.kktp !== undefined ? Number(m.kktp) : null;
    const rataKelasAngka = tampilPembanding && m.rata_rata_kelas !== null && m.rata_rata_kelas !== undefined
      ? Number(m.rata_rata_kelas)
      : null;
    const rataTingkatAngka = tampilPembanding && m.rata_rata_tingkat !== null && m.rata_rata_tingkat !== undefined
      ? Number(m.rata_rata_tingkat)
      : null;

    return {
      no: m.no || idx + 1,
      namaTampil: String(m.nama_tampil || m.nama_mapel || ''),
      nilaiAngka,
      nilaiTeks: nilaiAngka !== null ? String(nilaiAngka) : '-',
      kosong: Boolean(m.kosong || nilaiAngka === null),
      kktpAngka,
      kktpTeks: kktpAngka !== null ? String(kktpAngka) : '-',
      diBawahKktp: Boolean(tampilKktp && m.di_bawah_kktp),
      rataKelasAngka,
      rataKelasTeks: rataKelasAngka !== null ? formatDuaDesimalLaporan(rataKelasAngka) : '-',
      rataTingkatAngka,
      rataTingkatTeks: rataTingkatAngka !== null ? formatDuaDesimalLaporan(rataTingkatAngka) : '-',
      keterangan: String(m.keterangan_ketuntasan || '-')
    };
  });

  const catatanStatus = [];
  if (iden.status_peserta === 'tidak_terdaftar') {
    catatanStatus.push('Siswa tercatat tidak terdaftar sebagai peserta aktif pada kegiatan penilaian ini.');
  } else if (ring.status_kelengkapan === 'belum ada nilai') {
    catatanStatus.push('Belum ada nilai yang tercatat pada kegiatan ini sehingga peringkat belum dapat ditentukan.');
  } else if (ring.status_kelengkapan === 'belum lengkap') {
    catatanStatus.push(
      `Nilai baru terisi ${ring.jumlah_terisi || 0} dari ${ring.total_slot || 0} mata pelajaran aktif. Rata-rata tetap dibagi jumlah seluruh mata pelajaran aktif.`
    );
  }
  if (iden.status_peserta === 'susulan') {
    catatanStatus.push('Siswa mengikuti kegiatan penilaian dengan status susulan.');
  }
  if (tampilKktp && barisMapel.some((b) => b.diBawahKktp)) {
    catatanStatus.push('Nilai di bawah KKTP ditandai cetak tebal, arsir abu-abu, dan garis bawah.');
  }

  const belumLengkap = ring.status_kelengkapan === 'belum lengkap';
  const peringkatKelasTeks = tampilPeringkat
    ? (ring.peringkat_kelas !== null && ring.peringkat_kelas !== undefined
        ? `${ring.peringkat_kelas}${belumLengkap ? '*' : ''} dari ${ring.jumlah_peserta_kelas || '-'}`
        : (ring.status_kelengkapan === 'belum ada nilai' || iden.status_peserta === 'tidak_terdaftar' ? 'Belum diperingkatkan' : '-'))
    : '';
  const peringkatParalelTeks = tampilPeringkat
    ? (ring.peringkat_paralel !== null && ring.peringkat_paralel !== undefined
        ? `${ring.peringkat_paralel}${belumLengkap ? '*' : ''} dari ${ring.jumlah_peserta_paralel || '-'}`
        : (ring.status_kelengkapan === 'belum ada nilai' || iden.status_peserta === 'tidak_terdaftar' ? 'Belum diperingkatkan' : '-'))
    : '';

  return {
    identitas: {
      idSiswa: iden.id_siswa,
      nama: String(iden.nama || ''),
      nisn: String(iden.nisn || '-'),
      nis: String(iden.nis || '-'),
      kelasTeks: iden.nama_kelas_romawi || formatNamaKelasRomawi(iden.nama_kelas || '') || '-',
      namaKelasAsli: String(iden.nama_kelas || ''),
      tingkat: String(iden.tingkat || ''),
      statusPesertaTeks,
      statusPesertaKode: String(iden.status_peserta || 'tidak_terdaftar')
    },
    konteks: {
      judulLaporan: String(keg.judul_laporan || 'LAPORAN HASIL PENILAIAN'),
      namaKegiatan: String(keg.nama || ''),
      semester: String(keg.semester || '1'),
      tahunAjaran: String(keg.tahun_ajaran || ''),
      tampilKktp
    },
    opsiTampil: {
      tampilPeringkat,
      tampilPembanding,
      modeLihatSiswa
    },
    barisMapel,
    ringkasan: {
      jumlahNilai: ring.jumlah_nilai !== null && ring.jumlah_nilai !== undefined ? Number(ring.jumlah_nilai) : null,
      jumlahNilaiTeks: ring.jumlah_nilai !== null && ring.jumlah_nilai !== undefined ? String(ring.jumlah_nilai) : '-',
      rataRata: ring.rata_rata !== null && ring.rata_rata !== undefined ? Number(ring.rata_rata) : null,
      rataRataTeks: ring.rata_rata !== null && ring.rata_rata !== undefined ? formatDuaDesimalLaporan(ring.rata_rata) : '-',
      jumlahTerisi: Number(ring.jumlah_terisi) || 0,
      totalSlot: Number(ring.total_slot) || 0,
      kelengkapanTeks,
      statusKelengkapanKode: String(ring.status_kelengkapan || ''),
      jumlahDiBawahKktp: ring.jumlah_di_bawah_kktp !== null && ring.jumlah_di_bawah_kktp !== undefined
        ? Number(ring.jumlah_di_bawah_kktp)
        : null,
      peringkatKelas: ring.peringkat_kelas,
      jumlahPesertaKelas: ring.jumlah_peserta_kelas,
      peringkatKelasTeks,
      peringkatParalel: ring.peringkat_paralel,
      jumlahPesertaParalel: ring.jumlah_peserta_paralel,
      peringkatParalelTeks
    },
    catatanStatus
  };
}

