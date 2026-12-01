/**
 * js/pages/pemantauan.js
 * Modul Tahap 4: Pemantauan Nilai Terpusat di Web.
 *
 * Seluruh perhitungan nilai, rata-rata, pembulatan 2 desimal, peringkat kelas & paralel,
 * ketuntasan KKTP, rekapitulasi, histogram, dan daftar remedial berasal langsung dari server
 * (MesinNilai.gs / demo-backend.js). Frontend hanya menampilkan, menyortir, dan menyaring.
 *
 * Sub-halaman:
 * - #pemantauan/kelas    : Lembar Nilai per Kelas (semua penilai + Wali Kelas perwaliannya)
 * - #pemantauan/paralel  : Lembar Paralel per Tingkat (Admin, Standar Penilaian, Kepsek)
 * - #pemantauan/rekap    : Rekapitulasi, Heatmap Kelas x Mapel & Perbandingan Varian
 * - #pemantauan/grafik   : 3 Grafik Chart.js sinkron tema & mode gelap
 * - #pemantauan/remedial : Dua tab terpisah (Daftar Remedial & Siswa Belum Lengkap)
 */

import { ambilToken } from '../auth.js';
import { panggilApi } from '../api.js';
import { navigasiKe } from '../router.js';
import {
  bersihkan,
  buatElemen,
  buatKotakPesan,
  ikonLucide,
  segarkanIkon
} from '../ui.js';
import { bukaDialogUnduhGrafik, bukaDialogUnduhLaporan } from './laporan.js';

const KUNCI_SESI_KEG = 'enilai_pemantauan_keg_v1';
const KUNCI_SESI_FINAL = 'enilai_pemantauan_final_v1';

const DAFTAR_SUB_TAB = [
  { id: 'kelas', label: 'Lembar Kelas', ikon: 'table-2' },
  { id: 'paralel', label: 'Lembar Paralel', ikon: 'list-ordered' },
  { id: 'rekap', label: 'Rekapitulasi', ikon: 'grid-3x3' },
  { id: 'grafik', label: 'Grafik', ikon: 'bar-chart-3' },
  { id: 'remedial', label: 'Remedial & Belum Lengkap', ikon: 'alert-circle' }
];

const LABEL_STATUS_KEG = {
  draft: 'Draft',
  dibuka: 'Dibuka',
  dikunci: 'Dikunci',
  diarsipkan: 'Diarsipkan'
};

function bacaPreferensiSesi(kunci, bawaan) {
  try {
    const val = sessionStorage.getItem(kunci);
    return val !== null ? val : bawaan;
  } catch {
    return bawaan;
  }
}

function simpanPreferensiSesi(kunci, nilai) {
  try {
    sessionStorage.setItem(kunci, String(nilai));
  } catch {
    // Abaikan jika sessionStorage tidak tersedia
  }
}

function formatDuaDesimal(angka) {
  if (angka === null || angka === undefined || isNaN(Number(angka))) return '—';
  return Number(angka).toLocaleString('id-ID', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2
  });
}

function formatPersen(angka) {
  if (angka === null || angka === undefined || isNaN(Number(angka))) return '—';
  return `${formatDuaDesimal(angka)}%`;
}

function formatBulat(angka) {
  if (angka === null || angka === undefined || isNaN(Number(angka))) return '—';
  return String(angka);
}

function ambilPaletTemaAktif() {
  const gaya = getComputedStyle(document.documentElement);
  const baca = (nama, cadangan) => (gaya.getPropertyValue(nama) || '').trim() || cadangan;
  return {
    aksen: baca('--aksen', '#0369a1'),
    aksenLembut: baca('--aksen-lembut', '#e0f2fe'),
    sukses: baca('--sukses', '#15803d'),
    suksesLembut: baca('--sukses-lembut', '#eaf7ef'),
    peringatan: baca('--peringatan', '#b45309'),
    bahaya: baca('--bahaya', '#b91c1c'),
    teksUtama: baca('--teks-utama', '#0f172a'),
    teksSekunder: baca('--teks-sekunder', '#334155'),
    teksRedup: baca('--teks-redup', '#526277'),
    borderHalus: baca('--border-halus', '#d8e1ec'),
    bgPermukaan: baca('--bg-permukaan', '#ffffff')
  };
}

function kelasHeatmap(statSlot, tampilKktp) {
  if (!statSlot || statSlot.terisi === 0 || statSlot.rata_rata === null) return '';
  if (tampilKktp && statSlot.persen_tuntas !== null) {
    if (statSlot.persen_tuntas >= 85) return 'sel-heatmap-tinggi';
    if (statSlot.persen_tuntas >= 70) return 'sel-heatmap-sedang';
    if (statSlot.persen_tuntas >= 50) return 'sel-heatmap-rendah';
    return 'sel-heatmap-kurang';
  }
  if (statSlot.rata_rata >= 85) return 'sel-heatmap-tinggi';
  if (statSlot.rata_rata >= 75) return 'sel-heatmap-sedang';
  if (statSlot.rata_rata >= 65) return 'sel-heatmap-rendah';
  return 'sel-heatmap-kurang';
}

function renderKartuKpi(daftarKpi) {
  return buatElemen(
    'section',
    { className: 'grid-kpi' },
    daftarKpi.map((kpi) =>
      buatElemen('article', { className: 'kartu-kpi' }, [
        buatElemen('span', { className: 'label-kpi', textContent: kpi.label }),
        buatElemen('strong', { className: 'nilai-kpi angka-tabular', textContent: kpi.nilai }),
        kpi.keterangan
          ? buatElemen('span', { className: 'keterangan-kpi', textContent: kpi.keterangan })
          : null
      ])
    )
  );
}

/**
 * Merender tabel perbandingan varian (mis. Seni Budaya vs Prakarya) bila tersedia pada tingkat/kelas.
 */
function renderTabelRekapVarian(rekapVarian, tampilKktp, judul = 'Rincian Varian Mata Pelajaran') {
  if (!Array.isArray(rekapVarian) || rekapVarian.length === 0) return null;

  return buatElemen('section', { className: 'kartu', style: 'margin-top:16px;' }, [
    buatElemen('div', { className: 'kepala-kartu' }, [
      buatElemen('div', {}, [
        buatElemen('h3', { className: 'judul-kartu', textContent: judul }),
        buatElemen('p', {
          className: 'teks-sekunder-kecil',
          style: 'margin:4px 0 0;',
          textContent: 'Statistik dipisahkan per varian pilihan siswa agar performa masing-masing varian tetap terbaca jelas.'
        })
      ])
    ]),
    buatElemen('div', { className: 'pembungkus-tabel' }, [
      buatElemen('table', { className: 'tabel-data' }, [
        buatElemen('thead', {}, [
          buatElemen('tr', {}, [
            buatElemen('th', { textContent: 'Slot Mapel' }),
            buatElemen('th', { textContent: 'Varian' }),
            tampilKktp ? buatElemen('th', { className: 'kolom-angka', textContent: 'KKTP' }) : null,
            buatElemen('th', { className: 'kolom-angka', textContent: 'Terisi / Peserta' }),
            buatElemen('th', { className: 'kolom-angka', textContent: 'Rata-rata' }),
            buatElemen('th', { className: 'kolom-angka', textContent: 'Tertinggi' }),
            buatElemen('th', { className: 'kolom-angka', textContent: 'Terendah' }),
            tampilKktp ? buatElemen('th', { className: 'kolom-angka', textContent: 'Tuntas' }) : null,
            tampilKktp ? buatElemen('th', { className: 'kolom-angka', textContent: '% Tuntas' }) : null
          ])
        ]),
        buatElemen(
          'tbody',
          {},
          rekapVarian.map((vr) =>
            buatElemen('tr', {}, [
              buatElemen('td', { textContent: vr.nama_slot || '—' }),
              buatElemen('td', { style: 'font-weight:600;', textContent: vr.nama }),
              tampilKktp ? buatElemen('td', { className: 'kolom-angka', textContent: formatBulat(vr.kktp) }) : null,
              buatElemen('td', { className: 'kolom-angka', textContent: `${vr.terisi} / ${vr.total_peserta}` }),
              buatElemen('td', { className: 'kolom-angka', textContent: formatDuaDesimal(vr.rata_rata) }),
              buatElemen('td', { className: 'kolom-angka', textContent: formatBulat(vr.tertinggi) }),
              buatElemen('td', { className: 'kolom-angka', textContent: formatBulat(vr.terendah) }),
              tampilKktp ? buatElemen('td', { className: 'kolom-angka', textContent: `${vr.tuntas} (${vr.belum_tuntas} blm)` }) : null,
              tampilKktp ? buatElemen('td', { className: 'kolom-angka', textContent: formatPersen(vr.persen_tuntas) }) : null
            ])
          )
        )
      ])
    ])
  ]);
}

/**
 * Merender tabel nilai utama (dipakai baik oleh Lembar Kelas maupun Lembar Paralel).
 */
function renderTabelMatriksNilai({
  mode, // 'kelas' | 'paralel'
  slotMapel,
  barisTersaring,
  statistikSlot,
  ringkasan,
  tampilKktp
}) {
  if (!slotMapel || slotMapel.length === 0) {
    return buatKotakPesan(
      'info',
      'Belum ada slot mata pelajaran aktif pada tingkat ini untuk tahun ajaran kegiatan terpilih.'
    );
  }

  if (!barisTersaring || barisTersaring.length === 0) {
    return buatKotakPesan(
      'info',
      'Tidak ada data siswa yang cocok dengan filter pencarian saat ini.'
    );
  }

  const adalahParalel = mode === 'paralel';

  const headerCells = [
    buatElemen('th', { className: 'kolom-sticky-no', textContent: 'No' }),
    buatElemen('th', { className: 'kolom-sticky-nama kolom-kiri', textContent: 'Nama Siswa' }),
    adalahParalel ? buatElemen('th', { textContent: 'Kelas' }) : null
  ];

  for (const sl of slotMapel) {
    headerCells.push(
      buatElemen('th', { title: sl.nama }, [
        buatElemen('div', { textContent: sl.singkatan || sl.nama }),
        tampilKktp
          ? buatElemen('div', {
              className: 'teks-sekunder-kecil',
              style: 'font-weight:500;',
              textContent: `KKTP ${sl.kktp}`
            })
          : null
      ])
    );
  }

  headerCells.push(
    buatElemen('th', { textContent: 'Jumlah' }),
    buatElemen('th', { textContent: 'Rata-rata' }),
    !adalahParalel ? buatElemen('th', { textContent: 'Peringkat Kelas' }) : null,
    buatElemen('th', { textContent: 'Peringkat Paralel' }),
    buatElemen('th', { className: 'kolom-kiri', textContent: 'Keterangan' })
  );

  const tbody = buatElemen(
    'tbody',
    {},
    barisTersaring.map((sw, idx) => {
      const selList = [
        buatElemen('td', { className: 'kolom-sticky-no angka-tabular', textContent: String(idx + 1) }),
        buatElemen('td', { className: 'kolom-sticky-nama' }, [
          buatElemen('div', { style: 'font-weight:600; color:var(--teks-utama);', textContent: sw.nama }),
          buatElemen('div', { className: 'teks-sekunder-kecil' }, [
            buatElemen('span', { className: 'angka-tabular', textContent: sw.nisn || sw.nis || 'Tanpa NISN' }),
            sw.status_peserta === 'susulan'
              ? buatElemen('span', { className: 'teks-peringatan-kecil', textContent: ' · susulan' })
              : null
          ])
        ]),
        adalahParalel
          ? buatElemen('td', { style: 'text-align:center; font-weight:600;', textContent: sw.nama_kelas })
          : null
      ];

      for (const sl of slotMapel) {
        const sel = (sw.nilai_per_slot && sw.nilai_per_slot[sl.id_slot]) || null;
        if (!sel || sel.kosong || sel.nilai === null) {
          selList.push(
            buatElemen('td', { className: 'sel-skor sel-kosong-redup' }, [
              buatElemen('div', { className: 'sel-skor-isi' }, [
                buatElemen('span', { className: 'nilai-skor-teks', textContent: '—' }),
                sel && sel.tag_varian
                  ? buatElemen('span', { className: 'tag-varian-kecil', textContent: sel.tag_varian })
                  : null
              ])
            ])
          );
        } else {
          const bawah = tampilKktp && sel.di_bawah_kktp;
          selList.push(
            buatElemen('td', {
              className: `sel-skor${bawah ? ' sel-di-bawah-kktp' : ''}`,
              title: bawah ? `Di bawah KKTP ${sel.kktp}` : (sel.status_nilai === 'draft' ? 'Status nilai: Draft' : '')
            }, [
              buatElemen('div', { className: 'sel-skor-isi' }, [
                buatElemen('span', {
                  className: 'nilai-skor-teks',
                  textContent: bawah ? `< ${sel.nilai}` : String(sel.nilai)
                }),
                sel.tag_varian
                  ? buatElemen('span', { className: 'tag-varian-kecil', textContent: sel.tag_varian })
                  : null
              ])
            ])
          );
        }
      }

      // Kolom Jumlah, Rata-rata, Peringkat Kelas, Peringkat Paralel, Keterangan
      selList.push(
        buatElemen('td', {
          className: 'sel-skor angka-tabular',
          style: 'font-weight:700;',
          textContent: sw.ada_nilai ? String(sw.jumlah) : '—'
        }),
        buatElemen('td', {
          className: 'sel-skor angka-tabular',
          style: 'font-weight:700;',
          textContent: sw.ada_nilai ? formatDuaDesimal(sw.rata_rata) : '—'
        })
      );

      if (!adalahParalel) {
        selList.push(
          buatElemen('td', {
            className: 'sel-peringkat',
            textContent: sw.peringkat_kelas !== null ? String(sw.peringkat_kelas) : '—'
          })
        );
      }

      selList.push(
        buatElemen('td', {
          className: 'sel-peringkat',
          textContent: sw.peringkat_paralel !== null ? String(sw.peringkat_paralel) : '—'
        })
      );

      let ketEl;
      if (sw.status_kelengkapan === 'belum_ada_nilai') {
        ketEl = buatElemen('span', { className: 'teks-sekunder-kecil', textContent: 'Belum ada nilai' });
      } else if (sw.status_kelengkapan === 'belum_lengkap') {
        ketEl = buatElemen('span', {
          className: 'teks-peringatan-kecil',
          title: `Mapel kosong: ${(sw.mapel_kosong || []).map((m) => m.nama_slot).join(', ')}`,
          textContent: `Belum lengkap (${sw.terisi_count}/${sw.total_slot})`
        });
      } else {
        ketEl = buatElemen('span', { className: 'teks-sekunder-kecil', textContent: 'Lengkap' });
      }
      selList.push(buatElemen('td', { style: 'white-space:nowrap;' }, [ketEl]));

      return buatElemen('tr', {}, selList);
    })
  );

  // Baris statistik bawah di tfoot (diambil langsung dari statistik_slot & ringkasan server)
  const daftarBarisStat = [
    { label: 'Terisi', ambil: (st) => `${st.terisi}/${st.total_peserta}`, ring: () => `${ringkasan.peserta_ada_nilai}/${ringkasan.jumlah_peserta} siswa` },
    { label: 'Rata-rata', ambil: (st) => formatDuaDesimal(st.rata_rata), ring: () => formatDuaDesimal(ringkasan.rata_rata_seluruh_slot) },
    { label: 'Tertinggi', ambil: (st) => formatBulat(st.tertinggi), ring: () => '—' },
    { label: 'Terendah', ambil: (st) => formatBulat(st.terendah), ring: () => '—' }
  ];

  if (tampilKktp) {
    daftarBarisStat.push(
      { label: 'Tuntas', ambil: (st) => formatBulat(st.tuntas), ring: () => formatBulat(ringkasan.total_sel_tuntas) },
      { label: 'Belum Tuntas', ambil: (st) => formatBulat(st.belum_tuntas), ring: () => '—' },
      { label: '% Tuntas', ambil: (st) => formatPersen(st.persen_tuntas), ring: () => formatPersen(ringkasan.persen_tuntas_keseluruhan) }
    );
  }

  const tfoot = buatElemen(
    'tfoot',
    {},
    daftarBarisStat.map((barisStat) => {
      const cells = [
        buatElemen('td', { className: 'kolom-sticky-no', textContent: '·' }),
        buatElemen('td', { className: 'kolom-sticky-nama', textContent: barisStat.label }),
        adalahParalel ? buatElemen('td', { textContent: '' }) : null
      ];

      for (const sl of slotMapel) {
        const st = (statistikSlot && statistikSlot[sl.id_slot]) || {
          terisi: 0, total_peserta: 0, rata_rata: null, tertinggi: null, terendah: null,
          tuntas: 0, belum_tuntas: 0, persen_tuntas: null
        };
        cells.push(
          buatElemen('td', {
            className: 'sel-skor angka-tabular',
            textContent: barisStat.ambil(st)
          })
        );
      }

      cells.push(
        buatElemen('td', {
          className: 'sel-skor angka-tabular',
          textContent: barisStat.label === 'Rata-rata' ? formatDuaDesimal(ringkasan.rata_rata_jumlah) : '—'
        }),
        buatElemen('td', {
          className: 'sel-skor angka-tabular',
          textContent: barisStat.ring()
        }),
        !adalahParalel ? buatElemen('td', { textContent: '' }) : null,
        buatElemen('td', { textContent: '' }),
        buatElemen('td', { textContent: '' })
      );

      return buatElemen('tr', {}, cells);
    })
  );

  return buatElemen('div', { className: 'pembungkus-tabel-pemantauan' }, [
    buatElemen('table', { className: 'tabel-pemantauan' }, [
      buatElemen('thead', {}, [buatElemen('tr', {}, headerCells)]),
      tbody,
      tfoot
    ])
  ]);
}

/* ==========================================================================
   HALAMAN UTAMA PEMANTAUAN NILAI
   ========================================================================== */

export function renderHalamanPemantauan(wadah, parameter) {
  bersihkan(wadah);

  const bagianParam = String(parameter || '').trim().toLowerCase().split('/')[0];
  let subTabAktif = DAFTAR_SUB_TAB.some((t) => t.id === bagianParam) ? bagianParam : 'kelas';

  let konteks = null;
  let idKegiatanTerpilih = bacaPreferensiSesi(KUNCI_SESI_KEG, '');
  let hanyaFinal = bacaPreferensiSesi(KUNCI_SESI_FINAL, '0') === '1';

  // State per sub-tampilan (hanya tampilan, penyaringan, & urutan)
  let idKelasTerpilih = '';
  let kataCariKelas = '';
  let urutKelas = 'nama'; // Bawaan sesuai pilihan pengguna: Urutan abjad nama siswa
  let filterBelumTuntasKelas = false;

  let tingkatParalel = '';
  let kataCariParalel = '';
  let filterKelasParalel = '';
  let urutParalel = 'peringkat_paralel';

  let tingkatRekap = '';

  let tingkatGrafik1 = '';
  let tingkatGrafik3 = '';
  let slotGrafik3 = '';

  let tabRemedialAktif = 'remedial'; // 'remedial' | 'belum_lengkap'
  let filterTingkatRem = '';
  let filterKelasRem = '';
  let filterSlotRem = '';
  let kataCariRem = '';

  // Cache lokal payload tampilan aktif untuk menghindari fetch ulang saat menyortir/mencari
  let dataTampilanAktif = null;
  let dataRekapGrafikCache = null;

  // Referensi Chart.js & observer tema
  let daftarChartAktif = [];
  let observerTema = null;

  function hancurkanSemuaChart() {
    for (const ch of daftarChartAktif) {
      try {
        if (ch && typeof ch.destroy === 'function') ch.destroy();
      } catch {
        // Abaikan error pembersihan kanvas
      }
    }
    daftarChartAktif = [];
  }

  function pastikanObserverTema() {
    if (observerTema) return;
    observerTema = new MutationObserver(() => {
      if (!wadah.isConnected) {
        hancurkanSemuaChart();
        observerTema.disconnect();
        observerTema = null;
        return;
      }
      if (subTabAktif === 'grafik' && dataRekapGrafikCache) {
        const wadahGrafik = wadah.querySelector('#wadah-konten-pemantauan');
        if (wadahGrafik) {
          gambarGrafikChartJs(wadahGrafik, dataRekapGrafikCache);
        }
      }
    });
    observerTema.observe(document.documentElement, {
      attributes: true,
      attributeFilter: ['data-tema', 'data-mode']
    });
  }

  // Wadah kerangka halaman pemantauan
  const wadahHeader = buatElemen('div');
  const wadahKonteks = buatElemen('div');
  const wadahPeringatan = buatElemen('div');
  const wadahSubTab = buatElemen('div');
  const wadahKonten = buatElemen('div', { id: 'wadah-konten-pemantauan' });

  wadah.appendChild(wadahHeader);
  wadah.appendChild(wadahKonteks);
  wadah.appendChild(wadahPeringatan);
  wadah.appendChild(wadahSubTab);
  wadah.appendChild(wadahKonten);

  function renderHeaderDanKonteks() {
    bersihkan(wadahHeader);
    bersihkan(wadahKonteks);
    bersihkan(wadahSubTab);

    const teksMode = konteks && konteks.mode_akses === 'wali_kelas'
      ? 'Tampilan hanya-lihat kelas perwalian Anda beserta peringkat kelas dan paralel.'
      : 'Mesin perhitungan terpusat: lembar kelas, lembar paralel, rekapitulasi, grafik, dan daftar remedial.';

    wadahHeader.appendChild(
      buatElemen('header', { className: 'kepala-halaman' }, [
        buatElemen('div', {}, [
          buatElemen('h1', { className: 'judul-halaman', textContent: 'Pemantauan Nilai' }),
          buatElemen('p', { className: 'teks-pengantar', textContent: teksMode })
        ])
      ])
    );

    if (!konteks || !konteks.kegiatan || konteks.kegiatan.length === 0) return;

    const daftarKeg = konteks.kegiatan;
    const selectKeg = buatElemen(
      'select',
      {
        className: 'kontrol-input',
        'aria-label': 'Pilih kegiatan penilaian',
        onChange: async (e) => {
          idKegiatanTerpilih = e.target.value;
          simpanPreferensiSesi(KUNCI_SESI_KEG, idKegiatanTerpilih);
          idKelasTerpilih = '';
          tingkatParalel = '';
          tingkatRekap = '';
          tingkatGrafik1 = '';
          tingkatGrafik3 = '';
          slotGrafik3 = '';
          filterTingkatRem = '';
          filterKelasRem = '';
          filterSlotRem = '';
          dataRekapGrafikCache = null;
          await muatKonteksDanTampilan(false);
        }
      },
      daftarKeg.map((k) =>
        buatElemen('option', {
          value: k.id_kegiatan,
          selected: k.id_kegiatan === idKegiatanTerpilih,
          textContent: `${k.nama} (${LABEL_STATUS_KEG[k.status] || k.status})`
        })
      )
    );

    const inputSakelar = buatElemen('input', {
      type: 'checkbox',
      className: 'sakelar-final-input',
      checked: hanyaFinal,
      'aria-label': 'Hanya Nilai Final',
      onChange: async (e) => {
        hanyaFinal = Boolean(e.target.checked);
        simpanPreferensiSesi(KUNCI_SESI_FINAL, hanyaFinal ? '1' : '0');
        dataRekapGrafikCache = null;
        await muatDataSubTab();
      }
    });

    const kegAktif = konteks.kegiatan_terpilih;
    const infoKeg = kegAktif
      ? buatElemen('div', { className: 'baris-metadata' }, [
          buatElemen('span', { textContent: `Jenis: ${kegAktif.jenis}` }),
          buatElemen('span', { 'aria-hidden': 'true', textContent: '·' }),
          buatElemen('span', { textContent: `Semester ${kegAktif.semester}` }),
          buatElemen('span', { 'aria-hidden': 'true', textContent: '·' }),
          buatElemen('span', { textContent: `Tingkat ${(kegAktif.tingkat_peserta || []).join(', ')}` }),
          buatElemen('span', { 'aria-hidden': 'true', textContent: '·' }),
          buatElemen('span', {
            textContent: kegAktif.tampil_kktp
              ? (kegAktif.mode_kktp === 'per_mapel' ? 'KKTP per mapel' : `KKTP sekolah ${kegAktif.kktp_sekolah}`)
              : 'KKTP disembunyikan'
          })
        ])
      : null;

    wadahKonteks.appendChild(
      buatElemen('section', { className: 'bilah-konteks-pemantauan' }, [
        buatElemen('div', { className: 'kontrol-konteks-kiri' }, [
          buatElemen('div', { className: 'pemilih-kegiatan-pemantauan' }, [
            buatElemen('label', { className: 'label-input', textContent: 'Kegiatan Penilaian' }),
            selectKeg
          ]),
          buatElemen('label', { className: 'sakelar-final-wrap' }, [
            inputSakelar,
            buatElemen('div', { className: 'sakelar-final-teks' }, [
              buatElemen('strong', { textContent: 'Hanya Nilai Final' }),
              buatElemen('span', { textContent: hanyaFinal ? 'Mengabaikan draft guru' : 'Menampilkan draft & final' })
            ])
          ])
        ]),
        infoKeg
      ])
    );

    // Render sub-tab yang diizinkan oleh server
    const tabTersedia = DAFTAR_SUB_TAB.filter((tb) => {
      if (tb.id === 'kelas') return true;
      return Boolean(konteks.boleh_lihat_paralel);
    });

    if (tabTersedia.length > 1) {
      wadahSubTab.appendChild(
        buatElemen(
          'nav',
          { className: 'bilah-subtab-pemantauan', 'aria-label': 'Tampilan pemantauan nilai' },
          tabTersedia.map((tb) =>
            buatElemen(
              'button',
              {
                type: 'button',
                className: `tombol-subtab-pemantauan${subTabAktif === tb.id ? ' aktif' : ''}`,
                onClick: () => {
                  if (subTabAktif === tb.id) return;
                  hancurkanSemuaChart();
                  subTabAktif = tb.id;
                  const targetHash = `#pemantauan/${tb.id}`;
                  if (window.location.hash !== targetHash) {
                    history.replaceState(null, '', targetHash);
                  }
                  renderHeaderDanKonteks();
                  muatDataSubTab();
                }
              },
              [ikonLucide(tb.ikon), buatElemen('span', { textContent: tb.label })]
            )
          )
        )
      );
    }

    segarkanIkon(wadahSubTab);
  }

  function renderPeringatanFinalisasi(belumFinalCount) {
    bersihkan(wadahPeringatan);
    if (!belumFinalCount || belumFinalCount <= 0) return;

    const pesan = hanyaFinal
      ? `${belumFinalCount} penugasan mapel-kelas belum mengirim status Final sehingga nilainya saat ini tidak disertakan dalam hitungan (mode Hanya Nilai Final aktif).`
      : `${belumFinalCount} penugasan mapel-kelas belum berstatus Final (masih Draft atau Kosong). Nilai sementara tetap dihitung sebelum penguncian.`;

    const kotak = buatKotakPesan('peringatan', pesan);
    if (konteks && konteks.boleh_kelola_progres && idKegiatanTerpilih) {
      const tombolProgres = buatElemen(
        'button',
        {
          type: 'button',
          className: 'tombol tombol-sekunder tombol-kecil',
          style: 'margin-left:auto; flex-shrink:0;',
          onClick: () => navigasiKe(`#progres/${idKegiatanTerpilih}`)
        },
        [buatElemen('span', { textContent: 'Buka Matriks Progres' })]
      );
      kotak.appendChild(tombolProgres);
    }
    wadahPeringatan.appendChild(kotak);
    wadahPeringatan.style.marginBottom = '14px';
    segarkanIkon(wadahPeringatan);
  }

  /* ========================================================================
     1. LEMBAR KELAS
     ======================================================================== */
  function renderTampilanLembarKelas(data) {
    bersihkan(wadahKonten);
    renderPeringatanFinalisasi(data.belum_final_count);

    const keg = data.kegiatan;
    const tampilKktp = Boolean(keg.tampil_kktp);
    const ring = data.ringkasan || {};
    const daftarKelas = (konteks && konteks.kelas) || [];

    // Kartu KPI kelas
    wadahKonten.appendChild(
      renderKartuKpi([
        {
          label: 'Peserta Efektif',
          nilai: String(ring.jumlah_peserta || 0),
          keterangan: `${ring.peserta_lengkap || 0} lengkap · ${ring.peserta_belum_lengkap || 0} belum lengkap · ${ring.peserta_belum_ada_nilai || 0} belum ada nilai`
        },
        {
          label: 'Rata-rata Kelas',
          nilai: formatDuaDesimal(ring.rata_rata_seluruh_slot),
          keterangan: `Rata-rata jumlah nilai: ${formatDuaDesimal(ring.rata_rata_jumlah)}`
        },
        tampilKktp
          ? {
              label: 'Ketuntasan Nilai',
              nilai: formatPersen(ring.persen_tuntas_keseluruhan),
              keterangan: `${ring.total_sel_tuntas || 0} dari ${ring.total_sel_terisi || 0} nilai terisi mencapai KKTP`
            }
          : {
              label: 'Kelengkapan Nilai',
              nilai: `${ring.total_sel_terisi || 0}`,
              keterangan: 'Total sel nilai terisi pada kelas ini'
            },
        {
          label: 'Wali Kelas',
          nilai: data.kelas && data.kelas.nama_wali ? data.kelas.nama_wali : 'Belum diatur',
          keterangan: data.kelas ? `Kelas ${data.kelas.nama_kelas} · Tingkat ${data.kelas.tingkat}` : ''
        }
      ])
    );

    // Bilah alat kontrol Lembar Kelas
    const selectKelas = buatElemen(
      'select',
      {
        className: 'kontrol-input',
        'aria-label': 'Pilih kelas',
        onChange: async (e) => {
          idKelasTerpilih = e.target.value;
          await muatDataSubTab();
        }
      },
      daftarKelas.map((kl) =>
        buatElemen('option', {
          value: kl.id_kelas,
          selected: kl.id_kelas === (data.kelas ? data.kelas.id_kelas : idKelasTerpilih),
          textContent: `Kelas ${kl.nama_kelas}${kl.nama_wali ? ` · Wali: ${kl.nama_wali}` : ''}`
        })
      )
    );

    const inputCari = buatElemen('input', {
      type: 'search',
      className: 'kontrol-input input-cari',
      placeholder: 'Cari nama atau NISN siswa...',
      value: kataCariKelas,
      onInput: (e) => {
        kataCariKelas = e.target.value;
        perbaruiIsiTabelKelas();
      }
    });

    const selectUrut = buatElemen(
      'select',
      {
        className: 'kontrol-input',
        'aria-label': 'Urutan baris siswa',
        onChange: (e) => {
          urutKelas = e.target.value;
          perbaruiIsiTabelKelas();
        }
      },
      [
        buatElemen('option', { value: 'nama', selected: urutKelas === 'nama', textContent: 'Urut: Abjad Nama' }),
        buatElemen('option', { value: 'peringkat_kelas', selected: urutKelas === 'peringkat_kelas', textContent: 'Urut: Peringkat Kelas' }),
        buatElemen('option', { value: 'peringkat_paralel', selected: urutKelas === 'peringkat_paralel', textContent: 'Urut: Peringkat Paralel' })
      ]
    );

    const wadahTabelKelas = buatElemen('div');

    function perbaruiIsiTabelKelas() {
      bersihkan(wadahTabelKelas);
      const q = kataCariKelas.trim().toLowerCase();
      const barisFilter = (data.baris_siswa || []).filter((sw) => {
        if (q) {
          const cocok = String(sw.nama || '').toLowerCase().includes(q) ||
            String(sw.nisn || '').toLowerCase().includes(q) ||
            String(sw.nis || '').toLowerCase().includes(q);
          if (!cocok) return false;
        }
        if (filterBelumTuntasKelas) {
          const adaDiBawah = tampilKktp && (data.slot_mapel || []).some((sl) => {
            const sel = sw.nilai_per_slot && sw.nilai_per_slot[sl.id_slot];
            return sel && !sel.kosong && sel.di_bawah_kktp;
          });
          const belumLengkap = sw.status_kelengkapan !== 'lengkap';
          if (!adaDiBawah && !belumLengkap) return false;
        }
        return true;
      });

      const barisUrut = [...barisFilter].sort((a, b) => {
        if (urutKelas === 'peringkat_kelas') {
          if (a.peringkat_kelas !== null && b.peringkat_kelas !== null) {
            if (a.peringkat_kelas !== b.peringkat_kelas) return a.peringkat_kelas - b.peringkat_kelas;
          } else if (a.peringkat_kelas !== null) return -1;
          else if (b.peringkat_kelas !== null) return 1;
        } else if (urutKelas === 'peringkat_paralel') {
          if (a.peringkat_paralel !== null && b.peringkat_paralel !== null) {
            if (a.peringkat_paralel !== b.peringkat_paralel) return a.peringkat_paralel - b.peringkat_paralel;
          } else if (a.peringkat_paralel !== null) return -1;
          else if (b.peringkat_paralel !== null) return 1;
        }
        return String(a.nama || '').localeCompare(String(b.nama || ''));
      });

      wadahTabelKelas.appendChild(
        renderTabelMatriksNilai({
          mode: 'kelas',
          slotMapel: data.slot_mapel,
          barisTersaring: barisUrut,
          statistikSlot: data.statistik_slot,
          ringkasan: ring,
          tampilKktp
        })
      );
    }

    const cekPerluPerhatian = buatElemen('label', { className: 'item-centang', style: 'min-height:38px;' }, [
      buatElemen('input', {
        type: 'checkbox',
        checked: filterBelumTuntasKelas,
        onChange: (e) => {
          filterBelumTuntasKelas = Boolean(e.target.checked);
          perbaruiIsiTabelKelas();
        }
      }),
      buatElemen('span', {
        textContent: tampilKktp ? 'Hanya < KKTP / belum lengkap' : 'Hanya belum lengkap'
      })
    ]);

    const tombolUnduhKelas = konteks && konteks.mode_akses !== 'hanya_lihat_sekolah'
      ? buatElemen('button', {
          type: 'button',
          className: 'tombol tombol-utama',
          onClick: () =>
            bukaDialogUnduhLaporan({
              idKegiatan: idKegiatanTerpilih,
              jenisLaporan: 'kelas',
              idKelas: data.kelas ? data.kelas.id_kelas : idKelasTerpilih,
              hanyaFinal
            })
        }, [
          ikonLucide('printer'),
          buatElemen('span', { textContent: 'Unduh Laporan' })
        ])
      : null;

    wadahKonten.appendChild(
      buatElemen('div', { className: 'bilah-alat' }, [
        buatElemen('div', { className: 'kelompok-filter' }, [
          daftarKelas.length > 0 ? selectKelas : null,
          inputCari,
          selectUrut,
          cekPerluPerhatian
        ]),
        tombolUnduhKelas
      ])
    );

    perbaruiIsiTabelKelas();
    wadahKonten.appendChild(wadahTabelKelas);
    segarkanIkon(wadahKonten);

    const blokVarian = renderTabelRekapVarian(
      data.rekap_varian,
      tampilKktp,
      `Rincian Varian Mata Pelajaran — Kelas ${data.kelas ? data.kelas.nama_kelas : ''}`
    );
    if (blokVarian) wadahKonten.appendChild(blokVarian);
  }

  /* ========================================================================
     2. LEMBAR PARALEL
     ======================================================================== */
  function renderTampilanLembarParalel(data) {
    bersihkan(wadahKonten);
    renderPeringatanFinalisasi(data.belum_final_count);

    const keg = data.kegiatan;
    const tampilKktp = Boolean(keg.tampil_kktp);
    const ring = data.ringkasan || {};
    const tingkatList = data.tingkat_tersedia || [];

    wadahKonten.appendChild(
      renderKartuKpi([
        {
          label: `Peserta Tingkat ${data.tingkat}`,
          nilai: String(ring.jumlah_peserta || 0),
          keterangan: `${ring.peserta_lengkap || 0} lengkap · ${ring.peserta_belum_lengkap || 0} belum lengkap · ${ring.peserta_belum_ada_nilai || 0} belum ada nilai`
        },
        {
          label: 'Rata-rata Paralel',
          nilai: formatDuaDesimal(ring.rata_rata_seluruh_slot),
          keterangan: `Rata-rata jumlah nilai: ${formatDuaDesimal(ring.rata_rata_jumlah)}`
        },
        tampilKktp
          ? {
              label: 'Ketuntasan Tingkat',
              nilai: formatPersen(ring.persen_tuntas_keseluruhan),
              keterangan: `${ring.total_sel_tuntas || 0} dari ${ring.total_sel_terisi || 0} nilai terisi tuntas`
            }
          : {
              label: 'Sel Nilai Terisi',
              nilai: String(ring.total_sel_terisi || 0),
              keterangan: `Tingkat ${data.tingkat}`
            }
      ])
    );

    const kelasPadaTingkat = ((konteks && konteks.kelas) || []).filter(
      (kl) => kl.tingkat === data.tingkat
    );

    const selectTingkat = buatElemen(
      'div',
      { style: 'display:flex; flex-wrap:wrap; gap:6px;' },
      tingkatList.map((tg) =>
        buatElemen('button', {
          type: 'button',
          className: `tombol ${tg === data.tingkat ? 'tombol-utama' : 'tombol-sekunder'} tombol-kecil`,
          onClick: async () => {
            if (tingkatParalel === tg) return;
            tingkatParalel = tg;
            filterKelasParalel = '';
            await muatDataSubTab();
          }
        }, [buatElemen('span', { textContent: `Tingkat ${tg}` })])
      )
    );

    const selectFilterKelas = buatElemen(
      'select',
      {
        className: 'kontrol-input',
        'aria-label': 'Saring kelas pada paralel',
        onChange: (e) => {
          filterKelasParalel = e.target.value;
          perbaruiIsiTabelParalel();
        }
      },
      [
        buatElemen('option', { value: '', selected: !filterKelasParalel, textContent: 'Semua Kelas' }),
        ...kelasPadaTingkat.map((kl) =>
          buatElemen('option', {
            value: kl.id_kelas,
            selected: kl.id_kelas === filterKelasParalel,
            textContent: `Kelas ${kl.nama_kelas}`
          })
        )
      ]
    );

    const inputCari = buatElemen('input', {
      type: 'search',
      className: 'kontrol-input input-cari',
      placeholder: 'Cari nama atau NISN siswa...',
      value: kataCariParalel,
      onInput: (e) => {
        kataCariParalel = e.target.value;
        perbaruiIsiTabelParalel();
      }
    });

    const selectUrut = buatElemen(
      'select',
      {
        className: 'kontrol-input',
        'aria-label': 'Urutan tabel paralel',
        onChange: (e) => {
          urutParalel = e.target.value;
          perbaruiIsiTabelParalel();
        }
      },
      [
        buatElemen('option', { value: 'peringkat_paralel', selected: urutParalel === 'peringkat_paralel', textContent: 'Urut: Peringkat Paralel' }),
        buatElemen('option', { value: 'nama', selected: urutParalel === 'nama', textContent: 'Urut: Abjad Nama' }),
        buatElemen('option', { value: 'kelas_nama', selected: urutParalel === 'kelas_nama', textContent: 'Urut: Kelas & Nama' })
      ]
    );

    const wadahTabelParalel = buatElemen('div');

    function perbaruiIsiTabelParalel() {
      bersihkan(wadahTabelParalel);
      const q = kataCariParalel.trim().toLowerCase();
      const tersaring = (data.baris_siswa || []).filter((sw) => {
        if (filterKelasParalel && sw.id_kelas !== filterKelasParalel) return false;
        if (q) {
          return String(sw.nama || '').toLowerCase().includes(q) ||
            String(sw.nisn || '').toLowerCase().includes(q) ||
            String(sw.nama_kelas || '').toLowerCase().includes(q);
        }
        return true;
      });

      const terurut = [...tersaring].sort((a, b) => {
        if (urutParalel === 'nama') {
          return String(a.nama || '').localeCompare(String(b.nama || ''));
        }
        if (urutParalel === 'kelas_nama') {
          return String(a.nama_kelas || '').localeCompare(String(b.nama_kelas || '')) ||
            String(a.nama || '').localeCompare(String(b.nama || ''));
        }
        if (a.peringkat_paralel !== null && b.peringkat_paralel !== null) {
          if (a.peringkat_paralel !== b.peringkat_paralel) return a.peringkat_paralel - b.peringkat_paralel;
        } else if (a.peringkat_paralel !== null) return -1;
        else if (b.peringkat_paralel !== null) return 1;
        return String(a.nama || '').localeCompare(String(b.nama || ''));
      });

      wadahTabelParalel.appendChild(
        renderTabelMatriksNilai({
          mode: 'paralel',
          slotMapel: data.slot_mapel,
          barisTersaring: terurut,
          statistikSlot: data.statistik_slot,
          ringkasan: ring,
          tampilKktp
        })
      );
    }

    const tombolUnduhParalel = konteks && konteks.mode_akses === 'penuh'
      ? buatElemen('button', {
          type: 'button',
          className: 'tombol tombol-utama',
          onClick: () =>
            bukaDialogUnduhLaporan({
              idKegiatan: idKegiatanTerpilih,
              jenisLaporan: 'paralel',
              tingkat: data.tingkat || tingkatParalel,
              hanyaFinal
            })
        }, [
          ikonLucide('printer'),
          buatElemen('span', { textContent: 'Unduh Laporan' })
        ])
      : null;

    wadahKonten.appendChild(
      buatElemen('div', { className: 'bilah-alat' }, [
        buatElemen('div', { className: 'kelompok-filter' }, [
          selectTingkat,
          selectFilterKelas,
          inputCari,
          selectUrut
        ]),
        tombolUnduhParalel
      ])
    );

    perbaruiIsiTabelParalel();
    wadahKonten.appendChild(wadahTabelParalel);
    segarkanIkon(wadahKonten);

    const blokVarian = renderTabelRekapVarian(
      data.rekap_varian,
      tampilKktp,
      `Perbandingan Varian — Tingkat ${data.tingkat}`
    );
    if (blokVarian) wadahKonten.appendChild(blokVarian);
  }

  /* ========================================================================
     3. REKAPITULASI & HEATMAP
     ======================================================================== */
  function renderTampilanRekap(data) {
    bersihkan(wadahKonten);
    renderPeringatanFinalisasi(data.belum_final_count);

    const keg = data.kegiatan;
    const tampilKktp = Boolean(keg.tampil_kktp);
    const ringSek = data.ringkasan_sekolah || {};
    const tingkatList = data.tingkat_tersedia || [];
    if (!tingkatRekap || !tingkatList.includes(tingkatRekap)) {
      tingkatRekap = tingkatList[0] || '';
    }

    wadahKonten.appendChild(
      renderKartuKpi([
        {
          label: 'Total Peserta Efektif',
          nilai: String(ringSek.jumlah_peserta || 0),
          keterangan: `Tingkat ${(tingkatList || []).join(', ')}`
        },
        {
          label: 'Rata-rata Seluruh Sekolah',
          nilai: formatDuaDesimal(ringSek.rata_rata_seluruh_slot),
          keterangan: `${ringSek.peserta_ada_nilai || 0} siswa sudah memiliki minimal 1 nilai`
        },
        tampilKktp
          ? {
              label: 'Ketuntasan Keseluruhan',
              nilai: formatPersen(ringSek.persen_tuntas_keseluruhan),
              keterangan: 'Berdasarkan seluruh nilai terisi yang mencapai KKTP'
            }
          : {
              label: 'Peserta Lengkap',
              nilai: `${ringSek.peserta_lengkap || 0}`,
              keterangan: `Dari ${ringSek.jumlah_peserta || 0} peserta efektif`
            },
        {
          label: 'Perlu Kelengkapan',
          nilai: String((ringSek.peserta_belum_lengkap || 0) + (ringSek.peserta_belum_ada_nilai || 0)),
          keterangan: `${ringSek.peserta_belum_lengkap || 0} belum lengkap · ${ringSek.peserta_belum_ada_nilai || 0} belum ada nilai`
        }
      ])
    );

    const wadahMatriksRekap = buatElemen('div');

    function gambarMatriksTingkat() {
      bersihkan(wadahMatriksRekap);
      const dataTg = (data.rekap_per_tingkat && data.rekap_per_tingkat[tingkatRekap]) || null;
      if (!dataTg || !dataTg.slot_mapel || dataTg.slot_mapel.length === 0) {
        wadahMatriksRekap.appendChild(
          buatKotakPesan('info', `Belum ada slot mapel atau kelas pada Tingkat ${tingkatRekap}.`)
        );
        return;
      }

      const slots = dataTg.slot_mapel;
      const kelasList = dataTg.daftar_kelas || [];

      const header = [
        buatElemen('th', { className: 'kolom-sticky-no', textContent: 'No' }),
        buatElemen('th', { className: 'kolom-sticky-nama kolom-kiri', textContent: 'Kelas & Wali' }),
        buatElemen('th', { textContent: 'Peserta' }),
        ...slots.map((sl) =>
          buatElemen('th', { title: sl.nama }, [
            buatElemen('div', { textContent: sl.singkatan || sl.nama }),
            tampilKktp
              ? buatElemen('div', { className: 'teks-sekunder-kecil', textContent: `KKTP ${sl.kktp}` })
              : null
          ])
        ),
        buatElemen('th', { textContent: 'Rata-rata Kelas' }),
        tampilKktp ? buatElemen('th', { textContent: '% Tuntas' }) : null
      ];

      const rows = kelasList.map((kl, idx) =>
        buatElemen('tr', {}, [
          buatElemen('td', { className: 'kolom-sticky-no angka-tabular', textContent: String(idx + 1) }),
          buatElemen('td', { className: 'kolom-sticky-nama' }, [
            buatElemen('div', { style: 'font-weight:700;', textContent: `Kelas ${kl.nama_kelas}` }),
            buatElemen('div', { className: 'teks-sekunder-kecil', textContent: kl.nama_wali || 'Tanpa wali' })
          ]),
          buatElemen('td', {
            className: 'sel-skor angka-tabular',
            textContent: String(kl.ringkasan ? kl.ringkasan.jumlah_peserta : 0)
          }),
          ...slots.map((sl) => {
            const st = (kl.statistik_slot && kl.statistik_slot[sl.id_slot]) || null;
            if (!st || st.terisi === 0) {
              return buatElemen('td', { className: 'sel-heatmap sel-kosong-redup', textContent: '—' });
            }
            const cls = kelasHeatmap(st, tampilKktp);
            const subTeks = tampilKktp
              ? formatPersen(st.persen_tuntas)
              : `${st.terisi}/${st.total_peserta}`;
            return buatElemen('td', { className: `sel-heatmap ${cls}` }, [
              buatElemen('span', { className: 'nilai-heatmap-utama', textContent: formatDuaDesimal(st.rata_rata) }),
              buatElemen('span', { className: 'nilai-heatmap-sub', textContent: subTeks })
            ]);
          }),
          buatElemen('td', {
            className: 'sel-skor angka-tabular',
            style: 'font-weight:700;',
            textContent: formatDuaDesimal(kl.ringkasan ? kl.ringkasan.rata_rata_seluruh_slot : null)
          }),
          tampilKktp
            ? buatElemen('td', {
                className: 'sel-skor angka-tabular',
                style: 'font-weight:700;',
                textContent: formatPersen(kl.ringkasan ? kl.ringkasan.persen_tuntas_keseluruhan : null)
              })
            : null
        ])
      );

      // Baris agregat paralel tingkat di tfoot
      const footerCells = [
        buatElemen('td', { className: 'kolom-sticky-no', textContent: '·' }),
        buatElemen('td', { className: 'kolom-sticky-nama', textContent: `Agregat Tingkat ${tingkatRekap}` }),
        buatElemen('td', {
          className: 'sel-skor angka-tabular',
          textContent: String(dataTg.ringkasan ? dataTg.ringkasan.jumlah_peserta : 0)
        }),
        ...slots.map((sl) => {
          const st = (dataTg.statistik_slot && dataTg.statistik_slot[sl.id_slot]) || null;
          if (!st || st.terisi === 0) {
            return buatElemen('td', { className: 'sel-heatmap', textContent: '—' });
          }
          return buatElemen('td', { className: 'sel-heatmap' }, [
            buatElemen('span', { className: 'nilai-heatmap-utama', textContent: formatDuaDesimal(st.rata_rata) }),
            buatElemen('span', {
              className: 'nilai-heatmap-sub',
              textContent: tampilKktp ? formatPersen(st.persen_tuntas) : `${st.terisi}/${st.total_peserta}`
            })
          ]);
        }),
        buatElemen('td', {
          className: 'sel-skor angka-tabular',
          textContent: formatDuaDesimal(dataTg.ringkasan ? dataTg.ringkasan.rata_rata_seluruh_slot : null)
        }),
        tampilKktp
          ? buatElemen('td', {
              className: 'sel-skor angka-tabular',
              textContent: formatPersen(dataTg.ringkasan ? dataTg.ringkasan.persen_tuntas_keseluruhan : null)
            })
          : null
      ];

      wadahMatriksRekap.appendChild(
        buatElemen('section', { className: 'kartu', style: 'margin-top:14px;' }, [
          buatElemen('div', { className: 'kepala-kartu' }, [
            buatElemen('div', {}, [
              buatElemen('h3', {
                className: 'judul-kartu',
                textContent: `Heatmap Rata-rata Kelas × Mata Pelajaran — Tingkat ${tingkatRekap}`
              }),
              buatElemen('p', {
                className: 'teks-sekunder-kecil',
                style: 'margin:4px 0 0;',
                textContent: tampilKktp
                  ? 'Angka atas menunjukkan rata-rata kelas; angka bawah menunjukkan persentase ketuntasan KKTP.'
                  : 'Angka atas menunjukkan rata-rata kelas; angka bawah menunjukkan rasio nilai terisi/peserta.'
              })
            ])
          ]),
          buatElemen('div', { className: 'pembungkus-tabel-pemantauan', style: 'max-height:58vh;' }, [
            buatElemen('table', { className: 'tabel-pemantauan' }, [
              buatElemen('thead', {}, [buatElemen('tr', {}, header)]),
              buatElemen('tbody', {}, rows),
              buatElemen('tfoot', {}, [buatElemen('tr', {}, footerCells)])
            ])
          ])
        ])
      );

      const blokVarianTg = renderTabelRekapVarian(
        dataTg.rekap_varian,
        tampilKktp,
        `Rekap Varian Tingkat ${tingkatRekap}`
      );
      if (blokVarianTg) wadahMatriksRekap.appendChild(blokVarianTg);
    }

    const tombolUnduhRekap = konteks && konteks.mode_akses === 'penuh'
      ? buatElemen('button', {
          type: 'button',
          className: 'tombol tombol-utama',
          onClick: () =>
            bukaDialogUnduhLaporan({
              idKegiatan: idKegiatanTerpilih,
              jenisLaporan: 'rekap',
              hanyaFinal
            })
        }, [
          ikonLucide('printer'),
          buatElemen('span', { textContent: 'Unduh Laporan Rekap' })
        ])
      : null;

    // Pemilih tingkat untuk matriks heatmap
    const bilahTingkat = buatElemen(
      'div',
      { className: 'bilah-alat', style: 'margin-top:16px; margin-bottom:4px;' },
      [
        buatElemen(
          'div',
          { style: 'display:flex; flex-wrap:wrap; gap:8px;' },
          tingkatList.map((tg) => {
            const btn = buatElemen('button', {
              type: 'button',
              className: `tombol ${tg === tingkatRekap ? 'tombol-utama' : 'tombol-sekunder'} tombol-kecil`,
              onClick: () => {
                tingkatRekap = tg;
                for (const b of bilahTingkat.querySelectorAll('button')) {
                  const aktif = b.dataset.tg === tg;
                  b.className = `tombol ${aktif ? 'tombol-utama' : 'tombol-sekunder'} tombol-kecil`;
                }
                gambarMatriksTingkat();
              }
            }, [buatElemen('span', { textContent: `Tingkat ${tg}` })]);
            btn.dataset.tg = tg;
            return btn;
          })
        ),
        tombolUnduhRekap
      ]
    );

    wadahKonten.appendChild(bilahTingkat);
    gambarMatriksTingkat();
    wadahKonten.appendChild(wadahMatriksRekap);
    segarkanIkon(wadahKonten);

    // Rekap perbandingan varian tingkat sekolah (mis. Seni Budaya vs Prakarya seluruh sekolah)
    if (ringSek.rekap_varian && ringSek.rekap_varian.length > 0) {
      const blokVarianSek = buatElemen('section', { className: 'kartu', style: 'margin-top:16px;' }, [
        buatElemen('div', { className: 'kepala-kartu' }, [
          buatElemen('div', {}, [
            buatElemen('h3', { className: 'judul-kartu', textContent: 'Perbandingan Varian Lintas Tingkat (Seluruh Sekolah)' }),
            buatElemen('p', {
              className: 'teks-sekunder-kecil',
              style: 'margin:4px 0 0;',
              textContent: 'Agregasi performa per varian pilihan siswa di seluruh tingkat peserta kegiatan.'
            })
          ])
        ]),
        buatElemen('div', { className: 'pembungkus-tabel' }, [
          buatElemen('table', { className: 'tabel-data' }, [
            buatElemen('thead', {}, [
              buatElemen('tr', {}, [
                buatElemen('th', { textContent: 'Nama Varian' }),
                buatElemen('th', { className: 'kolom-angka', textContent: 'Terisi / Peserta' }),
                buatElemen('th', { className: 'kolom-angka', textContent: 'Rata-rata' }),
                buatElemen('th', { className: 'kolom-angka', textContent: 'Tertinggi' }),
                buatElemen('th', { className: 'kolom-angka', textContent: 'Terendah' }),
                tampilKktp ? buatElemen('th', { className: 'kolom-angka', textContent: 'Tuntas' }) : null,
                tampilKktp ? buatElemen('th', { className: 'kolom-angka', textContent: '% Tuntas' }) : null
              ])
            ]),
            buatElemen(
              'tbody',
              {},
              ringSek.rekap_varian.map((v) =>
                buatElemen('tr', {}, [
                  buatElemen('td', { style: 'font-weight:600;', textContent: v.nama }),
                  buatElemen('td', { className: 'kolom-angka', textContent: `${v.terisi} / ${v.total_peserta}` }),
                  buatElemen('td', { className: 'kolom-angka', textContent: formatDuaDesimal(v.rata_rata) }),
                  buatElemen('td', { className: 'kolom-angka', textContent: formatBulat(v.tertinggi) }),
                  buatElemen('td', { className: 'kolom-angka', textContent: formatBulat(v.terendah) }),
                  tampilKktp ? buatElemen('td', { className: 'kolom-angka', textContent: `${v.tuntas} (${v.belum_tuntas} blm)` }) : null,
                  tampilKktp ? buatElemen('td', { className: 'kolom-angka', textContent: formatPersen(v.persen_tuntas) }) : null
                ])
              )
            )
          ])
        ])
      ]);
      wadahKonten.appendChild(blokVarianSek);
    }
  }

  /* ========================================================================
     4. GRAFIK (Chart.js 4.4.7, sinkron tema & mode gelap)
     ======================================================================== */
  function gambarGrafikChartJs(wadahTarget, data) {
    hancurkanSemuaChart();
    bersihkan(wadahTarget);

    const tingkatList = data.tingkat_tersedia || [];
    if (tingkatList.length === 0) {
      wadahTarget.appendChild(buatKotakPesan('info', 'Belum ada data tingkat peserta untuk ditampilkan sebagai grafik.'));
      return;
    }

    if (!tingkatGrafik1 || !tingkatList.includes(tingkatGrafik1)) {
      tingkatGrafik1 = tingkatList[0];
    }
    if (tingkatGrafik3 && tingkatGrafik3 !== 'semua' && !tingkatList.includes(tingkatGrafik3)) {
      tingkatGrafik3 = 'semua';
    }
    if (!tingkatGrafik3) tingkatGrafik3 = tingkatList[0];

    const keg = data.kegiatan;
    const tampilKktp = Boolean(keg.tampil_kktp);

    if (typeof window.Chart !== 'function') {
      wadahTarget.appendChild(
        buatKotakPesan(
          'peringatan',
          'Pustaka grafik (Chart.js) belum termuat. Periksa koneksi internet Anda lalu muat ulang halaman.'
        )
      );
      return;
    }

    const palet = ambilPaletTemaAktif();
    const kanvas1 = buatElemen('canvas', { 'aria-label': 'Grafik rata-rata antar rombel' });
    const kanvas2 = buatElemen('canvas', { 'aria-label': 'Grafik performa mata pelajaran' });
    const kanvas3 = buatElemen('canvas', { 'aria-label': 'Histogram sebaran nilai' });

    const selTingkat1 = buatElemen(
      'select',
      {
        className: 'kontrol-input',
        'aria-label': 'Tingkat untuk grafik rombel',
        onChange: (e) => {
          tingkatGrafik1 = e.target.value;
          perbaruiChart1Dan2();
        }
      },
      tingkatList.map((tg) =>
        buatElemen('option', {
          value: tg,
          selected: tg === tingkatGrafik1,
          textContent: `Tingkat ${tg}`
        })
      )
    );

    const selTingkat3 = buatElemen(
      'select',
      {
        className: 'kontrol-input',
        'aria-label': 'Tingkat untuk histogram sebaran nilai',
        onChange: (e) => {
          tingkatGrafik3 = e.target.value;
          slotGrafik3 = '';
          isiOpsiSlotGrafik3();
          perbaruiChart3();
        }
      },
      [
        buatElemen('option', { value: 'semua', selected: tingkatGrafik3 === 'semua', textContent: 'Semua Tingkat' }),
        ...tingkatList.map((tg) =>
          buatElemen('option', {
            value: tg,
            selected: tg === tingkatGrafik3,
            textContent: `Tingkat ${tg}`
          })
        )
      ]
    );

    const selSlot3 = buatElemen('select', {
      className: 'kontrol-input',
      'aria-label': 'Mata pelajaran untuk histogram',
      onChange: (e) => {
        slotGrafik3 = e.target.value;
        perbaruiChart3();
      }
    });

    function isiOpsiSlotGrafik3() {
      bersihkan(selSlot3);
      selSlot3.appendChild(buatElemen('option', { value: '', selected: !slotGrafik3, textContent: 'Semua Mapel' }));
      if (tingkatGrafik3 !== 'semua') {
        const rekapTg = data.rekap_per_tingkat && data.rekap_per_tingkat[tingkatGrafik3];
        for (const sl of (rekapTg && rekapTg.slot_mapel) || []) {
          selSlot3.appendChild(
            buatElemen('option', {
              value: sl.id_slot,
              selected: slotGrafik3 === sl.id_slot,
              textContent: sl.nama
            })
          );
        }
      }
      selSlot3.disabled = tingkatGrafik3 === 'semua';
    }
    isiOpsiSlotGrafik3();

    const gridGrafik = buatElemen('section', { className: 'grid-grafik-pemantauan' }, [
      buatElemen('article', { className: 'kartu' }, [
        buatElemen('div', { className: 'kepala-kartu-grafik' }, [
          buatElemen('div', {}, [
            buatElemen('h3', { className: 'judul-kartu', textContent: 'Rata-rata Nilai per Rombel' }),
            buatElemen('p', {
              className: 'teks-sekunder-kecil',
              style: 'margin:2px 0 0;',
              textContent: 'Membandingkan rata-rata keseluruhan nilai antar kelas dalam satu tingkat.'
            })
          ]),
          buatElemen('div', { className: 'kontrol-kartu-grafik' }, [selTingkat1])
        ]),
        buatElemen('div', { className: 'wadah-kanvas-grafik' }, [kanvas1])
      ]),
      buatElemen('article', { className: 'kartu' }, [
        buatElemen('div', { className: 'kepala-kartu-grafik' }, [
          buatElemen('div', {}, [
            buatElemen('h3', {
              className: 'judul-kartu',
              textContent: tampilKktp ? 'Rata-rata & Ketuntasan per Mapel' : 'Rata-rata Nilai per Mapel'
            }),
            buatElemen('p', {
              className: 'teks-sekunder-kecil',
              style: 'margin:2px 0 0;',
              textContent: 'Mengikuti tingkat terpilih di grafik sebelah kiri.'
            })
          ])
        ]),
        buatElemen('div', { className: 'wadah-kanvas-grafik' }, [kanvas2])
      ]),
      buatElemen('article', { className: 'kartu kartu-grafik-penuh' }, [
        buatElemen('div', { className: 'kepala-kartu-grafik' }, [
          buatElemen('div', {}, [
            buatElemen('h3', { className: 'judul-kartu', textContent: 'Sebaran Rentang Nilai' }),
            buatElemen('p', {
              className: 'teks-sekunder-kecil',
              style: 'margin:2px 0 0;',
              textContent: 'Jumlah sel nilai pada rentang <50, 50–59, 60–69, 70–79, 80–89, dan 90–100.'
            })
          ]),
          buatElemen('div', { className: 'kontrol-kartu-grafik' }, [selTingkat3, selSlot3])
        ]),
        buatElemen('div', { className: 'wadah-kanvas-grafik' }, [kanvas3])
      ])
    ]);

    if (konteks && konteks.mode_akses === 'penuh') {
      wadahTarget.appendChild(
        buatElemen('div', { className: 'bilah-alat', style: 'margin-bottom:14px;' }, [
          buatElemen('div', {
            className: 'teks-sekunder-kecil',
            textContent: 'Ekspor grafik tingkat dalam format PNG, PDF landscape, atau Excel (gambar / grafik asli dapat diedit).'
          }),
          buatElemen('button', {
            type: 'button',
            className: 'tombol tombol-utama',
            onClick: () =>
              bukaDialogUnduhGrafik({
                idKegiatan: idKegiatanTerpilih,
                tingkat: tingkatGrafik1 || 'semua',
                hanyaFinal
              })
          }, [
            ikonLucide('download'),
            buatElemen('span', { textContent: 'Unduh Grafik' })
          ])
        ])
      );
      segarkanIkon(wadahTarget);
    }

    wadahTarget.appendChild(gridGrafik);

    let chart1 = null;
    let chart2 = null;
    let chart3 = null;

    function opsiDasarSkala(judulY, maksY) {
      return {
        responsive: true,
        maintainAspectRatio: false,
        plugins: {
          legend: {
            labels: {
              color: palet.teksSekunder,
              font: { family: "'Plus Jakarta Sans', sans-serif", size: 12 }
            }
          }
        },
        scales: {
          x: {
            ticks: { color: palet.teksSekunder, font: { size: 11 } },
            grid: { color: palet.borderHalus }
          },
          y: {
            beginAtZero: true,
            ...(maksY ? { suggestedMax: maksY } : {}),
            ticks: { color: palet.teksSekunder, font: { size: 11 } },
            grid: { color: palet.borderHalus },
            title: { display: Boolean(judulY), text: judulY, color: palet.teksRedup, font: { size: 11 } }
          }
        }
      };
    }

    function perbaruiChart1Dan2() {
      const rekapTg = (data.rekap_per_tingkat && data.rekap_per_tingkat[tingkatGrafik1]) || null;
      const kelasList = (rekapTg && rekapTg.daftar_kelas) || [];
      const slotList = (rekapTg && rekapTg.slot_mapel) || [];
      const statSlot = (rekapTg && rekapTg.statistik_slot) || {};

      if (chart1) {
        chart1.destroy();
        daftarChartAktif = daftarChartAktif.filter((c) => c !== chart1);
      }
      if (chart2) {
        chart2.destroy();
        daftarChartAktif = daftarChartAktif.filter((c) => c !== chart2);
      }

      chart1 = new window.Chart(kanvas1.getContext('2d'), {
        type: 'bar',
        data: {
          labels: kelasList.map((k) => k.nama_kelas),
          datasets: [
            {
              label: `Rata-rata Kelas (Tingkat ${tingkatGrafik1})`,
              data: kelasList.map((k) => (k.ringkasan && k.ringkasan.rata_rata_seluruh_slot !== null ? k.ringkasan.rata_rata_seluruh_slot : 0)),
              backgroundColor: palet.aksen,
              borderRadius: 6
            }
          ]
        },
        options: opsiDasarSkala('Rata-rata (0–100)', 100)
      });
      daftarChartAktif.push(chart1);

      const datasetsChart2 = [
        {
          label: 'Rata-rata Mapel',
          data: slotList.map((sl) => {
            const st = statSlot[sl.id_slot];
            return st && st.rata_rata !== null ? st.rata_rata : 0;
          }),
          backgroundColor: palet.aksen,
          borderRadius: 5
        }
      ];
      if (tampilKktp) {
        datasetsChart2.push({
          label: '% Ketuntasan',
          data: slotList.map((sl) => {
            const st = statSlot[sl.id_slot];
            return st && st.persen_tuntas !== null ? st.persen_tuntas : 0;
          }),
          backgroundColor: palet.sukses,
          borderRadius: 5
        });
      }

      chart2 = new window.Chart(kanvas2.getContext('2d'), {
        type: 'bar',
        data: {
          labels: slotList.map((sl) => sl.singkatan || sl.nama),
          datasets: datasetsChart2
        },
        options: opsiDasarSkala('Skor / %', 100)
      });
      daftarChartAktif.push(chart2);
    }

    function perbaruiChart3() {
      if (chart3) {
        chart3.destroy();
        daftarChartAktif = daftarChartAktif.filter((c) => c !== chart3);
      }

      let hist = data.sebaran_sekolah || { labels: [], counts: [] };
      if (tingkatGrafik3 !== 'semua') {
        const rekapTg = data.rekap_per_tingkat && data.rekap_per_tingkat[tingkatGrafik3];
        if (rekapTg) {
          hist = slotGrafik3 && rekapTg.sebaran_per_slot && rekapTg.sebaran_per_slot[slotGrafik3]
            ? rekapTg.sebaran_per_slot[slotGrafik3]
            : (rekapTg.sebaran_nilai || { labels: [], counts: [] });
        }
      }

      const labelsHist = Array.isArray(hist)
        ? hist.map((b) => b.label)
        : (Array.isArray(hist.labels) ? hist.labels : []);
      const countsHist = Array.isArray(hist)
        ? hist.map((b) => b.jumlah)
        : (Array.isArray(hist.counts) ? hist.counts : []);

      const warnaBatang = [
        palet.bahaya,
        palet.peringatan,
        palet.peringatan,
        palet.aksen,
        palet.aksen,
        palet.sukses
      ];

      chart3 = new window.Chart(kanvas3.getContext('2d'), {
        type: 'bar',
        data: {
          labels: labelsHist,
          datasets: [
            {
              label: 'Jumlah Nilai',
              data: countsHist,
              backgroundColor: warnaBatang,
              borderRadius: 6
            }
          ]
        },
        options: opsiDasarSkala('Jumlah Nilai', null)
      });
      daftarChartAktif.push(chart3);
    }

    perbaruiChart1Dan2();
    perbaruiChart3();
    pastikanObserverTema();
  }

  function renderTampilanGrafik(data) {
    renderPeringatanFinalisasi(data.belum_final_count);
    dataRekapGrafikCache = data;
    gambarGrafikChartJs(wadahKonten, data);
  }

  /* ========================================================================
     5. DAFTAR REMEDIAL & BELUM LENGKAP (2 TAB TERPISAH)
     ======================================================================== */
  function renderTampilanRemedial(data) {
    bersihkan(wadahKonten);
    renderPeringatanFinalisasi(data.belum_final_count);

    const ring = data.ringkasan || {};
    const opsi = data.opsi_filter || { tingkat: [], kelas: [], slot: [] };
    const keg = data.kegiatan || {};

    if (!keg.tampil_kktp) {
      wadahKonten.appendChild(
        buatElemen('div', { style: 'margin-bottom:14px;' }, [
          buatKotakPesan(
            'info',
            'Pengaturan "Tampilkan KKTP" sedang dimatikan untuk kegiatan ini. Daftar remedial tetap membantu pemetaan nilai di bawah KKTP internal sekolah.'
          )
        ])
      );
    }

    wadahKonten.appendChild(
      renderKartuKpi([
        {
          label: 'Kasus Remedial (< KKTP)',
          nilai: String(ring.jumlah_kasus_remedial || 0),
          keterangan: `Melibatkan ${ring.jumlah_siswa_remedial || 0} siswa unik`
        },
        {
          label: 'Siswa Belum Lengkap',
          nilai: String(ring.jumlah_belum_lengkap || 0),
          keterangan: `${ring.jumlah_belum_ada_nilai || 0} di antaranya belum memiliki satu pun nilai`
        }
      ])
    );

    // Dua tab terpisah sesuai keputusan pengguna
    const bilahTab = buatElemen('div', { className: 'bilah-subtab-pemantauan', style: 'margin-top:16px;' }, [
      buatElemen('button', {
        type: 'button',
        className: `tombol-subtab-pemantauan${tabRemedialAktif === 'remedial' ? ' aktif' : ''}`,
        onClick: () => {
          tabRemedialAktif = 'remedial';
          renderTampilanRemedial(data);
        }
      }, [
        ikonLucide('alert-triangle'),
        buatElemen('span', { textContent: `Daftar Remedial (${(data.remedial || []).length})` })
      ]),
      buatElemen('button', {
        type: 'button',
        className: `tombol-subtab-pemantauan${tabRemedialAktif === 'belum_lengkap' ? ' aktif' : ''}`,
        onClick: () => {
          tabRemedialAktif = 'belum_lengkap';
          renderTampilanRemedial(data);
        }
      }, [
        ikonLucide('clock'),
        buatElemen('span', { textContent: `Belum Lengkap (${(data.belum_lengkap || []).length})` })
      ])
    ]);
    wadahKonten.appendChild(bilahTab);

    // Filter server + pencarian lokal nama/NISN
    const selTingkat = buatElemen(
      'select',
      {
        className: 'kontrol-input',
        'aria-label': 'Filter tingkat',
        onChange: async (e) => {
          filterTingkatRem = e.target.value;
          filterKelasRem = '';
          filterSlotRem = '';
          await muatDataSubTab();
        }
      },
      [
        buatElemen('option', { value: '', selected: !filterTingkatRem, textContent: 'Semua Tingkat' }),
        ...(opsi.tingkat || []).map((tg) =>
          buatElemen('option', { value: tg, selected: tg === filterTingkatRem, textContent: `Tingkat ${tg}` })
        )
      ]
    );

    const selKelas = buatElemen(
      'select',
      {
        className: 'kontrol-input',
        'aria-label': 'Filter kelas',
        onChange: async (e) => {
          filterKelasRem = e.target.value;
          await muatDataSubTab();
        }
      },
      [
        buatElemen('option', { value: '', selected: !filterKelasRem, textContent: 'Semua Kelas' }),
        ...(opsi.kelas || []).map((kl) =>
          buatElemen('option', { value: kl.id_kelas, selected: kl.id_kelas === filterKelasRem, textContent: `Kelas ${kl.nama_kelas}` })
        )
      ]
    );

    const selSlot = buatElemen(
      'select',
      {
        className: 'kontrol-input',
        'aria-label': 'Filter mata pelajaran',
        onChange: async (e) => {
          filterSlotRem = e.target.value;
          await muatDataSubTab();
        }
      },
      [
        buatElemen('option', { value: '', selected: !filterSlotRem, textContent: 'Semua Mata Pelajaran' }),
        ...(opsi.slot || []).map((sl) =>
          buatElemen('option', {
            value: sl.id_slot,
            selected: sl.id_slot === filterSlotRem,
            textContent: `Kelas ${sl.tingkat} · ${sl.nama} (KKTP ${sl.kktp})`
          })
        )
      ]
    );

    const wadahTabelRem = buatElemen('div');

    function gambarTabelAktif() {
      bersihkan(wadahTabelRem);
      const q = kataCariRem.trim().toLowerCase();

      if (tabRemedialAktif === 'remedial') {
        const rows = (data.remedial || []).filter((item) => {
          if (!q) return true;
          return String(item.nama || '').toLowerCase().includes(q) ||
            String(item.nisn || '').toLowerCase().includes(q) ||
            String(item.nama_kelas || '').toLowerCase().includes(q) ||
            String(item.nama_slot || '').toLowerCase().includes(q);
        });

        if (rows.length === 0) {
          wadahTabelRem.appendChild(
            buatKotakPesan('sukses', 'Tidak ada siswa yang di bawah KKTP untuk filter yang dipilih.')
          );
          return;
        }

        wadahTabelRem.appendChild(
          buatElemen('div', { className: 'pembungkus-tabel' }, [
            buatElemen('table', { className: 'tabel-data' }, [
              buatElemen('thead', {}, [
                buatElemen('tr', {}, [
                  buatElemen('th', { textContent: 'No' }),
                  buatElemen('th', { textContent: 'Nama Siswa' }),
                  buatElemen('th', { textContent: 'Kelas' }),
                  buatElemen('th', { textContent: 'Mata Pelajaran' }),
                  buatElemen('th', { className: 'kolom-angka', textContent: 'Nilai' }),
                  buatElemen('th', { className: 'kolom-angka', textContent: 'KKTP' }),
                  buatElemen('th', { className: 'kolom-angka', textContent: 'Selisih' })
                ])
              ]),
              buatElemen(
                'tbody',
                {},
                rows.map((r, idx) =>
                  buatElemen('tr', {}, [
                    buatElemen('td', { className: 'angka-tabular', textContent: String(idx + 1) }),
                    buatElemen('td', {}, [
                      buatElemen('div', { style: 'font-weight:600;', textContent: r.nama }),
                      buatElemen('div', { className: 'teks-sekunder-kecil angka-tabular', textContent: r.nisn || '—' })
                    ]),
                    buatElemen('td', { style: 'font-weight:600;', textContent: r.nama_kelas }),
                    buatElemen('td', {}, [
                      buatElemen('div', { textContent: r.nama_slot }),
                      r.nama_varian && r.nama_varian !== r.nama_slot
                        ? buatElemen('div', { className: 'tag-varian-kecil', textContent: r.nama_varian })
                        : null
                    ]),
                    buatElemen('td', { className: 'kolom-angka teks-status-bahaya', textContent: `< ${r.nilai}` }),
                    buatElemen('td', { className: 'kolom-angka', textContent: String(r.kktp) }),
                    buatElemen('td', { className: 'kolom-angka teks-status-bahaya', textContent: `-${r.selisih}` })
                  ])
                )
              )
            ])
          ])
        );
        return;
      }

      // Tab Belum Lengkap
      const rowsBelum = (data.belum_lengkap || []).filter((item) => {
        if (!q) return true;
        return String(item.nama || '').toLowerCase().includes(q) ||
          String(item.nisn || '').toLowerCase().includes(q) ||
          String(item.nama_kelas || '').toLowerCase().includes(q);
      });

      if (rowsBelum.length === 0) {
        wadahTabelRem.appendChild(
          buatKotakPesan('sukses', 'Seluruh peserta efektif pada filter ini sudah memiliki nilai lengkap.')
        );
        return;
      }

      wadahTabelRem.appendChild(
        buatElemen('div', { className: 'pembungkus-tabel' }, [
          buatElemen('table', { className: 'tabel-data' }, [
            buatElemen('thead', {}, [
              buatElemen('tr', {}, [
                buatElemen('th', { textContent: 'No' }),
                buatElemen('th', { textContent: 'Nama Siswa' }),
                buatElemen('th', { textContent: 'Kelas' }),
                buatElemen('th', { textContent: 'Status Kelengkapan' }),
                buatElemen('th', { className: 'kolom-angka', textContent: 'Terisi' }),
                buatElemen('th', { textContent: 'Mapel Masih Kosong' })
              ])
            ]),
            buatElemen(
              'tbody',
              {},
              rowsBelum.map((b, idx) =>
                buatElemen('tr', {}, [
                  buatElemen('td', { className: 'angka-tabular', textContent: String(idx + 1) }),
                  buatElemen('td', {}, [
                    buatElemen('div', { style: 'font-weight:600;', textContent: b.nama }),
                    buatElemen('div', { className: 'teks-sekunder-kecil angka-tabular', textContent: b.nisn || '—' })
                  ]),
                  buatElemen('td', { style: 'font-weight:600;', textContent: b.nama_kelas }),
                  buatElemen('td', {}, [
                    buatElemen('span', {
                      className: b.status_kelengkapan === 'belum_ada_nilai' ? 'teks-status-bahaya' : 'teks-status-peringatan',
                      textContent: b.status_kelengkapan === 'belum_ada_nilai' ? 'Belum ada nilai' : 'Belum lengkap'
                    }),
                    b.status_peserta === 'susulan'
                      ? buatElemen('span', { className: 'teks-sekunder-kecil', textContent: ' · susulan' })
                      : null
                  ]),
                  buatElemen('td', { className: 'kolom-angka', textContent: `${b.terisi_count} / ${b.total_slot}` }),
                  buatElemen('td', {
                    className: 'teks-sekunder-kecil',
                    textContent: (b.mapel_kosong || []).join(', ') || '—'
                  })
                ])
              )
            )
          ])
        ])
      );
    }

    const inputCari = buatElemen('input', {
      type: 'search',
      className: 'kontrol-input input-cari',
      placeholder: 'Cari nama siswa atau kelas...',
      value: kataCariRem,
      onInput: (e) => {
        kataCariRem = e.target.value;
        gambarTabelAktif();
      }
    });

    wadahKonten.appendChild(
      buatElemen('div', { className: 'bilah-alat' }, [
        buatElemen('div', { className: 'kelompok-filter' }, [
          selTingkat,
          selKelas,
          tabRemedialAktif === 'remedial' ? selSlot : null,
          inputCari
        ])
      ])
    );

    gambarTabelAktif();
    wadahKonten.appendChild(wadahTabelRem);
    segarkanIkon(wadahKonten);
  }

  /* ========================================================================
     PENGAMBILAN DATA SERVER
     ======================================================================== */
  async function muatDataSubTab() {
    hancurkanSemuaChart();
    bersihkan(wadahKonten);

    if (!konteks || !konteks.kegiatan_terpilih) {
      bersihkan(wadahPeringatan);
      wadahKonten.appendChild(
        buatKotakPesan(
          'info',
          'Belum ada kegiatan penilaian yang dapat dipantau. Kegiatan berstatus Draft tidak ditampilkan kepada Kepala Sekolah atau Wali Kelas.'
        )
      );
      return;
    }

    wadahKonten.appendChild(
      buatElemen('div', { className: 'muat-awal', style: 'min-height:180px;' }, [
        buatElemen('div', { className: 'pemutar', 'aria-hidden': 'true' }),
        buatElemen('p', { textContent: 'Menghitung & memuat data pemantauan...' })
      ])
    );

    try {
      if (subTabAktif === 'kelas') {
        const daftarKelas = konteks.kelas || [];
        if (daftarKelas.length === 0) {
          bersihkan(wadahKonten);
          bersihkan(wadahPeringatan);
          wadahKonten.appendChild(
            buatKotakPesan(
              'info',
              konteks.mode_akses === 'wali_kelas'
                ? 'Anda tidak tercatat sebagai wali kelas pada tingkat peserta kegiatan ini.'
                : 'Belum ada kelas peserta pada kegiatan terpilih.'
            )
          );
          return;
        }
        if (!idKelasTerpilih || !daftarKelas.some((k) => k.id_kelas === idKelasTerpilih)) {
          idKelasTerpilih = daftarKelas[0].id_kelas;
        }
        const data = await panggilApi(
          'ambilLembarKelas',
          {
            id_kegiatan: idKegiatanTerpilih,
            id_kelas: idKelasTerpilih,
            hanya_final: hanyaFinal
          },
          ambilToken()
        );
        if (!wadah.isConnected) return;
        dataTampilanAktif = data;
        renderTampilanLembarKelas(data);
        return;
      }

      if (subTabAktif === 'paralel') {
        const data = await panggilApi(
          'ambilLembarParalel',
          {
            id_kegiatan: idKegiatanTerpilih,
            tingkat: tingkatParalel,
            hanya_final: hanyaFinal
          },
          ambilToken()
        );
        if (!wadah.isConnected) return;
        tingkatParalel = data.tingkat || tingkatParalel;
        dataTampilanAktif = data;
        renderTampilanLembarParalel(data);
        return;
      }

      if (subTabAktif === 'rekap' || subTabAktif === 'grafik') {
        const data = dataRekapGrafikCache || (await panggilApi(
          'ambilRekapDanGrafik',
          {
            id_kegiatan: idKegiatanTerpilih,
            hanya_final: hanyaFinal
          },
          ambilToken()
        ));
        if (!wadah.isConnected) return;
        dataRekapGrafikCache = data;
        dataTampilanAktif = data;
        if (subTabAktif === 'rekap') renderTampilanRekap(data);
        else renderTampilanGrafik(data);
        return;
      }

      if (subTabAktif === 'remedial') {
        const data = await panggilApi(
          'ambilDaftarRemedial',
          {
            id_kegiatan: idKegiatanTerpilih,
            tingkat: filterTingkatRem,
            id_kelas: filterKelasRem,
            id_slot: filterSlotRem,
            hanya_final: hanyaFinal
          },
          ambilToken()
        );
        if (!wadah.isConnected) return;
        dataTampilanAktif = data;
        renderTampilanRemedial(data);
      }
    } catch (err) {
      if (!wadah.isConnected) return;
      bersihkan(wadahKonten);
      bersihkan(wadahPeringatan);
      wadahKonten.appendChild(
        buatKotakPesan('bahaya', err.message || 'Gagal memuat data pemantauan nilai.')
      );
      if (err.kode === 'AKSES_DITOLAK' && konteks && konteks.mode_akses === 'wali_kelas' && subTabAktif !== 'kelas') {
        wadahKonten.appendChild(
          buatElemen('div', { style: 'margin-top:12px;' }, [
            buatElemen('button', {
              type: 'button',
              className: 'tombol tombol-utama',
              onClick: () => navigasiKe('#pemantauan/kelas')
            }, [buatElemen('span', { textContent: 'Buka Lembar Kelas Perwalian' })])
          ])
        );
      }
    }
  }

  async function muatKonteksDanTampilan(pertamaKali) {
    if (pertamaKali) {
      bersihkan(wadahKonten);
      wadahKonten.appendChild(
        buatElemen('div', { className: 'muat-awal', style: 'min-height:180px;' }, [
          buatElemen('div', { className: 'pemutar', 'aria-hidden': 'true' }),
          buatElemen('p', { textContent: 'Memuat konteks pemantauan...' })
        ])
      );
    }

    try {
      konteks = await panggilApi(
        'ambilKonteksPemantauan',
        { id_kegiatan: idKegiatanTerpilih || '' },
        ambilToken()
      );
      if (!wadah.isConnected) return;

      if (konteks.kegiatan_terpilih) {
        idKegiatanTerpilih = konteks.kegiatan_terpilih.id_kegiatan;
        simpanPreferensiSesi(KUNCI_SESI_KEG, idKegiatanTerpilih);
      } else {
        idKegiatanTerpilih = '';
      }

      renderHeaderDanKonteks();
      await muatDataSubTab();
    } catch (err) {
      if (!wadah.isConnected) return;
      bersihkan(wadahHeader);
      bersihkan(wadahKonteks);
      bersihkan(wadahPeringatan);
      bersihkan(wadahSubTab);
      bersihkan(wadahKonten);
      renderHeaderDanKonteks();
      wadahKonten.appendChild(
        buatKotakPesan('bahaya', err.message || 'Anda tidak memiliki akses ke halaman pemantauan ini.')
      );
      wadahKonten.appendChild(
        buatElemen('div', { style: 'margin-top:12px;' }, [
          buatElemen('button', {
            type: 'button',
            className: 'tombol tombol-sekunder',
            onClick: () => navigasiKe('#beranda')
          }, [ikonLucide('arrow-left'), buatElemen('span', { textContent: 'Kembali ke Beranda' })])
        ])
      );
      segarkanIkon(wadahKonten);
    }
  }

  muatKonteksDanTampilan(true);
}
