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

  const grid = buatElemen('section', { className: 'grid-kartu-peran' });

  // 1. Tugas Mengajar Saya (peran guru atau turunan dari standar_penilaian/admin)
  if (punyaPeran('guru')) {
    const tautanGuru = [
      { label: 'Input Nilai', hash: '#tahap/input-nilai', ikon: 'edit-3', utama: true },
      { label: 'Impor Excel Guru', hash: '#tahap/impor-nilai', ikon: 'file-spreadsheet' }
    ];
    if (!punyaPeran('standar_penilaian')) {
      tautanGuru.push({ label: 'Jadwal Kegiatan', hash: '#kegiatan/daftar', ikon: 'calendar-check' });
    }
    grid.appendChild(
      buatKartuPeran({
        kicker: 'Guru Mata Pelajaran',
        judul: 'Tugas Mengajar Saya',
        deskripsi: 'Daftar rombel dan mata pelajaran yang Anda ampu beserta jadwal kegiatan penilaian yang sedang dibuka.',
        tautan: tautanGuru
      }).kartu
    );
  }

  // 2. Kelas Perwalian (berdasarkan kelas.id_wali yang disiapkan di Tahap 2A)
  const daftarPerwalian = pengguna.kelas_perwalian || [];
  if (punyaPeran('guru') || daftarPerwalian.length > 0) {
    const deskripsiWali = daftarPerwalian.length > 0
      ? `Anda tercatat sebagai wali kelas untuk ${daftarPerwalian.join(', ')}. Pantau kelengkapan nilai dan unduh laporan kelas.`
      : 'Kartu ini otomatis menampilkan kelas perwalian Anda (hanya-lihat nilai & unduh laporan kelas) setelah ditetapkan di menu Kelas & Wali.';

    grid.appendChild(
      buatKartuPeran({
        kicker: 'Wali Kelas',
        judul: 'Kelas Perwalian',
        deskripsi: deskripsiWali,
        tautan: [
          { label: 'Lihat Nilai Kelas', hash: '#tahap/nilai-perwalian', ikon: 'users' },
          { label: 'Unduh Laporan Kelas', hash: '#tahap/laporan-perwalian', ikon: 'printer' }
        ]
      }).kartu
    );
  }

  // 3. Panel Standar Penilaian (standar_penilaian atau turunan dari admin)
  if (punyaPeran('standar_penilaian')) {
    const tautanStandar = [
      { label: 'Panel Standar Penilaian', hash: '#kegiatan/panel', ikon: 'clipboard-check', utama: true },
      { label: 'Kelola Kegiatan', hash: '#kegiatan/daftar', ikon: 'calendar-check' },
      { label: 'Peserta Kegiatan', hash: '#kegiatan/peserta', ikon: 'users' },
      { label: 'Pemantauan Progres', hash: '#tahap/progres', ikon: 'bar-chart-2' },
      { label: 'Rekap & Laporan', hash: '#tahap/laporan', ikon: 'file-text' }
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
        deskripsi: 'Kelola kegiatan asesmen (ASLM, ASAS, ASAT), jadwal buka–tutup, mode KKTP, peserta kegiatan, serta tinjau data siswa, kelas, dan penugasan.',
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
        { label: 'Penugasan Guru', hash: '#master/penugasan', ikon: 'clipboard-list' }
      ]
    });
    paragrafRingkasanAdmin = hasilKartuAdmin.paragrafDeskripsi;
    grid.appendChild(hasilKartuAdmin.kartu);
  }

  // 5. Pemantauan Kepala Sekolah (kepsek atau turunan dari standar_penilaian/admin)
  if (punyaPeran('kepsek')) {
    const tautanKepsek = [
      { label: 'Lembar Kelas & Paralel', hash: '#tahap/pemantauan-nilai', ikon: 'eye', utama: true },
      { label: 'Grafik & Rekapitulasi', hash: '#tahap/grafik-rekap', ikon: 'line-chart' }
    ];
    if (!punyaPeran('standar_penilaian')) {
      tautanKepsek.push({ label: 'Jadwal Kegiatan', hash: '#kegiatan/daftar', ikon: 'calendar-check' });
    }
    grid.appendChild(
      buatKartuPeran({
        kicker: 'Pimpinan Sekolah',
        judul: 'Pemantauan Kepala Sekolah',
        deskripsi: 'Tampilan hanya-lihat untuk memantau jadwal kegiatan penilaian, ketercapaian KKTP, lembar kelas dan paralel, serta grafik rekapitulasi.',
        tautan: tautanKepsek
      }).kartu
    );
  }

  wadah.appendChild(kepala);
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
