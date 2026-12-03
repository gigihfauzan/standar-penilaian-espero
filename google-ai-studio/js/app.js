/**
 * js/app.js
 * Titik masuk aplikasi E-Nilai: menginisialisasi tema, memuat pengaturan publik,
 * merender kerangka responsif (sidebar/drawer + bilah atas + pemilih tema),
 * dan menghubungkan router hash ke halaman yang sesuai.
 */

import {
  ambilPengaturanSekolah,
  ambilPengguna,
  berlanggananAuth,
  inisialisasiPenanganSesiHabis,
  keluarAplikasi,
  muatPengaturanPublik,
  pulihkanSesi,
  punyaPeran,
  sudahMasuk
} from './auth.js';
import { navigasiKe, terapkanPenjagaRute } from './router.js';
import {
  apakahPakaiPreferensiPribadi,
  DAFTAR_TEMA,
  pilihModePribadi,
  pilihTemaPribadi,
  resetKeBawaanSekolah,
  terapkanTemaSekarang
} from './theme.js';
import {
  apakahLogoDataUriAman,
  bersihkan,
  buatElemen,
  ikonLucide,
  labelPeran,
  segarkanIkon,
  tampilkanToast
} from './ui.js';
import { renderHalamanArsip } from './pages/arsip.js';
import { renderHalamanBackup } from './pages/backup.js';
import { renderHalamanBeranda } from './pages/beranda.js';
import { renderHalamanGantiPassword } from './pages/ganti-password.js';
import { renderHalamanImporNilai } from './pages/impor-nilai.js';
import { renderHalamanInputNilai } from './pages/input-nilai.js';
import { renderHalamanKegiatan } from './pages/kegiatan.js';
import { renderHalamanKepemilikan } from './pages/kepemilikan.js';
import { renderHalamanLaporan } from './pages/laporan.js';
import { renderHalamanLogin } from './pages/login.js';
import { renderHalamanMaster } from './pages/master.js';
import { renderHalamanPemantauan } from './pages/pemantauan.js';
import { renderHalamanPengaturan } from './pages/pengaturan.js';
import { renderHalamanProgresNilai } from './pages/progres-nilai.js';
import { renderHalamanSiswa } from './pages/siswa.js';
import { renderHalamanTahapBerikutnya } from './pages/tahap-berikutnya.js';
import { renderHalamanTutupTahun } from './pages/tutup-tahun.js';

const akar = document.getElementById('akar-aplikasi');

const JUDUL_HALAMAN = {
  beranda: 'Beranda',
  pengaturan: 'Pengaturan Sekolah',
  'ganti-password': 'Ganti Kata Sandi',
  master: 'Data Master Dasar',
  siswa: 'Data Siswa & Naik Kelas',
  kegiatan: 'Kegiatan Penilaian',
  nilai: 'Input Nilai Penilaian',
  progres: 'Pemantauan Progres Input',
  'impor-nilai': 'Impor Excel Guru',
  pemantauan: 'Pemantauan Nilai',
  laporan: 'Unduh Laporan Resmi',
  arsip: 'Arsip Kegiatan',
  backup: 'Backup & Restore',
  'tutup-tahun': 'Tutup Tahun Ajaran',
  kepemilikan: 'Kepemilikan & Akses Drive'
};

const JUDUL_SUB_PEMANTAUAN = {
  kelas: 'Lembar Nilai per Kelas',
  paralel: 'Lembar Paralel Tingkat',
  rekap: 'Rekapitulasi & Heatmap',
  grafik: 'Grafik Pemantauan Nilai',
  remedial: 'Remedial & Belum Lengkap'
};

const JUDUL_SUB_LAPORAN = {
  grafik: 'Grafik Rekapitulasi',
  siswa: 'Laporan Hasil per Siswa'
};

const JUDUL_SUB_MASTER = {
  dasbor: 'Dasbor Admin',
  'tahun-ajaran': 'Tahun Ajaran',
  pengguna: 'Akun Guru & Pengguna',
  kelas: 'Kelas & Wali Kelas',
  mapel: 'Slot & Varian Mapel',
  penugasan: 'Penugasan Guru'
};

const JUDUL_SUB_SISWA = {
  daftar: 'Daftar Siswa & Rombel',
  impor: 'Impor Excel Siswa',
  'naik-kelas': 'Wizard Naik Kelas',
  pin: 'PIN Siswa'
};

const JUDUL_SUB_KEGIATAN = {
  panel: 'Panel Standar Penilaian',
  daftar: 'Kegiatan Penilaian',
  peserta: 'Peserta Kegiatan',
  publikasi: 'Publikasi Nilai',
  'riwayat-akses': 'Riwayat Cek Nilai'
};

/**
 * Menyusun daftar menu sidebar yang dikelompokkan berdasarkan peran gabungan pengguna.
 * Menyembunyikan menu di frontend bersifat kosmetik; otorisasi tetap diperiksa di server.
 */
function susunGrupMenu() {
  const grup = [
    {
      judul: 'Umum',
      item: [
        { label: 'Beranda', hash: '#beranda', ikon: 'layout-dashboard', aktif: true },
        { label: 'Ganti Kata Sandi', hash: '#ganti-password', ikon: 'key-round', aktif: true }
      ]
    }
  ];

  const penggunaSaatIni = ambilPengguna();
  const kelasWaliUser = (penggunaSaatIni && penggunaSaatIni.kelas_perwalian) || [];

  if (punyaPeran('guru')) {
    const itemGuru = [];
    if (!punyaPeran('standar_penilaian')) {
      itemGuru.push({ label: 'Jadwal Kegiatan', hash: '#kegiatan/daftar', ikon: 'calendar-check', aktif: true });
    }
    itemGuru.push({ label: 'Input Nilai', hash: '#nilai/input', ikon: 'edit-3', aktif: true });
    if (kelasWaliUser.length > 0 && !punyaPeran('standar_penilaian') && !punyaPeran('kepsek')) {
      itemGuru.push({ label: 'Kelas Perwalian', hash: '#pemantauan/kelas', ikon: 'users', aktif: true });
    }
    if (kelasWaliUser.length > 0 && !punyaPeran('standar_penilaian')) {
      itemGuru.push({ label: 'Unduh Laporan Kelas', hash: '#laporan/kelas', ikon: 'printer', aktif: true });
    }
    grup.push({
      judul: 'Mengajar & Perwalian',
      item: itemGuru
    });
  }

  if (punyaPeran('standar_penilaian')) {
    const itemStandar = [
      { label: 'Panel Standar Penilaian', hash: '#kegiatan/panel', ikon: 'clipboard-check', aktif: true },
      { label: 'Kegiatan Penilaian', hash: '#kegiatan/daftar', ikon: 'calendar-check', aktif: true },
      { label: 'Peserta Kegiatan', hash: '#kegiatan/peserta', ikon: 'users', aktif: true },
      { label: 'Pantau Progres', hash: '#progres', ikon: 'bar-chart-2', aktif: true },
      { label: 'Impor Excel Guru', hash: '#impor-nilai', ikon: 'file-spreadsheet', aktif: true },
      { label: 'Unduh Laporan Resmi', hash: '#laporan', ikon: 'printer', aktif: true },
      { label: 'Publikasi Nilai', hash: '#kegiatan/publikasi', ikon: 'globe', aktif: true },
      { label: 'Riwayat Cek Nilai', hash: '#kegiatan/riwayat-akses', ikon: 'history', aktif: true },
      { label: 'Arsip Kegiatan', hash: '#arsip', ikon: 'archive', aktif: true }
    ];
    if (!punyaPeran('admin')) {
      itemStandar.push(
        { label: 'Data Siswa (Lihat)', hash: '#siswa/daftar', ikon: 'graduation-cap', aktif: true },
        { label: 'Data Kelas (Lihat)', hash: '#master/kelas', ikon: 'school', aktif: true },
        { label: 'Slot Mapel (Lihat)', hash: '#master/mapel', ikon: 'book-open', aktif: true },
        { label: 'Penugasan (Lihat)', hash: '#master/penugasan', ikon: 'clipboard-list', aktif: true }
      );
    }
    grup.push({
      judul: 'Standar Penilaian',
      item: itemStandar
    });
  }

  if (punyaPeran('standar_penilaian') || punyaPeran('kepsek')) {
    grup.push({
      judul: 'Pemantauan Nilai',
      item: [
        { label: 'Lembar Kelas', hash: '#pemantauan/kelas', ikon: 'table-2', aktif: true },
        { label: 'Lembar Paralel', hash: '#pemantauan/paralel', ikon: 'list-ordered', aktif: true },
        { label: 'Rekapitulasi & Heatmap', hash: '#pemantauan/rekap', ikon: 'grid-3x3', aktif: true },
        { label: 'Grafik Nilai', hash: '#pemantauan/grafik', ikon: 'bar-chart-3', aktif: true },
        { label: 'Remedial & Belum Lengkap', hash: '#pemantauan/remedial', ikon: 'alert-circle', aktif: true }
      ]
    });
  }

  if (punyaPeran('kepsek') && !punyaPeran('standar_penilaian')) {
    grup.push({
      judul: 'Kepala Sekolah',
      item: [
        { label: 'Jadwal Kegiatan', hash: '#kegiatan/daftar', ikon: 'calendar-check', aktif: true },
        { label: 'Pantau Progres (Lihat)', hash: '#progres', ikon: 'bar-chart-2', aktif: true },
        { label: 'Arsip Kegiatan (Lihat)', hash: '#arsip', ikon: 'archive', aktif: true }
      ]
    });
  }

  if (punyaPeran('admin')) {
    grup.push({
      judul: 'Administrasi',
      item: [
        { label: 'Dasbor Admin', hash: '#master/dasbor', ikon: 'gauge', aktif: true },
        { label: 'Pengaturan Sekolah', hash: '#pengaturan', ikon: 'settings', aktif: true },
        { label: 'Tahun Ajaran', hash: '#master/tahun-ajaran', ikon: 'calendar', aktif: true },
        { label: 'Akun Guru & Pengguna', hash: '#master/pengguna', ikon: 'users', aktif: true },
        { label: 'Kelas & Wali', hash: '#master/kelas', ikon: 'school', aktif: true },
        { label: 'Slot & Varian Mapel', hash: '#master/mapel', ikon: 'book-open', aktif: true },
        { label: 'Penugasan Guru', hash: '#master/penugasan', ikon: 'clipboard-list', aktif: true },
        { label: 'Data Siswa', hash: '#siswa/daftar', ikon: 'graduation-cap', aktif: true },
        { label: 'PIN Siswa', hash: '#siswa/pin', ikon: 'key-round', aktif: true },
        { label: 'Wizard Naik Kelas', hash: '#siswa/naik-kelas', ikon: 'arrow-up-right', aktif: true },
        { label: 'Backup & Restore', hash: '#backup', ikon: 'hard-drive', aktif: true },
        { label: 'Tutup Tahun Ajaran', hash: '#tutup-tahun', ikon: 'folder-lock', aktif: true },
        { label: 'Kepemilikan & Akses', hash: '#kepemilikan', ikon: 'shield-check', aktif: true }
      ]
    });
  }

  return grup;
}

/**
 * Merender kerangka utama aplikasi (Sidebar responsif + Topbar + Area Konten).
 */
function renderKerangkaDanHalaman(rute, parameter) {
  bersihkan(akar);

  const pengguna = ambilPengguna();
  const pengaturan = ambilPengaturanSekolah();
  const hashSekarang = window.location.hash || '#beranda';

  const lapisanDrawer = buatElemen('div', { className: 'lapisan-drawer' });
  const sidebar = buatElemen('aside', {
    className: 'sidebar',
    'aria-label': 'Menu Navigasi'
  });

  function tutupDrawer() {
    sidebar.classList.remove('terbuka');
    lapisanDrawer.classList.remove('terbuka');
  }

  function bukaDrawer() {
    sidebar.classList.add('terbuka');
    lapisanDrawer.classList.add('terbuka');
  }

  lapisanDrawer.addEventListener('click', tutupDrawer);

  // Kepala Sidebar (Logo + Nama Aplikasi + Nama Sekolah)
  const kotakLogoSidebar = buatElemen('div', { className: 'logo-sidebar' });
  if (apakahLogoDataUriAman(pengaturan.logo_data_uri)) {
    kotakLogoSidebar.appendChild(
      buatElemen('img', {
        src: pengaturan.logo_data_uri,
        alt: 'Logo'
      })
    );
  } else {
    kotakLogoSidebar.appendChild(ikonLucide('graduation-cap'));
  }

  sidebar.appendChild(
    buatElemen('div', { className: 'kepala-sidebar' }, [
      buatElemen('div', { className: 'merek-sidebar' }, [
        kotakLogoSidebar,
        buatElemen('div', { className: 'teks-merek' }, [
          buatElemen('span', { className: 'nama-aplikasi', textContent: pengaturan.nama_aplikasi || 'E-Nilai' }),
          buatElemen('span', { className: 'nama-sekolah-kecil', textContent: pengaturan.nama_sekolah || '' })
        ])
      ]),
      buatElemen('button', {
        type: 'button',
        className: 'tombol tombol-halus tombol-ikon tombol-tutup-drawer',
        'aria-label': 'Tutup menu',
        onClick: tutupDrawer
      }, [ikonLucide('x')])
    ])
  );

  // Daftar Menu Sidebar
  const navSidebar = buatElemen('nav', { className: 'navigasi-sidebar' });
  const daftarGrup = susunGrupMenu();

  for (const grup of daftarGrup) {
    const grupEl = buatElemen('div', { className: 'grup-menu' }, [
      buatElemen('div', { className: 'judul-grup-menu', textContent: grup.judul })
    ]);

    for (const item of grup.item) {
      const sedangAktif = hashSekarang === item.hash ||
        (item.hash === '#kegiatan/peserta' && hashSekarang.startsWith('#kegiatan/peserta/')) ||
        (item.hash === '#nilai/input' && hashSekarang.startsWith('#nilai/')) ||
        (item.hash === '#progres' && hashSekarang.startsWith('#progres/')) ||
        (item.hash === '#laporan' && hashSekarang.startsWith('#laporan')) ||
        (item.hash === '#laporan/kelas' && hashSekarang.startsWith('#laporan')) ||
        (item.hash === '#arsip' && hashSekarang.startsWith('#arsip')) ||
        (item.hash === '#backup' && hashSekarang.startsWith('#backup')) ||
        (item.hash === '#tutup-tahun' && hashSekarang.startsWith('#tutup-tahun')) ||
        (item.hash === '#kepemilikan' && hashSekarang.startsWith('#kepemilikan')) ||
        (item.hash === '#pemantauan/kelas' && (hashSekarang === '#pemantauan' || hashSekarang.startsWith('#pemantauan/kelas')));
      const btnMenu = buatElemen('button', {
        type: 'button',
        className: `item-menu${sedangAktif ? ' aktif' : ''}`,
        onClick: () => {
          tutupDrawer();
          navigasiKe(item.hash);
        }
      }, [
        buatElemen('span', { className: 'isi-item-menu' }, [
          ikonLucide(item.ikon),
          buatElemen('span', { textContent: item.label })
        ]),
        item.tahap ? buatElemen('span', { className: 'tanda-tahap', textContent: `T${item.tahap}` }) : null
      ]);
      grupEl.appendChild(btnMenu);
    }

    navSidebar.appendChild(grupEl);
  }
  sidebar.appendChild(navSidebar);

  // Pemilih Tema di Topbar
  const panelTema = buatElemen('div', { className: 'panel-tema', hidden: true });
  // Hentikan propagasi klik di dalam popover tema agar saat isi panel dirender ulang
  // tombol yang baru dilepas dari DOM tidak dianggap sebagai klik di luar panel
  panelTema.addEventListener('click', (e) => {
    e.stopPropagation();
  });

  function isiPanelTema() {
    bersihkan(panelTema);
    const { tema, mode } = terapkanTemaSekarang();

    panelTema.appendChild(buatElemen('p', { className: 'judul-panel-tema', textContent: 'Tema Tampilan' }));

    const gridPalet = buatElemen('div', { className: 'daftar-palet-tema' });
    for (const item of DAFTAR_TEMA) {
      gridPalet.appendChild(
        buatElemen('button', {
          type: 'button',
          className: `tombol-palet${tema === item.id ? ' aktif' : ''}`,
          onClick: () => {
            pilihTemaPribadi(item.id);
            isiPanelTema();
          }
        }, [
          buatElemen('span', { className: 'titik-warna-palet', style: `background-color:${item.warna};` }),
          buatElemen('span', { textContent: item.nama })
        ])
      );
    }
    panelTema.appendChild(gridPalet);

    panelTema.appendChild(
      buatElemen('div', { className: 'baris-mode-gelap' }, [
        buatElemen('span', { textContent: mode === 'gelap' ? 'Mode Gelap Aktif' : 'Mode Terang Aktif' }),
        buatElemen('button', {
          type: 'button',
          className: 'tombol tombol-sekunder',
          style: 'min-height:32px; padding:4px 10px; font-size:12.5px;',
          onClick: () => {
            pilihModePribadi(mode === 'gelap' ? 'terang' : 'gelap');
            isiPanelTema();
          }
        }, [
          ikonLucide(mode === 'gelap' ? 'sun' : 'moon'),
          buatElemen('span', { textContent: mode === 'gelap' ? 'Terang' : 'Gelap' })
        ])
      ])
    );

    if (apakahPakaiPreferensiPribadi()) {
      panelTema.appendChild(
        buatElemen('button', {
          type: 'button',
          className: 'tombol tombol-halus',
          style: 'min-height:32px; font-size:12.5px; width:100%;',
          onClick: () => {
            resetKeBawaanSekolah();
            isiPanelTema();
          }
        }, [buatElemen('span', { textContent: 'Ikuti bawaan sekolah' })])
      );
    }
    segarkanIkon(panelTema);
  }
  isiPanelTema();

  const tombolTema = buatElemen('button', {
    type: 'button',
    className: 'tombol tombol-sekunder',
    'aria-expanded': 'false',
    'aria-label': 'Pilih tema warna dan mode gelap',
    onClick: (e) => {
      e.stopPropagation();
      const akanBuka = panelTema.hidden;
      panelTema.hidden = !akanBuka;
      tombolTema.setAttribute('aria-expanded', String(akanBuka));
    }
  }, [
    ikonLucide('palette'),
    buatElemen('span', { textContent: 'Tema' })
  ]);

  const pembungkusTema = buatElemen('div', { className: 'pembungkus-tema' }, [
    tombolTema,
    panelTema
  ]);

  const peranUtamaLabel = (pengguna && pengguna.peran_asli ? pengguna.peran_asli : [])
    .map(labelPeran)
    .join(', ');

  const subKeyKegiatan = String(parameter || '').split('/')[0].toLowerCase();
  const subKeyPemantauan = String(parameter || '').split('/')[0].toLowerCase();
  const subKeyLaporan = String(parameter || '').split('/')[0].toLowerCase();
  const judulHalaman = rute === 'master'
    ? (JUDUL_SUB_MASTER[String(parameter || '').toLowerCase()] || 'Data Master Dasar')
    : rute === 'siswa'
      ? (JUDUL_SUB_SISWA[String(parameter || '').toLowerCase()] || 'Data Siswa & Naik Kelas')
      : rute === 'kegiatan'
        ? (JUDUL_SUB_KEGIATAN[subKeyKegiatan] || 'Kegiatan Penilaian')
        : rute === 'pemantauan'
          ? (JUDUL_SUB_PEMANTAUAN[subKeyPemantauan] || 'Pemantauan Nilai')
          : rute === 'laporan'
            ? (JUDUL_SUB_LAPORAN[subKeyLaporan] || 'Unduh Laporan Resmi')
            : (JUDUL_HALAMAN[rute] || (rute === 'tahap' ? 'Tahap Berikutnya' : 'Beranda'));

  const topbar = buatElemen('header', { className: 'topbar' }, [
    buatElemen('div', { className: 'topbar-kiri' }, [
      buatElemen('button', {
        type: 'button',
        className: 'tombol tombol-halus tombol-ikon tombol-menu-mobile',
        'aria-label': 'Buka menu navigasi',
        onClick: bukaDrawer
      }, [ikonLucide('menu')]),
      buatElemen('h2', { className: 'judul-halaman-topbar', textContent: judulHalaman })
    ]),
    buatElemen('div', { className: 'topbar-kanan' }, [
      buatElemen('div', { className: 'info-pengguna-topbar' }, [
        buatElemen('span', {
          className: 'nama-pengguna-topbar',
          textContent: pengguna ? pengguna.nama_lengkap : ''
        }),
        buatElemen('span', { 'aria-hidden': 'true', textContent: '·' }),
        buatElemen('span', {
          className: 'peran-pengguna-topbar',
          textContent: peranUtamaLabel
        })
      ]),
      pembungkusTema,
      buatElemen('button', {
        type: 'button',
        className: 'tombol tombol-sekunder',
        onClick: async () => {
          await keluarAplikasi();
          tampilkanToast('Anda telah keluar dari sistem.', 'info');
          navigasiKe('#login');
        }
      }, [
        ikonLucide('log-out'),
        buatElemen('span', { textContent: 'Keluar' })
      ])
    ])
  ]);

  const kontenUtama = buatElemen('main', { className: 'konten-utama' });

  if (rute === 'pengaturan') {
    renderHalamanPengaturan(kontenUtama);
  } else if (rute === 'ganti-password') {
    renderHalamanGantiPassword(kontenUtama, false);
  } else if (rute === 'master') {
    renderHalamanMaster(kontenUtama, parameter);
  } else if (rute === 'siswa') {
    renderHalamanSiswa(kontenUtama, parameter);
  } else if (rute === 'kegiatan') {
    renderHalamanKegiatan(kontenUtama, parameter);
  } else if (rute === 'nilai') {
    renderHalamanInputNilai(kontenUtama, parameter);
  } else if (rute === 'progres') {
    renderHalamanProgresNilai(kontenUtama, parameter);
  } else if (rute === 'impor-nilai') {
    renderHalamanImporNilai(kontenUtama, parameter);
  } else if (rute === 'pemantauan') {
    renderHalamanPemantauan(kontenUtama, parameter);
  } else if (rute === 'laporan') {
    renderHalamanLaporan(kontenUtama, parameter);
  } else if (rute === 'arsip') {
    renderHalamanArsip(kontenUtama, parameter);
  } else if (rute === 'backup') {
    renderHalamanBackup(kontenUtama, parameter);
  } else if (rute === 'tutup-tahun') {
    renderHalamanTutupTahun(kontenUtama, parameter);
  } else if (rute === 'kepemilikan') {
    renderHalamanKepemilikan(kontenUtama, parameter);
  } else if (rute === 'tahap') {
    renderHalamanTahapBerikutnya(kontenUtama, parameter);
  } else {
    renderHalamanBeranda(kontenUtama);
  }

  const spandukPemeliharaan =
    punyaPeran('admin') && (pengaturan.mode_pemeliharaan === true || pengaturan.mode_pemeliharaan === 'ya')
      ? buatElemen('div', { className: 'spanduk-pemeliharaan', role: 'status' }, [
          buatElemen('div', { className: 'spanduk-pemeliharaan-kiri' }, [
            ikonLucide('wrench'),
            buatElemen('span', {
              textContent: 'Mode Pemeliharaan AKTIF: Guru, Kepsek, Standar Penilaian, dan Portal Cek Nilai sedang dibatasi sementara.'
            })
          ]),
          buatElemen('button', {
            type: 'button',
            className: 'tombol tombol-sekunder tombol-kecil',
            onClick: () => navigasiKe('#backup')
          }, [buatElemen('span', { textContent: 'Kelola di Backup & Restore' })])
        ])
      : null;

  const areaUtama = buatElemen('div', { className: 'area-utama' }, [
    topbar,
    spandukPemeliharaan,
    kontenUtama
  ]);

  const kerangka = buatElemen('div', { className: 'kerangka-aplikasi' }, [
    lapisanDrawer,
    sidebar,
    areaUtama
  ]);

  // Tutup panel tema saat mengklik di luar panel
  kerangka.addEventListener('click', (e) => {
    if (!panelTema.hidden && !pembungkusTema.contains(e.target)) {
      panelTema.hidden = true;
      tombolTema.setAttribute('aria-expanded', 'false');
    }
  });

  akar.appendChild(kerangka);
  segarkanIkon(kerangka);
}

/**
 * Memperbarui merek dan logo di sidebar secara langsung tanpa merender ulang halaman aktif.
 */
function segarkanMerekSidebar() {
  const pengaturan = ambilPengaturanSekolah();
  const elNamaApp = akar.querySelector('.nama-aplikasi');
  const elNamaSekolah = akar.querySelector('.nama-sekolah-kecil');
  const kotakLogo = akar.querySelector('.logo-sidebar');

  if (elNamaApp) elNamaApp.textContent = pengaturan.nama_aplikasi || 'E-Nilai';
  if (elNamaSekolah) elNamaSekolah.textContent = pengaturan.nama_sekolah || '';
  if (kotakLogo) {
    bersihkan(kotakLogo);
    if (apakahLogoDataUriAman(pengaturan.logo_data_uri)) {
      kotakLogo.appendChild(
        buatElemen('img', {
          src: pengaturan.logo_data_uri,
          alt: 'Logo'
        })
      );
    } else {
      kotakLogo.appendChild(ikonLucide('graduation-cap'));
      segarkanIkon(kotakLogo);
    }
  }
}

/**
 * Merender halaman sesuai rute hash saat ini.
 */
function renderRuteSaatIni() {
  const { rute, parameter } = terapkanPenjagaRute();

  if (!sudahMasuk() || rute === 'login') {
    renderHalamanLogin(akar);
    return;
  }

  const pengguna = ambilPengguna();
  if (pengguna && pengguna.wajib_ganti_password) {
    renderHalamanGantiPassword(akar, true);
    return;
  }

  renderKerangkaDanHalaman(rute, parameter);
}

/**
 * Inisialisasi awal aplikasi.
 */
async function mulaiAplikasi() {
  terapkanTemaSekarang();

  try {
    await muatPengaturanPublik();
  } catch {
    // Jika server tidak terjangkau saat awal, tetap tampilkan halaman login dengan setelan standar
  }

  // Pulihkan sesi sebelum mendaftarkan penangan sesi kedaluwarsa dan merender rute awal
  await pulihkanSesi();

  inisialisasiPenanganSesiHabis((pesan) => {
    tampilkanToast(pesan || 'Sesi berakhir. Silakan masuk kembali.', 'bahaya');
    navigasiKe('#login');
  });

  window.addEventListener('hashchange', renderRuteSaatIni);
  berlanggananAuth((kejadian) => {
    if (kejadian && kejadian.jenis === 'pengaturan') {
      segarkanMerekSidebar();
      return;
    }
    if (sudahMasuk() && window.location.hash !== '#login') {
      renderRuteSaatIni();
    }
  });

  renderRuteSaatIni();
}

mulaiAplikasi();
