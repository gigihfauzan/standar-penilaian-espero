/**
 * js/pages/impor-nilai.js
 * Wizard Impor Nilai dari File Excel Guru (Tahap 3B).
 *
 * Hak akses: hanya Admin dan Standar Penilaian (dicek di server & disembunyikan untuk guru/kepsek).
 * Mendukung:
 * - Impor satu kelas/lembar maupun multi-lembar satu file Excel sekaligus.
 * - Deteksi otomatis kolom Nama, Nilai, NISN (opsional), NIS (opsional) dengan penyesuaian manual.
 * - Pencocokan bertingkat: NISN/NIS tepat -> Nama ternormalisasi -> Kemiripan nama (fuzzy) -> Manual.
 * - Nilai non-angka ("-", huruf, di luar 0..100) ditandai merah di kelompok "Perlu Dicek" untuk diperbaiki langsung atau dilewati.
 * - Siswa kelas yang tidak ada di file tetap dibiarkan kosong.
 * - Simpan selalu berstatus Draft (sumber: "impor") agar tetap bisa ditinjau sebelum Kirim Final.
 */

import { ambilToken, punyaPeran } from '../auth.js';
import { panggilApi } from '../api.js';
import { navigasiKe } from '../router.js';
import {
  bersihkan,
  buatElemen,
  buatKotakPesan,
  ikonLucide,
  segarkanIkon,
  tampilkanToast,
  unduhExcelDariObjek
} from '../ui.js';

/* ==========================================================================
   UTILITAS PENCOCOKAN NAMA & VALIDASI NILAI IMPOR
   ========================================================================== */

function normNama(teks) {
  return String(teks || '')
    .toLowerCase()
    .replace(/[.,'"`\-_/()]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

function normIdentitas(teks) {
  return String(teks || '')
    .replace(/[^0-9A-Za-z]/g, '')
    .trim()
    .toLowerCase();
}

function hitungLevenshtein(a, b) {
  const m = a.length;
  const n = b.length;
  if (m === 0) return n;
  if (n === 0) return m;
  const dp = Array.from({ length: m + 1 }, () => new Array(n + 1).fill(0));
  for (let i = 0; i <= m; i++) dp[i][0] = i;
  for (let j = 0; j <= n; j++) dp[0][j] = j;
  for (let i = 1; i <= m; i++) {
    for (let j = 1; j <= n; j++) {
      const biaya = a[i - 1] === b[j - 1] ? 0 : 1;
      dp[i][j] = Math.min(
        dp[i - 1][j] + 1,
        dp[i][j - 1] + 1,
        dp[i - 1][j - 1] + biaya
      );
    }
  }
  return dp[m][n];
}

function hitungKemiripanNama(namaA, namaB) {
  const a = normNama(namaA);
  const b = normNama(namaB);
  if (!a || !b) return 0;
  if (a === b) return 1;

  const jarak = hitungLevenshtein(a, b);
  const skorLev = 1 - jarak / Math.max(a.length, b.length);

  const tokenA = new Set(a.split(' ').filter((x) => x.length >= 2));
  const tokenB = new Set(b.split(' ').filter((x) => x.length >= 2));
  let irisan = 0;
  for (const t of tokenA) {
    if (tokenB.has(t)) irisan += 1;
  }
  const gabungan = new Set([...tokenA, ...tokenB]).size;
  const skorToken = gabungan > 0 ? irisan / gabungan : 0;

  return Math.max(skorLev, (skorLev * 0.55) + (skorToken * 0.45));
}

function parseNilaiImpor(nilaiMentah) {
  if (nilaiMentah === null || nilaiMentah === undefined) {
    return { valid: true, kosong: true, nilai: '', dibulatkan: false, nilaiAsli: '', pesan: '' };
  }
  if (typeof nilaiMentah === 'number') {
    if (!isFinite(nilaiMentah) || isNaN(nilaiMentah)) {
      return { valid: false, kosong: false, nilai: '', dibulatkan: false, nilaiAsli: String(nilaiMentah), pesan: 'Bukan angka' };
    }
    if (nilaiMentah < 0 || nilaiMentah > 100) {
      return { valid: false, kosong: false, nilai: '', dibulatkan: false, nilaiAsli: String(nilaiMentah), pesan: 'Di luar 0–100' };
    }
    const bulat = Math.round(nilaiMentah);
    return {
      valid: true,
      kosong: false,
      nilai: bulat,
      dibulatkan: Math.abs(nilaiMentah - bulat) > 1e-9,
      nilaiAsli: String(nilaiMentah),
      pesan: ''
    };
  }
  const teks = String(nilaiMentah).trim();
  if (!teks) {
    return { valid: true, kosong: true, nilai: '', dibulatkan: false, nilaiAsli: '', pesan: '' };
  }
  const norm = teks.replace(',', '.');
  if (!/^-?\d+(?:\.\d+)?$/.test(norm)) {
    return { valid: false, kosong: false, nilai: '', dibulatkan: false, nilaiAsli: teks, pesan: `Bukan angka ("${teks}")` };
  }
  const angka = parseFloat(norm);
  if (isNaN(angka) || !isFinite(angka) || angka < 0 || angka > 100) {
    return { valid: false, kosong: false, nilai: '', dibulatkan: false, nilaiAsli: teks, pesan: `Di luar 0–100 ("${teks}")` };
  }
  const bulat = Math.round(angka);
  return {
    valid: true,
    kosong: false,
    nilai: bulat,
    dibulatkan: Math.abs(angka - bulat) > 1e-9,
    nilaiAsli: teks,
    pesan: ''
  };
}

function saringPesertaUntukVarianLokal(pesertaKelas, varianObj) {
  if (!varianObj || !varianObj.multi_varian) return pesertaKelas.slice();
  const kId = String(varianObj.id_varian || '').trim().toLowerCase();
  const kNama = String(varianObj.nama || '').trim().toLowerCase();
  const kSing = String(varianObj.singkatan || '').trim().toLowerCase();
  return pesertaKelas.filter((sw) => {
    const p = String(sw.id_varian_pilihan || '').trim().toLowerCase();
    if (!p) return false;
    return p === kId || (kNama && p === kNama) || (kSing && p === kSing);
  });
}

function deteksiBarisHeaderDanKolom(matriks) {
  let barisHeader = 0;
  let skorTerbaik = -1;
  const batas = Math.min(12, matriks.length);

  for (let r = 0; r < batas; r++) {
    const row = (matriks[r] || []).map((c) => String(c || '').trim().toLowerCase());
    let skor = 0;
    for (const sel of row) {
      if (!sel) continue;
      if (/\bnama\b/.test(sel)) skor += 4;
      if (/\bnilai\b|\bskor\b|\bhasil\b/.test(sel)) skor += 4;
      if (/\bnisn\b/.test(sel)) skor += 2;
      if (/\bnis\b/.test(sel)) skor += 1;
    }
    if (skor > skorTerbaik) {
      skorTerbaik = skor;
      barisHeader = r;
    }
  }

  const headerRow = matriks[barisHeader] || [];
  let kolNama = -1;
  let kolNilai = -1;
  let kolNisn = -1;
  let kolNis = -1;

  headerRow.forEach((h, idx) => {
    const teks = String(h || '').trim().toLowerCase();
    if (!teks) return;
    if (kolNisn === -1 && teks.includes('nisn')) {
      kolNisn = idx;
      return;
    }
    if (kolNis === -1 && /\bnis\b/.test(teks) && !teks.includes('nisn')) {
      kolNis = idx;
      return;
    }
    if (kolNama === -1 && (teks.includes('nama') || teks === 'siswa')) {
      kolNama = idx;
      return;
    }
    if (kolNilai === -1 && (teks.includes('nilai') || teks.includes('skor') || teks.includes('angka') || teks.includes('akhir'))) {
      kolNilai = idx;
    }
  });

  if (kolNama === -1 && headerRow.length > 1) kolNama = 1;
  if (kolNilai === -1 && headerRow.length > 2) kolNilai = headerRow.length - 1;

  return { barisHeader, kolNama, kolNilai, kolNisn, kolNis };
}

function cocokkanSheetKeKelas(namaSheet, daftarKelas) {
  const normSheet = String(namaSheet || '').toUpperCase().replace(/[^0-9A-Z]/g, '');
  if (!normSheet) return '';
  for (const kl of daftarKelas) {
    const normKls = String(kl.nama_kelas || '').toUpperCase().replace(/[^0-9A-Z]/g, '');
    if (normKls && (normSheet === normKls || normSheet.includes(normKls))) {
      return kl.id_kelas;
    }
  }
  return '';
}

/* ==========================================================================
   HALAMAN UTAMA WIZARD IMPOR NILAI EXCEL GURU
   ========================================================================== */

export function renderHalamanImporNilai(wadah) {
  bersihkan(wadah);

  if (!punyaPeran('standar_penilaian')) {
    wadah.appendChild(
      buatElemen('section', { className: 'kartu' }, [
        buatKotakPesan('bahaya', 'Menu Impor Excel Guru hanya dapat diakses oleh Standar Penilaian dan Admin.')
      ])
    );
    segarkanIkon(wadah);
    return;
  }

  let konteks = null;
  let idKegiatanTerpilih = '';
  let modeImpor = 'satu_kelas'; // 'satu_kelas' | 'multi_sheet'
  let idVarianTerpilih = '';
  let idKelasTerpilih = '';

  let namaFileUnggah = '';
  let workbookSheets = []; // [{ namaSheet, matriks, barisHeader, kolNama, kolNilai, kolNisn, kolNis, idKelasTarget }]
  let petaHasilKelas = []; // [{ namaSheet, idKelas, namaKelas, idVarian, namaVarian, versiKlien, statusSaatIni, baris: [...], tidakAdaDiFile: [...] }]
  let tabPratinjauAktif = 'perlu_dicek'; // 'cocok' | 'perlu_dicek' | 'tidak_cocok'
  let hasilSimpanTerakhir = null;
  let sedangSimpan = false;

  const kepala = buatElemen('header', { className: 'kepala-halaman' }, [
    buatElemen('div', {}, [
      buatElemen('h1', { className: 'judul-halaman', textContent: 'Impor Nilai dari Excel Guru' }),
      buatElemen('p', {
        className: 'subjudul-halaman',
        textContent: 'Unggah file nilai Excel dari guru, cocokkan nama siswa secara bertingkat, periksa pratinjau, lalu simpan sebagai Draft.'
      })
    ]),
    buatElemen('div', { className: 'kelompok-aksi' }, [
      buatElemen('button', {
        type: 'button',
        className: 'tombol tombol-sekunder',
        onClick: unduhContohExcel
      }, [ikonLucide('download'), buatElemen('span', { textContent: 'Unduh Contoh Excel' })]),
      buatElemen('button', {
        type: 'button',
        className: 'tombol tombol-sekunder',
        onClick: () => navigasiKe('#progres')
      }, [ikonLucide('bar-chart-2'), buatElemen('span', { textContent: 'Pantau Progres' })])
    ])
  ]);

  const wadahUtama = buatElemen('div', { style: 'display:flex; flex-direction:column; gap:18px;' });
  wadah.appendChild(kepala);
  wadah.appendChild(wadahUtama);
  segarkanIkon(wadah);

  function unduhContohExcel() {
    try {
      const kelasContoh = (konteks && konteks.kelas && konteks.kelas[0]) ? konteks.kelas[0] : null;
      const peserta = (kelasContoh && konteks.peserta_per_kelas[kelasContoh.id_kelas]) || [];
      const contohBaris = peserta.length > 0
        ? peserta.slice(0, 6).map((sw, idx) => ({
          No: idx + 1,
          NISN: sw.nisn || '',
          Nama: sw.nama,
          Nilai: idx === 2 ? '84.5' : String(78 + (idx * 3))
        }))
        : [
          { No: 1, NISN: '0091234501', Nama: 'Ahmad Fauzi', Nilai: 85 },
          { No: 2, NISN: '0091234502', Nama: 'Budi Santoso', Nilai: '79,5' },
          { No: 3, NISN: '0091234503', Nama: 'Citra Lestari', Nilai: 90 }
        ];
      unduhExcelDariObjek('Contoh_Format_Nilai_Guru.xlsx', kelasContoh ? kelasContoh.nama_kelas : 'Nilai', contohBaris);
      tampilkanToast('Contoh berkas Excel berhasil diunduh.', 'sukses');
    } catch (err) {
      tampilkanToast(err.message || 'Gagal membuat berkas contoh.', 'bahaya');
    }
  }

  function dapatkanVarianTerpilihObj() {
    if (!konteks) return null;
    return (konteks.varian || []).find((v) => v.id_varian === idVarianTerpilih) || null;
  }

  function dapatkanDaftarVarianSesuaiKelas() {
    if (!konteks) return [];
    const listVar = konteks.varian || [];
    if (modeImpor === 'satu_kelas' && idKelasTerpilih) {
      const klsObj = (konteks.kelas || []).find((k) => k.id_kelas === idKelasTerpilih);
      if (klsObj) {
        return listVar.filter((v) => String(v.tingkat) === String(klsObj.tingkat));
      }
    }
    return listVar;
  }

  function jalankanPencocokanSemuaSheet() {
    petaHasilKelas = [];
    if (!konteks || workbookSheets.length === 0) return;

    const daftarKelas = konteks.kelas || [];
    const daftarVarian = konteks.varian || [];
    const varianTargetGlobal = daftarVarian.find((v) => v.id_varian === idVarianTerpilih) || null;

    const sheetDipakai = modeImpor === 'satu_kelas'
      ? [workbookSheets[0]]
      : workbookSheets.filter((s) => Boolean(s.idKelasTarget));

    for (const sh of sheetDipakai) {
      const targetIdKelas = modeImpor === 'satu_kelas' ? idKelasTerpilih : sh.idKelasTarget;
      const kelasObj = daftarKelas.find((k) => k.id_kelas === targetIdKelas);
      if (!kelasObj) continue;

      let varianObj = varianTargetGlobal;
      if (!varianObj || String(varianObj.tingkat) !== String(kelasObj.tingkat)) {
        // Pada mode multi-sheet bila pilihan varian berasal dari tingkat lain, cari varian bernama sama pada tingkat kelas ini
        if (varianTargetGlobal) {
          varianObj = daftarVarian.find(
            (v) => String(v.tingkat) === String(kelasObj.tingkat) && v.nama === varianTargetGlobal.nama
          ) || null;
        }
      }
      if (!varianObj) continue;

      const pesertaKelas = (konteks.peserta_per_kelas && konteks.peserta_per_kelas[kelasObj.id_kelas]) || [];
      const pesertaTarget = saringPesertaUntukVarianLokal(pesertaKelas, varianObj);
      const statusInfo = (konteks.status_input && konteks.status_input[`${varianObj.id_varian}|${kelasObj.id_kelas}`]) || {
        status: 'kosong',
        versi: 0
      };

      const petaNisn = new Map();
      const petaNis = new Map();
      const petaNama = new Map();
      for (const sw of pesertaTarget) {
        const nisnN = normIdentitas(sw.nisn);
        const nisN = normIdentitas(sw.nis);
        const namaN = normNama(sw.nama);
        if (nisnN) petaNisn.set(nisnN, sw);
        if (nisN) petaNis.set(nisN, sw);
        if (namaN) petaNama.set(namaN, sw);
      }

      const barisHasil = [];
      const terpakaiSiswa = new Set();
      const barisDataMulai = sh.barisHeader + 1;

      for (let r = barisDataMulai; r < sh.matriks.length; r++) {
        const row = sh.matriks[r] || [];
        const mentahNama = sh.kolNama >= 0 ? String(row[sh.kolNama] ?? '').trim() : '';
        const mentahNisn = sh.kolNisn >= 0 ? String(row[sh.kolNisn] ?? '').trim() : '';
        const mentahNis = sh.kolNis >= 0 ? String(row[sh.kolNis] ?? '').trim() : '';
        const mentahNilai = sh.kolNilai >= 0 ? row[sh.kolNilai] : '';

        if (!mentahNama && !mentahNisn && !mentahNis && (mentahNilai === '' || mentahNilai === null || mentahNilai === undefined)) {
          continue;
        }

        const parsedNilai = parseNilaiImpor(mentahNilai);

        // Pencocokan bertingkat
        let siswaCocok = null;
        let metode = '';
        let skor = 0;

        const cNisn = normIdentitas(mentahNisn);
        const cNis = normIdentitas(mentahNis);
        if (cNisn && petaNisn.has(cNisn)) {
          siswaCocok = petaNisn.get(cNisn);
          metode = 'NISN tepat';
          skor = 1;
        } else if (cNis && petaNis.has(cNis)) {
          siswaCocok = petaNis.get(cNis);
          metode = 'NIS tepat';
          skor = 1;
        } else if (mentahNama) {
          const cNama = normNama(mentahNama);
          if (petaNama.has(cNama)) {
            siswaCocok = petaNama.get(cNama);
            metode = 'Nama persis';
            skor = 1;
          } else {
            let kandidatTerbaik = null;
            let skorTerbaik = 0;
            for (const sw of pesertaTarget) {
              const sk = hitungKemiripanNama(mentahNama, sw.nama);
              if (sk > skorTerbaik) {
                skorTerbaik = sk;
                kandidatTerbaik = sw;
              }
            }
            if (kandidatTerbaik && skorTerbaik >= 0.55) {
              siswaCocok = kandidatTerbaik;
              metode = `Kemiripan ${Math.round(skorTerbaik * 100)}%`;
              skor = skorTerbaik;
            }
          }
        }

        if (siswaCocok) {
          terpakaiSiswa.add(siswaCocok.id_siswa);
        }

        let kelompok = 'tidak_cocok';
        if (siswaCocok && skor === 1 && parsedNilai.valid) {
          kelompok = 'cocok';
        } else if (siswaCocok || !parsedNilai.valid) {
          // Nilai non-angka atau kecocokan fuzzy selalu masuk ke "Perlu Dicek" agar dapat diperbaiki atau dilewati
          kelompok = 'perlu_dicek';
        }

        barisHasil.push({
          idBaris: `${kelasObj.id_kelas}:${r}`,
          nomorBarisExcel: r + 1,
          namaExcel: mentahNama || '(Tanpa Nama)',
          nisnExcel: mentahNisn,
          nisExcel: mentahNis,
          nilaiMentah: mentahNilai === undefined || mentahNilai === null ? '' : String(mentahNilai).trim(),
          nilaiEdit: parsedNilai.valid ? (parsedNilai.kosong ? '' : String(parsedNilai.nilai)) : String(mentahNilai ?? '').trim(),
          parsedNilai,
          idSiswaDipilih: siswaCocok ? siswaCocok.id_siswa : '',
          namaSiswaSistem: siswaCocok ? siswaCocok.nama : '',
          metode,
          skor,
          kelompok,
          dilewati: false
        });
      }

      const tidakAdaDiFile = pesertaTarget.filter((sw) => !terpakaiSiswa.has(sw.id_siswa));

      petaHasilKelas.push({
        namaSheet: sh.namaSheet,
        idKelas: kelasObj.id_kelas,
        namaKelas: kelasObj.nama_kelas,
        idVarian: varianObj.id_varian,
        namaVarian: varianObj.nama,
        versiKlien: statusInfo.versi || 0,
        statusSaatIni: statusInfo.status || 'kosong',
        pesertaTarget,
        baris: barisHasil,
        tidakAdaDiFile
      });
    }

    // Jika ada item perlu_dicek, fokuskan tab pratinjau ke perlu_dicek terlebih dahulu
    const jumlahPerluDicek = petaHasilKelas.reduce(
      (acc, k) => acc + k.baris.filter((b) => b.kelompok === 'perlu_dicek').length,
      0
    );
    const jumlahCocok = petaHasilKelas.reduce(
      (acc, k) => acc + k.baris.filter((b) => b.kelompok === 'cocok').length,
      0
    );
    if (jumlahPerluDicek > 0) tabPratinjauAktif = 'perlu_dicek';
    else if (jumlahCocok > 0) tabPratinjauAktif = 'cocok';
    else tabPratinjauAktif = 'tidak_cocok';
  }

  async function tanganiUnggahFile(file) {
    if (!file) return;
    if (!window.XLSX) {
      tampilkanToast('Pustaka SheetJS belum termuat. Periksa koneksi internet lalu muat ulang.', 'bahaya');
      return;
    }

    try {
      const buffer = await file.arrayBuffer();
      const wb = window.XLSX.read(buffer, { type: 'array' });
      if (!wb.SheetNames || wb.SheetNames.length === 0) {
        throw new Error('Berkas Excel tidak memiliki lembar kerja (sheet).');
      }

      const daftarKelas = konteks ? (konteks.kelas || []) : [];
      workbookSheets = wb.SheetNames.map((namaSheet) => {
        const ws = wb.Sheets[namaSheet];
        const matriks = window.XLSX.utils.sheet_to_json(ws, { header: 1, defval: '' });
        const deteksi = deteksiBarisHeaderDanKolom(matriks);
        return {
          namaSheet,
          matriks,
          barisHeader: deteksi.barisHeader,
          kolNama: deteksi.kolNama,
          kolNilai: deteksi.kolNilai,
          kolNisn: deteksi.kolNisn,
          kolNis: deteksi.kolNis,
          idKelasTarget: cocokkanSheetKeKelas(namaSheet, daftarKelas)
        };
      });

      namaFileUnggah = file.name;
      hasilSimpanTerakhir = null;
      if (workbookSheets.length > 1 && modeImpor === 'satu_kelas') {
        const banyakCocok = workbookSheets.filter((s) => s.idKelasTarget).length;
        if (banyakCocok > 1) {
          modeImpor = 'multi_sheet';
        }
      }

      jalankanPencocokanSemuaSheet();
      renderHalaman();
      tampilkanToast(`Berkas "${file.name}" terbaca (${workbookSheets.length} lembar kerja).`, 'sukses');
    } catch (err) {
      tampilkanToast(err.message || 'Gagal membaca berkas Excel.', 'bahaya');
    }
  }

  async function kirimImporDraft() {
    if (sedangSimpan || petaHasilKelas.length === 0) return;

    const paketKelas = [];
    const daftarGalatBelumBeress = [];

    for (const pk of petaHasilKelas) {
      if (pk.statusSaatIni === 'final') {
        daftarGalatBelumBeress.push(
          `Kelas ${pk.namaKelas} (${pk.namaVarian}) berstatus Final. Buka kunci terlebih dahulu sebelum mengimpor.`
        );
        continue;
      }

      const petaNilaiSiswa = new Map();
      for (const b of pk.baris) {
        if (b.dilewati) continue;
        if (!b.idSiswaDipilih) continue;
        const cekNilai = parseNilaiImpor(b.nilaiEdit);
        if (!cekNilai.valid) {
          daftarGalatBelumBeress.push(
            `${pk.namaKelas} baris ${b.nomorBarisExcel} (${b.namaExcel}): ${cekNilai.pesan}. Perbaiki angka atau centang Lewati.`
          );
          continue;
        }
        if (cekNilai.kosong) continue;
        petaNilaiSiswa.set(b.idSiswaDipilih, cekNilai.nilai);
      }

      if (petaNilaiSiswa.size > 0) {
        const daftarNilai = [];
        for (const [idSiswa, nilai] of petaNilaiSiswa.entries()) {
          daftarNilai.push({ id_siswa: idSiswa, nilai });
        }
        paketKelas.push({
          id_varian: pk.idVarian,
          id_kelas: pk.idKelas,
          versi_klien: pk.versiKlien,
          daftar_nilai: daftarNilai
        });
      }
    }

    if (daftarGalatBelumBeress.length > 0) {
      tampilkanToast(daftarGalatBelumBeress[0], 'bahaya');
      return;
    }

    if (paketKelas.length === 0) {
      tampilkanToast('Tidak ada nilai valid yang siap disimpan. Periksa pemetaan atau hasil pencocokan.', 'bahaya');
      return;
    }

    sedangSimpan = true;
    renderHalaman();
    try {
      const res = await panggilApi('imporNilaiExcelGuru', {
        id_kegiatan: konteks.kegiatan_terpilih.id_kegiatan,
        paket_kelas: paketKelas
      }, ambilToken());

      hasilSimpanTerakhir = res;
      tampilkanToast(
        `Impor selesai: ${res.jumlah_kelas} kelas (${res.total_berubah} nilai) disimpan sebagai Draft.`,
        'sukses'
      );
      await muatKonteks(false);
    } catch (err) {
      tampilkanToast(err.message || 'Gagal menyimpan hasil impor.', 'bahaya');
    } finally {
      sedangSimpan = false;
      renderHalaman();
    }
  }

  function renderHalaman() {
    bersihkan(wadahUtama);
    if (!konteks) {
      wadahUtama.appendChild(
        buatElemen('div', { className: 'kartu', style: 'flex-direction:row; align-items:center; gap:10px;' }, [
          buatElemen('span', { className: 'pemutar pemutar-kecil', 'aria-hidden': 'true' }),
          buatElemen('span', { textContent: 'Memuat konteks kegiatan dan daftar peserta...' })
        ])
      );
      return;
    }

    const daftarKeg = konteks.kegiatan_dibuka || [];
    const keg = konteks.kegiatan_terpilih || null;

    if (!keg || daftarKeg.length === 0) {
      wadahUtama.appendChild(
        buatElemen('section', { className: 'kartu' }, [
          buatKotakPesan('info', 'Belum ada kegiatan penilaian berstatus Dibuka. Buka kegiatan terlebih dahulu di menu Kegiatan Penilaian.')
        ])
      );
      segarkanIkon(wadahUtama);
      return;
    }

    if (hasilSimpanTerakhir) {
      const pembulatan = hasilSimpanTerakhir.dibulatkan || [];
      const hasilKelas = hasilSimpanTerakhir.hasil_per_kelas || [];
      const kartuHasil = buatElemen('section', { className: 'kartu' }, [
        buatKotakPesan(
          'sukses',
          `Berhasil mengimpor ${hasilSimpanTerakhir.jumlah_kelas} kelas sebagai Draft (${hasilSimpanTerakhir.total_berubah} nilai diperbarui, sumber: impor).`
        ),
        pembulatan.length > 0
          ? buatKotakPesan(
            'info',
            `${pembulatan.length} nilai berdesimal dibulatkan otomatis: ` +
            pembulatan.slice(0, 8).map((d) => `${d.kelas} ${d.nama} (${d.nilai_asli}→${d.nilai_bulat})`).join(', ') +
            (pembulatan.length > 8 ? ` dan ${pembulatan.length - 8} lainnya.` : '.')
          )
          : null,
        buatElemen('div', { className: 'kelompok-aksi' }, [
          ...hasilKelas.slice(0, 3).map((hk) =>
            buatElemen('button', {
              type: 'button',
              className: 'tombol tombol-sekunder',
              onClick: () => navigasiKe(`#nilai/input/${hasilSimpanTerakhir.id_kegiatan}/${hk.id_varian}/${hk.id_kelas}`)
            }, [ikonLucide('edit-3'), buatElemen('span', { textContent: `Buka Tabel ${hk.nama_kelas}` })])
          ),
          buatElemen('button', {
            type: 'button',
            className: 'tombol tombol-utama',
            onClick: () => navigasiKe(`#progres/${hasilSimpanTerakhir.id_kegiatan}`)
          }, [ikonLucide('bar-chart-2'), buatElemen('span', { textContent: 'Pantau Progres Kegiatan' })])
        ])
      ]);
      wadahUtama.appendChild(kartuHasil);
    }

    // Langkah 1: Pilih Kegiatan, Mode & Target
    const daftarKelas = konteks.kelas || [];
    const daftarVarianSesuai = dapatkanDaftarVarianSesuaiKelas();
    if (daftarVarianSesuai.length > 0 && !daftarVarianSesuai.some((v) => v.id_varian === idVarianTerpilih)) {
      idVarianTerpilih = daftarVarianSesuai[0].id_varian;
    }

    const selectKeg = buatElemen('select', {
      className: 'kontrol-input',
      onChange: () => {
        idKegiatanTerpilih = selectKeg.value;
        workbookSheets = [];
        petaHasilKelas = [];
        namaFileUnggah = '';
        muatKonteks(true);
      }
    }, daftarKeg.map((k) =>
      buatElemen('option', { value: k.id_kegiatan, selected: k.id_kegiatan === keg.id_kegiatan, textContent: k.nama })
    ));

    const selectKelasSatu = buatElemen('select', {
      className: 'kontrol-input',
      onChange: () => {
        idKelasTerpilih = selectKelasSatu.value;
        const vList = dapatkanDaftarVarianSesuaiKelas();
        if (vList.length > 0 && !vList.some((v) => v.id_varian === idVarianTerpilih)) {
          idVarianTerpilih = vList[0].id_varian;
        }
        jalankanPencocokanSemuaSheet();
        renderHalaman();
      }
    }, daftarKelas.map((kl) =>
      buatElemen('option', { value: kl.id_kelas, selected: kl.id_kelas === idKelasTerpilih, textContent: `Kelas ${kl.nama_kelas}` })
    ));

    const selectVarian = buatElemen('select', {
      className: 'kontrol-input',
      onChange: () => {
        idVarianTerpilih = selectVarian.value;
        jalankanPencocokanSemuaSheet();
        renderHalaman();
      }
    }, daftarVarianSesuai.map((v) =>
      buatElemen('option', {
        value: v.id_varian,
        selected: v.id_varian === idVarianTerpilih,
        textContent: modeImpor === 'multi_sheet'
          ? `Kelas ${v.tingkat} · ${v.nama}`
          : `${v.nama}${v.multi_varian ? ` (${v.nama_slot})` : ''}`
      })
    ));

    const kartuLangkah1 = buatElemen('section', { className: 'kartu' }, [
      buatElemen('div', { className: 'kepala-kartu' }, [
        buatElemen('div', {}, [
          buatElemen('p', { className: 'kicker-kartu', textContent: 'Langkah 1' }),
          buatElemen('h2', { className: 'judul-kartu', textContent: 'Pilih Kegiatan, Mode Impor & Target Mata Pelajaran' })
        ])
      ]),
      buatElemen('div', { className: 'grid-mode-wizard' }, [
        buatElemen('button', {
          type: 'button',
          className: `kartu-mode-wizard${modeImpor === 'satu_kelas' ? ' aktif' : ''}`,
          onClick: () => {
            modeImpor = 'satu_kelas';
            jalankanPencocokanSemuaSheet();
            renderHalaman();
          }
        }, [
          buatElemen('strong', { textContent: 'Satu Kelas & Satu Mapel' }),
          buatElemen('span', { textContent: 'Cocok untuk file Excel satu lembar kerja untuk satu rombel kelas.' })
        ]),
        buatElemen('button', {
          type: 'button',
          className: `kartu-mode-wizard${modeImpor === 'multi_sheet' ? ' aktif' : ''}`,
          onClick: () => {
            modeImpor = 'multi_sheet';
            jalankanPencocokanSemuaSheet();
            renderHalaman();
          }
        }, [
          buatElemen('strong', { textContent: 'Multi-Lembar Satu File (Banyak Kelas)' }),
          buatElemen('span', { textContent: 'Satu file Excel berisi tab per kelas (mis. 7A, 7B, 7C) untuk satu mata pelajaran.' })
        ])
      ]),
      buatElemen('div', { className: 'grid-pemilih-input' }, [
        buatElemen('div', { className: 'grup-input' }, [
          buatElemen('label', { className: 'label-input', textContent: 'Kegiatan Dibuka' }),
          selectKeg
        ]),
        modeImpor === 'satu_kelas'
          ? buatElemen('div', { className: 'grup-input' }, [
            buatElemen('label', { className: 'label-input', textContent: 'Kelas Target' }),
            selectKelasSatu
          ])
          : null,
        buatElemen('div', { className: 'grup-input' }, [
          buatElemen('label', { className: 'label-input', textContent: 'Mata Pelajaran / Varian' }),
          selectVarian
        ])
      ])
    ]);
    wadahUtama.appendChild(kartuLangkah1);

    // Langkah 2: Unggah Berkas & Pemetaan Kolom
    const inputBerkas = buatElemen('input', {
      type: 'file',
      accept: '.xlsx,.xls,.csv',
      className: 'kontrol-input',
      onChange: (e) => {
        const f = e.target.files && e.target.files[0];
        if (f) tanganiUnggahFile(f);
      }
    });

    const isiLangkah2 = [
      buatElemen('div', { className: 'kepala-kartu' }, [
        buatElemen('div', {}, [
          buatElemen('p', { className: 'kicker-kartu', textContent: 'Langkah 2' }),
          buatElemen('h2', { className: 'judul-kartu', textContent: 'Unggah File Excel Guru & Pemetaan Kolom' })
        ]),
        namaFileUnggah
          ? buatElemen('span', { className: 'teks-status-sukses', textContent: namaFileUnggah })
          : null
      ]),
      buatElemen('div', { className: 'grup-input' }, [
        buatElemen('label', { className: 'label-input', textContent: 'Pilih Berkas (.xlsx, .xls, .csv)' }),
        inputBerkas,
        buatElemen('span', {
          className: 'keterangan-input',
          textContent: 'Kolom Nama dan Nilai terdeteksi otomatis, serta mendukung kolom NISN/NIS opsional untuk pencocokan presisi.'
        })
      ])
    ];

    if (workbookSheets.length > 0) {
      const sheetUtama = workbookSheets[0];
      const maxKolom = (sheetUtama.matriks[sheetUtama.barisHeader] || sheetUtama.matriks[0] || []).length;
      const opsiKolom = [
        buatElemen('option', { value: '-1', textContent: '— Tidak ada / Lewati —' }),
        ...Array.from({ length: maxKolom }, (_, cIdx) => {
          const namaKol = String((sheetUtama.matriks[sheetUtama.barisHeader] || [])[cIdx] || '').trim() || `Kolom ${cIdx + 1}`;
          return buatElemen('option', { value: String(cIdx), textContent: `${cIdx + 1}. ${namaKol}` });
        })
      ];

      const buatPemilihKolom = (label, nilaiSaatIni, onUbah) => {
        const sel = buatElemen('select', {
          className: 'kontrol-input',
          onChange: () => {
            onUbah(Number(sel.value));
            jalankanPencocokanSemuaSheet();
            renderHalaman();
          }
        }, opsiKolom.map((opt) => {
          const klon = opt.cloneNode(true);
          klon.selected = Number(klon.value) === Number(nilaiSaatIni);
          return klon;
        }));
        return buatElemen('div', { className: 'grup-input' }, [
          buatElemen('label', { className: 'label-input', textContent: label }),
          sel
        ]);
      };

      const inputBarisHeader = buatElemen('input', {
        type: 'number',
        min: '1',
        max: '25',
        className: 'kontrol-input',
        value: String(sheetUtama.barisHeader + 1),
        onChange: () => {
          const baru = Math.max(0, (parseInt(inputBarisHeader.value, 10) || 1) - 1);
          for (const sh of workbookSheets) {
            sh.barisHeader = Math.min(baru, Math.max(0, sh.matriks.length - 1));
          }
          jalankanPencocokanSemuaSheet();
          renderHalaman();
        }
      });

      isiLangkah2.push(
        buatElemen('div', { className: 'grid-pemetaan-kolom' }, [
          buatElemen('div', { className: 'grup-input' }, [
            buatElemen('label', { className: 'label-input', textContent: 'Nomor Baris Judul (Header)' }),
            inputBarisHeader
          ]),
          buatPemilihKolom('Kolom Nama Siswa *', sheetUtama.kolNama, (v) => {
            for (const sh of workbookSheets) sh.kolNama = v;
          }),
          buatPemilihKolom('Kolom Nilai *', sheetUtama.kolNilai, (v) => {
            for (const sh of workbookSheets) sh.kolNilai = v;
          }),
          buatPemilihKolom('Kolom NISN (Opsional)', sheetUtama.kolNisn, (v) => {
            for (const sh of workbookSheets) sh.kolNisn = v;
          }),
          buatPemilihKolom('Kolom NIS (Opsional)', sheetUtama.kolNis, (v) => {
            for (const sh of workbookSheets) sh.kolNis = v;
          })
        ])
      );

      if (modeImpor === 'multi_sheet') {
        const tbodySheet = buatElemen('tbody', {}, workbookSheets.map((sh) => {
          const selKls = buatElemen('select', {
            className: 'input-sel-impor',
            onChange: () => {
              sh.idKelasTarget = selKls.value;
              jalankanPencocokanSemuaSheet();
              renderHalaman();
            }
          }, [
            buatElemen('option', { value: '', selected: !sh.idKelasTarget, textContent: '— Abaikan lembar ini —' }),
            ...daftarKelas.map((kl) =>
              buatElemen('option', {
                value: kl.id_kelas,
                selected: kl.id_kelas === sh.idKelasTarget,
                textContent: `Kelas ${kl.nama_kelas}`
              })
            )
          ]);
          return buatElemen('tr', {}, [
            buatElemen('td', { textContent: sh.namaSheet }),
            buatElemen('td', { className: 'kolom-angka', textContent: `${Math.max(0, sh.matriks.length - (sh.barisHeader + 1))} baris` }),
            buatElemen('td', {}, [selKls])
          ]);
        }));

        isiLangkah2.push(
          buatElemen('div', { className: 'pembungkus-tabel' }, [
            buatElemen('table', { className: 'tabel-data' }, [
              buatElemen('thead', {}, [
                buatElemen('tr', {}, [
                  buatElemen('th', { textContent: 'Nama Lembar (Sheet)' }),
                  buatElemen('th', { className: 'kolom-angka', textContent: 'Perkiraan Baris' }),
                  buatElemen('th', { textContent: 'Dipetakan ke Kelas' })
                ])
              ]),
              tbodySheet
            ])
          ])
        );
      }
    }

    wadahUtama.appendChild(buatElemen('section', { className: 'kartu' }, isiLangkah2));

    // Langkah 3 & 4: Pratinjau 3 Kelompok + Siswa Tidak Ada di File + Pembulatan
    if (petaHasilKelas.length > 0) {
      let totalCocok = 0;
      let totalPerluDicek = 0;
      let totalTidakCocok = 0;
      let totalSiswaHilang = 0;
      let totalNilaiGalat = 0;
      const daftarBulatPratinjau = [];
      const daftarFinalTerkunci = [];

      for (const pk of petaHasilKelas) {
        if (pk.statusSaatIni === 'final') {
          daftarFinalTerkunci.push(`${pk.namaKelas} (${pk.namaVarian})`);
        }
        totalSiswaHilang += pk.tidakAdaDiFile.length;
        for (const b of pk.baris) {
          if (b.kelompok === 'cocok') totalCocok += 1;
          else if (b.kelompok === 'perlu_dicek') totalPerluDicek += 1;
          else totalTidakCocok += 1;

          const cek = parseNilaiImpor(b.nilaiEdit);
          if (!b.dilewati && b.idSiswaDipilih && !cek.valid) {
            totalNilaiGalat += 1;
          }
          if (!b.dilewati && b.idSiswaDipilih && cek.valid && !cek.kosong && cek.dibulatkan) {
            daftarBulatPratinjau.push(`${pk.namaKelas} ${b.namaSiswaSistem || b.namaExcel} (${cek.nilaiAsli} → ${cek.nilai})`);
          }
        }
      }

      const isiPratinjau = [
        buatElemen('div', { className: 'kepala-kartu' }, [
          buatElemen('div', {}, [
            buatElemen('p', { className: 'kicker-kartu', textContent: 'Langkah 3 & 4' }),
            buatElemen('h2', { className: 'judul-kartu', textContent: 'Pratinjau Pencocokan Siswa & Validasi Nilai' })
          ])
        ]),
        buatElemen('div', { className: 'grid-kpi' }, [
          buatElemen('article', { className: 'kartu-kpi' }, [
            buatElemen('span', { className: 'label-kpi', textContent: 'Cocok' }),
            buatElemen('span', { className: 'nilai-kpi angka-tabular teks-status-sukses', textContent: String(totalCocok) }),
            buatElemen('span', { className: 'keterangan-kpi', textContent: 'NISN/NIS/Nama persis & nilai valid' })
          ]),
          buatElemen('article', { className: 'kartu-kpi' }, [
            buatElemen('span', { className: 'label-kpi', textContent: 'Perlu Dicek' }),
            buatElemen('span', { className: 'nilai-kpi angka-tabular teks-status-peringatan', textContent: String(totalPerluDicek) }),
            buatElemen('span', { className: 'keterangan-kpi', textContent: `${totalNilaiGalat} nilai non-angka/galat` })
          ]),
          buatElemen('article', { className: 'kartu-kpi' }, [
            buatElemen('span', { className: 'label-kpi', textContent: 'Tidak Cocok' }),
            buatElemen('span', { className: 'nilai-kpi angka-tabular', textContent: String(totalTidakCocok) }),
            buatElemen('span', { className: 'keterangan-kpi', textContent: 'Dapat dipasangkan manual atau dilewati' })
          ]),
          buatElemen('article', { className: 'kartu-kpi' }, [
            buatElemen('span', { className: 'label-kpi', textContent: 'Tidak Ada di File' }),
            buatElemen('span', { className: 'nilai-kpi angka-tabular', textContent: String(totalSiswaHilang) }),
            buatElemen('span', { className: 'keterangan-kpi', textContent: 'Tetap dibiarkan kosong' })
          ])
        ])
      ];

      if (daftarFinalTerkunci.length > 0) {
        isiPratinjau.push(
          buatKotakPesan(
            'bahaya',
            `Kelas berikut sudah berstatus Final: ${daftarFinalTerkunci.join(', ')}. Buka kunci terlebih dahulu di menu Input Nilai / Progres sebelum menyimpan impor.`
          )
        );
      }

      if (totalNilaiGalat > 0) {
        isiPratinjau.push(
          buatKotakPesan(
            'bahaya',
            `Ditemukan ${totalNilaiGalat} baris dengan nilai non-angka atau di luar 0–100 (ditandai merah pada tab "Perlu Dicek"). Perbaiki angka langsung atau centang "Lewati" sebelum menyimpan.`
          )
        );
      }

      if (daftarBulatPratinjau.length > 0) {
        isiPratinjau.push(
          buatKotakPesan(
            'info',
            `${daftarBulatPratinjau.length} nilai berdesimal akan dibulatkan otomatis saat disimpan: ${daftarBulatPratinjau.slice(0, 6).join(', ')}` +
            (daftarBulatPratinjau.length > 6 ? `, dan ${daftarBulatPratinjau.length - 6} lainnya.` : '.')
          )
        );
      }

      // Tab kelompok pratinjau
      const tabs = buatElemen('div', { className: 'bar-tab', style: 'margin-bottom:4px;' }, [
        buatElemen('button', {
          type: 'button',
          className: `tombol-tab${tabPratinjauAktif === 'perlu_dicek' ? ' aktif' : ''}`,
          onClick: () => { tabPratinjauAktif = 'perlu_dicek'; renderHalaman(); }
        }, [buatElemen('span', { textContent: `Perlu Dicek (${totalPerluDicek})` })]),
        buatElemen('button', {
          type: 'button',
          className: `tombol-tab${tabPratinjauAktif === 'cocok' ? ' aktif' : ''}`,
          onClick: () => { tabPratinjauAktif = 'cocok'; renderHalaman(); }
        }, [buatElemen('span', { textContent: `Cocok (${totalCocok})` })]),
        buatElemen('button', {
          type: 'button',
          className: `tombol-tab${tabPratinjauAktif === 'tidak_cocok' ? ' aktif' : ''}`,
          onClick: () => { tabPratinjauAktif = 'tidak_cocok'; renderHalaman(); }
        }, [buatElemen('span', { textContent: `Tidak Cocok (${totalTidakCocok})` })])
      ]);
      isiPratinjau.push(tabs);

      // Tabel baris pada tab aktif
      const tbodyPratinjau = buatElemen('tbody');
      let adaBarisTab = false;

      for (const pk of petaHasilKelas) {
        for (const b of pk.baris) {
          if (b.kelompok !== tabPratinjauAktif) continue;
          adaBarisTab = true;

          const cekNilai = parseNilaiImpor(b.nilaiEdit);
          const bermasalah = !b.dilewati && !cekNilai.valid;

          const selSiswa = buatElemen('select', {
            className: 'input-sel-impor',
            disabled: b.dilewati,
            onChange: () => {
              b.idSiswaDipilih = selSiswa.value;
              const swObj = pk.pesertaTarget.find((s) => s.id_siswa === selSiswa.value);
              b.namaSiswaSistem = swObj ? swObj.nama : '';
            }
          }, [
            buatElemen('option', { value: '', selected: !b.idSiswaDipilih, textContent: '— Pilih siswa kelas —' }),
            ...pk.pesertaTarget.map((sw) =>
              buatElemen('option', {
                value: sw.id_siswa,
                selected: sw.id_siswa === b.idSiswaDipilih,
                textContent: `${sw.nama}${sw.nisn ? ` (${sw.nisn})` : ''}`
              })
            )
          ]);

          const inputNilaiEdit = buatElemen('input', {
            type: 'text',
            inputmode: 'decimal',
            className: `input-sel-impor angka-tabular${bermasalah ? ' input-nilai-galat' : ''}`,
            style: 'width:92px; min-width:84px;',
            disabled: b.dilewati,
            value: b.nilaiEdit,
            onInput: () => {
              b.nilaiEdit = inputNilaiEdit.value;
              const validasiBaru = parseNilaiImpor(b.nilaiEdit);
              tr.classList.toggle('baris-bermasalah', !b.dilewati && !validasiBaru.valid);
              inputNilaiEdit.classList.toggle('input-nilai-galat', !b.dilewati && !validasiBaru.valid);
              elKet.textContent = b.dilewati
                ? 'Dilewati'
                : (!validasiBaru.valid
                  ? validasiBaru.pesan
                  : (validasiBaru.kosong
                    ? 'Nilai kosong (dilewati)'
                    : `${b.metode || 'Manual'}${validasiBaru.dibulatkan ? ` · dibulatkan → ${validasiBaru.nilai}` : ''}`));
            }
          });

          const cekLewati = buatElemen('input', {
            type: 'checkbox',
            checked: b.dilewati,
            onChange: () => {
              b.dilewati = cekLewati.checked;
              renderHalaman();
            }
          });

          const elKet = buatElemen('span', {
            className: bermasalah ? 'teks-status-bahaya' : 'teks-sekunder-kecil',
            textContent: b.dilewati
              ? 'Dilewati'
              : (!cekNilai.valid
                ? cekNilai.pesan
                : (cekNilai.kosong
                  ? 'Kosong'
                  : `${b.metode || 'Manual'}${cekNilai.dibulatkan ? ` · dibulatkan → ${cekNilai.nilai}` : ''}`))
          });

          const tr = buatElemen('tr', {
            className: bermasalah ? 'baris-bermasalah' : ''
          }, [
            buatElemen('td', { textContent: `${pk.namaKelas} · brs ${b.nomorBarisExcel}` }),
            buatElemen('td', {}, [
              buatElemen('div', { textContent: b.namaExcel }),
              b.nisnExcel || b.nisExcel
                ? buatElemen('div', {
                  className: 'teks-sekunder-kecil angka-tabular',
                  textContent: [b.nisnExcel ? `NISN: ${b.nisnExcel}` : '', b.nisExcel ? `NIS: ${b.nisExcel}` : ''].filter(Boolean).join(' · ')
                })
                : null
            ]),
            buatElemen('td', {}, [selSiswa]),
            buatElemen('td', {}, [inputNilaiEdit]),
            buatElemen('td', {}, [elKet]),
            buatElemen('td', {}, [
              buatElemen('label', { className: 'item-centang', style: 'padding:4px 8px; font-size:12.5px;' }, [
                cekLewati,
                buatElemen('span', { textContent: 'Lewati' })
              ])
            ])
          ]);

          tbodyPratinjau.appendChild(tr);
        }
      }

      if (adaBarisTab) {
        isiPratinjau.push(
          buatElemen('div', { className: 'pembungkus-tabel' }, [
            buatElemen('table', { className: 'tabel-data' }, [
              buatElemen('thead', {}, [
                buatElemen('tr', {}, [
                  buatElemen('th', { textContent: 'Kelas / Baris' }),
                  buatElemen('th', { textContent: 'Data di File Excel' }),
                  buatElemen('th', { textContent: 'Siswa di E-Nilai' }),
                  buatElemen('th', { textContent: 'Nilai' }),
                  buatElemen('th', { textContent: 'Status / Catatan' }),
                  buatElemen('th', { textContent: 'Aksi' })
                ])
              ]),
              tbodyPratinjau
            ])
          ])
        );
      } else {
        isiPratinjau.push(
          buatKotakPesan('info', 'Tidak ada baris pada kelompok tab ini.')
        );
      }

      // Daftar siswa kelas yang tidak ada di file
      if (totalSiswaHilang > 0) {
        const rincianHilang = [];
        for (const pk of petaHasilKelas) {
          for (const sw of pk.tidakAdaDiFile) {
            rincianHilang.push(`${pk.namaKelas}: ${sw.nama}`);
          }
        }
        isiPratinjau.push(
          buatKotakPesan(
            'peringatan',
            `${totalSiswaHilang} siswa kelas tidak ditemukan di file Excel (tetap dibiarkan kosong): ` +
            rincianHilang.slice(0, 10).join(', ') +
            (rincianHilang.length > 10 ? `, dan ${rincianHilang.length - 10} lainnya.` : '.')
          )
        );
      }

      // Tombol simpan Draft
      isiPratinjau.push(
        buatElemen('div', { className: 'bilah-aksi-input' }, [
          buatElemen('span', {
            className: 'teks-sekunder-kecil',
            textContent: 'Hasil impor selalu disimpan sebagai Draft (sumber: impor). Guru atau Standar Penilaian tetap dapat meninjau sebelum Kirim Final.'
          }),
          buatElemen('button', {
            type: 'button',
            className: 'tombol tombol-utama',
            disabled: sedangSimpan || daftarFinalTerkunci.length > 0 || totalNilaiGalat > 0,
            onClick: kirimImporDraft
          }, [
            ikonLucide('upload-cloud'),
            buatElemen('span', { textContent: sedangSimpan ? 'Menyimpan Impor...' : 'Simpan Hasil Impor sebagai Draft' })
          ])
        ])
      );

      wadahUtama.appendChild(buatElemen('section', { className: 'kartu' }, isiPratinjau));
    }

    segarkanIkon(wadahUtama);
  }

  async function muatKonteks(resetPilihan = true) {
    renderHalaman();
    try {
      konteks = await panggilApi('ambilKonteksImporExcel', { id_kegiatan: idKegiatanTerpilih }, ambilToken());
      if (!wadahUtama.isConnected) return;

      if (konteks.kegiatan_terpilih) {
        idKegiatanTerpilih = konteks.kegiatan_terpilih.id_kegiatan;
      }
      if (resetPilihan) {
        const kelasPertama = (konteks.kelas || [])[0];
        if (kelasPertama && !idKelasTerpilih) idKelasTerpilih = kelasPertama.id_kelas;
        const vList = dapatkanDaftarVarianSesuaiKelas();
        if (vList.length > 0 && !idVarianTerpilih) idVarianTerpilih = vList[0].id_varian;
      }
      if (workbookSheets.length > 0) {
        jalankanPencocokanSemuaSheet();
      }
      renderHalaman();
    } catch (err) {
      if (!wadahUtama.isConnected) return;
      bersihkan(wadahUtama);
      wadahUtama.appendChild(buatKotakPesan('bahaya', err.message || 'Gagal memuat konteks impor Excel.'));
      segarkanIkon(wadahUtama);
    }
  }

  muatKonteks(true);
}
