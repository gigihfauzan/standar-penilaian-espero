/**
 * js/pages/arsip.js
 * Halaman Arsip Kegiatan Penilaian (Tahap 6A):
 * - Daftar kegiatan dikelompokkan menurut Tahun Ajaran, Semester, dan Status (Siap Diarsipkan vs Diarsipkan)
 * - Wizard "Arsipkan Kegiatan" bertahap: Snapshot JSON terkompres (.json.gz), Excel arsip terpadu (Lembar Kelas,
 *   Paralel, Rekapitulasi, dan Grafik Gambar), opsi PDF arsip (bawaan mati), unggah bertahap (chunked), & finalisasi
 * - Pembuka Snapshot Arsip mode hanya-baca dengan spanduk jelas ("ARSIP — Mode Hanya Baca")
 * - Verifikasi integritas SHA-256, unduh berkas dari Drive, tampil/sembunyikan arsip usang, serta buka kembali arsip oleh Admin
 */

import { ambilPengaturanSekolah, ambilToken, punyaPeran } from '../auth.js';
import { panggilApi } from '../api.js';
import { hasilkanExcelArsipTerpadu } from '../laporan/generator-excel.js';
import { hasilkanPdfLaporan, unduhBlobFile } from '../laporan/generator-pdf.js';
import {
  renderPratinjauCetak,
  renderPratinjauGrafik,
  renderPratinjauLaporanSiswa
} from '../laporan/pratinjau-cetak.js';
import {
  renderGrafikPembandingSiswaDataUrl,
  renderPaketGambarGrafik
} from '../laporan/renderer-grafik-cetak.js';
import {
  bersihkan,
  buatElemen,
  buatKotakPesan,
  ikonLucide,
  segarkanIkon,
  tampilkanModal,
  tampilkanToast
} from '../ui.js';

const UKURAN_CHUNK_BASE64 = 60000;

const LABEL_JENIS_ARSIP = {
  snapshot_json: 'Snapshot Data (.json.gz)',
  excel_arsip: 'Excel Terpadu (.xlsx)',
  pdf_arsip: 'PDF Arsip (.pdf)'
};

const LABEL_STATUS_KEGIATAN = {
  dibuka: 'Dibuka',
  dikunci: 'Dikunci',
  diarsipkan: 'Diarsipkan'
};

const LABEL_VERIFIKASI = {
  terverifikasi: 'Terverifikasi',
  rusak: 'Integritas Gagal',
  file_hilang: 'Berkas Hilang'
};

function formatUkuranByte(byte) {
  const n = Number(byte) || 0;
  if (n <= 0) return '-';
  if (n < 1024) return `${n} B`;
  if (n < 1024 * 1024) return `${(n / 1024).toFixed(1)} KB`;
  return `${(n / (1024 * 1024)).toFixed(2)} MB`;
}

function uint8KeBase64(bytes) {
  const chunkSize = 0x8000;
  const bagian = [];
  for (let i = 0; i < bytes.length; i += chunkSize) {
    bagian.push(String.fromCharCode.apply(null, bytes.subarray(i, i + chunkSize)));
  }
  return btoa(bagian.join(''));
}

function base64KeBlob(base64, mimeType) {
  const binary = atob(base64);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) {
    bytes[i] = binary.charCodeAt(i);
  }
  return new Blob([bytes], { type: mimeType || 'application/octet-stream' });
}

async function hitungSha256HexBuffer(arrayBuffer) {
  if (window.crypto && window.crypto.subtle) {
    const hashBuf = await window.crypto.subtle.digest('SHA-256', arrayBuffer);
    return Array.from(new Uint8Array(hashBuf))
      .map((b) => b.toString(16).padStart(2, '0'))
      .join('');
  }
  return '';
}

function renderStatusMemuat(wadah, pesan = 'Memuat data arsip kegiatan...') {
  bersihkan(wadah);
  wadah.appendChild(
    buatElemen('div', { className: 'kartu', style: 'display:flex; align-items:center; gap:10px;' }, [
      buatElemen('span', { className: 'pemutar pemutar-kecil', 'aria-hidden': 'true' }),
      buatElemen('span', { textContent: pesan })
    ])
  );
}

/**
 * Mengunggah Blob ke Google Drive melalui sesi chunked Apps Script.
 */
async function unggahBlobBertahapKeDrive({
  idKegiatan,
  namaFile,
  mimeType,
  jenisArsip,
  blob,
  onProgress
}) {
  const buffer = await blob.arrayBuffer();
  const bytes = new Uint8Array(buffer);
  const checksumSha = await hitungSha256HexBuffer(buffer);
  const base64Total = uint8KeBase64(bytes);

  const potongan = [];
  for (let i = 0; i < base64Total.length; i += UKURAN_CHUNK_BASE64) {
    potongan.push(base64Total.slice(i, i + UKURAN_CHUNK_BASE64));
  }
  if (potongan.length === 0) {
    throw new Error(`Berkas "${namaFile}" kosong sehingga tidak dapat diunggah.`);
  }

  const mulai = await panggilApi(
    'mulaiUnggahChunkDrive',
    {
      id_kegiatan: idKegiatan,
      nama_file: namaFile,
      mime_type: mimeType,
      total_chunk: potongan.length,
      ukuran_total: bytes.length,
      jenis_arsip: jenisArsip,
      checksum_sha256: checksumSha
    },
    ambilToken()
  );

  for (let idx = 0; idx < potongan.length; idx++) {
    if (typeof onProgress === 'function') {
      onProgress(idx + 1, potongan.length);
    }
    await panggilApi(
      'kirimChunkDrive',
      {
        id_unggah: mulai.id_unggah,
        indeks: idx,
        isi_base64: potongan[idx]
      },
      ambilToken()
    );
  }

  return panggilApi(
    'selesaikanUnggahChunkDrive',
    { id_unggah: mulai.id_unggah },
    ambilToken()
  );
}

/**
 * Modal Wizard "Arsipkan Kegiatan" dengan indikator kemajuan langkah demi langkah.
 */
function bukaModalArsipkanKegiatan({ kegiatan, onSelesai }) {
  const wadahPesan = buatElemen('div');
  const cbKunciOtomatis = buatElemen('input', {
    type: 'checkbox',
    checked: kegiatan.status === 'dikunci',
    disabled: kegiatan.status === 'dikunci'
  });
  const cbSertakanPdf = buatElemen('input', {
    type: 'checkbox',
    checked: false
  });

  const langkahStatus = [
    { id: 'snapshot', label: '1. Buat snapshot terkompres (.json.gz) & hitung mesin', status: 'menunggu' },
    { id: 'excel', label: '2. Susun grafik & berkas Excel terpadu di browser', status: 'menunggu' },
    { id: 'unggah', label: '3. Unggah berkas arsip ke Google Drive secara bertahap', status: 'menunggu' },
    { id: 'final', label: '4. Finalkan status kegiatan menjadi Diarsipkan', status: 'menunggu' }
  ];

  const wadahLangkah = buatElemen('div', { className: 'progres-bertahap' });
  const barProgres = buatElemen('div', { className: 'isi-bar-progres', style: 'width:0%;' });
  const teksDetailProgres = buatElemen('div', {
    className: 'teks-sekunder-kecil',
    textContent: 'Siap memulai proses pengarsipan.'
  });

  function perbaruiTampilanLangkah(persen, detail) {
    bersihkan(wadahLangkah);
    for (const l of langkahStatus) {
      const ikon = l.status === 'selesai'
        ? 'check-circle-2'
        : l.status === 'berjalan'
          ? 'loader-2'
          : l.status === 'gagal'
            ? 'x-circle'
            : 'circle';
      wadahLangkah.appendChild(
        buatElemen('div', { className: `item-langkah-progres status-${l.status}` }, [
          ikonLucide(ikon, l.status === 'berjalan' ? 'ikon-berputar' : ''),
          buatElemen('span', { textContent: l.label })
        ])
      );
    }
    barProgres.style.width = `${Math.max(0, Math.min(100, persen))}%`;
    if (detail) teksDetailProgres.textContent = detail;
    segarkanIkon(wadahLangkah);
  }

  perbaruiTampilanLangkah(0, 'Siap memulai proses pengarsipan.');

  const isi = buatElemen('div', { style: 'display:flex; flex-direction:column; gap:14px;' }, [
    wadahPesan,
    buatKotakPesan(
      'info',
      `Kegiatan "${kegiatan.nama}" akan dibuatkan snapshot data terkompres (.json.gz) serta berkas Excel lengkap seluruh kelas, paralel, rekapitulasi, dan grafik gambar ke folder Drive E-Nilai/ARSIP.`
    ),
    kegiatan.status === 'dibuka'
      ? buatElemen('label', { className: 'kotak-opsi-centang' }, [
          cbKunciOtomatis,
          buatElemen('span', { className: 'kotak-opsi-centang-teks' }, [
            buatElemen('strong', { textContent: 'Kunci kegiatan otomatis sebelum mengarsipkan' }),
            buatElemen('span', { textContent: 'Kegiatan masih berstatus Dibuka. Centang agar sistem mengunci input nilai terlebih dahulu.' })
          ])
        ])
      : null,
    buatElemen('label', { className: 'kotak-opsi-centang' }, [
      cbSertakanPdf,
      buatElemen('span', { className: 'kotak-opsi-centang-teks' }, [
        buatElemen('strong', { textContent: 'Sertakan salinan PDF Lembar Kelas (opsional)' }),
        buatElemen('span', { textContent: 'Bawaan mati agar proses lebih cepat dan hemat ruang Google Drive. Berkas Excel arsip sudah siap cetak A4/F4.' })
      ])
    ]),
    buatElemen('div', { className: 'kotak-progres-6a' }, [
      buatElemen('div', { className: 'jalur-bar-progres' }, [barProgres]),
      teksDetailProgres,
      wadahLangkah
    ])
  ]);

  let sedangProses = false;
  const tombolBatal = buatElemen('button', {
    type: 'button',
    className: 'tombol tombol-sekunder',
    onClick: () => {
      if (!sedangProses) modal.tutup();
    }
  }, [buatElemen('span', { textContent: 'Tutup' })]);

  const tombolMulai = buatElemen('button', {
    type: 'button',
    className: 'tombol tombol-utama',
    onClick: async () => {
      if (sedangProses) return;
      bersihkan(wadahPesan);

      if (kegiatan.status === 'dibuka' && !cbKunciOtomatis.checked) {
        wadahPesan.appendChild(buatKotakPesan('bahaya', 'Centang opsi penguncian otomatis atau kunci kegiatan terlebih dahulu di menu Kegiatan Penilaian.'));
        segarkanIkon(wadahPesan);
        return;
      }

      sedangProses = true;
      tombolMulai.disabled = true;
      tombolBatal.disabled = true;

      try {
        // Langkah 1: Snapshot JSON terkompres + hasil mesin terpusat
        langkahStatus[0].status = 'berjalan';
        perbaruiTampilanLangkah(12, 'Memvalidasi nilai final dan membuat snapshot terkompres di server...');
        const resMulai = await panggilApi(
          'mulaiArsipKegiatan',
          {
            id_kegiatan: kegiatan.id_kegiatan,
            kunci_dulu: cbKunciOtomatis.checked
          },
          ambilToken()
        );
        langkahStatus[0].status = 'selesai';

        // Langkah 2: Render Grafik PNG & Susun Excel Arsip Terpadu (pakai generator Tahap 5A/5B)
        langkahStatus[1].status = 'berjalan';
        perbaruiTampilanLangkah(28, 'Merender gambar grafik rekapitulasi...');
        const dataArsipExcel = resMulai.data_arsip_excel || {};
        let paketGambar = [];
        try {
          if (typeof window.Chart === 'function' && Object.keys(dataArsipExcel.grafik_per_tingkat || {}).length > 0) {
            paketGambar = renderPaketGambarGrafik(
              {
                kegiatan: dataArsipExcel.kegiatan,
                tahun_ajaran_nama: dataArsipExcel.tahun_ajaran_nama,
                grafik_per_tingkat: dataArsipExcel.grafik_per_tingkat
              },
              { sertakanKetuntasan: true, sertakanRombel: true }
            );
          }
        } catch {
          paketGambar = [];
        }

        const peng = ambilPengaturanSekolah();
        const opsiCetak = {
          kertas: peng.laporan_kertas_default || 'F4',
          tampilLogo: peng.laporan_tampil_logo_default !== false,
          tampilAlamat: peng.laporan_tampil_alamat_default !== false,
          nomorHalaman: peng.laporan_nomor_halaman_default !== false,
          tandaVarian: peng.laporan_tanda_varian_default !== false,
          sertakanRombel: true
        };

        const hasilExcel = await hasilkanExcelArsipTerpadu(
          dataArsipExcel,
          paketGambar,
          opsiCetak,
          (persen, teks) => {
            perbaruiTampilanLangkah(30 + Math.round((persen / 100) * 28), teks);
          }
        );

        let hasilPdf = null;
        if (cbSertakanPdf.checked && (dataArsipExcel.daftar_lembar || []).length > 0) {
          perbaruiTampilanLangkah(60, 'Menyusun PDF Lembar Kelas opsional...');
          hasilPdf = await hasilkanPdfLaporan(
            {
              ...dataArsipExcel,
              jenis_laporan: 'kelas',
              label_cakupan: 'Semua Kelas'
            },
            { ...opsiCetak, orientasi: 'portrait' },
            (persen, teks) => {
              perbaruiTampilanLangkah(58 + Math.round((persen / 100) * 10), teks);
            }
          );
        }
        langkahStatus[1].status = 'selesai';

        // Langkah 3: Unggah berkas secara bertahap (chunked)
        langkahStatus[2].status = 'berjalan';
        perbaruiTampilanLangkah(68, `Mengunggah ${hasilExcel.namaFile} ke Google Drive...`);
        await unggahBlobBertahapKeDrive({
          idKegiatan: kegiatan.id_kegiatan,
          namaFile: resMulai.nama_file_excel_target || hasilExcel.namaFile,
          mimeType: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
          jenisArsip: 'excel_arsip',
          blob: hasilExcel.blob,
          onProgress: (ke, total) => {
            const p = 68 + Math.round((ke / total) * (hasilPdf ? 14 : 22));
            perbaruiTampilanLangkah(p, `Mengunggah Excel arsip bagian ${ke} dari ${total}...`);
          }
        });

        if (hasilPdf) {
          const namaPdfArsip = (resMulai.nama_file_excel_target || hasilExcel.namaFile).replace(/\.xlsx$/i, '.pdf');
          await unggahBlobBertahapKeDrive({
            idKegiatan: kegiatan.id_kegiatan,
            namaFile: namaPdfArsip,
            mimeType: 'application/pdf',
            jenisArsip: 'pdf_arsip',
            blob: hasilPdf.blob,
            onProgress: (ke, total) => {
              const p = 82 + Math.round((ke / total) * 8);
              perbaruiTampilanLangkah(p, `Mengunggah PDF arsip bagian ${ke} dari ${total}...`);
            }
          });
        }
        langkahStatus[2].status = 'selesai';

        // Langkah 4: Finalisasi status kegiatan menjadi "diarsipkan"
        langkahStatus[3].status = 'berjalan';
        perbaruiTampilanLangkah(94, 'Memfinalkan status kegiatan menjadi Diarsipkan...');
        await panggilApi(
          'finalisasiArsipKegiatan',
          { id_kegiatan: kegiatan.id_kegiatan },
          ambilToken()
        );
        langkahStatus[3].status = 'selesai';
        perbaruiTampilanLangkah(100, 'Pengarsipan selesai! Seluruh berkas tersimpan di Google Drive.');

        tampilkanToast(`Kegiatan "${kegiatan.nama}" berhasil diarsipkan.`, 'sukses');
        sedangProses = false;
        modal.tutup();
        if (typeof onSelesai === 'function') await onSelesai();
      } catch (err) {
        const idxBerjalan = langkahStatus.findIndex((l) => l.status === 'berjalan');
        if (idxBerjalan >= 0) langkahStatus[idxBerjalan].status = 'gagal';
        perbaruiTampilanLangkah(0, err.message || 'Proses pengarsipan terhenti.');
        wadahPesan.appendChild(buatKotakPesan('bahaya', err.message || 'Gagal mengarsipkan kegiatan.'));
        segarkanIkon(wadahPesan);
        sedangProses = false;
        tombolMulai.disabled = false;
        tombolBatal.disabled = false;
      }
    }
  }, [ikonLucide('archive'), buatElemen('span', { textContent: 'Mulai Arsipkan' })]);

  const modal = tampilkanModal({
    judul: `Arsipkan Kegiatan: ${kegiatan.nama}`,
    isi,
    lebar: true,
    kaki: [tombolBatal, tombolMulai]
  });
}

/**
 * Modal khusus Admin untuk membuka kembali kegiatan berstatus Diarsipkan -> Dikunci.
 */
function bukaModalBukaKembaliArsip({ kegiatan, onSelesai }) {
  const wadahPesan = buatElemen('div');
  const inputAlasan = buatElemen('textarea', {
    className: 'kontrol-input',
    rows: 3,
    placeholder: 'Jelaskan alasan pembukaan kembali arsip (minimal 10 karakter)...'
  });

  const isi = buatElemen('div', { style: 'display:flex; flex-direction:column; gap:14px;' }, [
    wadahPesan,
    buatKotakPesan(
      'peringatan',
      `Kegiatan "${kegiatan.nama}" akan dikembalikan ke status Dikunci. Arsip lama akan ditandai sebagai "Usang" (tidak dihapus dari Drive) agar riwayat tetap terjaga.`
    ),
    buatElemen('div', { className: 'grup-input' }, [
      buatElemen('label', { className: 'label-input', textContent: 'Alasan Pembukaan Arsip (wajib, minimal 10 karakter) *' }),
      inputAlasan
    ])
  ]);

  let sedangProses = false;
  const tombolSimpan = buatElemen('button', {
    type: 'button',
    className: 'tombol tombol-bahaya',
    onClick: async () => {
      if (sedangProses) return;
      bersihkan(wadahPesan);
      const alasan = inputAlasan.value.trim();
      if (alasan.length < 10) {
        wadahPesan.appendChild(buatKotakPesan('bahaya', 'Tuliskan alasan minimal 10 karakter.'));
        segarkanIkon(wadahPesan);
        return;
      }
      sedangProses = true;
      tombolSimpan.disabled = true;
      try {
        await panggilApi(
          'bukaKembaliArsipKegiatan',
          { id_kegiatan: kegiatan.id_kegiatan, alasan },
          ambilToken()
        );
        modal.tutup();
        tampilkanToast(`Arsip "${kegiatan.nama}" dibuka kembali ke status Dikunci.`, 'sukses');
        if (typeof onSelesai === 'function') await onSelesai();
      } catch (err) {
        wadahPesan.appendChild(buatKotakPesan('bahaya', err.message || 'Gagal membuka kembali arsip.'));
        segarkanIkon(wadahPesan);
        sedangProses = false;
        tombolSimpan.disabled = false;
      }
    }
  }, [ikonLucide('unlock'), buatElemen('span', { textContent: 'Buka Kembali ke Dikunci' })]);

  const modal = tampilkanModal({
    judul: 'Buka Kembali Arsip (Admin)',
    isi,
    kaki: [
      buatElemen('button', {
        type: 'button',
        className: 'tombol tombol-sekunder',
        onClick: () => modal.tutup()
      }, [buatElemen('span', { textContent: 'Batal' })]),
      tombolSimpan
    ]
  });
}

/**
 * Penampil Snapshot Arsip dalam Mode Hanya-Baca.
 */
function renderPenampilSnapshotArsip({ wadah, state, onKembali }) {
  bersihkan(wadah);
  const snap = state.snapshotAktif;
  if (!snap) return;

  const arsipMeta = snap.arsip || {};
  const manifest = snap.manifest || {};
  const hm = snap.hasil_mesin || {};
  const keg = hm.kegiatan || {};
  const peng = ambilPengaturanSekolah();
  const opsiPratinjau = {
    kertas: peng.laporan_kertas_default || 'F4',
    orientasi: state.subTabSnapshot === 'rekap' || state.subTabSnapshot === 'grafik' ? 'landscape' : 'portrait',
    tampilLogo: peng.laporan_tampil_logo_default !== false,
    tampilAlamat: peng.laporan_tampil_alamat_default !== false,
    nomorHalaman: peng.laporan_nomor_halaman_default !== false,
    tandaVarian: peng.laporan_tanda_varian_default !== false,
    tandaBelumFinal: false
  };

  // Spanduk jelas hanya-baca
  wadah.appendChild(
    buatElemen('div', { className: 'spanduk-arsip-hanya-baca' }, [
      buatElemen('div', { className: 'spanduk-arsip-kiri' }, [
        ikonLucide('archive'),
        buatElemen('div', {}, [
          buatElemen('strong', { textContent: `ARSIP — Mode Hanya Baca (${keg.nama || arsipMeta.nama_file})` }),
          buatElemen('div', {
            className: 'teks-sekunder-kecil',
            textContent: `Snapshot ${arsipMeta.nama_file || '-'} · Waktu arsip: ${manifest.waktu_snapshot || arsipMeta.waktu || '-'} · SHA-256: ${String(arsipMeta.checksum || '').slice(0, 16)}...`
          })
        ])
      ]),
      buatElemen('button', {
        type: 'button',
        className: 'tombol tombol-sekunder',
        onClick: onKembali
      }, [ikonLucide('arrow-left'), buatElemen('span', { textContent: 'Kembali ke Daftar Arsip' })])
    ])
  );

  // Navigasi sub-tab snapshot
  const subTabs = [
    { id: 'kelas', label: 'Lembar Kelas', ikon: 'table-2' },
    { id: 'paralel', label: 'Lembar Paralel', ikon: 'list-ordered' },
    { id: 'rekap', label: 'Rekapitulasi', ikon: 'grid-3x3' },
    { id: 'grafik', label: 'Grafik', ikon: 'bar-chart-3' },
    { id: 'siswa', label: 'Laporan per Siswa', ikon: 'user-check' }
  ];

  const bilahTab = buatElemen('div', { className: 'bilah-tab tab-arsip-lihat' },
    subTabs.map((t) =>
      buatElemen('button', {
        type: 'button',
        className: `tombol-tab${state.subTabSnapshot === t.id ? ' aktif' : ''}`,
        onClick: () => {
          state.subTabSnapshot = t.id;
          state.indeksLembarSnapshot = 0;
          renderPenampilSnapshotArsip({ wadah, state, onKembali });
        }
      }, [ikonLucide(t.ikon), buatElemen('span', { textContent: t.label })])
    )
  );
  wadah.appendChild(bilahTab);

  const wadahIsi = buatElemen('div');
  wadah.appendChild(wadahIsi);

  const tingkatList = keg.tingkat_peserta || Object.keys(hm.lembar_paralel_per_tingkat || {});
  const daftarLembar = (hm.daftar_kelas || [])
    .map((kl) => hm.lembar_per_kelas && hm.lembar_per_kelas[kl.id_kelas])
    .filter(Boolean);
  const daftarParalel = tingkatList
    .map((tg) => hm.lembar_paralel_per_tingkat && hm.lembar_paralel_per_tingkat[tg])
    .filter(Boolean);
  const daftarRekap = tingkatList
    .map((tg) => hm.rekap_per_tingkat && hm.rekap_per_tingkat[tg])
    .filter(Boolean);

  if (state.subTabSnapshot === 'kelas' || state.subTabSnapshot === 'paralel' || state.subTabSnapshot === 'rekap') {
    const payload = {
      jenis_laporan: state.subTabSnapshot,
      kegiatan: keg,
      tahun_ajaran_nama: snap.tahun_ajaran_nama || '',
      pengaturan_kop: snap.pengaturan_kop || {},
      daftar_lembar: daftarLembar,
      daftar_paralel: daftarParalel,
      daftar_rekap: daftarRekap
    };
    renderPratinjauCetak(
      wadahIsi,
      payload,
      opsiPratinjau,
      state.indeksLembarSnapshot || 0,
      (idxBaru) => {
        state.indeksLembarSnapshot = idxBaru;
        renderPenampilSnapshotArsip({ wadah, state, onKembali });
      }
    );
  } else if (state.subTabSnapshot === 'grafik') {
    const dataGrafik = {
      kegiatan: keg,
      tahun_ajaran_nama: snap.tahun_ajaran_nama || '',
      pengaturan_kop: snap.pengaturan_kop || {},
      grafik_per_tingkat: snap.grafik_per_tingkat || {}
    };
    try {
      const paketGambar = renderPaketGambarGrafik(dataGrafik, {
        sertakanKetuntasan: true,
        sertakanRombel: true
      });
      renderPratinjauGrafik(wadahIsi, dataGrafik, paketGambar, opsiPratinjau, (item) => {
        const b = base64KeBlob(item.base64, 'image/png');
        unduhBlobFile(b, item.namaFilePng);
      });
    } catch (err) {
      wadahIsi.appendChild(buatKotakPesan('peringatan', err.message || 'Gagal merender grafik dari snapshot.'));
    }
  } else if (state.subTabSnapshot === 'siswa') {
    // Kumpulkan seluruh siswa dari lembar_per_kelas snapshot
    const daftarSiswaSnap = [];
    for (const lb of daftarLembar) {
      for (const b of lb.baris_siswa || []) {
        daftarSiswaSnap.push({
          id_siswa: b.id_siswa,
          nama: b.nama,
          nama_kelas: lb.kelas ? lb.kelas.nama_kelas : '-'
        });
      }
    }

    if (daftarSiswaSnap.length === 0) {
      wadahIsi.appendChild(buatKotakPesan('info', 'Tidak ada data siswa pada snapshot kegiatan ini.'));
    } else {
      if (!state.idSiswaSnapshot || !daftarSiswaSnap.some((s) => s.id_siswa === state.idSiswaSnapshot)) {
        state.idSiswaSnapshot = daftarSiswaSnap[0].id_siswa;
      }

      const selectSiswa = buatElemen(
        'select',
        {
          className: 'kontrol-input',
          onChange: async () => {
            state.idSiswaSnapshot = selectSiswa.value;
            await muatLaporanSiswaSnapshot();
          }
        },
        daftarSiswaSnap.map((s) =>
          buatElemen('option', {
            value: s.id_siswa,
            selected: s.id_siswa === state.idSiswaSnapshot,
            textContent: `${s.nama_kelas} · ${s.nama}`
          })
        )
      );

      const wadahPratinjauSiswa = buatElemen('div');
      wadahIsi.appendChild(
        buatElemen('div', { className: 'kartu', style: 'margin-bottom:14px;' }, [
          buatElemen('div', { className: 'bilah-alat', style: 'margin-bottom:0;' }, [
            buatElemen('div', { className: 'kelompok-filter', style: 'flex:1;' }, [
              buatElemen('label', { className: 'label-input', textContent: 'Pilih Siswa dalam Snapshot Arsip' }),
              selectSiswa
            ])
          ])
        ])
      );
      wadahIsi.appendChild(wadahPratinjauSiswa);

      async function muatLaporanSiswaSnapshot() {
        renderStatusMemuat(wadahPratinjauSiswa, 'Memuat laporan hasil siswa dari snapshot...');
        try {
          const resLap = await panggilApi(
            'bukaSnapshotArsip',
            {
              id_arsip: arsipMeta.id_arsip,
              mode: 'laporan_siswa',
              id_siswa: state.idSiswaSnapshot
            },
            ambilToken()
          );
          renderPratinjauLaporanSiswa(
            wadahPratinjauSiswa,
            { daftar_laporan_siswa: [resLap.laporan_siswa] },
            { ...opsiPratinjau, orientasi: 'portrait' },
            0,
            null,
            renderGrafikPembandingSiswaDataUrl
          );
        } catch (err) {
          bersihkan(wadahPratinjauSiswa);
          wadahPratinjauSiswa.appendChild(buatKotakPesan('bahaya', err.message || 'Gagal memuat laporan siswa arsip.'));
          segarkanIkon(wadahPratinjauSiswa);
        }
      }

      if (state.laporanSiswaSnapshot && state.laporanSiswaSnapshot.identitas_siswa?.id_siswa === state.idSiswaSnapshot) {
        renderPratinjauLaporanSiswa(
          wadahPratinjauSiswa,
          { daftar_laporan_siswa: [state.laporanSiswaSnapshot] },
          { ...opsiPratinjau, orientasi: 'portrait' },
          0,
          null,
          renderGrafikPembandingSiswaDataUrl
        );
      } else {
        muatLaporanSiswaSnapshot();
      }
    }
  }

  segarkanIkon(wadah);
}

/**
 * Titik masuk render halaman #arsip.
 */
export async function renderHalamanArsip(wadah) {
  const bolehAkses = punyaPeran('standar_penilaian') || punyaPeran('kepsek') || punyaPeran('admin');
  if (!bolehAkses) {
    bersihkan(wadah);
    wadah.appendChild(buatKotakPesan('bahaya', 'Anda tidak memiliki izin membuka halaman Arsip Kegiatan.'));
    segarkanIkon(wadah);
    return;
  }

  const state = {
    tampilkanUsang: false,
    filterTa: '',
    data: null,
    snapshotAktif: null,
    subTabSnapshot: 'kelas',
    indeksLembarSnapshot: 0,
    idSiswaSnapshot: '',
    laporanSiswaSnapshot: null
  };

  async function muatDaftar() {
    renderStatusMemuat(wadah, 'Memuat daftar arsip kegiatan...');
    try {
      const res = await panggilApi(
        'ambilDaftarArsip',
        { tampilkan_usang: state.tampilkanUsang },
        ambilToken()
      );
      state.data = res;
      gambarUtama();
    } catch (err) {
      bersihkan(wadah);
      wadah.appendChild(buatKotakPesan('bahaya', err.message || 'Gagal memuat daftar arsip.'));
      segarkanIkon(wadah);
    }
  }

  async function bukaSnapshot(kegOrIdArsip) {
    renderStatusMemuat(wadah, 'Memverifikasi integritas SHA-256 dan membuka snapshot arsip...');
    try {
      const payload = typeof kegOrIdArsip === 'string'
        ? { id_arsip: kegOrIdArsip, mode: 'ringkas' }
        : { id_kegiatan: kegOrIdArsip.id_kegiatan, id_arsip: kegOrIdArsip.id_arsip_snapshot_aktif || '', mode: 'ringkas' };
      const res = await panggilApi('bukaSnapshotArsip', payload, ambilToken());
      state.snapshotAktif = res;
      state.subTabSnapshot = 'kelas';
      state.indeksLembarSnapshot = 0;
      renderPenampilSnapshotArsip({
        wadah,
        state,
        onKembali: () => {
          state.snapshotAktif = null;
          gambarUtama();
        }
      });
    } catch (err) {
      tampilkanToast(err.message || 'Gagal membuka snapshot arsip.', 'bahaya');
      gambarUtama();
    }
  }

  function gambarUtama() {
    bersihkan(wadah);
    const d = state.data;
    if (!d) return;

    const daftarKeg = d.kegiatan || [];
    const daftarArsip = d.daftar_arsip || [];
    const taUnik = Array.from(new Set(daftarKeg.map((k) => k.tahun_ajaran_nama).filter(Boolean)));

    const selectTa = buatElemen('select', {
      className: 'kontrol-input',
      onChange: () => {
        state.filterTa = selectTa.value;
        gambarUtama();
      }
    }, [
      buatElemen('option', { value: '', textContent: 'Semua Tahun Ajaran', selected: !state.filterTa }),
      ...taUnik.map((ta) =>
        buatElemen('option', { value: ta, textContent: `TA ${ta}`, selected: state.filterTa === ta })
      )
    ]);

    const kelompokAksi = buatElemen('div', { className: 'kelompok-aksi' });
    if (d.jumlah_arsip_usang > 0 || state.tampilkanUsang) {
      kelompokAksi.appendChild(
        buatElemen('button', {
          type: 'button',
          className: `tombol ${state.tampilkanUsang ? 'tombol-utama' : 'tombol-sekunder'}`,
          onClick: async () => {
            state.tampilkanUsang = !state.tampilkanUsang;
            await muatDaftar();
          }
        }, [
          ikonLucide(state.tampilkanUsang ? 'eye-off' : 'eye'),
          buatElemen('span', {
            textContent: state.tampilkanUsang
              ? `Sembunyikan Arsip Usang (${d.jumlah_arsip_usang})`
              : `Tampilkan Arsip Usang (${d.jumlah_arsip_usang})`
          })
        ])
      );
    }

    wadah.appendChild(
      buatElemen('div', { className: 'bilah-alat' }, [
        buatElemen('div', { className: 'kelompok-filter' }, [selectTa]),
        kelompokAksi
      ])
    );

    // Bagian 1: Daftar Kegiatan (dikelompokkan TA & Semester)
    const kegTerfilter = daftarKeg.filter((k) => !state.filterTa || k.tahun_ajaran_nama === state.filterTa);
    const kartuKegiatan = buatElemen('section', { className: 'kartu', style: 'margin-bottom:20px;' }, [
      buatElemen('div', { className: 'kepala-kartu' }, [
        buatElemen('div', {}, [
          buatElemen('p', { className: 'kicker-kartu', textContent: 'Tahap 6A · Arsip Permanen' }),
          buatElemen('h2', { className: 'judul-kartu', textContent: 'Kegiatan Penilaian & Snapshot' })
        ])
      ])
    ]);

    if (kegTerfilter.length === 0) {
      kartuKegiatan.appendChild(
        buatKotakPesan('info', 'Belum ada kegiatan penilaian non-draft yang siap diarsipkan atau sudah diarsipkan.')
      );
    } else {
      const tbodyKeg = buatElemen('tbody');
      for (const keg of kegTerfilter) {
        const aksi = buatElemen('div', { className: 'aksi-baris' });
        if (keg.punya_snapshot_aktif) {
          aksi.appendChild(
            buatElemen('button', {
              type: 'button',
              className: 'tombol tombol-utama tombol-kecil',
              onClick: () => bukaSnapshot(keg)
            }, [ikonLucide('folder-open'), buatElemen('span', { textContent: 'Buka Snapshot' })])
          );
        }
        if (d.boleh_arsipkan && (keg.status === 'dikunci' || keg.status === 'dibuka')) {
          aksi.appendChild(
            buatElemen('button', {
              type: 'button',
              className: 'tombol tombol-sekunder tombol-kecil',
              onClick: () =>
                bukaModalArsipkanKegiatan({
                  kegiatan: keg,
                  onSelesai: muatDaftar
                })
            }, [ikonLucide('archive'), buatElemen('span', { textContent: 'Arsipkan' })])
          );
        }
        if (d.boleh_buka_kembali && keg.status === 'diarsipkan') {
          aksi.appendChild(
            buatElemen('button', {
              type: 'button',
              className: 'tombol tombol-halus tombol-kecil',
              onClick: () =>
                bukaModalBukaKembaliArsip({
                  kegiatan: keg,
                  onSelesai: muatDaftar
                })
            }, [ikonLucide('unlock'), buatElemen('span', { textContent: 'Buka Kembali' })])
          );
        }

        tbodyKeg.appendChild(
          buatElemen('tr', {}, [
            buatElemen('td', {}, [
              buatElemen('strong', { textContent: keg.nama }),
              buatElemen('div', { className: 'teks-sekunder-kecil', textContent: `${keg.jenis} · Kelas ${(keg.tingkat_peserta || []).join(', ')}` })
            ]),
            buatElemen('td', { textContent: `TA ${keg.tahun_ajaran_nama} · Sem ${keg.semester}` }),
            buatElemen('td', {}, [
              buatElemen('span', {
                className: `status-kegiatan status-kegiatan-${keg.status}`,
                textContent: LABEL_STATUS_KEGIATAN[keg.status] || keg.status
              })
            ]),
            buatElemen('td', { className: 'angka-tabular', textContent: `${(keg.arsip_berkas || []).length} berkas` }),
            buatElemen('td', {}, [aksi])
          ])
        );
      }

      kartuKegiatan.appendChild(
        buatElemen('div', { className: 'pembungkus-tabel' }, [
          buatElemen('table', { className: 'tabel-data' }, [
            buatElemen('thead', {}, [
              buatElemen('tr', {}, [
                buatElemen('th', { textContent: 'Nama Kegiatan' }),
                buatElemen('th', { textContent: 'TA & Semester' }),
                buatElemen('th', { textContent: 'Status' }),
                buatElemen('th', { textContent: 'Berkas Arsip' }),
                buatElemen('th', { textContent: 'Aksi' })
              ])
            ]),
            tbodyKeg
          ])
        ])
      );
    }
    wadah.appendChild(kartuKegiatan);

    // Bagian 2: Daftar Berkas Arsip di Drive (verifikasi SHA-256 & unduh)
    const arsipTerfilter = daftarArsip.filter((a) => !state.filterTa || a.tahun_ajaran_nama === state.filterTa);
    const kartuBerkas = buatElemen('section', { className: 'kartu' }, [
      buatElemen('div', { className: 'kepala-kartu' }, [
        buatElemen('div', {}, [
          buatElemen('p', { className: 'kicker-kartu', textContent: 'Google Drive (E-Nilai/ARSIP)' }),
          buatElemen('h2', { className: 'judul-kartu', textContent: 'Daftar Berkas Arsip & Verifikasi Integritas' })
        ])
      ])
    ]);

    if (arsipTerfilter.length === 0) {
      kartuBerkas.appendChild(buatKotakPesan('info', 'Belum ada berkas arsip yang tercatat.'));
    } else {
      const tbodyBerkas = buatElemen('tbody');
      for (const ars of arsipTerfilter) {
        const kelasVerif = ars.status_verifikasi === 'terverifikasi'
          ? 'teks-status-sukses'
          : 'teks-status-bahaya';
        const aksiBerkas = buatElemen('div', { className: 'aksi-baris' });

        if (ars.jenis === 'snapshot_json') {
          aksiBerkas.appendChild(
            buatElemen('button', {
              type: 'button',
              className: 'tombol tombol-utama tombol-kecil',
              onClick: () => bukaSnapshot(ars.id_arsip)
            }, [ikonLucide('eye'), buatElemen('span', { textContent: 'Lihat' })])
          );
        }

        aksiBerkas.appendChild(
          buatElemen('button', {
            type: 'button',
            className: 'tombol tombol-sekunder tombol-kecil',
            onClick: async (e) => {
              const btn = e.currentTarget;
              btn.disabled = true;
              try {
                const resVerif = await panggilApi('verifikasiIntegritasArsip', { id_arsip: ars.id_arsip }, ambilToken());
                tampilkanToast(`Integritas "${resVerif.nama_file}" terverifikasi (SHA-256 cocok).`, 'sukses');
                await muatDaftar();
              } catch (err) {
                tampilkanToast(err.message || 'Verifikasi integritas gagal.', 'bahaya');
                await muatDaftar();
              }
            }
          }, [ikonLucide('shield-check'), buatElemen('span', { textContent: 'Verifikasi' })])
        );

        aksiBerkas.appendChild(
          buatElemen('button', {
            type: 'button',
            className: 'tombol tombol-sekunder tombol-kecil',
            onClick: async (e) => {
              const btn = e.currentTarget;
              btn.disabled = true;
              try {
                const resUnduh = await panggilApi('unduhBerkasArsipDrive', { id_arsip: ars.id_arsip }, ambilToken());
                const blob = base64KeBlob(resUnduh.isi_base64, resUnduh.mime_type);
                unduhBlobFile(blob, resUnduh.nama_file);
                tampilkanToast(`Berkas "${resUnduh.nama_file}" berhasil diunduh.`, 'sukses');
              } catch (err) {
                tampilkanToast(err.message || 'Gagal mengunduh berkas arsip.', 'bahaya');
              } finally {
                btn.disabled = false;
              }
            }
          }, [ikonLucide('download'), buatElemen('span', { textContent: 'Unduh' })])
        );

        tbodyBerkas.appendChild(
          buatElemen('tr', { className: ars.status_arsip === 'usang' ? 'baris-arsip-usang' : '' }, [
            buatElemen('td', {}, [
              buatElemen('strong', { textContent: ars.nama_file }),
              buatElemen('div', {
                className: 'teks-sekunder-kecil',
                textContent: `${LABEL_JENIS_ARSIP[ars.jenis] || ars.jenis} · ${ars.nama_kegiatan}`
              }),
              ars.status_arsip === 'usang'
                ? buatElemen('div', {
                    className: 'teks-status-peringatan',
                    style: 'font-size:11.5px; margin-top:2px;',
                    textContent: `Arsip Usang (dibuka ulang oleh ${ars.dibuka_ulang_oleh || 'Admin'}: ${ars.alasan_buka || '-'})`
                  })
                : null
            ]),
            buatElemen('td', { className: 'angka-tabular', textContent: formatUkuranByte(ars.ukuran) }),
            buatElemen('td', {}, [
              buatElemen('div', { className: kelasVerif, textContent: LABEL_VERIFIKASI[ars.status_verifikasi] || ars.status_verifikasi }),
              buatElemen('div', { className: 'teks-sekunder-kecil angka-tabular', textContent: ars.waktu })
            ]),
            buatElemen('td', {}, [aksiBerkas])
          ])
        );
      }

      kartuBerkas.appendChild(
        buatElemen('div', { className: 'pembungkus-tabel' }, [
          buatElemen('table', { className: 'tabel-data' }, [
            buatElemen('thead', {}, [
              buatElemen('tr', {}, [
                buatElemen('th', { textContent: 'Nama Berkas & Kegiatan' }),
                buatElemen('th', { textContent: 'Ukuran' }),
                buatElemen('th', { textContent: 'Integritas & Waktu' }),
                buatElemen('th', { textContent: 'Aksi' })
              ])
            ]),
            tbodyBerkas
          ])
        ])
      );
    }
    wadah.appendChild(kartuBerkas);
    segarkanIkon(wadah);
  }

  muatDaftar();
}
