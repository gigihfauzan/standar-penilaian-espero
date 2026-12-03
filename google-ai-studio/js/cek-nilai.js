/**
 * js/cek-nilai.js
 * Pengendali halaman publik "Cek Nilai" untuk siswa dan orang tua (Tahap 5C).
 *
 * Prinsip keamanan & privasi:
 * 1. Tidak mengimpor modul panel admin/guru (app.js, auth.js, router.js, jsPDF, ExcelJS, SheetJS).
 * 2. Tidak menyimpan token, identitas, ataupun nilai siswa ke localStorage/sessionStorage/cookie.
 *    Seluruh sesi verifikasi hanya berada di memori halaman dan terhapus saat keluar atau halaman ditutup.
 * 3. Hanya memuat demo-backend.js secara dinamis apabila WEB_APP_URL pada config.js kosong.
 */

import {
  apakahLogoDataUriAman,
  bersihkan,
  buatElemen,
  ikonLucide,
  segarkanIkon
} from './ui.js';
import {
  bangunKopLaporanSiswa,
  susunModelLaporanSiswa
} from './laporan/model-tata-letak.js';
import { renderGrafikPembandingSiswaDataUrl } from './laporan/renderer-grafik-cetak.js';

const akar = document.getElementById('akar-cek-nilai');

// Seluruh status hanya di memori tab (tidak pernah menyentuh localStorage/sessionStorage/cookie)
const statusPublik = {
  memuatAwal: true,
  pengaturan: {
    nama_aplikasi: 'E-Nilai',
    nama_sekolah: 'Sekolah',
    nama_dinas: '',
    alamat_sekolah: '',
    kontak_sekolah: '',
    tema_bawaan: 'light-blue',
    mode_gelap_bawaan: 'tidak',
    logo_data_uri: '',
    wajib_pin_siswa: false,
    mode_pemeliharaan: false,
    pesan_pemeliharaan: ''
  },
  tokenSiswa: '',
  siswaRingkas: null,
  kegiatanTersedia: [],
  idKegiatanDipilih: '',
  laporanAktif: null,
  memuatVerifikasi: false,
  memuatLaporan: false,
  pesanGalat: '',
  pesanInfo: ''
};

let modulDemoPromise = null;

function apakahModeDemo() {
  const cfg = window.ENILAI_CONFIG || {};
  const url = String(cfg.WEB_APP_URL || '').trim();
  return !url && cfg.MODE_DEMO_OTOMATIS !== false;
}

async function panggilApiPublik(aksi, data = {}) {
  if (apakahModeDemo()) {
    if (!modulDemoPromise) {
      modulDemoPromise = import('./demo-backend.js');
    }
    const { prosesDemoBackend } = await modulDemoPromise;
    return prosesDemoBackend(aksi, statusPublik.tokenSiswa || '', data);
  }

  const url = String((window.ENILAI_CONFIG && window.ENILAI_CONFIG.WEB_APP_URL) || '').trim();
  if (!url) {
    return {
      ok: false,
      data: null,
      error: { kode: 'KONFIG_KOSONG', pesan: 'Alamat layanan sekolah belum dikonfigurasi.' }
    };
  }

  try {
    const res = await fetch(url, {
      method: 'POST',
      headers: { 'Content-Type': 'text/plain;charset=utf-8' },
      body: JSON.stringify({
        aksi,
        token: statusPublik.tokenSiswa || '',
        data: data || {}
      })
    });
    const teks = await res.text();
    const json = JSON.parse(teks);
    return {
      ok: Boolean(json && json.ok),
      data: json && json.data ? json.data : null,
      error: json && json.error ? json.error : null
    };
  } catch {
    return {
      ok: false,
      data: null,
      error: {
        kode: 'GALAT_JARINGAN',
        pesan: 'Tidak dapat terhubung ke server sekolah. Periksa koneksi internet Anda lalu coba lagi.'
      }
    };
  }
}

function terapkanTemaSekolah(pengaturan) {
  const html = document.documentElement;
  const temaValid = ['light-blue', 'teal', 'indigo', 'slate'];
  const tema = temaValid.includes(pengaturan.tema_bawaan) ? pengaturan.tema_bawaan : 'light-blue';
  const mode = pengaturan.mode_gelap_bawaan === 'ya' ? 'gelap' : 'terang';
  html.setAttribute('data-tema', tema);
  html.setAttribute('data-mode', mode);
  document.title = `Cek Nilai — ${pengaturan.nama_sekolah || pengaturan.nama_aplikasi || 'E-Nilai'}`;
}

function bersihkanSesiMemori(pesanOpsional = '') {
  statusPublik.tokenSiswa = '';
  statusPublik.siswaRingkas = null;
  statusPublik.kegiatanTersedia = [];
  statusPublik.idKegiatanDipilih = '';
  statusPublik.laporanAktif = null;
  statusPublik.memuatLaporan = false;
  statusPublik.pesanGalat = '';
  statusPublik.pesanInfo = pesanOpsional || '';
}

async function keluarSesiSiswa(pesanOpsional = '') {
  const tokenLama = statusPublik.tokenSiswa;
  bersihkanSesiMemori(pesanOpsional);
  renderHalaman();
  if (tokenLama) {
    try {
      await panggilApiPublik('keluarPublikSiswa', { token_siswa: tokenLama });
    } catch {
      // Abaikan jika sudah putus koneksi
    }
  }
}

async function muatLaporanKegiatanPublik(idKegiatan) {
  if (!statusPublik.tokenSiswa || !idKegiatan) return;
  statusPublik.idKegiatanDipilih = idKegiatan;
  statusPublik.memuatLaporan = true;
  statusPublik.pesanGalat = '';
  renderHalaman();

  const res = await panggilApiPublik('ambilLaporanPublikSiswa', {
    token_siswa: statusPublik.tokenSiswa,
    id_kegiatan: idKegiatan
  });
  statusPublik.memuatLaporan = false;

  if (!res.ok) {
    const kode = res.error && res.error.kode;
    const pesan = (res.error && res.error.pesan) || 'Gagal memuat laporan nilai.';
    if (kode === 'MODE_PEMELIHARAAN') {
      statusPublik.pengaturan.mode_pemeliharaan = true;
      statusPublik.pengaturan.pesan_pemeliharaan = pesan;
      bersihkanSesiMemori('');
      renderHalaman();
      return;
    }
    if (kode === 'SESI_SISWA_TIDAK_VALID') {
      bersihkanSesiMemori('');
      statusPublik.pesanGalat = pesan;
      renderHalaman();
      return;
    }
    statusPublik.laporanAktif = null;
    statusPublik.pesanGalat = pesan;
    renderHalaman();
    return;
  }

  statusPublik.laporanAktif = res.data;
  renderHalaman();
}

function buatElemenHeaderSekolah() {
  const p = statusPublik.pengaturan;
  const logoAman = apakahLogoDataUriAman(p.logo_data_uri) ? p.logo_data_uri : '';

  return buatElemen('header', { className: 'topbar-publik' }, [
    buatElemen('div', { className: 'topbar-publik-dalam' }, [
      buatElemen('div', { className: 'identitas-sekolah-publik' }, [
        logoAman
          ? buatElemen('img', {
              src: logoAman,
              alt: `Logo ${p.nama_sekolah}`,
              className: 'logo-sekolah-publik'
            })
          : buatElemen('div', { className: 'ikon-sekolah-publik', 'aria-hidden': 'true' }, [
              ikonLucide('graduation-cap')
            ]),
        buatElemen('div', {}, [
          buatElemen('h1', {
            className: 'judul-sekolah-publik',
            textContent: `${p.nama_aplikasi || 'E-Nilai'} — Portal Cek Nilai`
          }),
          buatElemen('p', {
            className: 'subjudul-sekolah-publik',
            textContent: [p.nama_sekolah, p.nama_dinas].filter(Boolean).join(' · ')
          })
        ])
      ]),
      buatElemen('div', { className: 'aksi-topbar-publik' }, [
        statusPublik.tokenSiswa
          ? buatElemen(
              'button',
              {
                type: 'button',
                className: 'tombol-publik tombol-sekunder-publik',
                onClick: () => keluarSesiSiswa('Sesi tampilan nilai telah ditutup dengan aman.')
              },
              [ikonLucide('log-out'), buatElemen('span', { textContent: 'Keluar' })]
            )
          : buatElemen(
              'a',
              {
                href: 'index.html',
                className: 'tautan-staff-halus'
              },
              [ikonLucide('shield'), buatElemen('span', { textContent: 'Masuk Guru / Admin' })]
            )
      ])
    ])
  ]);
}

function buatElemenFormVerifikasi() {
  const wajibPin = Boolean(statusPublik.pengaturan.wajib_pin_siswa);

  const inputIdentitas = buatElemen('input', {
    id: 'input-nisn-nis-publik',
    type: 'text',
    className: 'kontrol-input-publik',
    placeholder: 'Contoh: 0137001001 atau 26701',
    required: true,
    autocomplete: 'off',
    autocapitalize: 'off',
    spellcheck: 'false'
  });

  const inputTanggalLahir = buatElemen('input', {
    id: 'input-tgl-lahir-publik',
    type: 'date',
    className: 'kontrol-input-publik',
    required: true,
    autocomplete: 'off'
  });

  const inputPin = wajibPin
    ? buatElemen('input', {
        id: 'input-pin-publik',
        type: 'password',
        inputmode: 'numeric',
        maxlength: '6',
        pattern: '[0-9]{6}',
        className: 'kontrol-input-publik angka-tabular',
        placeholder: 'Masukkan 6 digit PIN siswa',
        required: true,
        autocomplete: 'one-time-code'
      })
    : null;

  const form = buatElemen(
    'form',
    {
      className: 'kartu-publik kartu-verifikasi-publik',
      novalidate: false,
      onSubmit: async (e) => {
        e.preventDefault();
        if (statusPublik.memuatVerifikasi) return;
        statusPublik.pesanGalat = '';
        statusPublik.pesanInfo = '';
        statusPublik.memuatVerifikasi = true;
        renderHalaman();

        const res = await panggilApiPublik('verifikasiAksesSiswa', {
          nisn_atau_nis: inputIdentitas.value.trim(),
          tanggal_lahir: inputTanggalLahir.value.trim(),
          pin: inputPin ? inputPin.value.trim() : ''
        });

        statusPublik.memuatVerifikasi = false;
        if (!res.ok) {
          if (res.error && res.error.kode === 'MODE_PEMELIHARAAN') {
            statusPublik.pengaturan.mode_pemeliharaan = true;
            statusPublik.pengaturan.pesan_pemeliharaan = res.error.pesan || 'Sistem sedang dalam pemeliharaan.';
          } else {
            statusPublik.pesanGalat = (res.error && res.error.pesan) || 'Data tidak cocok.';
          }
          renderHalaman();
          return;
        }

        const payload = res.data || {};
        statusPublik.tokenSiswa = payload.token_siswa || '';
        statusPublik.siswaRingkas = payload.siswa_ringkas || null;
        statusPublik.kegiatanTersedia = Array.isArray(payload.kegiatan_tersedia) ? payload.kegiatan_tersedia : [];
        statusPublik.laporanAktif = null;
        statusPublik.idKegiatanDipilih = '';

        if (statusPublik.kegiatanTersedia.length > 0) {
          await muatLaporanKegiatanPublik(statusPublik.kegiatanTersedia[0].id_kegiatan);
        } else {
          renderHalaman();
        }
      }
    },
    [
      buatElemen('h2', { className: 'judul-kartu-publik' }, [
        ikonLucide('file-search'),
        buatElemen('span', { textContent: 'Lihat Laporan Hasil Penilaian' })
      ]),
      buatElemen('p', {
        className: 'deskripsi-kartu-publik',
        textContent: wajibPin
          ? 'Masukkan NISN atau NIS, tanggal lahir siswa, serta PIN 6 digit yang diberikan sekolah.'
          : 'Masukkan NISN atau NIS beserta tanggal lahir siswa untuk melihat laporan hasil yang telah dipublikasikan.'
      }),
      statusPublik.pesanGalat
        ? buatElemen('div', { className: 'kotak-pesan-publik pesan-galat-publik', role: 'alert' }, [
            ikonLucide('alert-circle'),
            buatElemen('span', { textContent: statusPublik.pesanGalat })
          ])
        : null,
      statusPublik.pesanInfo
        ? buatElemen('div', { className: 'kotak-pesan-publik pesan-info-publik', role: 'status' }, [
            ikonLucide('info'),
            buatElemen('span', { textContent: statusPublik.pesanInfo })
          ])
        : null,
      buatElemen('div', { className: 'grup-input-publik' }, [
        buatElemen('label', { className: 'label-input-publik', for: 'input-nisn-nis-publik', textContent: 'NISN atau NIS' }),
        inputIdentitas
      ]),
      buatElemen('div', { className: 'grup-input-publik' }, [
        buatElemen('label', { className: 'label-input-publik', for: 'input-tgl-lahir-publik', textContent: 'Tanggal Lahir Siswa' }),
        inputTanggalLahir
      ]),
      wajibPin
        ? buatElemen('div', { className: 'grup-input-publik' }, [
            buatElemen('label', { className: 'label-input-publik', for: 'input-pin-publik', textContent: 'PIN Akses (6 Digit)' }),
            inputPin,
            buatElemen('span', {
              className: 'bantuan-input-publik',
              textContent: 'Jika belum memiliki atau lupa PIN, hubungi wali kelas atau tata usaha sekolah.'
            })
          ])
        : null,
      buatElemen(
        'button',
        {
          type: 'submit',
          className: 'tombol-publik tombol-utama-publik tombol-penuh-publik',
          disabled: statusPublik.memuatVerifikasi
        },
        [
          ikonLucide(statusPublik.memuatVerifikasi ? 'loader-2' : 'search'),
          buatElemen('span', {
            textContent: statusPublik.memuatVerifikasi ? 'Memeriksa data...' : 'Tampilkan Laporan Nilai'
          })
        ]
      ),
      buatElemen('div', { className: 'catatan-privasi-form' }, [
        buatElemen('div', {
          textContent: 'Demi perlindungan data pribadi siswa, percobaan verifikasi yang gagal dibatasi otomatis oleh sistem.'
        }),
        apakahModeDemo()
          ? buatElemen('div', {
              textContent: 'Mode Simulasi Lokal aktif — contoh uji: NISN 0137001001, Tanggal Lahir 2013-01-10.'
            })
          : null
      ])
    ]
  );

  return form;
}

function buatElemenWatermark(namaSiswa, nisn) {
  const teks = `${String(namaSiswa || 'SISWA').toUpperCase()} · NISN ${nisn || '-'}`;
  const item = [];
  for (let i = 0; i < 18; i++) {
    item.push(buatElemen('span', { textContent: teks }));
  }
  return buatElemen('div', { className: 'watermark-publik', 'aria-hidden': 'true' }, item);
}

function buatElemenLaporanPublik(lapRaw) {
  const p = statusPublik.pengaturan;
  const kop = bangunKopLaporanSiswa(lapRaw, {
    tampilLogo: Boolean(apakahLogoDataUriAman(p.logo_data_uri)),
    tampilAlamat: Boolean(p.alamat_sekolah || p.kontak_sekolah)
  });
  const model = susunModelLaporanSiswa(lapRaw);

  const kertas = buatElemen('article', {
    className: 'kertas-laporan-publik',
    onContextmenu: (e) => e.preventDefault()
  });

  kertas.appendChild(buatElemenWatermark(model.identitas.nama, model.identitas.nisn));

  const isi = buatElemen('div', { className: 'isi-laporan-publik' });

  // Kop dokumen setara Tahap 5B
  isi.appendChild(
    buatElemen('header', { className: 'kop-pratinjau' }, [
      kop.tampilLogo && kop.logoDataUri
        ? buatElemen('img', { src: kop.logoDataUri, alt: 'Logo Sekolah', className: 'kop-pratinjau-logo' })
        : null,
      buatElemen('div', { className: 'kop-pratinjau-tengah' }, [
        buatElemen('div', { className: 'kop-pratinjau-baris', textContent: kop.baris1 }),
        buatElemen('div', { className: 'kop-pratinjau-baris', textContent: kop.baris2 }),
        kop.baris3 ? buatElemen('div', { className: 'kop-pratinjau-baris', textContent: kop.baris3 }) : null,
        kop.tampilAlamat && kop.alamatSekolah
          ? buatElemen('div', {
              className: 'kop-pratinjau-alamat',
              textContent: kop.kontakSekolah ? `${kop.alamatSekolah} · ${kop.kontakSekolah}` : kop.alamatSekolah
            })
          : null
      ])
    ])
  );

  // Identitas Siswa
  isi.appendChild(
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

  // Tabel Nilai
  const tampilKktp = model.konteks.tampilKktp;
  const tampilPembanding = model.opsiTampil.tampilPembanding;

  isi.appendChild(
    buatElemen('table', { className: 'tabel-pratinjau-cetak' }, [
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

  // Kotak Ringkasan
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

  isi.appendChild(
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

  // Grafik Pembanding Siswa vs Rata-Rata Kelas (jika opsi pembanding aktif)
  if (tampilPembanding && typeof window.Chart === 'function') {
    const chartImg = renderGrafikPembandingSiswaDataUrl(lapRaw);
    if (chartImg && chartImg.dataUrl) {
      isi.appendChild(
        buatElemen('div', { className: 'kotak-grafik-siswa-pratinjau' }, [
          buatElemen('img', {
            src: chartImg.dataUrl,
            alt: `Grafik perbandingan nilai ${model.identitas.nama}`,
            className: 'gambar-grafik-pratinjau',
            draggable: 'false'
          })
        ])
      );
    }
  }

  // Catatan Status
  if (model.catatanStatus.length > 0) {
    isi.appendChild(
      buatElemen(
        'div',
        { className: 'catatan-kaki-pratinjau' },
        model.catatanStatus.map((c) => buatElemen('div', { textContent: c }))
      )
    );
  }

  // Blok Tanda Tangan
  isi.appendChild(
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

  isi.appendChild(
    buatElemen('footer', { className: 'kaki-halaman-pratinjau' }, [
      buatElemen('span', { textContent: `${kop.baris2} · Tampilan Hanya-Lihat` }),
      buatElemen('span', { textContent: lapRaw.waktu_akses ? `Diakses: ${lapRaw.waktu_akses} WIB` : 'Halaman 1 dari 1' })
    ])
  );

  kertas.appendChild(isi);
  return buatElemen('div', { className: 'kanvas-laporan-publik' }, [kertas]);
}

function buatElemenDasborSiswa() {
  const sw = statusPublik.siswaRingkas || {};
  const daftarKeg = statusPublik.kegiatanTersedia || [];

  const blokInfoSiswa = buatElemen('section', { className: 'kartu-publik' }, [
    buatElemen('div', { className: 'baris-identitas-bar-publik' }, [
      buatElemen('div', {}, [
        buatElemen('div', { style: 'font-size:17px; font-weight:700;', textContent: sw.nama || '-' }),
        buatElemen('div', {
          style: 'font-size:13px; color:var(--teks-sekunder);',
          textContent: `NISN ${sw.nisn || '-'} · NIS ${sw.nis || '-'}${sw.nama_kelas && sw.nama_kelas !== '-' ? ` · Kelas ${sw.nama_kelas}` : ''}`
        })
      ]),
      buatElemen('span', { className: 'badge-hanya-lihat-publik' }, [
        ikonLucide('eye'),
        buatElemen('span', { textContent: 'Tampilan Hanya-Lihat' })
      ])
    ]),
    daftarKeg.length > 0
      ? buatElemen('div', {}, [
          buatElemen('div', {
            style: 'margin-top:14px; font-size:13px; font-weight:600; color:var(--teks-utama);',
            textContent: 'Pilih Kegiatan Penilaian yang Dipublikasikan:'
          }),
          buatElemen(
            'div',
            { className: 'daftar-kegiatan-publik' },
            daftarKeg.map((k) => {
              const aktif = k.id_kegiatan === statusPublik.idKegiatanDipilih;
              return buatElemen(
                'button',
                {
                  type: 'button',
                  className: `kartu-pilih-kegiatan${aktif ? ' aktif' : ''}`,
                  onClick: () => muatLaporanKegiatanPublik(k.id_kegiatan)
                },
                [
                  buatElemen('strong', { textContent: k.nama }),
                  buatElemen('span', { textContent: `${k.jenis} · Semester ${k.semester} · TA ${k.tahun_ajaran}` })
                ]
              );
            })
          )
        ])
      : buatElemen('div', { className: 'keadaan-kosong-publik' }, [
          ikonLucide('calendar-off'),
          buatElemen('h3', { textContent: 'Belum Ada Hasil Penilaian yang Dipublikasikan' }),
          buatElemen('p', {
            textContent: 'Saat ini belum ada kegiatan penilaian yang dibuka untuk dilihat oleh siswa maupun orang tua. Silakan periksa kembali sesuai jadwal pengumuman dari sekolah.'
          })
        ])
  ]);

  const wadah = [blokInfoSiswa];

  if (statusPublik.pesanGalat) {
    wadah.push(
      buatElemen('div', { className: 'kotak-pesan-publik pesan-galat-publik', role: 'alert' }, [
        ikonLucide('alert-circle'),
        buatElemen('span', { textContent: statusPublik.pesanGalat })
      ])
    );
  }

  if (statusPublik.memuatLaporan) {
    wadah.push(
      buatElemen('section', { className: 'kartu-publik', style: 'text-align:center; padding:32px;' }, [
        buatElemen('div', { className: 'pemutar-publik', style: 'margin:0 auto 10px;' }),
        buatElemen('p', { style: 'margin:0; color:var(--teks-sekunder);', textContent: 'Memuat laporan hasil siswa...' })
      ])
    );
  } else if (statusPublik.laporanAktif) {
    wadah.push(buatElemenLaporanPublik(statusPublik.laporanAktif));
    wadah.push(
      buatElemen('div', { className: 'catatan-penggunaan-publik' }, [
        buatElemen('strong', { textContent: 'Catatan Penggunaan yang Wajar: ' }),
        buatElemen('span', {
          textContent:
            'Halaman ini disediakan khusus bagi siswa dan orang tua/wali untuk melihat hasil belajar secara pribadi. Tombol unduh dan pencetakan browser dinonaktifkan, namun sistem web tidak dapat mencegah tangkapan layar pada perangkat pengguna. Mohon jaga kerahasiaan data pribadi siswa dan jangan menyebarkan tangkapan layar laporan nilai ke ruang publik.'
        })
      ])
    );
  }

  return wadah;
}

function renderHalaman() {
  if (!akar) return;
  bersihkan(akar);

  if (statusPublik.memuatAwal) {
    akar.appendChild(
      buatElemen('div', { className: 'muat-publik' }, [
        buatElemen('div', { className: 'pemutar-publik', 'aria-hidden': 'true' }),
        buatElemen('p', { textContent: 'Memuat portal Cek Nilai...' })
      ])
    );
    return;
  }

  akar.appendChild(buatElemenHeaderSekolah());

  const modePemeliharaanAktif =
    statusPublik.pengaturan.mode_pemeliharaan === true || statusPublik.pengaturan.mode_pemeliharaan === 'ya';

  const bagianKonten = [];
  if (modePemeliharaanAktif) {
    bagianKonten.push(
      buatElemen('section', { className: 'kartu-publik kartu-pemeliharaan-publik', role: 'status' }, [
        buatElemen('div', { className: 'ikon-pemeliharaan-publik', 'aria-hidden': 'true' }, [
          ikonLucide('wrench')
        ]),
        buatElemen('h2', { className: 'judul-pemeliharaan-publik', textContent: 'Portal Sedang Dalam Pemeliharaan' }),
        buatElemen('p', {
          className: 'teks-pemeliharaan-publik',
          textContent:
            statusPublik.pengaturan.pesan_pemeliharaan ||
            'Sistem sedang dalam pemeliharaan atau pemulihan data oleh Admin sekolah. Silakan coba kembali beberapa saat lagi.'
        }),
        buatElemen(
          'button',
          {
            type: 'button',
            className: 'tombol-publik tombol-sekunder-publik',
            onClick: async () => {
              statusPublik.memuatAwal = true;
              await inisialisasiPortalCekNilai();
            }
          },
          [ikonLucide('refresh-cw'), buatElemen('span', { textContent: 'Periksa Kembali' })]
        )
      ])
    );
  } else if (!statusPublik.tokenSiswa) {
    bagianKonten.push(buatElemenFormVerifikasi());
  } else {
    bagianKonten.push(...buatElemenDasborSiswa());
  }

  akar.appendChild(buatElemen('main', { className: 'konten-publik' }, bagianKonten));

  const p = statusPublik.pengaturan;
  akar.appendChild(
    buatElemen('footer', { className: 'footer-publik' }, [
      buatElemen('span', {
        textContent: [p.nama_sekolah, p.alamat_sekolah, p.kontak_sekolah].filter(Boolean).join(' · ')
      })
    ])
  );

  segarkanIkon(akar);
}

// Hapus sesi di memori ketika halaman ditutup atau ditinggalkan
window.addEventListener('pagehide', () => {
  bersihkanSesiMemori('');
});

async function inisialisasiPortalCekNilai() {
  renderHalaman();
  const res = await panggilApiPublik('ambilPengaturanPublik');
  if (res.ok && res.data) {
    statusPublik.pengaturan = {
      ...statusPublik.pengaturan,
      ...res.data
    };
    terapkanTemaSekolah(statusPublik.pengaturan);
  }
  statusPublik.memuatAwal = false;
  renderHalaman();
}

inisialisasiPortalCekNilai();
