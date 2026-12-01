/**
 * js/laporan/pratinjau-cetak.js
 * Merender pratinjau tata letak cetak menyerupai kertas asli (A4/F4, portrait/landscape)
 * menggunakan model tata letak tunggal yang sama dengan PDF dan Excel.
 */

import { bersihkan, buatElemen, ikonLucide, segarkanIkon } from '../ui.js';
import {
  ambilSpesifikasiKertas,
  bangunKopLaporan,
  bangunKopLaporanSiswa,
  formatDuaDesimalLaporan,
  formatPersenLaporan,
  labelHeaderSlot,
  susunModelBlokRekap,
  susunModelLaporanSiswa,
  susunModelLembarNilai
} from './model-tata-letak.js';

/**
 * Membangun elemen Kop 3 baris tengah (+ logo/alamat opsional) pada pratinjau kertas.
 */
function buatElemenKopPratinjau(kop) {
  const blokTeks = buatElemen('div', { className: 'kop-pratinjau-tengah' }, [
    buatElemen('div', { className: 'kop-pratinjau-baris', textContent: kop.baris1 }),
    buatElemen('div', { className: 'kop-pratinjau-baris', textContent: kop.baris2 }),
    kop.baris3 ? buatElemen('div', { className: 'kop-pratinjau-baris', textContent: kop.baris3 }) : null,
    kop.tampilAlamat && kop.alamatSekolah
      ? buatElemen('div', {
          className: 'kop-pratinjau-alamat',
          textContent: kop.kontakSekolah ? `${kop.alamatSekolah} · ${kop.kontakSekolah}` : kop.alamatSekolah
        })
      : null
  ]);

  const kopEl = buatElemen('header', { className: 'kop-pratinjau' }, [
    kop.tampilLogo && kop.logoDataUri
      ? buatElemen('img', {
          src: kop.logoDataUri,
          alt: 'Logo Sekolah',
          className: 'kop-pratinjau-logo'
        })
      : null,
    blokTeks
  ]);

  return kopEl;
}

/**
 * Membangun blok tanda tangan pada pratinjau kertas.
 */
function buatBlokTtdPratinjau(kop, model, duaKolom) {
  if (duaKolom && model && model.waliKelas) {
    return buatElemen('div', { className: 'ttd-pratinjau-grid' }, [
      buatElemen('div', { className: 'ttd-pratinjau-kolom' }, [
        buatElemen('div', { textContent: 'Mengetahui,' }),
        buatElemen('div', { textContent: 'Kepala Sekolah,' }),
        buatElemen('div', { className: 'ttd-pratinjau-ruang' }),
        buatElemen('div', { className: 'ttd-pratinjau-nama', textContent: kop.namaKepsek }),
        buatElemen('div', { textContent: kop.nipKepsek })
      ]),
      buatElemen('div', { className: 'ttd-pratinjau-kolom' }, [
        buatElemen('div', { textContent: kop.tempatTanggal }),
        buatElemen('div', { textContent: `Wali ${model.labelSubHeader.replace(/^KELAS\s*:\s*/i, 'Kelas ')},` }),
        buatElemen('div', { className: 'ttd-pratinjau-ruang' }),
        buatElemen('div', { className: 'ttd-pratinjau-nama', textContent: model.waliKelas.nama }),
        buatElemen('div', { textContent: model.waliKelas.nip })
      ])
    ]);
  }

  return buatElemen('div', { className: 'ttd-pratinjau-kanan' }, [
    buatElemen('div', { className: 'ttd-pratinjau-kolom' }, [
      buatElemen('div', { textContent: kop.tempatTanggal }),
      buatElemen('div', { textContent: 'Kepala Sekolah,' }),
      buatElemen('div', { className: 'ttd-pratinjau-ruang' }),
      buatElemen('div', { className: 'ttd-pratinjau-nama', textContent: kop.namaKepsek }),
      buatElemen('div', { textContent: kop.nipKepsek })
    ])
  ]);
}

/**
 * Membangun isi satu lembar kertas pratinjau untuk Lembar Kelas atau Lembar Paralel.
 */
function buatIsiLembarNilaiPratinjau(model, kop) {
  const isKelas = model.mode === 'kelas';
  const slots = model.slots || [];

  const barisHeader1 = buatElemen('tr', {}, [
    buatElemen('th', { rowSpan: 2, className: 'kolom-no-pratinjau', textContent: 'NO' }),
    buatElemen('th', { rowSpan: 2, className: 'kolom-nama-pratinjau', textContent: 'NAMA SISWA' }),
    !isKelas ? buatElemen('th', { rowSpan: 2, textContent: 'KELAS' }) : null,
    buatElemen('th', { colSpan: Math.max(1, slots.length), textContent: 'NILAI' }),
    buatElemen('th', { rowSpan: 2, textContent: 'JML' }),
    buatElemen('th', { rowSpan: 2, textContent: 'RATA-RATA' }),
    isKelas ? buatElemen('th', { rowSpan: 2, textContent: 'PERINGKAT KELAS' }) : null,
    buatElemen('th', { rowSpan: 2, textContent: 'PERINGKAT PARALEL' })
  ]);

  const barisHeader2 = buatElemen(
    'tr',
    {},
    slots.map((sl) =>
      buatElemen('th', { className: 'th-mapel-vertikal-pratinjau', title: sl.nama }, [
        buatElemen('div', { className: 'header-mapel-vertikal', textContent: labelHeaderSlot(sl) })
      ])
    )
  );

  const barisBody = model.barisSiswa.map((sw) =>
    buatElemen('tr', {}, [
      buatElemen('td', { className: 'tengah angka-tabular', textContent: String(sw.no) }),
      buatElemen('td', { className: 'kiri', textContent: sw.namaTampil }),
      !isKelas ? buatElemen('td', { className: 'tengah', textContent: sw.kelasTeks }) : null,
      ...sw.selSlot.map((sel) =>
        buatElemen(
          'td',
          {
            className: `tengah angka-tabular${sel.diBawahKktp ? ' sel-bawah-kktp-cetak' : ''}`
          },
          [
            sel.kosong
              ? ''
              : buatElemen('span', {}, [
                  buatElemen('span', { textContent: String(sel.nilai) }),
                  sel.tagVarian
                    ? buatElemen('span', { className: 'tag-varian-pratinjau', textContent: ` ${sel.tagVarian}` })
                    : null
                ])
          ]
        )
      ),
      buatElemen('td', { className: 'tengah angka-tabular', textContent: sw.jumlahTeks }),
      buatElemen('td', { className: 'tengah angka-tabular', textContent: sw.rataRataTeks }),
      isKelas
        ? buatElemen('td', { className: 'tengah angka-tabular tebal', textContent: sw.peringkatKelasTeks })
        : null,
      buatElemen('td', { className: 'tengah angka-tabular tebal', textContent: sw.peringkatParalelTeks })
    ])
  );

  for (const bb of model.barisBawah) {
    barisBody.push(
      buatElemen('tr', { className: 'baris-ringkasan-pratinjau' }, [
        buatElemen('td', { colSpan: isKelas ? 2 : 3, className: 'kiri tebal', textContent: bb.label }),
        ...bb.teksSlot.map((t) =>
          buatElemen('td', { className: 'tengah angka-tabular tebal', textContent: t })
        ),
        buatElemen('td', { className: 'tengah angka-tabular tebal', textContent: bb.jumlahTeks }),
        buatElemen('td', { className: 'tengah angka-tabular tebal', textContent: bb.rataTeks }),
        isKelas ? buatElemen('td', { textContent: bb.peringkatKelasTeks }) : null,
        buatElemen('td', { textContent: bb.peringkatParalelTeks })
      ])
    );
  }

  return [
    buatElemenKopPratinjau(kop),
    buatElemen('div', { className: 'subjudul-lembar-pratinjau', textContent: model.labelSubHeader }),
    buatElemen('table', { className: 'tabel-pratinjau-cetak' }, [
      buatElemen('thead', {}, [barisHeader1, barisHeader2]),
      buatElemen('tbody', {}, barisBody)
    ]),
    model.catatanKaki.length > 0
      ? buatElemen(
          'div',
          { className: 'catatan-kaki-pratinjau' },
          model.catatanKaki.map((k) => buatElemen('div', { textContent: k }))
        )
      : null,
    buatBlokTtdPratinjau(kop, model, isKelas)
  ];
}

/**
 * Membangun isi kertas pratinjau untuk laporan Rekapitulasi.
 */
function buatIsiRekapPratinjau(dataLaporan, kop) {
  const daftarBlok = dataLaporan.daftar_rekap || [];
  const elemenBlok = [buatElemenKopPratinjau(kop)];

  for (const blokRaw of daftarBlok) {
    const modelBlok = susunModelBlokRekap(blokRaw, dataLaporan);
    const slots = modelBlok.slots || [];

    elemenBlok.push(
      buatElemen('div', { className: 'subjudul-lembar-pratinjau', textContent: modelBlok.judulBlok }),
      buatElemen('table', { className: 'tabel-pratinjau-cetak tabel-rekap-pratinjau' }, [
        buatElemen('thead', {}, [
          buatElemen('tr', {}, [
            buatElemen('th', { className: 'kolom-no-pratinjau', textContent: 'NO' }),
            buatElemen('th', { className: 'kolom-uraian-pratinjau', textContent: 'URAIAN' }),
            ...slots.map((sl) => buatElemen('th', { title: sl.nama, textContent: labelHeaderSlot(sl) }))
          ])
        ]),
        buatElemen(
          'tbody',
          {},
          modelBlok.barisUtama.map((b, idx) =>
            buatElemen('tr', { className: b.id === 'rata_rata' ? 'baris-ringkasan-pratinjau' : '' }, [
              buatElemen('td', { className: 'tengah angka-tabular', textContent: String(idx + 1) }),
              buatElemen('td', { className: 'kiri', textContent: b.uraian }),
              ...b.teksSel.map((t) => buatElemen('td', { className: 'tengah angka-tabular', textContent: t }))
            ])
          )
        )
      ])
    );

    if (modelBlok.rekapVarian && modelBlok.rekapVarian.length > 0) {
      elemenBlok.push(
        buatElemen('div', {
          className: 'subjudul-varian-pratinjau',
          textContent: `Rincian Varian Mata Pelajaran (${modelBlok.judulBlok}):`
        }),
        buatElemen('table', { className: 'tabel-pratinjau-cetak tabel-varian-pratinjau' }, [
          buatElemen('thead', {}, [
            buatElemen('tr', {}, [
              buatElemen('th', { textContent: 'Varian Mapel' }),
              buatElemen('th', { textContent: 'Slot' }),
              buatElemen('th', { textContent: 'Peserta' }),
              buatElemen('th', { textContent: 'Terisi' }),
              modelBlok.tampilKktp ? buatElemen('th', { textContent: 'KKTP' }) : null,
              buatElemen('th', { textContent: 'Tertinggi' }),
              buatElemen('th', { textContent: 'Terendah' }),
              buatElemen('th', { textContent: 'Rata-Rata' }),
              modelBlok.tampilKktp ? buatElemen('th', { textContent: '≥ KKTP' }) : null,
              modelBlok.tampilKktp ? buatElemen('th', { textContent: '< KKTP' }) : null,
              modelBlok.tampilKktp ? buatElemen('th', { textContent: '% Tuntas' }) : null
            ])
          ]),
          buatElemen(
            'tbody',
            {},
            modelBlok.rekapVarian.map((rv) =>
              buatElemen('tr', {}, [
                buatElemen('td', { className: 'kiri tebal', textContent: rv.namaVarian }),
                buatElemen('td', { className: 'kiri', textContent: rv.namaSlot }),
                buatElemen('td', { className: 'tengah angka-tabular', textContent: String(rv.peserta) }),
                buatElemen('td', { className: 'tengah angka-tabular', textContent: String(rv.terisi) }),
                modelBlok.tampilKktp
                  ? buatElemen('td', { className: 'tengah angka-tabular', textContent: rv.kktp !== null ? String(rv.kktp) : '-' })
                  : null,
                buatElemen('td', { className: 'tengah angka-tabular', textContent: rv.tertinggi !== null ? String(rv.tertinggi) : '-' }),
                buatElemen('td', { className: 'tengah angka-tabular', textContent: rv.terendah !== null ? String(rv.terendah) : '-' }),
                buatElemen('td', { className: 'tengah angka-tabular tebal', textContent: formatDuaDesimalLaporan(rv.rataRata) }),
                modelBlok.tampilKktp ? buatElemen('td', { className: 'tengah angka-tabular', textContent: String(rv.tuntas || 0) }) : null,
                modelBlok.tampilKktp ? buatElemen('td', { className: 'tengah angka-tabular', textContent: String(rv.belumTuntas || 0) }) : null,
                modelBlok.tampilKktp ? buatElemen('td', { className: 'tengah angka-tabular', textContent: formatPersenLaporan(rv.persenTuntas) }) : null
              ])
            )
          )
        ])
      );
    }
  }

  elemenBlok.push(buatBlokTtdPratinjau(kop, null, false));
  return elemenBlok;
}

/**
 * Merender pratinjau cetak interaktif ke wadah DOM target.
 * @param {HTMLElement} wadah
 * @param {Object} dataLaporan
 * @param {Object} opsi
 * @param {number=} indeksLembarAktif
 * @param {Function=} onPilihLembar
 */
export function renderPratinjauCetak(wadah, dataLaporan, opsi, indeksLembarAktif = 0, onPilihLembar) {
  bersihkan(wadah);
  if (!dataLaporan) return;

  const spec = ambilSpesifikasiKertas(opsi.kertas, opsi.orientasi);
  const kop = bangunKopLaporan(dataLaporan, opsi);
  const jenis = dataLaporan.jenis_laporan;

  let daftarSumber = [];
  if (jenis === 'kelas') daftarSumber = dataLaporan.daftar_lembar || [];
  else if (jenis === 'paralel') daftarSumber = dataLaporan.daftar_paralel || [];

  const idxAman = daftarSumber.length > 0
    ? Math.max(0, Math.min(indeksLembarAktif, daftarSumber.length - 1))
    : 0;

  // Bilah info ukuran kertas + navigasi antar lembar jika cakupan berisi >1 kelas/tingkat
  const bilahInfo = buatElemen('div', { className: 'bilah-info-pratinjau' }, [
    buatElemen('div', { className: 'teks-info-kertas' }, [
      buatElemen('strong', { textContent: `${spec.id} · ${spec.orientasi === 'landscape' ? 'Landscape' : 'Portrait'}` }),
      buatElemen('span', { textContent: ` (${spec.lebarHalamanMm} × ${spec.tinggiHalamanMm} mm)` })
    ]),
    daftarSumber.length > 1
      ? buatElemen('div', { className: 'nav-lembar-pratinjau' }, [
          buatElemen('span', {
            className: 'teks-sekunder-kecil',
            textContent: `Pratinjau lembar ${idxAman + 1} dari ${daftarSumber.length}:`
          }),
          buatElemen(
            'select',
            {
              className: 'kontrol-input',
              style: 'width:auto; min-height:32px; padding:4px 10px; font-size:12.5px;',
              'aria-label': 'Pilih lembar pratinjau',
              onChange: (e) => {
                if (typeof onPilihLembar === 'function') {
                  onPilihLembar(Number(e.target.value));
                }
              }
            },
            daftarSumber.map((item, idx) => {
              const mdl = susunModelLembarNilai(jenis, item, dataLaporan, opsi);
              return buatElemen('option', {
                value: String(idx),
                selected: idx === idxAman,
                textContent: mdl.namaSheetExcel
              });
            })
          )
        ])
      : null
  ]);

  wadah.appendChild(bilahInfo);

  const kertasEl = buatElemen('article', {
    className: `kertas-pratinjau-laporan kertas-${spec.orientasi}`,
    style: `--lebar-kertas-mm:${spec.lebarHalamanMm}; --tinggi-kertas-mm:${spec.tinggiHalamanMm};`
  });

  if (kop.stempelBelumFinal) {
    kertasEl.appendChild(
      buatElemen('div', { className: 'stempel-belum-final-pratinjau', textContent: 'BELUM FINAL' })
    );
  }

  let isiAnak = [];
  if (jenis === 'kelas' || jenis === 'paralel') {
    if (daftarSumber.length === 0) {
      kertasEl.appendChild(buatElemen('p', { textContent: 'Tidak ada data lembar untuk ditampilkan.' }));
    } else {
      const model = susunModelLembarNilai(jenis, daftarSumber[idxAman], dataLaporan, opsi);
      isiAnak = buatIsiLembarNilaiPratinjau(model, kop);
    }
  } else {
    isiAnak = buatIsiRekapPratinjau(dataLaporan, kop);
  }

  for (const el of isiAnak) {
    if (el) kertasEl.appendChild(el);
  }

  if (opsi.nomorHalaman !== false) {
    kertasEl.appendChild(
      buatElemen('footer', { className: 'kaki-halaman-pratinjau' }, [
        buatElemen('span', { textContent: kop.baris2 }),
        buatElemen('span', { textContent: 'Halaman 1' })
      ])
    );
  }

  wadah.appendChild(buatElemen('div', { className: 'panggung-pratinjau-kertas' }, [kertasEl]));
}

/**
 * Merender pratinjau Grafik Rekapitulasi (Tipe Gambar) lengkap dengan tombol Unduh PNG per grafik.
 */
export function renderPratinjauGrafik(wadah, dataGrafik, paketGambar, opsi, onUnduhPngSatuan) {
  bersihkan(wadah);
  if (!dataGrafik) return;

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

  const bilahInfo = buatElemen('div', { className: 'bilah-info-pratinjau' }, [
    buatElemen('div', { className: 'teks-info-kertas' }, [
      buatElemen('strong', { textContent: `${spec.id} · Landscape` }),
      buatElemen('span', {
        textContent: ` (${spec.lebarHalamanMm} × ${spec.tinggiHalamanMm} mm) · ${paketGambar.length} grafik siap cetak`
      })
    ]),
    buatElemen('span', {
      className: 'teks-sekunder-kecil',
      textContent: 'Palet warna ramah cetak hitam-putih (independen dari mode gelap)'
    })
  ]);
  wadah.appendChild(bilahInfo);

  const daftarKartu = buatElemen('div', { className: 'daftar-pratinjau-grafik' });

  for (let i = 0; i < paketGambar.length; i++) {
    const item = paketGambar[i];
    const kartuKertas = buatElemen('article', {
      className: 'kertas-pratinjau-laporan kertas-landscape kartu-grafik-pratinjau'
    });

    if (kop.stempelBelumFinal) {
      kartuKertas.appendChild(
        buatElemen('div', { className: 'stempel-belum-final-pratinjau', textContent: 'BELUM FINAL' })
      );
    }

    kartuKertas.appendChild(buatElemenKopPratinjau(kop));
    kartuKertas.appendChild(
      buatElemen('div', { className: 'baris-judul-grafik-pratinjau' }, [
        buatElemen('div', {
          className: 'subjudul-lembar-pratinjau',
          style: 'margin:0;',
          textContent: `TINGKAT ${item.tingkat} · ${item.labelJenis}`
        }),
        buatElemen(
          'button',
          {
            type: 'button',
            className: 'tombol tombol-sekunder tombol-kecil',
            onClick: () => {
              if (typeof onUnduhPngSatuan === 'function') {
                onUnduhPngSatuan(item);
              }
            }
          },
          [ikonLucide('image-down'), buatElemen('span', { textContent: 'Unduh PNG' })]
        )
      ])
    );

    kartuKertas.appendChild(
      buatElemen('div', { className: 'bingkai-gambar-grafik-pratinjau' }, [
        buatElemen('img', {
          src: item.dataUrl,
          alt: item.judul,
          className: 'gambar-grafik-pratinjau'
        })
      ])
    );

    if (opsi.nomorHalaman !== false) {
      kartuKertas.appendChild(
        buatElemen('footer', { className: 'kaki-halaman-pratinjau' }, [
          buatElemen('span', { textContent: kop.baris2 }),
          buatElemen('span', { textContent: `Halaman ${i + 1} dari ${paketGambar.length}` })
        ])
      );
    }

    daftarKartu.appendChild(kartuKertas);
  }

  wadah.appendChild(buatElemen('div', { className: 'panggung-pratinjau-kertas' }, [daftarKartu]));
  segarkanIkon(wadah);
}

/**
 * Merender pratinjau kertas 1 halaman portrait untuk Laporan Hasil per Siswa.
 */
export function renderPratinjauLaporanSiswa(
  wadah,
  paketSiswa,
  opsi,
  indeksAktif = 0,
  onGantiIndeks,
  getChartDataUrlFn
) {
  bersihkan(wadah);
  if (!paketSiswa) return;

  const daftar = paketSiswa.daftar_laporan_siswa || [];
  const spec = ambilSpesifikasiKertas(opsi.kertas || 'F4', 'portrait');

  if (daftar.length === 0) {
    wadah.appendChild(buatElemen('p', { textContent: 'Tidak ada data siswa untuk ditampilkan.' }));
    return;
  }

  const idxAman = Math.max(0, Math.min(indeksAktif, daftar.length - 1));
  const lapRaw = daftar[idxAman];
  const kop = bangunKopLaporanSiswa(lapRaw, opsi);
  const model = susunModelLaporanSiswa(lapRaw);

  const bilahInfo = buatElemen('div', { className: 'bilah-info-pratinjau' }, [
    buatElemen('div', { className: 'teks-info-kertas' }, [
      buatElemen('strong', { textContent: `${spec.id} · Portrait` }),
      buatElemen('span', { textContent: ` (${spec.lebarHalamanMm} × ${spec.tinggiHalamanMm} mm) · 1 siswa = 1 halaman` })
    ]),
    daftar.length > 1
      ? buatElemen('div', { className: 'nav-lembar-pratinjau' }, [
          buatElemen('button', {
            type: 'button',
            className: 'tombol tombol-sekunder tombol-kecil',
            disabled: idxAman <= 0,
            onClick: () => typeof onGantiIndeks === 'function' && onGantiIndeks(idxAman - 1)
          }, [ikonLucide('chevron-left')]),
          buatElemen(
            'select',
            {
              className: 'kontrol-input',
              style: 'width:auto; min-height:32px; padding:4px 10px; font-size:12.5px;',
              'aria-label': 'Pilih siswa pratinjau',
              onChange: (e) => typeof onGantiIndeks === 'function' && onGantiIndeks(Number(e.target.value))
            },
            daftar.map((item, idx) =>
              buatElemen('option', {
                value: String(idx),
                selected: idx === idxAman,
                textContent: `${idx + 1}. ${item.identitas_siswa.nama} (${item.identitas_siswa.nama_kelas})`
              })
            )
          ),
          buatElemen('button', {
            type: 'button',
            className: 'tombol tombol-sekunder tombol-kecil',
            disabled: idxAman >= daftar.length - 1,
            onClick: () => typeof onGantiIndeks === 'function' && onGantiIndeks(idxAman + 1)
          }, [ikonLucide('chevron-right')])
        ])
      : null
  ]);
  wadah.appendChild(bilahInfo);

  const kertasEl = buatElemen('article', {
    className: 'kertas-pratinjau-laporan kertas-portrait kertas-pratinjau-siswa'
  });

  if (kop.stempelBelumFinal) {
    kertasEl.appendChild(
      buatElemen('div', { className: 'stempel-belum-final-pratinjau', textContent: 'BELUM FINAL' })
    );
  }

  kertasEl.appendChild(buatElemenKopPratinjau(kop));

  if (model.opsiTampil.modeLihatSiswa) {
    kertasEl.appendChild(
      buatElemen('div', {
        className: 'banner-lihat-siswa',
        textContent: 'PRATINJAU TAMPILAN SISWA (HANYA-LIHAT) — Peringkat dan pembanding mengikuti pengaturan yang dipilih.'
      })
    );
  }

  // Grid Identitas Siswa
  kertasEl.appendChild(
    buatElemen('div', { className: 'grid-identitas-siswa' }, [
      buatElemen('div', {}, [
        buatElemen('div', { className: 'baris-identitas-siswa' }, [
          buatElemen('strong', { textContent: 'Nama Siswa' }),
          buatElemen('span', { textContent: `: ${model.identitas.nama}` })
        ]),
        buatElemen('div', { className: 'baris-identitas-siswa' }, [
          buatElemen('strong', { textContent: 'NISN / NIS' }),
          buatElemen('span', { textContent: `: ${model.identitas.nisn} / ${model.identitas.nis}` })
        ]),
        buatElemen('div', { className: 'baris-identitas-siswa' }, [
          buatElemen('strong', { textContent: 'Kelas' }),
          buatElemen('span', { textContent: `: ${model.identitas.kelasTeks}` })
        ])
      ]),
      buatElemen('div', {}, [
        buatElemen('div', { className: 'baris-identitas-siswa' }, [
          buatElemen('strong', { textContent: 'Kegiatan' }),
          buatElemen('span', { textContent: `: ${model.konteks.namaKegiatan}` })
        ]),
        buatElemen('div', { className: 'baris-identitas-siswa' }, [
          buatElemen('strong', { textContent: 'Semester / TA' }),
          buatElemen('span', {
            textContent: `: Semester ${model.konteks.semester}${model.konteks.tahunAjaran ? ` · ${model.konteks.tahunAjaran}` : ''}`
          })
        ]),
        buatElemen('div', { className: 'baris-identitas-siswa' }, [
          buatElemen('strong', { textContent: 'Status Peserta' }),
          buatElemen('span', { textContent: `: ${model.identitas.statusPesertaTeks}` })
        ])
      ])
    ])
  );

  // Tabel Mapel
  const tampilKktp = model.konteks.tampilKktp;
  const tampilPembanding = model.opsiTampil.tampilPembanding;

  kertasEl.appendChild(
    buatElemen('table', { className: 'tabel-pratinjau-cetak tabel-laporan-siswa' }, [
      buatElemen('thead', {}, [
        buatElemen('tr', {}, [
          buatElemen('th', { className: 'kolom-no-pratinjau', textContent: 'NO' }),
          buatElemen('th', { style: 'text-align:left;', textContent: 'MATA PELAJARAN' }),
          buatElemen('th', { textContent: 'NILAI' }),
          tampilKktp ? buatElemen('th', { textContent: 'KKTP' }) : null,
          tampilPembanding ? buatElemen('th', { textContent: 'RATA KELAS' }) : null,
          tampilPembanding ? buatElemen('th', { textContent: 'RATA TINGKAT' }) : null,
          buatElemen('th', { style: 'text-align:left;', textContent: 'KETERANGAN' })
        ])
      ]),
      buatElemen(
        'tbody',
        {},
        model.barisMapel.map((m) =>
          buatElemen('tr', {}, [
            buatElemen('td', { className: 'tengah angka-tabular', textContent: String(m.no) }),
            buatElemen('td', { className: 'kiri', textContent: m.namaTampil }),
            buatElemen('td', {
              className: `tengah angka-tabular${m.diBawahKktp ? ' sel-bawah-kktp-cetak' : (m.kosong ? '' : ' tebal')}`,
              textContent: m.nilaiTeks
            }),
            tampilKktp ? buatElemen('td', { className: 'tengah angka-tabular', textContent: m.kktpTeks }) : null,
            tampilPembanding ? buatElemen('td', { className: 'tengah angka-tabular', textContent: m.rataKelasTeks }) : null,
            tampilPembanding ? buatElemen('td', { className: 'tengah angka-tabular', textContent: m.rataTingkatTeks }) : null,
            buatElemen('td', { className: 'kiri', textContent: m.keterangan })
          ])
        )
      )
    ])
  );

  // Kotak Ringkasan Hasil
  const kartuRing = [
    { label: 'Jumlah Nilai', nilai: model.ringkasan.jumlahNilaiTeks },
    { label: 'Rata-Rata Nilai', nilai: model.ringkasan.rataRataTeks },
    { label: 'Kelengkapan', nilai: `${model.ringkasan.kelengkapanTeks} (${model.ringkasan.jumlahTerisi}/${model.ringkasan.totalSlot})` }
  ];
  if (tampilKktp && model.ringkasan.jumlahDiBawahKktp !== null) {
    kartuRing.push({ label: 'Mapel < KKTP', nilai: String(model.ringkasan.jumlahDiBawahKktp) });
  }
  if (model.opsiTampil.tampilPeringkat) {
    kartuRing.push({ label: 'Peringkat Kelas', nilai: model.ringkasan.peringkatKelasTeks });
    kartuRing.push({ label: 'Peringkat Paralel', nilai: model.ringkasan.peringkatParalelTeks });
  }

  kertasEl.appendChild(
    buatElemen(
      'div',
      { className: 'ringkasan-laporan-siswa' },
      kartuRing.map((kr) =>
        buatElemen('div', { className: 'kotak-ringkasan-siswa' }, [
          buatElemen('span', { className: 'label-ringkasan-siswa', textContent: kr.label }),
          buatElemen('strong', { className: 'nilai-ringkasan-siswa angka-tabular', textContent: kr.nilai })
        ])
      )
    )
  );

  // Grafik Pembanding Ringkas Siswa vs Rata-Rata Kelas
  if (tampilPembanding && typeof getChartDataUrlFn === 'function') {
    const chartImg = getChartDataUrlFn(lapRaw);
    if (chartImg && chartImg.dataUrl) {
      kertasEl.appendChild(
        buatElemen('div', { className: 'kotak-grafik-siswa-pratinjau' }, [
          buatElemen('img', {
            src: chartImg.dataUrl,
            alt: `Grafik perbandingan nilai ${model.identitas.nama}`,
            className: 'gambar-grafik-pratinjau'
          })
        ])
      );
    }
  }

  // Catatan Status
  if (model.catatanStatus.length > 0) {
    kertasEl.appendChild(
      buatElemen(
        'div',
        { className: 'catatan-kaki-pratinjau' },
        model.catatanStatus.map((c) => buatElemen('div', { textContent: c }))
      )
    );
  }

  // Blok tanda tangan (atau info pratinjau siswa)
  if (model.opsiTampil.modeLihatSiswa) {
    kertasEl.appendChild(
      buatElemen('div', {
        className: 'catatan-kaki-pratinjau',
        style: 'text-align:center; margin-top:12px;',
        textContent: `Dokumen pratinjau tampilan siswa · ${kop.tempatTanggal} · ${kop.baris2}`
      })
    );
  } else {
    kertasEl.appendChild(
      buatElemen('div', { className: 'ttd-pratinjau-grid' }, [
        buatElemen('div', { className: 'ttd-pratinjau-kolom' }, [
          buatElemen('div', { textContent: 'Mengetahui,' }),
          buatElemen('div', { textContent: 'Kepala Sekolah,' }),
          buatElemen('div', { className: 'ttd-pratinjau-ruang' }),
          buatElemen('div', { className: 'ttd-pratinjau-nama', textContent: kop.namaKepsek }),
          buatElemen('div', { textContent: kop.nipKepsek })
        ]),
        buatElemen('div', { className: 'ttd-pratinjau-kolom' }, [
          buatElemen('div', { textContent: kop.tempatTanggal }),
          buatElemen('div', { textContent: `${kop.kelasWaliLabel},` }),
          buatElemen('div', { className: 'ttd-pratinjau-ruang' }),
          buatElemen('div', { className: 'ttd-pratinjau-nama', textContent: kop.namaWali }),
          buatElemen('div', { textContent: kop.nipWali })
        ])
      ])
    );
  }

  if (opsi.nomorHalaman !== false) {
    kertasEl.appendChild(
      buatElemen('footer', { className: 'kaki-halaman-pratinjau' }, [
        buatElemen('span', { textContent: kop.baris2 }),
        buatElemen('span', { textContent: `Halaman ${idxAman + 1} dari ${daftar.length}` })
      ])
    );
  }

  wadah.appendChild(buatElemen('div', { className: 'panggung-pratinjau-kertas' }, [kertasEl]));
  segarkanIkon(wadah);
}
