/**
 * js/pages/beranda.js
 * Beranda dinamis yang menampilkan kartu ringkasan sesuai peran gabungan pengguna:
 * - Tugas Mengajar Saya (guru)
 * - Kelas Perwalian (guru / wali kelas)
 * - Panel Standar Penilaian (standar_penilaian)
 * - Administrasi (admin)
 * - Pemantauan Kepala Sekolah (kepsek)
 */

import {
  ambilPengaturanSekolah,
  ambilPengguna,
  ambilToken,
  punyaPeran
} from '../auth.js';
import { panggilApi } from '../api.js';
import { navigasiKe } from '../router.js';
import {
  bersihkan,
  buatElemen,
  ikonLucide,
  labelPeran,
  segarkanIkon
} from '../ui.js';

import { renderBagianTugasMengajarBeranda } from './input-nilai.js';

function buatKartuPeran({ kicker, judul, deskripsi, tautan }) {
  const daftarAksi = buatElemen('div', { className: 'daftar-tautan-kartu' });

  for (const item of tautan) {
    daftarAksi.appendChild(
      buatElemen('button', {
        type: 'button',
        className: item.utama ? 'tombol tombol-utama' : 'tombol tombol-sekunder',
        onClick: () => navigasiKe(item.hash)
      }, [
        item.ikon ? ikonLucide(item.ikon) : null,
        buatElemen('span', { textContent: item.label })
      ])
    );
  }

  const paragrafDeskripsi = buatElemen('p', { className: 'deskripsi-kartu', textContent: deskripsi });

  const kartu = buatElemen('article', { className: 'kartu' }, [
    buatElemen('div', { className: 'kepala-kartu' }, [
      buatElemen('div', {}, [
        buatElemen('p', { className: 'kicker-kartu', textContent: kicker }),
        buatElemen('h2', { className: 'judul-kartu', textContent: judul })
      ])
    ]),
    paragrafDeskripsi,
    daftarAksi
  ]);

  return { kartu, paragrafDeskripsi };
}

export function renderHalamanBeranda(wadah) {
  bersihkan(wadah);
  const pengguna = ambilPengguna();
  const pengaturan = ambilPengaturanSekolah();

  if (!pengguna) return;

  const peranAsliTeks = (pengguna.peran_asli || []).map(labelPeran).join(', ');
  const peranEfektifTeks = (pengguna.peran_efektif || []).map(labelPeran).join(', ');

  const kepala = buatElemen('header', { className: 'kepala-halaman' }, [
    buatElemen('div', {}, [
      buatElemen('h1', {
        className: 'judul-halaman',
        textContent: `Selamat datang, ${pengguna.nama_lengkap}`
      }),
      buatElemen('div', { className: 'baris-metadata' }, [
        buatElemen('span', { textContent: pengaturan.nama_sekolah || 'Sekolah' }),
        buatElemen('span', { 'aria-hidden': 'true', textContent: '·' }),
        buatElemen('span', { textContent: `Peran akun: ${peranAsliTeks}` }),
        buatElemen('span', { 'aria-hidden': 'true', textContent: '·' }),
        buatElemen('span', { textContent: `Hak akses aktif: ${peranEfektifTeks}` })
      ])
    ])
  ]);

  wadah.appendChild(kepala);

  // 1. Bagian interaktif "Tugas Mengajar Saya" (pemilih kegiatan dibuka + grid kartu mapel-kelas)
  if (punyaPeran('guru')) {
    renderBagianTugasMengajarBeranda(wadah);
  }

  const grid = buatElemen('section', { className: 'grid-kartu-peran' });

  // 2. Kelas Perwalian (berdasarkan kelas.id_wali yang disiapkan di Tahap 2A)
  const daftarPerwalian = pengguna.kelas_perwalian || [];
  if (punyaPeran('guru') || daftarPerwalian.length > 0) {
    const deskripsiWali = daftarPerwalian.length > 0
      ? `Anda tercatat sebagai wali kelas untuk ${daftarPerwalian.join(', ')}. Pantau kelengkapan nilai dan unduh laporan kelas.`
      : 'Kartu ini otomatis menampilkan kelas perwalian Anda (hanya-lihat nilai & unduh laporan kelas) setelah ditetapkan di menu Kelas & Wali.';

    const tautanWali = daftarPerwalian.length > 0
      ? [
          { label: 'Lihat Nilai Kelas', hash: '#pemantauan/kelas', ikon: 'users', utama: true },
          { label: 'Unduh Laporan Kelas', hash: '#laporan/kelas', ikon: 'printer' }
        ]
      : [
          { label: 'Lihat Kelas & Wali', hash: '#pemantauan/kelas', ikon: 'users' }
        ];

    grid.appendChild(
      buatKartuPeran({
        kicker: 'Wali Kelas',
        judul: 'Kelas Perwalian',
        deskripsi: deskripsiWali,
        tautan: tautanWali
      }).kartu
    );
  }

  // 3. Panel Standar Penilaian (standar_penilaian atau turunan dari admin)
  if (punyaPeran('standar_penilaian')) {
    const tautanStandar = [
      { label: 'Panel Standar Penilaian', hash: '#kegiatan/panel', ikon: 'clipboard-check', utama: true },
      { label: 'Pantau Progres Input', hash: '#progres', ikon: 'bar-chart-2' },
      { label: 'Lembar Kelas & Paralel', hash: '#pemantauan/kelas', ikon: 'table-2' },
      { label: 'Rekap, Grafik & Remedial', hash: '#pemantauan/rekap', ikon: 'grid-3x3' },
      { label: 'Impor Excel Guru', hash: '#impor-nilai', ikon: 'file-spreadsheet' },
      { label: 'Input Nilai Atas Nama', hash: '#nilai/input', ikon: 'edit-3' },
      { label: 'Kelola Kegiatan', hash: '#kegiatan/daftar', ikon: 'calendar-check' },
      { label: 'Peserta Kegiatan', hash: '#kegiatan/peserta', ikon: 'users' },
      { label: 'Unduh Laporan Resmi', hash: '#laporan', ikon: 'printer' },
      { label: 'Arsip Kegiatan', hash: '#arsip', ikon: 'archive' }
    ];
    if (!punyaPeran('admin')) {
      tautanStandar.push(
        { label: 'Lihat Data Siswa', hash: '#siswa/daftar', ikon: 'graduation-cap' },
        { label: 'Lihat Kelas', hash: '#master/kelas', ikon: 'school' },
        { label: 'Lihat Mapel', hash: '#master/mapel', ikon: 'book-open' },
        { label: 'Lihat Penugasan', hash: '#master/penugasan', ikon: 'clipboard-list' }
      );
    }

    grid.appendChild(
      buatKartuPeran({
        kicker: 'Tim Standar Penilaian',
        judul: 'Panel Standar Penilaian',
        deskripsi: 'Kelola kegiatan asesmen, pantau progres pengisian guru, impor nilai dari Excel guru, input nilai atas nama, dan siapkan laporan.',
        tautan: tautanStandar
      }).kartu
    );
  }

  // 4. Administrasi (khusus admin)
  let paragrafRingkasanAdmin = null;
  if (punyaPeran('admin')) {
    const hasilKartuAdmin = buatKartuPeran({
      kicker: 'Administrator Sekolah',
      judul: 'Administrasi & Data Master',
      deskripsi: 'Memuat ringkasan tahun ajaran aktif, akun guru, kelas, slot mapel, dan kelengkapan penugasan...',
      tautan: [
        { label: 'Dasbor & Data Master', hash: '#master/dasbor', ikon: 'gauge', utama: true },
        { label: 'Data Siswa', hash: '#siswa/daftar', ikon: 'graduation-cap' },
        { label: 'Wizard Naik Kelas', hash: '#siswa/naik-kelas', ikon: 'arrow-up-right' },
        { label: 'Pengaturan Sekolah', hash: '#pengaturan', ikon: 'settings' },
        { label: 'Akun Guru', hash: '#master/pengguna', ikon: 'users' },
        { label: 'Kelas & Wali', hash: '#master/kelas', ikon: 'school' },
        { label: 'Slot Mapel', hash: '#master/mapel', ikon: 'book-open' },
        { label: 'Penugasan Guru', hash: '#master/penugasan', ikon: 'clipboard-list' },
        { label: 'Backup & Restore', hash: '#backup', ikon: 'hard-drive' },
        { label: 'Tutup Tahun Ajaran', hash: '#tutup-tahun', ikon: 'folder-lock' },
        { label: 'Kepemilikan & Akses', hash: '#kepemilikan', ikon: 'shield-check' }
      ]
    });
    paragrafRingkasanAdmin = hasilKartuAdmin.paragrafDeskripsi;
    grid.appendChild(hasilKartuAdmin.kartu);
  }

  // 5. Pemantauan Kepala Sekolah (kepsek atau turunan dari standar_penilaian/admin)
  if (punyaPeran('kepsek')) {
    const tautanKepsek = [
      { label: 'Lembar Kelas & Paralel', hash: '#pemantauan/kelas', ikon: 'table-2', utama: true },
      { label: 'Rekapitulasi & Heatmap', hash: '#pemantauan/rekap', ikon: 'grid-3x3' },
      { label: 'Grafik Nilai', hash: '#pemantauan/grafik', ikon: 'bar-chart-3' },
      { label: 'Remedial & Belum Lengkap', hash: '#pemantauan/remedial', ikon: 'alert-circle' },
      { label: 'Pantau Progres Input', hash: '#progres', ikon: 'bar-chart-2' }
    ];
    if (!punyaPeran('standar_penilaian')) {
      tautanKepsek.push(
        { label: 'Jadwal Kegiatan', hash: '#kegiatan/daftar', ikon: 'calendar-check' },
        { label: 'Arsip Kegiatan (Lihat)', hash: '#arsip', ikon: 'archive' }
      );
    }
    grid.appendChild(
      buatKartuPeran({
        kicker: 'Pimpinan Sekolah',
        judul: 'Pemantauan Kepala Sekolah',
        deskripsi: 'Tampilan hanya-lihat untuk memantau progres pengisian nilai guru, jadwal kegiatan penilaian, lembar kelas, dan rekapitulasi.',
        tautan: tautanKepsek
      }).kartu
    );
  }

  wadah.appendChild(grid);
  segarkanIkon(wadah);

  // Muat ringkasan admin secara asinkron agar beranda terasa responsif
  if (paragrafRingkasanAdmin) {
    panggilApi('ambilRingkasanDasborAdmin', {}, ambilToken())
      .then((ring) => {
        if (!paragrafRingkasanAdmin.isConnected) return;
        const namaTa = ring.tahun_ajaran_aktif ? ring.tahun_ajaran_aktif.nama : 'Belum diatur';
        paragrafRingkasanAdmin.textContent =
          `Tahun ajaran aktif: ${namaTa} · ${ring.jumlah_pengguna_aktif || 0} akun aktif · ` +
          `${ring.jumlah_kelas || 0} kelas · ${ring.jumlah_slot_mapel || 0} slot mapel · ` +
          `${ring.penugasan_belum_lengkap || 0} penugasan belum lengkap.`;
      })
      .catch(() => {
        if (!paragrafRingkasanAdmin.isConnected) return;
        paragrafRingkasanAdmin.textContent =
          'Atur profil sekolah, tahun ajaran, akun guru, rombel kelas, slot mapel, dan penugasan guru.';
      });
  }
}
