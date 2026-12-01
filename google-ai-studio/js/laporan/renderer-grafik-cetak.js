/**
 * js/laporan/renderer-grafik-cetak.js
 * Merender grafik rekapitulasi dan grafik pembanding siswa menggunakan Chart.js 4.4.7
 * pada kanvas tersembunyi beresolusi tinggi dengan palet khusus cetak (kontras tetap jelas
 * saat dicetak hitam-putih dan tidak bergantung pada mode gelap/tema UI).
 */

import { bersihkanBagianNamaFile, formatDuaDesimalLaporan } from './model-tata-letak.js';

/**
 * Palet warna khusus cetak yang tetap mudah dibedakan ketika dicetak dalam skala abu-abu.
 */
export const PALET_GRAFIK_CETAK = {
  latar: '#FFFFFF',
  teksUtama: '#0F172A',
  teksSekunder: '#334155',
  garisGrid: '#CBD5E1',
  tertinggiIsi: '#0F172A',
  tertinggiGaris: '#020617',
  terendahIsi: '#CBD5E1',
  terendahGaris: '#334155',
  rataRataIsi: '#0D9488',
  rataRataGaris: '#115E59',
  ketuntasanIsi: '#0369A1',
  ketuntasanGaris: '#0C4A6E',
  rombelIsi: '#334155',
  rombelGaris: '#0F172A',
  siswaIsi: '#0F172A',
  siswaGaris: '#020617',
  pembandingIsi: '#94A3B8',
  pembandingGaris: '#475569'
};

/**
 * Plugin Chart.js untuk memastikan latar belakang kanvas selalu putih solid (bukan transparan)
 * sehingga hasil PNG/PDF/Excel tetap bersih di semua penampil dokumen.
 */
const pluginLatarPutih = {
  id: 'latarPutihCetak',
  beforeDraw(chart) {
    const { ctx, width, height } = chart;
    ctx.save();
    ctx.fillStyle = PALET_GRAFIK_CETAK.latar;
    ctx.fillRect(0, 0, width, height);
    ctx.restore();
  }
};

/**
 * Plugin Chart.js untuk menggambar label angka langsung di atas setiap batang grafik
 * agar tetap terbaca jelas saat dicetak di kertas tanpa hover mouse.
 */
function buatPluginLabelBatang({ desimal = 0, akhiran = '', ukuranFont = 16, offsetY = 6 } = {}) {
  return {
    id: 'labelNilaiBatang',
    afterDatasetsDraw(chart) {
      const { ctx } = chart;
      ctx.save();
      ctx.font = `700 ${ukuranFont}px "Liberation Serif", "Times New Roman", Times, serif`;
      ctx.fillStyle = PALET_GRAFIK_CETAK.teksUtama;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'bottom';

      const jumlahDataset = chart.data.datasets.length;
      for (let dsIndex = 0; dsIndex < jumlahDataset; dsIndex++) {
        const meta = chart.getDatasetMeta(dsIndex);
        if (!meta || meta.hidden) continue;
        const dataset = chart.data.datasets[dsIndex];
        const elemenList = meta.data || [];

        for (let i = 0; i < elemenList.length; i++) {
          const valRaw = dataset.data[i];
          if (valRaw === null || valRaw === undefined || Number.isNaN(Number(valRaw))) continue;
          const bar = elemenList[i];
          if (!bar) continue;

          const angka = Number(valRaw);
          const teks = (desimal > 0 ? angka.toFixed(desimal) : String(Math.round(angka))) + akhiran;
          const posY = Math.max(16, bar.y - offsetY);
          ctx.fillText(teks, bar.x, posY);
        }
      }
      ctx.restore();
    }
  };
}

/**
 * Membuat nama file PNG yang aman dan deskriptif untuk satu grafik.
 */
function buatNamaFilePngGrafik(kegiatan, subLabel, tingkat, tahunAjaranNama) {
  const kode = bersihkanBagianNamaFile((kegiatan && (kegiatan.jenis || kegiatan.nama)) || 'GRAFIK').toUpperCase();
  const sem = bersihkanBagianNamaFile((kegiatan && kegiatan.semester) || '1');
  const ta = bersihkanBagianNamaFile(tahunAjaranNama || '').replace(/\s+/g, '-');
  const bagian = [
    kode,
    bersihkanBagianNamaFile(`${subLabel} TINGKAT ${tingkat}`).toUpperCase(),
    `SEMESTER ${sem}`,
    ta ? `TAHUN AJARAN ${ta}` : ''
  ].filter(Boolean);
  return `${bagian.join('_')}.png`;
}

/**
 * Merender satu konfigurasi Chart.js pada kanvas off-screen beresolusi tinggi dan mengembalikan PNG Data URL.
 */
function renderKonfigKePng({ lebar, tinggi, konfig }) {
  if (typeof window === 'undefined' || typeof window.Chart !== 'function') {
    throw new Error('Pustaka grafik (Chart.js) belum termuat. Periksa koneksi internet lalu muat ulang halaman.');
  }

  const canvas = document.createElement('canvas');
  canvas.width = lebar;
  canvas.height = tinggi;
  const ctx = canvas.getContext('2d');
  if (!ctx) {
    throw new Error('Peramban gagal membuat konteks kanvas 2D untuk merender grafik.');
  }

  let chart = null;
  try {
    chart = new window.Chart(ctx, {
      ...konfig,
      options: {
        ...konfig.options,
        responsive: false,
        maintainAspectRatio: false,
        animation: false,
        devicePixelRatio: 1
      }
    });
    const dataUrl = canvas.toDataURL('image/png');
    const base64 = dataUrl.replace(/^data:image\/png;base64,/, '');
    return { dataUrl, base64, width: lebar, height: tinggi };
  } finally {
    if (chart && typeof chart.destroy === 'function') {
      try {
        chart.destroy();
      } catch {
        // Abaikan error destroy
      }
    }
    canvas.width = 0;
    canvas.height = 0;
  }
}

/**
 * Opsi skala dasar khusus cetak 0..100 dengan ruang atas ekstra agar label nilai 100 tidak terpotong.
 */
function buatOpsiSkalaCetak({ judulGrafik, labelY, ukuranFontDasar = 18, tampilLegenda = true }) {
  return {
    layout: {
      padding: { top: 18, right: 24, bottom: 16, left: 16 }
    },
    plugins: {
      title: {
        display: Boolean(judulGrafik),
        text: judulGrafik || '',
        color: PALET_GRAFIK_CETAK.teksUtama,
        font: {
          family: '"Liberation Serif", "Times New Roman", Times, serif',
          size: ukuranFontDasar + 8,
          weight: 'bold'
        },
        padding: { top: 8, bottom: 18 }
      },
      legend: {
        display: tampilLegenda,
        position: 'bottom',
        labels: {
          color: PALET_GRAFIK_CETAK.teksUtama,
          boxWidth: 24,
          boxHeight: 14,
          padding: 18,
          font: {
            family: '"Liberation Serif", "Times New Roman", Times, serif',
            size: ukuranFontDasar + 1,
            weight: 'bold'
          }
        }
      },
      tooltip: { enabled: false }
    },
    scales: {
      x: {
        ticks: {
          color: PALET_GRAFIK_CETAK.teksUtama,
          maxRotation: 0,
          autoSkip: false,
          font: {
            family: '"Liberation Serif", "Times New Roman", Times, serif',
            size: ukuranFontDasar,
            weight: 'bold'
          }
        },
        grid: { display: false },
        border: { color: PALET_GRAFIK_CETAK.teksUtama, width: 1.5 }
      },
      y: {
        min: 0,
        max: 110,
        ticks: {
          stepSize: 20,
          color: PALET_GRAFIK_CETAK.teksSekunder,
          font: {
            family: '"Liberation Serif", "Times New Roman", Times, serif',
            size: ukuranFontDasar - 1
          },
          callback(val) {
            return val <= 100 ? String(val) : '';
          }
        },
        grid: { color: PALET_GRAFIK_CETAK.garisGrid, lineWidth: 1 },
        border: { color: PALET_GRAFIK_CETAK.teksUtama, width: 1.5 },
        title: {
          display: Boolean(labelY),
          text: labelY || '',
          color: PALET_GRAFIK_CETAK.teksUtama,
          font: {
            family: '"Liberation Serif", "Times New Roman", Times, serif',
            size: ukuranFontDasar,
            weight: 'bold'
          }
        }
      }
    }
  };
}

/**
 * Merender Grafik Batang Utama per tingkat (Nilai Tertinggi, Nilai Terendah, Nilai Rata-Rata per Mapel).
 */
export function renderGrafikUtamaTingkatDataUrl(blokTingkat, opsi = {}) {
  const slotItems = blokTingkat.slot_items || [];
  const labels = slotItems.map((sl) => sl.singkatan || sl.nama);

  const hasilImg = renderKonfigKePng({
    lebar: 1640,
    tinggi: 860,
    konfig: {
      type: 'bar',
      plugins: [pluginLatarPutih, buatPluginLabelBatang({ desimal: 0, ukuranFont: 15, offsetY: 5 })],
      data: {
        labels,
        datasets: [
          {
            label: 'Nilai Tertinggi',
            data: slotItems.map((sl) => (sl.tertinggi !== null ? Number(sl.tertinggi) : null)),
            backgroundColor: PALET_GRAFIK_CETAK.tertinggiIsi,
            borderColor: PALET_GRAFIK_CETAK.tertinggiGaris,
            borderWidth: 1.5
          },
          {
            label: 'Nilai Terendah',
            data: slotItems.map((sl) => (sl.terendah !== null ? Number(sl.terendah) : null)),
            backgroundColor: PALET_GRAFIK_CETAK.terendahIsi,
            borderColor: PALET_GRAFIK_CETAK.terendahGaris,
            borderWidth: 1.5
          },
          {
            label: 'Nilai Rata-Rata',
            data: slotItems.map((sl) => (sl.rata_rata !== null ? Number(sl.rata_rata) : null)),
            backgroundColor: PALET_GRAFIK_CETAK.rataRataIsi,
            borderColor: PALET_GRAFIK_CETAK.rataRataGaris,
            borderWidth: 1.5
          }
        ]
      },
      options: buatOpsiSkalaCetak({
        judulGrafik: blokTingkat.judul_grafik,
        labelY: 'Skor (0 - 100)',
        ukuranFontDasar: 17,
        tampilLegenda: true
      })
    }
  });

  return {
    id: `utama_${blokTingkat.tingkat}`,
    jenis: 'utama',
    labelJenis: 'Nilai Tertinggi, Terendah & Rata-Rata',
    tingkat: blokTingkat.tingkat,
    judul: blokTingkat.judul_grafik,
    namaFilePng: buatNamaFilePngGrafik(opsi.kegiatan, 'GRAFIK NILAI', blokTingkat.tingkat, opsi.tahunAjaranNama),
    ...hasilImg
  };
}

/**
 * Merender Grafik Opsional 1: Ketuntasan (%) per Mata Pelajaran.
 */
export function renderGrafikKetuntasanTingkatDataUrl(blokTingkat, opsi = {}) {
  const slotItems = blokTingkat.slot_items || [];
  const labels = slotItems.map((sl) => sl.singkatan || sl.nama);

  const hasilImg = renderKonfigKePng({
    lebar: 1640,
    tinggi: 820,
    konfig: {
      type: 'bar',
      plugins: [pluginLatarPutih, buatPluginLabelBatang({ desimal: 1, akhiran: '%', ukuranFont: 16, offsetY: 6 })],
      data: {
        labels,
        datasets: [
          {
            label: 'Ketuntasan Mencapai KKTP (%)',
            data: slotItems.map((sl) => (sl.persen_tuntas !== null ? Number(sl.persen_tuntas) : null)),
            backgroundColor: PALET_GRAFIK_CETAK.ketuntasanIsi,
            borderColor: PALET_GRAFIK_CETAK.ketuntasanGaris,
            borderWidth: 1.5,
            maxBarThickness: 66
          }
        ]
      },
      options: buatOpsiSkalaCetak({
        judulGrafik: blokTingkat.judul_ketuntasan || `KETUNTASAN PER MAPEL TINGKAT ${blokTingkat.tingkat}`,
        labelY: 'Ketuntasan (%)',
        ukuranFontDasar: 17,
        tampilLegenda: true
      })
    }
  });

  return {
    id: `ketuntasan_${blokTingkat.tingkat}`,
    jenis: 'ketuntasan',
    labelJenis: 'Ketuntasan (%) per Mapel',
    tingkat: blokTingkat.tingkat,
    judul: blokTingkat.judul_ketuntasan,
    namaFilePng: buatNamaFilePngGrafik(opsi.kegiatan, 'GRAFIK KETUNTASAN', blokTingkat.tingkat, opsi.tahunAjaranNama),
    ...hasilImg
  };
}

/**
 * Merender Grafik Opsional 2: Perbandingan Rata-Rata Antar Rombel pada satu tingkat.
 */
export function renderGrafikRombelTingkatDataUrl(blokTingkat, opsi = {}) {
  const rombelItems = blokTingkat.rombel_items || [];
  const labels = rombelItems.map((r) => `Kelas ${r.nama_kelas}`);

  const hasilImg = renderKonfigKePng({
    lebar: 1640,
    tinggi: 820,
    konfig: {
      type: 'bar',
      plugins: [pluginLatarPutih, buatPluginLabelBatang({ desimal: 2, ukuranFont: 16, offsetY: 6 })],
      data: {
        labels,
        datasets: [
          {
            label: 'Rata-Rata Nilai Rombel',
            data: rombelItems.map((r) => (r.rata_rata_seluruh_slot !== null ? Number(r.rata_rata_seluruh_slot) : null)),
            backgroundColor: PALET_GRAFIK_CETAK.rombelIsi,
            borderColor: PALET_GRAFIK_CETAK.rombelGaris,
            borderWidth: 1.5,
            maxBarThickness: 72
          }
        ]
      },
      options: buatOpsiSkalaCetak({
        judulGrafik: blokTingkat.judul_rombel || `PERBANDINGAN RATA-RATA ANTAR ROMBEL TINGKAT ${blokTingkat.tingkat}`,
        labelY: 'Rata-Rata Nilai',
        ukuranFontDasar: 17,
        tampilLegenda: true
      })
    }
  });

  return {
    id: `rombel_${blokTingkat.tingkat}`,
    jenis: 'rombel',
    labelJenis: 'Perbandingan Antar Rombel',
    tingkat: blokTingkat.tingkat,
    judul: blokTingkat.judul_rombel,
    namaFilePng: buatNamaFilePngGrafik(opsi.kegiatan, 'GRAFIK ANTAR ROMBEL', blokTingkat.tingkat, opsi.tahunAjaranNama),
    ...hasilImg
  };
}

/**
 * Menghasilkan seluruh gambar PNG yang diminta untuk Grafik Rekapitulasi.
 */
export function renderPaketGambarGrafik(dataGrafik, opsi = {}) {
  const daftarHasil = [];
  const tingkatTerpilih = dataGrafik.tingkat_terpilih || Object.keys(dataGrafik.grafik_per_tingkat || {});
  const tampilKktp = Boolean(dataGrafik.kegiatan && dataGrafik.kegiatan.tampil_kktp);
  const sertakanKetuntasan = Boolean(opsi.sertakanKetuntasan) && tampilKktp;
  const sertakanRombel = Boolean(opsi.sertakanRombel);

  for (const tg of tingkatTerpilih) {
    const blok = dataGrafik.grafik_per_tingkat && dataGrafik.grafik_per_tingkat[tg];
    if (!blok) continue;

    const meta = {
      kegiatan: dataGrafik.kegiatan,
      tahunAjaranNama: dataGrafik.tahun_ajaran_nama
    };

    daftarHasil.push(renderGrafikUtamaTingkatDataUrl(blok, meta));

    if (sertakanKetuntasan && (blok.slot_items || []).length > 0) {
      daftarHasil.push(renderGrafikKetuntasanTingkatDataUrl(blok, meta));
    }

    if (sertakanRombel && (blok.rombel_items || []).length > 0) {
      daftarHasil.push(renderGrafikRombelTingkatDataUrl(blok, meta));
    }
  }

  return daftarHasil;
}

/**
 * Merender grafik batang ringkas perbandingan Nilai Siswa vs Rata-Rata Kelas per mapel
 * untuk disisipkan di Laporan Hasil per Siswa (saat `tampilkan_pembanding` aktif).
 */
export function renderGrafikPembandingSiswaDataUrl(laporanSiswa) {
  if (!laporanSiswa || !laporanSiswa.opsi_tampil || !laporanSiswa.opsi_tampil.tampilkan_pembanding) {
    return null;
  }
  const mapelList = laporanSiswa.daftar_mapel || [];
  if (mapelList.length === 0) return null;

  const labels = mapelList.map((m) => m.singkatan || m.nama_tampil || m.nama_mapel);
  const nilaiSiswa = mapelList.map((m) => (!m.kosong && m.nilai !== null ? Number(m.nilai) : null));
  const nilaiRataKelas = mapelList.map((m) => (m.rata_rata_kelas !== null && m.rata_rata_kelas !== undefined ? Number(m.rata_rata_kelas) : null));

  const semuaRataNull = nilaiRataKelas.every((v) => v === null);
  const datasets = [
    {
      label: 'Nilai Siswa',
      data: nilaiSiswa,
      backgroundColor: PALET_GRAFIK_CETAK.siswaIsi,
      borderColor: PALET_GRAFIK_CETAK.siswaGaris,
      borderWidth: 1.2
    }
  ];
  if (!semuaRataNull) {
    datasets.push({
      label: 'Rata-Rata Kelas',
      data: nilaiRataKelas,
      backgroundColor: PALET_GRAFIK_CETAK.pembandingIsi,
      borderColor: PALET_GRAFIK_CETAK.pembandingGaris,
      borderWidth: 1.2
    });
  }

  const hasilImg = renderKonfigKePng({
    lebar: 1280,
    tinggi: 420,
    konfig: {
      type: 'bar',
      plugins: [pluginLatarPutih, buatPluginLabelBatang({ desimal: 0, ukuranFont: 13, offsetY: 3 })],
      data: { labels, datasets },
      options: {
        layout: {
          padding: { top: 10, right: 16, bottom: 6, left: 10 }
        },
        plugins: {
          title: {
            display: true,
            text: `Perbandingan Capaian per Mata Pelajaran (Rata-Rata Siswa: ${formatDuaDesimalLaporan(laporanSiswa.ringkasan && laporanSiswa.ringkasan.rata_rata)})`,
            color: PALET_GRAFIK_CETAK.teksUtama,
            font: {
              family: '"Liberation Serif", "Times New Roman", Times, serif',
              size: 16,
              weight: 'bold'
            },
            padding: { top: 2, bottom: 8 }
          },
          legend: {
            display: true,
            position: 'bottom',
            labels: {
              color: PALET_GRAFIK_CETAK.teksUtama,
              boxWidth: 18,
              boxHeight: 11,
              padding: 12,
              font: {
                family: '"Liberation Serif", "Times New Roman", Times, serif',
                size: 13,
                weight: 'bold'
              }
            }
          },
          tooltip: { enabled: false }
        },
        scales: {
          x: {
            ticks: {
              color: PALET_GRAFIK_CETAK.teksUtama,
              maxRotation: 0,
              autoSkip: false,
              font: {
                family: '"Liberation Serif", "Times New Roman", Times, serif',
                size: 13,
                weight: 'bold'
              }
            },
            grid: { display: false },
            border: { color: PALET_GRAFIK_CETAK.teksUtama, width: 1.2 }
          },
          y: {
            min: 0,
            max: 110,
            ticks: {
              stepSize: 25,
              color: PALET_GRAFIK_CETAK.teksSekunder,
              font: {
                family: '"Liberation Serif", "Times New Roman", Times, serif',
                size: 12
              },
              callback(v) {
                return v <= 100 ? String(v) : '';
              }
            },
            grid: { color: PALET_GRAFIK_CETAK.garisGrid, lineWidth: 0.8 },
            border: { color: PALET_GRAFIK_CETAK.teksUtama, width: 1.2 }
          }
        }
      }
    }
  });

  return hasilImg;
}
