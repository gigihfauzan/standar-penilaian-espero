/**
 * js/demo-backend.js
 * Simulator backend lokal yang aktif otomatis HANYA ketika WEB_APP_URL pada config.js kosong.
 * Mencerminkan kontrak API Tahap 1 dan Tahap 2A (Data Master Dasar).
 */

const KUNCI_DB_DEMO = 'enilai_demo_db_v2';

const PERAN_VALID_DEMO = ['admin', 'standar_penilaian', 'guru', 'kepsek'];
const HIERARKI_DEMO = {
  admin: ['admin', 'standar_penilaian', 'guru', 'kepsek'],
  standar_penilaian: ['standar_penilaian', 'guru', 'kepsek'],
  guru: ['guru'],
  kepsek: ['kepsek']
};

const KAMUS_PASSWORD_ACAK = 'ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnpqrstuvwxyz23456789';

const CONTOH_11_SLOT_DEMO = [
  { kode: 'PAIBP', nama: 'Pendidikan Agama Islam dan Budi Pekerti', singkatan: 'PAIBP', varian: [{ nama: 'PAIBP', singkatan: 'PAIBP' }] },
  { kode: 'PP', nama: 'Pendidikan Pancasila', singkatan: 'PP', varian: [{ nama: 'Pendidikan Pancasila', singkatan: 'PP' }] },
  { kode: 'IND', nama: 'Bahasa Indonesia', singkatan: 'B. Indo', varian: [{ nama: 'Bahasa Indonesia', singkatan: 'B. Indo' }] },
  { kode: 'MTK', nama: 'Matematika', singkatan: 'MTK', varian: [{ nama: 'Matematika', singkatan: 'MTK' }] },
  { kode: 'IPA', nama: 'Ilmu Pengetahuan Alam', singkatan: 'IPA', varian: [{ nama: 'Ilmu Pengetahuan Alam', singkatan: 'IPA' }] },
  { kode: 'IPS', nama: 'Ilmu Pengetahuan Sosial', singkatan: 'IPS', varian: [{ nama: 'Ilmu Pengetahuan Sosial', singkatan: 'IPS' }] },
  { kode: 'ING', nama: 'Bahasa Inggris', singkatan: 'B. Ing', varian: [{ nama: 'Bahasa Inggris', singkatan: 'B. Ing' }] },
  { kode: 'PJOK', nama: 'Pendidikan Jasmani, Olahraga, dan Kesehatan', singkatan: 'PJOK', varian: [{ nama: 'PJOK', singkatan: 'PJOK' }] },
  { kode: 'INF', nama: 'Informatika', singkatan: 'Inf', varian: [{ nama: 'Informatika', singkatan: 'Inf' }] },
  {
    kode: 'SBK',
    nama: 'Seni & Prakarya',
    singkatan: 'Seni & Prakarya',
    varian: [
      { nama: 'Seni Budaya', singkatan: 'SB' },
      { nama: 'Prakarya', singkatan: 'Prakarya' }
    ]
  },
  { kode: 'BJW', nama: 'Bahasa Jawa', singkatan: 'B. Jawa', varian: [{ nama: 'Bahasa Jawa', singkatan: 'B. Jawa' }] }
];

const PENGATURAN_AWAL_DEMO = {
  nama_aplikasi: 'E-Nilai',
  nama_sekolah: 'SMP Negeri 1 Nusantara',
  nama_dinas: 'Dinas Pendidikan Kabupaten Sleman',
  alamat_sekolah: 'Jl. Pendidikan No. 14, Kec. Depok, Sleman',
  kontak_sekolah: 'Telp. (0274) 555123 · info@smpn1nusantara.sch.id',
  nama_kepsek: 'Drs. Budi Santoso, M.Pd.',
  nip_kepsek: '19680514 199403 1 007',
  tempat_ttd: 'Sleman',
  format_tanggal_default: 'DD MMMM YYYY',
  kktp_sekolah_default: '75',
  tema_bawaan: 'light-blue',
  mode_gelap_bawaan: 'tidak',
  logo_data_uri: '',
  jenis_kegiatan: 'ASLM,ASAS,ASAT,Lainnya'
};

const AKUN_AWAL_DEMO = [
  {
    id_pengguna: 'USR_DEMO_01',
    username: 'admin',
    nama_lengkap: 'Rina Kusuma, S.Kom.',
    nip: '198504122010012015',
    peran: 'admin',
    password_awal: 'Admin1234',
    wajib_ganti_password: false,
    status: 'aktif'
  },
  {
    id_pengguna: 'USR_DEMO_02',
    username: 'standar',
    nama_lengkap: 'Ahmad Fauzan, M.Pd.',
    nip: '198209192008011011',
    peran: 'standar_penilaian',
    password_awal: 'Standar123',
    wajib_ganti_password: false,
    status: 'aktif'
  },
  {
    id_pengguna: 'USR_DEMO_03',
    username: 'guru',
    nama_lengkap: 'Siti Aminah, S.Pd.',
    nip: '199002102015022003',
    peran: 'guru',
    password_awal: 'Guru12345',
    wajib_ganti_password: false,
    status: 'aktif'
  },
  {
    id_pengguna: 'USR_DEMO_04',
    username: 'kepsek',
    nama_lengkap: 'Drs. Budi Santoso, M.Pd.',
    nip: '196805141994031007',
    peran: 'kepsek',
    password_awal: 'Kepsek123',
    wajib_ganti_password: false,
    status: 'aktif'
  },
  {
    id_pengguna: 'USR_DEMO_05',
    username: 'guru_baru',
    nama_lengkap: 'Dimas Pratama, S.Pd.',
    nip: '199507082022031006',
    peran: 'guru,kepsek',
    password_awal: 'Sementara1',
    wajib_ganti_password: true,
    status: 'aktif'
  }
];

function buatSaltAcak() {
  const bytes = new Uint8Array(16);
  crypto.getRandomValues(bytes);
  return Array.from(bytes, (b) => b.toString(16).padStart(2, '0')).join('');
}

function buatIdDemo(awalan) {
  const bytes = new Uint8Array(6);
  crypto.getRandomValues(bytes);
  const hex = Array.from(bytes, (b) => b.toString(16).padStart(2, '0')).join('').toUpperCase();
  return `${awalan}_${hex}`;
}

function buatPasswordAcakDemo() {
  const bytes = new Uint8Array(8);
  crypto.getRandomValues(bytes);
  return Array.from(bytes, (b) => KAMUS_PASSWORD_ACAK[b % KAMUS_PASSWORD_ACAK.length]).join('');
}

function buatSlugUsernameDemo(namaLengkap) {
  let dasar = String(namaLengkap || '')
    .toLowerCase()
    .replace(/^(drs\.|dr\.|ir\.|h\.|hj\.|prof\.|ust\.)\s+/i, '')
    .replace(/,\s*(s\.pd|m\.pd|s\.kom|s\.ag|s\.si|s\.sos|m\.si|m\.m|s\.or|s\.sn|gr).*$/i, '')
    .replace(/[^a-z0-9\s]/g, ' ')
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .join('.');
  if (dasar.length < 3) dasar = 'guru.' + buatIdDemo('').slice(-4).toLowerCase();
  return dasar.slice(0, 32);
}

async function hashSha256Demo(password, salt) {
  const enc = new TextEncoder();
  let data = enc.encode(`${salt}:${password}`);
  let digest = await crypto.subtle.digest('SHA-256', data);
  for (let i = 1; i < 250; i++) {
    const hex = Array.from(new Uint8Array(digest), (b) => b.toString(16).padStart(2, '0')).join('');
    digest = await crypto.subtle.digest('SHA-256', enc.encode(`${hex}:${salt}`));
  }
  const finalHex = Array.from(new Uint8Array(digest), (b) => b.toString(16).padStart(2, '0')).join('');
  return `sha256$250$${finalHex}`;
}

async function muatAtauInisialisasiDbDemo() {
  const tersimpan = localStorage.getItem(KUNCI_DB_DEMO);
  if (tersimpan) {
    try {
      return pastikanMigrasiDbDemo(JSON.parse(tersimpan));
    } catch {
      // Buat ulang bila corrupt
    }
  }

  const pengguna = [];
  for (const akun of AKUN_AWAL_DEMO) {
    const salt = buatSaltAcak();
    const password_hash = await hashSha256Demo(akun.password_awal, salt);
    pengguna.push({
      id_pengguna: akun.id_pengguna,
      username: akun.username,
      nama_lengkap: akun.nama_lengkap,
      nip: akun.nip,
      peran: akun.peran,
      password_hash,
      salt,
      wajib_ganti_password: akun.wajib_ganti_password,
      status: akun.status,
      dibuat_pada: new Date().toISOString(),
      login_terakhir: ''
    });
  }

  // Data awal master simulasi agar Tahap 2A & 2B langsung kaya contoh
  const tahun_ajaran = [
    { id_ta: 'TA_2025_2026', nama: '2025/2026', aktif: false },
    { id_ta: 'TA_2026_2027', nama: '2026/2027', aktif: true },
    { id_ta: 'TA_2027_2028', nama: '2027/2028', aktif: false }
  ];

  const kelas = [
    // TA 2025/2026
    { id_kelas: 'KLS_25_7A', id_ta: 'TA_2025_2026', tingkat: '7', rombel: 'A', nama_kelas: '7A', id_wali: '' },
    { id_kelas: 'KLS_25_7B', id_ta: 'TA_2025_2026', tingkat: '7', rombel: 'B', nama_kelas: '7B', id_wali: '' },
    { id_kelas: 'KLS_25_7E', id_ta: 'TA_2025_2026', tingkat: '7', rombel: 'E', nama_kelas: '7E', id_wali: '' },
    // TA 2026/2027 (Aktif)
    { id_kelas: 'KLS_26_7A', id_ta: 'TA_2026_2027', tingkat: '7', rombel: 'A', nama_kelas: '7A', id_wali: 'USR_DEMO_03' },
    { id_kelas: 'KLS_26_7B', id_ta: 'TA_2026_2027', tingkat: '7', rombel: 'B', nama_kelas: '7B', id_wali: '' },
    { id_kelas: 'KLS_26_7E', id_ta: 'TA_2026_2027', tingkat: '7', rombel: 'E', nama_kelas: '7E', id_wali: '' },
    { id_kelas: 'KLS_26_8A', id_ta: 'TA_2026_2027', tingkat: '8', rombel: 'A', nama_kelas: '8A', id_wali: '' },
    { id_kelas: 'KLS_26_8E', id_ta: 'TA_2026_2027', tingkat: '8', rombel: 'E', nama_kelas: '8E', id_wali: '' },
    { id_kelas: 'KLS_26_9A', id_ta: 'TA_2026_2027', tingkat: '9', rombel: 'A', nama_kelas: '9A', id_wali: '' },
    // TA 2027/2028 (Target untuk uji coba Wizard Naik Kelas)
    { id_kelas: 'KLS_27_8A', id_ta: 'TA_2027_2028', tingkat: '8', rombel: 'A', nama_kelas: '8A', id_wali: '' },
    { id_kelas: 'KLS_27_8E', id_ta: 'TA_2027_2028', tingkat: '8', rombel: 'E', nama_kelas: '8E', id_wali: '' },
    { id_kelas: 'KLS_27_9A', id_ta: 'TA_2027_2028', tingkat: '9', rombel: 'A', nama_kelas: '9A', id_wali: '' },
    { id_kelas: 'KLS_27_9B', id_ta: 'TA_2027_2028', tingkat: '9', rombel: 'B', nama_kelas: '9B', id_wali: '' },
    { id_kelas: 'KLS_27_9E', id_ta: 'TA_2027_2028', tingkat: '9', rombel: 'E', nama_kelas: '9E', id_wali: '' }
  ];

  // Isi contoh mapel pada TA 2025/2026 (tingkat 7 & 8) untuk uji "Salin dari tahun ajaran sebelumnya"
  // dan sebagian slot di TA 2026/2027 tingkat 7 & 8
  const mapel_slot = [];
  const mapel_varian = [];

  for (const tg of ['7', '8']) {
    CONTOH_11_SLOT_DEMO.forEach((c, idx) => {
      const idSlot = `SLT_25_${tg}_${c.kode}`;
      mapel_slot.push({
        id_slot: idSlot,
        id_ta: 'TA_2025_2026',
        tingkat: tg,
        kode: c.kode,
        nama: c.nama,
        singkatan: c.singkatan,
        urutan: idx + 1,
        aktif: true
      });
      c.varian.forEach((v, vIdx) => {
        mapel_varian.push({
          id_varian: `VAR_25_${tg}_${c.kode}_${vIdx}`,
          id_slot: idSlot,
          nama: v.nama,
          singkatan: v.singkatan
        });
      });
    });
  }

  // Tingkat 7, 8 & 9 di TA 2026/2027 diberi contoh slot termasuk Seni & Prakarya
  for (const tg26 of ['7', '8', '9']) {
    const contohAwal26 = [CONTOH_11_SLOT_DEMO[2], CONTOH_11_SLOT_DEMO[3], CONTOH_11_SLOT_DEMO[9]];
    contohAwal26.forEach((c, idx) => {
      const idSlot = `SLT_26_${tg26}_${c.kode}`;
      mapel_slot.push({
        id_slot: idSlot,
        id_ta: 'TA_2026_2027',
        tingkat: tg26,
        kode: c.kode,
        nama: c.nama,
        singkatan: c.singkatan,
        urutan: idx + 1,
        aktif: true
      });
      c.varian.forEach((v, vIdx) => {
        mapel_varian.push({
          id_varian: `VAR_26_${tg26}_${c.kode}_${vIdx}`,
          id_slot: idSlot,
          nama: v.nama,
          singkatan: v.singkatan
        });
      });
    });
  }

  const penugasan = [
    { id_penugasan: 'TUG_DEMO_1', id_ta: 'TA_2026_2027', id_pengguna: 'USR_DEMO_03', id_varian: 'VAR_26_7_IND_0', id_kelas: 'KLS_26_7A' },
    { id_penugasan: 'TUG_DEMO_2', id_ta: 'TA_2026_2027', id_pengguna: 'USR_DEMO_03', id_varian: 'VAR_26_7_IND_0', id_kelas: 'KLS_26_7B' }
  ];

  const seedSiswaDanRiwayat = buatSeedSiswaDemo();
  const seedKegiatan = buatSeedKegiatanDemo();

  const db = {
    pengaturan: { ...PENGATURAN_AWAL_DEMO },
    pengguna,
    tahun_ajaran,
    kelas,
    mapel_slot,
    mapel_varian,
    penugasan,
    siswa: seedSiswaDanRiwayat.siswa,
    riwayat_kelas: seedSiswaDanRiwayat.riwayat_kelas,
    kegiatan: seedKegiatan.kegiatan,
    kktp_mapel: seedKegiatan.kktp_mapel,
    status_siswa_kegiatan: seedKegiatan.status_siswa_kegiatan,
    nilai: [],
    sesi: {},
    gagal_login: {},
    log: []
  };
  localStorage.setItem(KUNCI_DB_DEMO, JSON.stringify(db));
  return db;
}

function buatSeedKegiatanDemo() {
  const hariIni = new Date().toISOString().slice(0, 10);
  const tahunIni = hariIni.slice(0, 4);
  return {
    kegiatan: [
      {
        id_kegiatan: 'KEG_DEMO_ASLM_1',
        id_ta: 'TA_2026_2027',
        jenis: 'ASLM',
        nama: 'ASLM Semester 1 2026/2027',
        semester: '1',
        status: 'dibuka',
        tingkat_peserta: ['7', '8', '9'],
        tanggal_buka: `${tahunIni}-01-01`,
        tanggal_tutup: `${Number(tahunIni) + 1}-12-31`,
        tanggal_dokumen: hariIni,
        mode_kktp: 'sekolah',
        kktp_sekolah: 75,
        tampil_kktp: true,
        dipublikasikan: false,
        publikasi_buka: '',
        publikasi_tutup: '',
        tampil_peringkat_siswa: true,
        tampil_pembanding_siswa: true,
        dikunci_pada: '',
        alasan_buka: ''
      },
      {
        id_kegiatan: 'KEG_DEMO_ASAS_1',
        id_ta: 'TA_2026_2027',
        jenis: 'ASAS',
        nama: 'ASAS Semester 1 2026/2027',
        semester: '1',
        status: 'draft',
        tingkat_peserta: ['7', '8', '9'],
        tanggal_buka: `${tahunIni}-12-01`,
        tanggal_tutup: `${tahunIni}-12-15`,
        tanggal_dokumen: `${tahunIni}-12-20`,
        mode_kktp: 'per_mapel',
        kktp_sekolah: 75,
        tampil_kktp: true,
        dipublikasikan: false,
        publikasi_buka: '',
        publikasi_tutup: '',
        tampil_peringkat_siswa: false,
        tampil_pembanding_siswa: true,
        dikunci_pada: '',
        alasan_buka: ''
      }
    ],
    kktp_mapel: [
      { id_kegiatan: 'KEG_DEMO_ASAS_1', id_slot: 'SLT_26_7_IND', kktp: 78 },
      { id_kegiatan: 'KEG_DEMO_ASAS_1', id_slot: 'SLT_26_7_MTK', kktp: 72 },
      { id_kegiatan: 'KEG_DEMO_ASAS_1', id_slot: 'SLT_26_7_SBK', kktp: 76 }
    ],
    status_siswa_kegiatan: [
      { id_kegiatan: 'KEG_DEMO_ASLM_1', id_siswa: 'SIS_DEMO_7_2', status: 'susulan' }
    ]
  };
}

function buatSeedSiswaDemo() {
  const daftarNama = [
    ['Alya Putri Ramadhani', 'P'], ['Bagas Adi Saputra', 'L'], ['Citra Lestari', 'P'], ['Dafa Maulana', 'L'],
    ['Eka Fitriani', 'P'], ['Fajar Nugroho', 'L'], ['Gita Permata Sari', 'P'], ['Hendra Wijaya', 'L'],
    ['Indah Kusuma', 'P'], ['Joko Santoso', 'L'], ['Kartika Sari', 'P'], ['Lukman Hakim', 'L'],
    ['Maya Anggraini', 'P'], ['Nanda Pratama', 'L'], ['Olivia Putri', 'P'], ['Pandu Wibowo', 'L'],
    ['Qori Amalia', 'P'], ['Rizky Aditya', 'L'], ['Salsa Nabila', 'P'], ['Taufik Hidayat', 'L'],
    ['Ulya Rahmawati', 'P'], ['Vino Bastian', 'L'], ['Wulan Dari', 'P'], ['Yoga Pranata', 'L']
  ];

  const siswa = [];
  const riwayat_kelas = [];

  // 9 siswa kelas 7 (7A, 7B Seni Budaya; 7E Prakarya)
  for (let i = 0; i < 9; i++) {
    const idS = `SIS_DEMO_7_${i + 1}`;
    const klsId = i < 3 ? 'KLS_26_7A' : (i < 6 ? 'KLS_26_7B' : 'KLS_26_7E');
    const varian = i < 6 ? 'Seni Budaya' : 'Prakarya';
    siswa.push({
      id_siswa: idS,
      nisn: `013700100${i + 1}`,
      nis: `2670${i + 1}`,
      nama: daftarNama[i][0],
      jenis_kelamin: daftarNama[i][1],
      tanggal_lahir: `2013-0${(i % 9) + 1}-1${i % 9}`,
      id_varian_pilihan: varian,
      status: 'aktif',
      tanggal_masuk: '2026-07-13',
      tanggal_keluar: '',
      pin_hash: '',
      catatan: ''
    });
    riwayat_kelas.push({
      id_siswa: idS,
      id_ta: 'TA_2026_2027',
      id_kelas: klsId,
      tanggal_mulai: '2026-07-13',
      tanggal_selesai: '',
      id_batch: '',
      catatan: 'Penerimaan peserta didik baru'
    });
  }

  // 8 siswa kelas 8 di TA 2026/2027 (7 punya riwayat kelas 7 di TA 2025/2026, 1 siswa pindahan tanpa riwayat kelas 7)
  const peta8 = [
    { k7: 'KLS_25_7A', k8: 'KLS_26_8A', varian: 'Seni Budaya', pindahan: false },
    { k7: 'KLS_25_7A', k8: 'KLS_26_8A', varian: 'Seni Budaya', pindahan: false },
    { k7: 'KLS_25_7B', k8: 'KLS_26_8A', varian: 'Seni Budaya', pindahan: false },
    { k7: 'KLS_25_7B', k8: 'KLS_26_8A', varian: 'Seni Budaya', pindahan: false },
    { k7: 'KLS_25_7E', k8: 'KLS_26_8E', varian: 'Prakarya', pindahan: false },
    { k7: 'KLS_25_7E', k8: 'KLS_26_8E', varian: 'Prakarya', pindahan: false },
    { k7: 'KLS_25_7A', k8: 'KLS_26_8A', varian: 'Seni Budaya', pindahan: false },
    { k7: '', k8: 'KLS_26_8A', varian: 'Seni Budaya', pindahan: true }
  ];
  for (let j = 0; j < peta8.length; j++) {
    const idS = `SIS_DEMO_8_${j + 1}`;
    const info = peta8[j];
    const dNama = daftarNama[9 + j];
    siswa.push({
      id_siswa: idS,
      nisn: `012800200${j + 1}`,
      nis: `2580${j + 1}`,
      nama: dNama[0],
      jenis_kelamin: dNama[1],
      tanggal_lahir: `2012-0${(j % 8) + 1}-1${j + 1}`,
      id_varian_pilihan: info.varian,
      status: 'aktif',
      tanggal_masuk: info.pindahan ? '2026-07-20' : '2025-07-14',
      tanggal_keluar: '',
      pin_hash: '',
      catatan: info.pindahan ? 'Pindahan dari SMP Negeri 3 Harapan (masuk kelas 8)' : ''
    });
    if (!info.pindahan) {
      riwayat_kelas.push({
        id_siswa: idS,
        id_ta: 'TA_2025_2026',
        id_kelas: info.k7,
        tanggal_mulai: '2025-07-14',
        tanggal_selesai: '2026-06-20',
        id_batch: '',
        catatan: ''
      });
    }
    riwayat_kelas.push({
      id_siswa: idS,
      id_ta: 'TA_2026_2027',
      id_kelas: info.k8,
      tanggal_mulai: info.pindahan ? '2026-07-20' : '2026-07-13',
      tanggal_selesai: '',
      id_batch: '',
      catatan: info.pindahan ? 'Mutasi masuk kelas 8' : 'Naik kelas ke 8'
    });
  }

  // 5 siswa kelas 9 (4 aktif, 1 mutasi keluar) + 1 alumni lulus
  for (let m = 0; m < 5; m++) {
    const idS = `SIS_DEMO_9_${m + 1}`;
    const dNama = daftarNama[17 + m];
    const keluar = m === 4;
    siswa.push({
      id_siswa: idS,
      nisn: `011900300${m + 1}`,
      nis: `2490${m + 1}`,
      nama: dNama[0],
      jenis_kelamin: dNama[1],
      tanggal_lahir: `2011-0${m + 2}-15`,
      id_varian_pilihan: m < 3 ? 'Seni Budaya' : 'Prakarya',
      status: keluar ? 'keluar' : 'aktif',
      tanggal_masuk: '2024-07-15',
      tanggal_keluar: keluar ? '2026-09-05' : '',
      pin_hash: '',
      catatan: keluar ? 'Keluar: Pindah domisili ke luar kota' : ''
    });
    riwayat_kelas.push({
      id_siswa: idS,
      id_ta: 'TA_2026_2027',
      id_kelas: 'KLS_26_9A',
      tanggal_mulai: '2026-07-13',
      tanggal_selesai: keluar ? '2026-09-05' : '',
      id_batch: '',
      catatan: keluar ? 'Keluar: Pindah domisili' : ''
    });
  }

  siswa.push({
    id_siswa: 'SIS_DEMO_LULUS_1',
    nisn: '0100009001',
    nis: '23999',
    nama: 'Zaki Firmansyah',
    jenis_kelamin: 'L',
    tanggal_lahir: '2010-11-02',
    id_varian_pilihan: 'Seni Budaya',
    status: 'lulus',
    tanggal_masuk: '2023-07-17',
    tanggal_keluar: '2026-06-15',
    pin_hash: '',
    catatan: 'Lulus TP 2025/2026'
  });

  return { siswa, riwayat_kelas };
}

function pastikanMigrasiDbDemo(db) {
  let berubah = false;
  if (!Array.isArray(db.siswa)) {
    const seed = buatSeedSiswaDemo();
    db.siswa = seed.siswa;
    db.riwayat_kelas = seed.riwayat_kelas;
    if (!db.tahun_ajaran.some((t) => t.id_ta === 'TA_2027_2028')) {
      db.tahun_ajaran.push({ id_ta: 'TA_2027_2028', nama: '2027/2028', aktif: false });
    }
    const kelasTambahan = [
      { id_kelas: 'KLS_25_7A', id_ta: 'TA_2025_2026', tingkat: '7', rombel: 'A', nama_kelas: '7A', id_wali: '' },
      { id_kelas: 'KLS_25_7B', id_ta: 'TA_2025_2026', tingkat: '7', rombel: 'B', nama_kelas: '7B', id_wali: '' },
      { id_kelas: 'KLS_25_7E', id_ta: 'TA_2025_2026', tingkat: '7', rombel: 'E', nama_kelas: '7E', id_wali: '' },
      { id_kelas: 'KLS_26_7E', id_ta: 'TA_2026_2027', tingkat: '7', rombel: 'E', nama_kelas: '7E', id_wali: '' },
      { id_kelas: 'KLS_26_8E', id_ta: 'TA_2026_2027', tingkat: '8', rombel: 'E', nama_kelas: '8E', id_wali: '' },
      { id_kelas: 'KLS_27_8A', id_ta: 'TA_2027_2028', tingkat: '8', rombel: 'A', nama_kelas: '8A', id_wali: '' },
      { id_kelas: 'KLS_27_8E', id_ta: 'TA_2027_2028', tingkat: '8', rombel: 'E', nama_kelas: '8E', id_wali: '' },
      { id_kelas: 'KLS_27_9A', id_ta: 'TA_2027_2028', tingkat: '9', rombel: 'A', nama_kelas: '9A', id_wali: '' },
      { id_kelas: 'KLS_27_9B', id_ta: 'TA_2027_2028', tingkat: '9', rombel: 'B', nama_kelas: '9B', id_wali: '' },
      { id_kelas: 'KLS_27_9E', id_ta: 'TA_2027_2028', tingkat: '9', rombel: 'E', nama_kelas: '9E', id_wali: '' }
    ];
    for (const kt of kelasTambahan) {
      if (!db.kelas.some((k) => k.id_ta === kt.id_ta && k.nama_kelas === kt.nama_kelas)) {
        db.kelas.push(kt);
      }
    }
    berubah = true;
  }
  if (!Array.isArray(db.riwayat_kelas)) {
    db.riwayat_kelas = [];
    berubah = true;
  }
  if (!Array.isArray(db.kegiatan) || db.kegiatan.length === 0) {
    const seedKeg = buatSeedKegiatanDemo();
    db.kegiatan = seedKeg.kegiatan;
    if (!Array.isArray(db.kktp_mapel)) db.kktp_mapel = seedKeg.kktp_mapel;
    if (!Array.isArray(db.status_siswa_kegiatan)) db.status_siswa_kegiatan = seedKeg.status_siswa_kegiatan;
    berubah = true;
  }
  if (!Array.isArray(db.kktp_mapel)) {
    db.kktp_mapel = [];
    berubah = true;
  }
  if (!Array.isArray(db.status_siswa_kegiatan)) {
    db.status_siswa_kegiatan = [];
    berubah = true;
  }
  if (!Array.isArray(db.nilai)) {
    db.nilai = [];
    berubah = true;
  }
  if (berubah) simpanDbDemo(db);
  return db;
}

function simpanDbDemo(db) {
  localStorage.setItem(KUNCI_DB_DEMO, JSON.stringify(db));
}

function parsePeranDemo(peranString) {
  return String(peranString || '')
    .split(',')
    .map((p) => p.trim().toLowerCase())
    .filter((p, idx, arr) => PERAN_VALID_DEMO.includes(p) && arr.indexOf(p) === idx);
}

function perluasPeranDemo(peranString) {
  const asli = parsePeranDemo(peranString);
  const efektif = [];
  for (const p of asli) {
    for (const turunan of HIERARKI_DEMO[p] || [p]) {
      if (!efektif.includes(turunan)) efektif.push(turunan);
    }
  }
  return { asli, efektif };
}

function kelasPerwalianDemo(db, idPengguna) {
  const taAktif = (db.tahun_ajaran || []).find((t) => t.aktif) || (db.tahun_ajaran || [])[0];
  if (!taAktif) return [];
  return (db.kelas || [])
    .filter((k) => k.id_ta === taAktif.id_ta && k.id_wali === idPengguna)
    .map((k) => k.nama_kelas)
    .sort();
}

function profilPenggunaDemo(db, sesi) {
  return {
    id_pengguna: sesi.id_pengguna,
    username: sesi.username,
    nama_lengkap: sesi.nama_lengkap,
    nip: sesi.nip,
    peran_asli: sesi.peran_asli,
    peran_efektif: sesi.peran_efektif,
    wajib_ganti_password: sesi.wajib_ganti_password,
    kelas_perwalian: kelasPerwalianDemo(db, sesi.id_pengguna)
  };
}

function hitungRingkasanPenugasanDemo(db, idTa) {
  const kelasTa = (db.kelas || []).filter((k) => k.id_ta === idTa);
  const slotTa = (db.mapel_slot || []).filter((s) => s.id_ta === idTa && s.aktif);
  const semuaVarian = db.mapel_varian || [];
  const penugasanTa = (db.penugasan || []).filter((p) => p.id_ta === idTa);

  const petaSlot = Object.fromEntries(slotTa.map((s) => [s.id_slot, s]));
  const petaKelas = Object.fromEntries(kelasTa.map((k) => [k.id_kelas, k]));
  const petaPengguna = Object.fromEntries((db.pengguna || []).map((u) => [u.id_pengguna, u]));

  const kelasPerTingkat = { '7': [], '8': [], '9': [] };
  for (const k of kelasTa) {
    if (kelasPerTingkat[k.tingkat]) kelasPerTingkat[k.tingkat].push(k);
  }

  const terisiSet = new Set();
  const bebanMap = {};
  const petaVarian = {};
  const varianAktif = [];

  for (const vr of semuaVarian) {
    const sl = petaSlot[vr.id_slot];
    if (sl) {
      const info = {
        id_varian: vr.id_varian,
        id_slot: vr.id_slot,
        nama: vr.nama,
        singkatan: vr.singkatan || vr.nama,
        tingkat: sl.tingkat,
        nama_slot: sl.nama,
        urutan_slot: Number(sl.urutan) || 0
      };
      petaVarian[vr.id_varian] = info;
      varianAktif.push(info);
    }
  }

  varianAktif.sort((a, b) => (a.tingkat !== b.tingkat ? Number(a.tingkat) - Number(b.tingkat) : a.urutan_slot - b.urutan_slot));

  for (const tug of penugasanTa) {
    terisiSet.add(`${tug.id_varian}|${tug.id_kelas}`);
    if (!bebanMap[tug.id_pengguna]) {
      const u = petaPengguna[tug.id_pengguna] || {};
      bebanMap[tug.id_pengguna] = {
        id_pengguna: tug.id_pengguna,
        nama_lengkap: u.nama_lengkap || tug.id_pengguna,
        username: u.username || '',
        varianSet: new Set(),
        kelasSet: new Set(),
        jumlah_penugasan: 0,
        rincianMap: {}
      };
    }
    const b = bebanMap[tug.id_pengguna];
    b.varianSet.add(tug.id_varian);
    b.kelasSet.add(tug.id_kelas);
    b.jumlah_penugasan += 1;
    if (!b.rincianMap[tug.id_varian]) b.rincianMap[tug.id_varian] = [];
    if (petaKelas[tug.id_kelas]) b.rincianMap[tug.id_varian].push(petaKelas[tug.id_kelas].nama_kelas);
  }

  const belum_lengkap = [];
  let total_kombinasi_wajib = 0;
  let total_terisi = 0;

  for (const v of varianAktif) {
    for (const k of kelasPerTingkat[v.tingkat] || []) {
      total_kombinasi_wajib += 1;
      if (terisiSet.has(`${v.id_varian}|${k.id_kelas}`)) {
        total_terisi += 1;
      } else {
        belum_lengkap.push({
          id_varian: v.id_varian,
          nama_varian: v.nama,
          nama_slot: v.nama_slot,
          tingkat: v.tingkat,
          id_kelas: k.id_kelas,
          nama_kelas: k.nama_kelas
        });
      }
    }
  }

  const beban_guru = Object.values(bebanMap)
    .map((b) => ({
      id_pengguna: b.id_pengguna,
      nama_lengkap: b.nama_lengkap,
      username: b.username,
      jumlah_varian: b.varianSet.size,
      jumlah_kelas: b.kelasSet.size,
      jumlah_penugasan: b.jumlah_penugasan,
      rincian: Object.entries(b.rincianMap).map(([idV, klsList]) => {
        const iv = petaVarian[idV] || { nama: idV, nama_slot: '', tingkat: '' };
        return {
          id_varian: idV,
          nama_varian: iv.nama,
          nama_slot: iv.nama_slot,
          tingkat: iv.tingkat,
          daftar_kelas: [...klsList].sort()
        };
      })
    }))
    .sort((a, b) => a.nama_lengkap.localeCompare(b.nama_lengkap));

  return {
    total_kombinasi_wajib,
    total_terisi,
    total_belum_lengkap: belum_lengkap.length,
    belum_lengkap,
    beban_guru
  };
}

export function daftarAkunDemoUntukBantuan() {
  return AKUN_AWAL_DEMO.map((a) => ({
    username: a.username,
    password: a.password_awal,
    nama_lengkap: a.nama_lengkap,
    peran: a.peran,
    wajib_ganti: a.wajib_ganti_password
  }));
}

export async function prosesDemoBackend(aksi, token, data = {}) {
  await new Promise((r) => setTimeout(r, 150));
  const db = await muatAtauInisialisasiDbDemo();

  const balasanError = (kode, pesan) => ({ ok: false, data: null, error: { kode, pesan } });
  const balasanSukses = (hasil) => ({ ok: true, data: hasil, error: null });

  if (aksi === 'ambilPengaturanPublik') {
    const p = db.pengaturan;
    return balasanSukses({
      nama_aplikasi: p.nama_aplikasi,
      nama_sekolah: p.nama_sekolah,
      nama_dinas: p.nama_dinas,
      tema_bawaan: p.tema_bawaan,
      mode_gelap_bawaan: p.mode_gelap_bawaan,
      logo_data_uri: p.logo_data_uri
    });
  }

  if (aksi === 'login') {
    const username = String(data.username || '').trim().toLowerCase();
    const password = String(data.password || '');
    if (!username || !password) {
      return balasanError('INPUT_TIDAK_LENGKAP', 'Username dan kata sandi wajib diisi.');
    }

    const catatanGagal = db.gagal_login[username];
    if (catatanGagal && catatanGagal.blokir_sampai > Date.now()) {
      const sisaDetik = Math.ceil((catatanGagal.blokir_sampai - Date.now()) / 1000);
      const menit = Math.floor(sisaDetik / 60);
      const detik = sisaDetik % 60;
      const teks = menit > 0 ? `${menit} menit ${detik} detik` : `${detik} detik`;
      return balasanError('LOGIN_DIBLOKIR', `Terlalu banyak percobaan masuk yang gagal. Silakan coba lagi dalam ${teks}.`);
    }

    const pengguna = db.pengguna.find((u) => u.username === username);
    let cocok = false;
    if (pengguna) {
      cocok = (await hashSha256Demo(password, pengguna.salt)) === pengguna.password_hash;
    }

    if (!pengguna || !cocok) {
      const jumlah = ((catatanGagal && catatanGagal.jumlah) || 0) + 1;
      const blokir_sampai = jumlah >= 5 ? Date.now() + 300 * 1000 : 0;
      db.gagal_login[username] = { jumlah, blokir_sampai };
      simpanDbDemo(db);
      if (blokir_sampai) {
        return balasanError('LOGIN_DIBLOKIR', 'Terlalu banyak percobaan masuk yang gagal. Akun diblokir sementara selama 5 menit.');
      }
      return balasanError('KREDENSIAL_SALAH', 'Username atau kata sandi tidak sesuai.');
    }

    if (pengguna.status !== 'aktif') {
      return balasanError('AKUN_NONAKTIF', 'Akun Anda sedang dinonaktifkan.');
    }

    delete db.gagal_login[username];
    pengguna.login_terakhir = new Date().toISOString();
    const { asli, efektif } = perluasPeranDemo(pengguna.peran);
    const tokenBaru = buatSaltAcak() + buatSaltAcak();
    const sesiBaru = {
      id_pengguna: pengguna.id_pengguna,
      username: pengguna.username,
      nama_lengkap: pengguna.nama_lengkap,
      nip: pengguna.nip,
      peran_asli: asli,
      peran_efektif: efektif,
      wajib_ganti_password: Boolean(pengguna.wajib_ganti_password),
      kedaluwarsa_pada: Date.now() + 21600 * 1000
    };
    db.sesi[tokenBaru] = sesiBaru;
    simpanDbDemo(db);

    return balasanSukses({
      token: tokenBaru,
      masa_berlaku_detik: 21600,
      pengguna: profilPenggunaDemo(db, sesiBaru)
    });
  }

  const sesi = token && db.sesi[token] ? db.sesi[token] : null;
  if (!sesi || sesi.kedaluwarsa_pada < Date.now()) {
    if (sesi) {
      delete db.sesi[token];
      simpanDbDemo(db);
    }
    return balasanError('SESI_TIDAK_VALID', 'Sesi Anda telah berakhir atau tidak valid. Silakan masuk kembali.');
  }
  sesi.kedaluwarsa_pada = Date.now() + 21600 * 1000;
  simpanDbDemo(db);

  if (aksi === 'cekSesi') {
    return balasanSukses({ pengguna: profilPenggunaDemo(db, sesi), masa_berlaku_detik: 21600 });
  }

  if (aksi === 'logout') {
    delete db.sesi[token];
    simpanDbDemo(db);
    return balasanSukses({ pesan: 'Anda telah keluar dari sistem.' });
  }

  if (aksi === 'gantiPassword') {
    const lama = String(data.password_lama || '');
    const baru = String(data.password_baru || '');
    const konfirmasi = String(data.konfirmasi_password || '');
    if (!lama || !baru || !konfirmasi) return balasanError('INPUT_TIDAK_LENGKAP', 'Semua kolom kata sandi wajib diisi.');
    if (baru.length < 8) return balasanError('PASSWORD_TERLALU_PENDEK', 'Kata sandi baru minimal 8 karakter.');
    if (baru !== konfirmasi) return balasanError('KONFIRMASI_TIDAK_COCOK', 'Konfirmasi kata sandi baru tidak cocok.');
    if (baru === lama) return balasanError('PASSWORD_SAMA', 'Kata sandi baru harus berbeda dari kata sandi saat ini.');

    const pengguna = db.pengguna.find((u) => u.id_pengguna === sesi.id_pengguna);
    if (!pengguna) return balasanError('PENGGUNA_TIDAK_DITEMUKAN', 'Data akun tidak ditemukan.');
    if ((await hashSha256Demo(lama, pengguna.salt)) !== pengguna.password_hash) {
      return balasanError('PASSWORD_LAMA_SALAH', 'Kata sandi saat ini tidak sesuai.');
    }

    const saltBaru = buatSaltAcak();
    pengguna.salt = saltBaru;
    pengguna.password_hash = await hashSha256Demo(baru, saltBaru);
    pengguna.wajib_ganti_password = false;
    sesi.wajib_ganti_password = false;
    simpanDbDemo(db);
    return balasanSukses({ pengguna: profilPenggunaDemo(db, sesi), pesan: 'Kata sandi berhasil diperbarui.' });
  }

  if (sesi.wajib_ganti_password) {
    return balasanError('WAJIB_GANTI_PASSWORD', 'Anda harus mengganti kata sandi awal sebelum mengakses fitur lain.');
  }

  const punyaAkses = (daftar) => daftar.some((p) => sesi.peran_efektif.includes(p));

  if (aksi === 'ambilPengaturan') return balasanSukses({ ...db.pengaturan });

  if (aksi === 'simpanPengaturan') {
    if (!punyaAkses(['admin'])) return balasanError('AKSES_DITOLAK', 'Anda tidak memiliki hak akses untuk tindakan ini.');
    const kktp = Number(data.kktp_sekolah_default);
    if (!String(data.nama_aplikasi || '').trim() || !String(data.nama_sekolah || '').trim()) {
      return balasanError('VALIDASI_GAGAL', 'Nama aplikasi dan nama sekolah wajib diisi.');
    }
    if (isNaN(kktp) || Math.round(kktp) !== kktp || kktp < 0 || kktp > 100) {
      return balasanError('VALIDASI_GAGAL', 'KKTP sekolah bawaan harus bilangan bulat 0–100.');
    }
    db.pengaturan = {
      ...db.pengaturan,
      nama_aplikasi: String(data.nama_aplikasi).trim(),
      nama_sekolah: String(data.nama_sekolah).trim(),
      nama_dinas: String(data.nama_dinas || '').trim(),
      alamat_sekolah: String(data.alamat_sekolah || '').trim(),
      kontak_sekolah: String(data.kontak_sekolah || '').trim(),
      nama_kepsek: String(data.nama_kepsek || '').trim(),
      nip_kepsek: String(data.nip_kepsek || '').trim(),
      tempat_ttd: String(data.tempat_ttd || '').trim(),
      format_tanggal_default: String(data.format_tanggal_default || 'DD MMMM YYYY').trim(),
      kktp_sekolah_default: String(kktp),
      tema_bawaan: String(data.tema_bawaan || 'light-blue').trim(),
      mode_gelap_bawaan: data.mode_gelap_bawaan === 'ya' ? 'ya' : 'tidak',
      logo_data_uri: String(data.logo_data_uri || '').trim(),
      jenis_kegiatan: String(data.jenis_kegiatan || 'ASLM,ASAS,ASAT,Lainnya').trim()
    };
    simpanDbDemo(db);
    return balasanSukses({ ...db.pengaturan });
  }

  // --- TAHAP 2A: DASBOR ADMIN ---
  if (aksi === 'ambilRingkasanDasborAdmin') {
    if (!punyaAkses(['admin'])) return balasanError('AKSES_DITOLAK', 'Akses hanya untuk Admin.');
    const taAktif = db.tahun_ajaran.find((t) => t.aktif) || db.tahun_ajaran[0] || null;
    const idTa = taAktif ? taAktif.id_ta : '';
    const pen = idTa ? hitungRingkasanPenugasanDemo(db, idTa) : { total_belum_lengkap: 0, total_kombinasi_wajib: 0 };
    return balasanSukses({
      tahun_ajaran_aktif: taAktif ? { id_ta: taAktif.id_ta, nama: taAktif.nama } : null,
      jumlah_pengguna_aktif: db.pengguna.filter((u) => u.status === 'aktif').length,
      jumlah_kelas: idTa ? db.kelas.filter((k) => k.id_ta === idTa).length : 0,
      jumlah_slot_mapel: idTa ? db.mapel_slot.filter((s) => s.id_ta === idTa && s.aktif).length : 0,
      penugasan_belum_lengkap: pen.total_belum_lengkap,
      total_kombinasi_penugasan: pen.total_kombinasi_wajib
    });
  }

  // --- TAHUN AJARAN ---
  if (aksi === 'ambilTahunAjaran') {
    if (!punyaAkses(['admin', 'standar_penilaian'])) return balasanError('AKSES_DITOLAK', 'Akses ditolak.');
    const daftar = [...db.tahun_ajaran].sort((a, b) => (a.aktif !== b.aktif ? (a.aktif ? -1 : 1) : b.nama.localeCompare(a.nama)));
    return balasanSukses({ daftar });
  }

  if (aksi === 'simpanTahunAjaran') {
    if (!punyaAkses(['admin'])) return balasanError('AKSES_DITOLAK', 'Hanya Admin yang dapat mengubah tahun ajaran.');
    const idTa = String(data.id_ta || '').trim();
    const nama = String(data.nama || '').trim();
    const m = /^(\d{4})\/(\d{4})$/.exec(nama);
    if (!m || parseInt(m[2], 10) !== parseInt(m[1], 10) + 1) {
      return balasanError('FORMAT_TA_SALAH', 'Format tahun ajaran harus "YYYY/YYYY" berurutan, misalnya "2026/2027".');
    }
    if (db.tahun_ajaran.some((t) => t.nama === nama && t.id_ta !== idTa)) {
      return balasanError('TA_DUPLIKAT', `Tahun ajaran "${nama}" sudah ada.`);
    }
    if (!idTa) {
      db.tahun_ajaran.push({
        id_ta: buatIdDemo('TA'),
        nama,
        aktif: !db.tahun_ajaran.some((t) => t.aktif)
      });
    } else {
      const target = db.tahun_ajaran.find((t) => t.id_ta === idTa);
      if (!target) return balasanError('TA_TIDAK_ADA', 'Tahun ajaran tidak ditemukan.');
      target.nama = nama;
    }
    simpanDbDemo(db);
    return balasanSukses({ daftar: [...db.tahun_ajaran].sort((a, b) => (a.aktif !== b.aktif ? (a.aktif ? -1 : 1) : b.nama.localeCompare(a.nama))) });
  }

  if (aksi === 'aktifkanTahunAjaran') {
    if (!punyaAkses(['admin'])) return balasanError('AKSES_DITOLAK', 'Hanya Admin yang dapat mengaktifkan tahun ajaran.');
    const idTa = String(data.id_ta || '').trim();
    if (!db.tahun_ajaran.some((t) => t.id_ta === idTa)) return balasanError('TA_TIDAK_ADA', 'Tahun ajaran tidak ditemukan.');
    db.tahun_ajaran.forEach((t) => { t.aktif = t.id_ta === idTa; });
    simpanDbDemo(db);
    return balasanSukses({ daftar: [...db.tahun_ajaran].sort((a, b) => (a.aktif !== b.aktif ? (a.aktif ? -1 : 1) : b.nama.localeCompare(a.nama))) });
  }

  // --- PENGGUNA ---
  if (aksi === 'ambilDaftarPengguna') {
    if (!punyaAkses(['admin'])) return balasanError('AKSES_DITOLAK', 'Hanya Admin yang dapat mengelola akun.');
    const daftar = db.pengguna.map((u) => {
      const { asli, efektif } = perluasPeranDemo(u.peran);
      return {
        id_pengguna: u.id_pengguna,
        username: u.username,
        nama_lengkap: u.nama_lengkap,
        nip: u.nip || '',
        peran_asli: asli,
        peran_efektif: efektif,
        wajib_ganti_password: Boolean(u.wajib_ganti_password),
        status: u.status,
        dibuat_pada: u.dibuat_pada,
        login_terakhir: u.login_terakhir || ''
      };
    }).sort((a, b) => a.nama_lengkap.localeCompare(b.nama_lengkap));
    return balasanSukses({ daftar });
  }

  if (aksi === 'ambilDaftarGuruRingkas') {
    if (!punyaAkses(['admin', 'standar_penilaian'])) return balasanError('AKSES_DITOLAK', 'Akses ditolak.');
    const daftar = db.pengguna
      .filter((u) => u.status === 'aktif')
      .map((u) => {
        const { asli, efektif } = perluasPeranDemo(u.peran);
        return {
          id_pengguna: u.id_pengguna,
          username: u.username,
          nama_lengkap: u.nama_lengkap,
          nip: u.nip || '',
          peran_asli: asli,
          peran_efektif: efektif
        };
      })
      .sort((a, b) => a.nama_lengkap.localeCompare(b.nama_lengkap));
    return balasanSukses({ daftar });
  }

  if (aksi === 'tambahPengguna') {
    if (!punyaAkses(['admin'])) return balasanError('AKSES_DITOLAK', 'Akses ditolak.');
    const nama = String(data.nama_lengkap || '').trim();
    const nip = String(data.nip || '').trim();
    const unameInput = String(data.username || '').trim().toLowerCase();
    const peranArr = parsePeranDemo(Array.isArray(data.peran) ? data.peran.join(',') : data.peran);
    if (!nama || peranArr.length === 0) return balasanError('VALIDASI_GAGAL', 'Nama lengkap dan minimal satu peran wajib diisi.');

    const petaUname = new Set(db.pengguna.map((u) => u.username));
    let uname = unameInput;
    if (uname) {
      if (!/^[a-z0-9._-]{3,40}$/.test(uname)) return balasanError('USERNAME_TIDAK_VALID', 'Username harus 3–40 karakter huruf kecil, angka, titik, garis bawah, atau tanda hubung.');
      if (petaUname.has(uname)) return balasanError('USERNAME_TIDAK_VALID', `Username "${uname}" sudah digunakan.`);
    } else {
      const slug = buatSlugUsernameDemo(nama);
      uname = slug;
      let idx = 2;
      while (petaUname.has(uname)) {
        uname = `${slug.slice(0, 34)}${idx++}`;
      }
    }

    const passwordAwal = buatPasswordAcakDemo();
    const salt = buatSaltAcak();
    const hash = await hashSha256Demo(passwordAwal, salt);
    const baru = {
      id_pengguna: buatIdDemo('USR'),
      username: uname,
      nama_lengkap: nama,
      nip,
      peran: peranArr.join(','),
      password_hash: hash,
      salt,
      wajib_ganti_password: true,
      status: 'aktif',
      dibuat_pada: new Date().toISOString(),
      login_terakhir: ''
    };
    db.pengguna.push(baru);
    simpanDbDemo(db);
    return balasanSukses({
      akun_awal: {
        username: uname,
        nama_lengkap: nama,
        nip,
        peran: peranArr.join(', '),
        password_awal: passwordAwal
      }
    });
  }

  if (aksi === 'ubahPengguna') {
    if (!punyaAkses(['admin'])) return balasanError('AKSES_DITOLAK', 'Akses ditolak.');
    const target = db.pengguna.find((u) => u.id_pengguna === data.id_pengguna);
    if (!target) return balasanError('PENGGUNA_TIDAK_DITEMUKAN', 'Pengguna tidak ditemukan.');
    const nama = String(data.nama_lengkap || '').trim();
    const peranArr = parsePeranDemo(Array.isArray(data.peran) ? data.peran.join(',') : data.peran);
    if (!nama || peranArr.length === 0) return balasanError('VALIDASI_GAGAL', 'Nama dan minimal satu peran wajib diisi.');
    const adminLain = db.pengguna.some((u) => u.id_pengguna !== target.id_pengguna && u.status === 'aktif' && parsePeranDemo(u.peran).includes('admin'));
    if (!peranArr.includes('admin') && !adminLain) return balasanError('ADMIN_TERAKHIR', 'Tidak dapat mencabut peran Admin dari satu-satunya Admin aktif.');
    target.nama_lengkap = nama;
    target.nip = String(data.nip || '').trim();
    target.peran = peranArr.join(',');
    simpanDbDemo(db);
    return balasanSukses({ ok: true });
  }

  if (aksi === 'ubahStatusPengguna') {
    if (!punyaAkses(['admin'])) return balasanError('AKSES_DITOLAK', 'Akses ditolak.');
    if (data.id_pengguna === sesi.id_pengguna && data.status === 'nonaktif') {
      return balasanError('AKSI_DITOLAK', 'Anda tidak dapat menonaktifkan akun sendiri.');
    }
    const target = db.pengguna.find((u) => u.id_pengguna === data.id_pengguna);
    if (!target) return balasanError('PENGGUNA_TIDAK_DITEMUKAN', 'Pengguna tidak ditemukan.');
    target.status = data.status === 'nonaktif' ? 'nonaktif' : 'aktif';
    simpanDbDemo(db);
    return balasanSukses({ ok: true });
  }

  if (aksi === 'resetPasswordPengguna') {
    if (!punyaAkses(['admin'])) return balasanError('AKSES_DITOLAK', 'Akses ditolak.');
    const target = db.pengguna.find((u) => u.id_pengguna === data.id_pengguna);
    if (!target) return balasanError('PENGGUNA_TIDAK_DITEMUKAN', 'Pengguna tidak ditemukan.');
    const passwordAwal = buatPasswordAcakDemo();
    const salt = buatSaltAcak();
    target.salt = salt;
    target.password_hash = await hashSha256Demo(passwordAwal, salt);
    target.wajib_ganti_password = true;
    simpanDbDemo(db);
    return balasanSukses({
      akun_awal: {
        username: target.username,
        nama_lengkap: target.nama_lengkap,
        nip: target.nip || '',
        peran: parsePeranDemo(target.peran).join(', '),
        password_awal: passwordAwal
      }
    });
  }

  if (aksi === 'imporPenggunaMassal') {
    if (!punyaAkses(['admin'])) return balasanError('AKSES_DITOLAK', 'Akses ditolak.');
    const baris = Array.isArray(data.baris) ? data.baris : [];
    if (baris.length === 0) return balasanError('IMPOR_KOSONG', 'Tidak ada baris data.');
    const petaUname = new Set(db.pengguna.map((u) => u.username));
    const galat = [];
    const siap = [];
    const akunAwal = [];

    for (let i = 0; i < baris.length; i++) {
      const b = baris[i] || {};
      const no = b.nomor_baris || i + 2;
      const nama = String(b.nama_lengkap || '').trim();
      const nip = String(b.nip || '').trim();
      const unameIn = String(b.username || '').trim().toLowerCase();
      const peranArr = parsePeranDemo(b.peran);
      const errRow = [];
      if (!nama) errRow.push('Nama lengkap kosong');
      if (peranArr.length === 0) errRow.push('Peran tidak valid');
      let uname = unameIn;
      if (errRow.length === 0) {
        if (uname) {
          if (!/^[a-z0-9._-]{3,40}$/.test(uname)) errRow.push('Format username tidak valid');
          else if (petaUname.has(uname)) errRow.push(`Username "${uname}" duplikat`);
        } else {
          const slug = buatSlugUsernameDemo(nama);
          uname = slug;
          let c = 2;
          while (petaUname.has(uname)) uname = `${slug.slice(0, 34)}${c++}`;
        }
        if (errRow.length === 0) petaUname.add(uname);
      }
      if (errRow.length > 0) {
        galat.push(`Baris ${no}: ${errRow.join('; ')}`);
      } else {
        const pw = buatPasswordAcakDemo();
        const salt = buatSaltAcak();
        const hash = await hashSha256Demo(pw, salt);
        siap.push({
          id_pengguna: buatIdDemo('USR'),
          username: uname,
          nama_lengkap: nama,
          nip,
          peran: peranArr.join(','),
          password_hash: hash,
          salt,
          wajib_ganti_password: true,
          status: 'aktif',
          dibuat_pada: new Date().toISOString(),
          login_terakhir: ''
        });
        akunAwal.push({ username: uname, nama_lengkap: nama, nip, peran: peranArr.join(', '), password_awal: pw });
      }
    }

    if (galat.length > 0) {
      return balasanError('VALIDASI_IMPOR_GAGAL', `Impor dibatalkan:\n${galat.slice(0, 6).join('\n')}`);
    }
    db.pengguna.push(...siap);
    simpanDbDemo(db);
    return balasanSukses({ jumlah_tersimpan: siap.length, akun_awal: akunAwal });
  }

  // --- KELAS ---
  const selesaikanTa = (id) => {
    if (id) return id;
    const akt = db.tahun_ajaran.find((t) => t.aktif) || db.tahun_ajaran[0];
    return akt ? akt.id_ta : '';
  };

  if (aksi === 'ambilKelas') {
    if (!punyaAkses(['admin', 'standar_penilaian'])) return balasanError('AKSES_DITOLAK', 'Akses ditolak.');
    const idTa = selesaikanTa(data.id_ta);
    const petaUser = Object.fromEntries(db.pengguna.map((u) => [u.id_pengguna, u]));
    const daftar = db.kelas
      .filter((k) => k.id_ta === idTa)
      .map((k) => ({
        ...k,
        nama_wali: petaUser[k.id_wali] ? petaUser[k.id_wali].nama_lengkap : '',
        nip_wali: petaUser[k.id_wali] ? petaUser[k.id_wali].nip : ''
      }))
      .sort((a, b) => (a.tingkat !== b.tingkat ? Number(a.tingkat) - Number(b.tingkat) : a.nama_kelas.localeCompare(b.nama_kelas)));
    return balasanSukses({ id_ta: idTa, daftar });
  }

  if (aksi === 'buatKelasCepat') {
    if (!punyaAkses(['admin'])) return balasanError('AKSES_DITOLAK', 'Akses ditolak.');
    const idTa = selesaikanTa(data.id_ta);
    const tingkat = String(data.tingkat || '').trim();
    const awal = String(data.huruf_awal || 'A').trim().toUpperCase();
    const akhir = String(data.huruf_akhir || 'G').trim().toUpperCase();
    if (!idTa || !['7', '8', '9'].includes(tingkat) || !/^[A-Z]$/.test(awal) || !/^[A-Z]$/.test(akhir) || awal > akhir) {
      return balasanError('VALIDASI_GAGAL', 'Tingkat atau rentang huruf rombel tidak valid.');
    }
    const ada = new Set(db.kelas.filter((k) => k.id_ta === idTa).map((k) => k.nama_kelas.toUpperCase()));
    const baru = [];
    const dup = [];
    for (let c = awal.charCodeAt(0); c <= akhir.charCodeAt(0); c++) {
      const rombel = String.fromCharCode(c);
      const nama = `${tingkat}${rombel}`;
      if (ada.has(nama)) dup.push(nama);
      else baru.push({ id_kelas: buatIdDemo('KLS'), id_ta: idTa, tingkat, rombel, nama_kelas: nama, id_wali: '' });
    }
    if (dup.length > 0) return balasanError('KELAS_SUDAH_ADA', `Kelas sudah ada: ${dup.join(', ')}`);
    db.kelas.push(...baru);
    simpanDbDemo(db);
    return prosesDemoBackend('ambilKelas', token, { id_ta: idTa });
  }

  if (aksi === 'simpanWaliKelas') {
    if (!punyaAkses(['admin'])) return balasanError('AKSES_DITOLAK', 'Akses ditolak.');
    const kls = db.kelas.find((k) => k.id_kelas === data.id_kelas);
    if (!kls) return balasanError('KELAS_TIDAK_ADA', 'Kelas tidak ditemukan.');
    kls.id_wali = String(data.id_wali || '').trim();
    simpanDbDemo(db);
    return prosesDemoBackend('ambilKelas', token, { id_ta: kls.id_ta });
  }

  if (aksi === 'hapusKelas') {
    if (!punyaAkses(['admin'])) return balasanError('AKSES_DITOLAK', 'Akses ditolak.');
    if (db.penugasan.some((p) => p.id_kelas === data.id_kelas)) {
      return balasanError('KELAS_DIPAKAI', 'Kelas sudah memiliki penugasan guru dan tidak dapat dihapus.');
    }
    const kls = db.kelas.find((k) => k.id_kelas === data.id_kelas);
    if (!kls) return balasanError('KELAS_TIDAK_ADA', 'Kelas tidak ditemukan.');
    const idTa = kls.id_ta;
    db.kelas = db.kelas.filter((k) => k.id_kelas !== data.id_kelas);
    simpanDbDemo(db);
    return prosesDemoBackend('ambilKelas', token, { id_ta: idTa });
  }

  // --- MAPEL ---
  if (aksi === 'ambilMapel') {
    if (!punyaAkses(['admin', 'standar_penilaian'])) return balasanError('AKSES_DITOLAK', 'Akses ditolak.');
    const idTa = selesaikanTa(data.id_ta);
    const tg = String(data.tingkat || '').trim();
    const slots = db.mapel_slot
      .filter((s) => s.id_ta === idTa && (!tg || s.tingkat === tg))
      .map((s) => ({
        ...s,
        varian: db.mapel_varian.filter((v) => v.id_slot === s.id_slot)
      }))
      .sort((a, b) => (a.tingkat !== b.tingkat ? Number(a.tingkat) - Number(b.tingkat) : a.urutan - b.urutan));
    return balasanSukses({ id_ta: idTa, slots });
  }

  if (aksi === 'simpanSlotMapel') {
    if (!punyaAkses(['admin'])) return balasanError('AKSES_DITOLAK', 'Akses ditolak.');
    const idTa = selesaikanTa(data.id_ta);
    const tingkat = String(data.tingkat || '').trim();
    const kode = String(data.kode || '').trim().toUpperCase();
    const nama = String(data.nama || '').trim();
    const singkatan = String(data.singkatan || nama).trim();
    const urutan = parseInt(data.urutan, 10) || 1;
    const aktif = data.aktif !== undefined ? Boolean(data.aktif) : true;
    if (!idTa || !['7', '8', '9'].includes(tingkat) || !kode || !nama) {
      return balasanError('VALIDASI_GAGAL', 'Data slot mapel belum lengkap.');
    }
    if (db.mapel_slot.some((s) => s.id_ta === idTa && s.tingkat === tingkat && s.kode.toUpperCase() === kode && s.id_slot !== data.id_slot)) {
      return balasanError('KODE_MAPEL_DUPLIKAT', `Kode mapel "${kode}" sudah digunakan di tingkat ${tingkat}.`);
    }
    let varianIn = (Array.isArray(data.varian) ? data.varian : [])
      .map((v) => ({ id_varian: v.id_varian || '', nama: String(v.nama || '').trim(), singkatan: String(v.singkatan || v.nama || '').trim() }))
      .filter((v) => v.nama.length > 0);
    if (varianIn.length === 0) varianIn = [{ id_varian: '', nama, singkatan }];

    let idSlot = String(data.id_slot || '').trim();
    if (!idSlot) {
      idSlot = buatIdDemo('SLT');
      db.mapel_slot.push({ id_slot: idSlot, id_ta: idTa, tingkat, kode, nama, singkatan, urutan, aktif });
    } else {
      const slot = db.mapel_slot.find((s) => s.id_slot === idSlot);
      if (!slot) return balasanError('SLOT_TIDAK_ADA', 'Slot mapel tidak ditemukan.');
      const dipertahankan = new Set(varianIn.map((v) => v.id_varian).filter(Boolean));
      const varianLama = db.mapel_varian.filter((v) => v.id_slot === idSlot);
      for (const vl of varianLama) {
        if (!dipertahankan.has(vl.id_varian) && db.penugasan.some((p) => p.id_varian === vl.id_varian)) {
          return balasanError('VARIAN_DIPAKAI', `Varian "${vl.nama}" masih dipakai dalam penugasan.`);
        }
      }
      Object.assign(slot, { tingkat, kode, nama, singkatan, urutan, aktif });
      db.mapel_varian = db.mapel_varian.filter((v) => v.id_slot !== idSlot);
    }

    for (const v of varianIn) {
      db.mapel_varian.push({ id_varian: v.id_varian || buatIdDemo('VAR'), id_slot: idSlot, nama: v.nama, singkatan: v.singkatan });
    }
    simpanDbDemo(db);
    return prosesDemoBackend('ambilMapel', token, { id_ta: idTa });
  }

  if (aksi === 'hapusSlotMapel') {
    if (!punyaAkses(['admin'])) return balasanError('AKSES_DITOLAK', 'Akses ditolak.');
    const varianIds = new Set(db.mapel_varian.filter((v) => v.id_slot === data.id_slot).map((v) => v.id_varian));
    if (db.penugasan.some((p) => varianIds.has(p.id_varian))) {
      return balasanError('SLOT_DIPAKAI', 'Slot mapel ini masih dipakai dalam penugasan guru.');
    }
    const sl = db.mapel_slot.find((s) => s.id_slot === data.id_slot);
    if (!sl) return balasanError('SLOT_TIDAK_ADA', 'Slot mapel tidak ditemukan.');
    const idTa = sl.id_ta;
    db.mapel_slot = db.mapel_slot.filter((s) => s.id_slot !== data.id_slot);
    db.mapel_varian = db.mapel_varian.filter((v) => v.id_slot !== data.id_slot);
    simpanDbDemo(db);
    return prosesDemoBackend('ambilMapel', token, { id_ta: idTa });
  }

  if (aksi === 'muatContoh11Slot') {
    if (!punyaAkses(['admin'])) return balasanError('AKSES_DITOLAK', 'Akses ditolak.');
    const idTa = selesaikanTa(data.id_ta);
    const tingkat = String(data.tingkat || '').trim();
    if (!idTa || !['7', '8', '9'].includes(tingkat)) return balasanError('VALIDASI_GAGAL', 'Tahun ajaran dan tingkat wajib diisi.');
    if (db.mapel_slot.some((s) => s.id_ta === idTa && s.tingkat === tingkat)) {
      return balasanError('TINGKAT_SUDAH_TERISI', `Tingkat ${tingkat} sudah memiliki slot mapel. Fitur ini hanya diizinkan saat tingkat masih kosong.`);
    }
    CONTOH_11_SLOT_DEMO.forEach((c, idx) => {
      const idSlot = buatIdDemo('SLT');
      db.mapel_slot.push({ id_slot: idSlot, id_ta: idTa, tingkat, kode: c.kode, nama: c.nama, singkatan: c.singkatan, urutan: idx + 1, aktif: true });
      c.varian.forEach((v) => db.mapel_varian.push({ id_varian: buatIdDemo('VAR'), id_slot: idSlot, nama: v.nama, singkatan: v.singkatan }));
    });
    simpanDbDemo(db);
    return prosesDemoBackend('ambilMapel', token, { id_ta: idTa });
  }

  if (aksi === 'salinMapelTahunSebelumnya') {
    if (!punyaAkses(['admin'])) return balasanError('AKSES_DITOLAK', 'Akses ditolak.');
    const sumber = String(data.id_ta_sumber || '');
    const tujuan = String(data.id_ta_tujuan || '');
    const tgReq = String(data.tingkat || 'semua');
    if (!sumber || !tujuan || sumber === tujuan) return balasanError('VALIDASI_GAGAL', 'Pilih tahun ajaran sumber dan tujuan yang berbeda.');
    const daftarTg = tgReq === 'semua' ? ['7', '8', '9'] : [tgReq];
    const tgKosong = daftarTg.filter((tg) => !db.mapel_slot.some((s) => s.id_ta === tujuan && s.tingkat === tg));
    if (tgKosong.length === 0) return balasanError('TINGKAT_SUDAH_TERISI', 'Seluruh tingkat target pada tahun ajaran tujuan sudah terisi.');
    const slotSumber = db.mapel_slot.filter((s) => s.id_ta === sumber && tgKosong.includes(s.tingkat));
    if (slotSumber.length === 0) return balasanError('SUMBER_KOSONG', 'Tahun ajaran sumber belum memiliki slot mapel pada tingkat tersebut.');

    for (const s of slotSumber) {
      const idSlotBaru = buatIdDemo('SLT');
      db.mapel_slot.push({ ...s, id_slot: idSlotBaru, id_ta: tujuan });
      const vList = db.mapel_varian.filter((v) => v.id_slot === s.id_slot);
      for (const v of vList) {
        db.mapel_varian.push({ id_varian: buatIdDemo('VAR'), id_slot: idSlotBaru, nama: v.nama, singkatan: v.singkatan });
      }
    }
    simpanDbDemo(db);
    return prosesDemoBackend('ambilMapel', token, { id_ta: tujuan });
  }

  // --- PENUGASAN ---
  if (aksi === 'ambilPenugasan') {
    if (!punyaAkses(['admin', 'standar_penilaian'])) return balasanError('AKSES_DITOLAK', 'Akses ditolak.');
    const idTa = selesaikanTa(data.id_ta);
    const penugasan = db.penugasan.filter((p) => p.id_ta === idTa);
    const ring = idTa ? hitungRingkasanPenugasanDemo(db, idTa) : { total_kombinasi_wajib: 0, total_terisi: 0, total_belum_lengkap: 0, belum_lengkap: [], beban_guru: [] };
    return balasanSukses({ id_ta: idTa, penugasan, ...ring });
  }

  if (aksi === 'simpanPenugasanGuruMapel') {
    if (!punyaAkses(['admin'])) return balasanError('AKSES_DITOLAK', 'Akses ditolak.');
    const idTa = selesaikanTa(data.id_ta);
    const idPengguna = String(data.id_pengguna || '');
    const idVarian = String(data.id_varian || '');
    const kelasIds = Array.isArray(data.daftar_id_kelas) ? data.daftar_id_kelas : [];
    const vr = db.mapel_varian.find((v) => v.id_varian === idVarian);
    const sl = vr ? db.mapel_slot.find((s) => s.id_slot === vr.id_slot && s.id_ta === idTa) : null;
    if (!sl) return balasanError('VARIAN_TIDAK_ADA', 'Varian mapel tidak ditemukan pada tahun ajaran ini.');

    const unikKelas = [...new Set(kelasIds)];
    for (const idK of unikKelas) {
      const kls = db.kelas.find((k) => k.id_kelas === idK && k.id_ta === idTa);
      if (!kls || kls.tingkat !== sl.tingkat) {
        return balasanError('TINGKAT_TIDAK_COCOK', `Kelas yang dipilih harus berada di tingkat ${sl.tingkat}.`);
      }
    }

    db.penugasan = db.penugasan.filter((p) => !(p.id_ta === idTa && p.id_pengguna === idPengguna && p.id_varian === idVarian));
    for (const idK of unikKelas) {
      db.penugasan.push({ id_penugasan: buatIdDemo('TUG'), id_ta: idTa, id_pengguna: idPengguna, id_varian: idVarian, id_kelas: idK });
    }
    simpanDbDemo(db);
    return prosesDemoBackend('ambilPenugasan', token, { id_ta: idTa });
  }

  if (aksi === 'imporPenugasanMassal') {
    if (!punyaAkses(['admin'])) return balasanError('AKSES_DITOLAK', 'Akses ditolak.');
    const idTa = selesaikanTa(data.id_ta);
    const baris = Array.isArray(data.baris) ? data.baris : [];
    if (!idTa || baris.length === 0) return balasanError('IMPOR_KOSONG', 'Data impor penugasan kosong.');

    const petaUname = Object.fromEntries(db.pengguna.filter((u) => u.status === 'aktif').map((u) => [u.username.toLowerCase(), u]));
    const petaNip = Object.fromEntries(db.pengguna.filter((u) => u.status === 'aktif' && u.nip).map((u) => [u.nip.replace(/\s+/g, ''), u]));
    const petaKelas = Object.fromEntries(db.kelas.filter((k) => k.id_ta === idTa).map((k) => [k.nama_kelas.toUpperCase(), k]));
    const slotTa = db.mapel_slot.filter((s) => s.id_ta === idTa);

    const petaVarianTg = { '7': {}, '8': {}, '9': {} };
    for (const s of slotTa) {
      const vList = db.mapel_varian.filter((v) => v.id_slot === s.id_slot);
      for (const v of vList) {
        petaVarianTg[s.tingkat][v.nama.toLowerCase()] = v;
        if (v.singkatan) petaVarianTg[s.tingkat][v.singkatan.toLowerCase()] = v;
      }
      if (vList.length === 1) {
        petaVarianTg[s.tingkat][s.nama.toLowerCase()] = vList[0];
        petaVarianTg[s.tingkat][s.kode.toLowerCase()] = vList[0];
      }
    }

    const kunciAda = new Set(db.penugasan.filter((p) => p.id_ta === idTa).map((p) => `${p.id_pengguna}|${p.id_varian}|${p.id_kelas}`));
    const galat = [];
    const baru = [];

    for (let i = 0; i < baris.length; i++) {
      const b = baris[i] || {};
      const no = b.nomor_baris || i + 2;
      const ident = String(b.identitas_guru || '').trim();
      const mapel = String(b.mapel_atau_varian || '').trim().toLowerCase();
      const klsList = String(b.daftar_kelas || '').split(/[,;]+/).map((x) => x.trim().toUpperCase()).filter(Boolean);

      const errRow = [];
      const guru = petaUname[ident.toLowerCase()] || petaNip[ident.replace(/\s+/g, '')];
      if (!guru) errRow.push(`Guru "${ident}" tidak ditemukan`);
      if (klsList.length === 0) errRow.push('Daftar kelas kosong');

      const objKelas = [];
      const tgSet = new Set();
      for (const kn of klsList) {
        const k = petaKelas[kn];
        if (!k) errRow.push(`Kelas "${kn}" tidak ditemukan`);
        else {
          objKelas.push(k);
          tgSet.add(k.tingkat);
        }
      }
      if (tgSet.size > 1) errRow.push('Satu baris mencampur beda tingkat');
      let vr = null;
      if (tgSet.size === 1) {
        const tg = [...tgSet][0];
        vr = (petaVarianTg[tg] || {})[mapel] || null;
        if (!vr) errRow.push(`Mapel/varian "${b.mapel_atau_varian}" tidak ditemukan di tingkat ${tg}`);
      }

      if (errRow.length > 0) {
        galat.push(`Baris ${no}: ${errRow.join('; ')}`);
      } else {
        for (const k of objKelas) {
          const key = `${guru.id_pengguna}|${vr.id_varian}|${k.id_kelas}`;
          if (!kunciAda.has(key)) {
            kunciAda.add(key);
            baru.push({ id_penugasan: buatIdDemo('TUG'), id_ta: idTa, id_pengguna: guru.id_pengguna, id_varian: vr.id_varian, id_kelas: k.id_kelas });
          }
        }
      }
    }

    if (galat.length > 0) return balasanError('VALIDASI_IMPOR_GAGAL', `Impor dibatalkan:\n${galat.slice(0, 6).join('\n')}`);
    db.penugasan.push(...baru);
    simpanDbDemo(db);
    const hasil = await prosesDemoBackend('ambilPenugasan', token, { id_ta: idTa });
    hasil.data.jumlah_ditambahkan = baru.length;
    return hasil;
  }

  // --- TAHAP 2B: DATA SISWA, RIWAYAT ROMBEL, MUTASI & NAIK KELAS ---
  const normTanggalDemo = (val) => {
    if (val === null || val === undefined || val === '') return '';
    if (typeof val === 'number') {
      const d = new Date(Math.round((val - 25569) * 86400000));
      return Number.isNaN(d.getTime()) ? null : d.toISOString().slice(0, 10);
    }
    const s = String(val).trim();
    if (!s) return '';
    let m = /^(\d{4})[-/](\d{1,2})[-/](\d{1,2})$/.exec(s);
    if (m) return `${m[1]}-${m[2].padStart(2, '0')}-${m[3].padStart(2, '0')}`;
    m = /^(\d{1,2})[-/](\d{1,2})[-/](\d{4})$/.exec(s);
    if (m) return `${m[3]}-${m[2].padStart(2, '0')}-${m[1].padStart(2, '0')}`;
    return null;
  };

  const ambilKonteksSiswaDemo = (idTa) => {
    const daftarTa = [...(db.tahun_ajaran || [])].sort((a, b) => (a.aktif !== b.aktif ? (a.aktif ? -1 : 1) : b.nama.localeCompare(a.nama)));
    const petaSemuaKelas = Object.fromEntries((db.kelas || []).map((k) => [k.id_kelas, k]));
    const daftarKelasTa = (db.kelas || [])
      .filter((k) => k.id_ta === idTa)
      .sort((a, b) => (a.tingkat !== b.tingkat ? Number(a.tingkat) - Number(b.tingkat) : a.nama_kelas.localeCompare(b.nama_kelas)));
    const petaKelasTaById = Object.fromEntries(daftarKelasTa.map((k) => [k.id_kelas, k]));
    const petaKelasTaByNama = Object.fromEntries(daftarKelasTa.map((k) => [k.nama_kelas.toUpperCase(), k]));

    const slotMultivarian = { '7': [], '8': [], '9': [] };
    const daftarVarianPilihan = [];
    const seenV = new Set();
    for (const sl of db.mapel_slot || []) {
      if (sl.id_ta !== idTa || !sl.aktif) continue;
      const vList = (db.mapel_varian || []).filter((v) => v.id_slot === sl.id_slot);
      if (vList.length > 1) {
        if (slotMultivarian[sl.tingkat]) slotMultivarian[sl.tingkat].push({ ...sl, varian: vList });
        for (const v of vList) {
          if (!seenV.has(v.nama.toLowerCase())) {
            seenV.add(v.nama.toLowerCase());
            daftarVarianPilihan.push(v.nama);
          }
        }
      }
    }
    return {
      id_ta: idTa,
      daftarTa,
      petaSemuaKelas,
      daftarKelasTa,
      petaKelasTaById,
      petaKelasTaByNama,
      slotMultivarian,
      daftarVarianPilihan: daftarVarianPilihan.length > 0 ? daftarVarianPilihan : ['Seni Budaya', 'Prakarya']
    };
  };

  const selesaikanVarianDemo = (inputVarian, konteks, tingkat) => {
    const mentah = String(inputVarian || '').trim();
    const slotList = (tingkat && konteks.slotMultivarian[tingkat]) || [];
    const wajib = slotList.length > 0;
    const kandidat = slotList.length > 0
      ? slotList.flatMap((s) => s.varian)
      : konteks.daftarVarianPilihan.map((nm) => ({ nama: nm, singkatan: nm === 'Seni Budaya' ? 'SB' : nm }));
    if (!mentah) {
      if (wajib) return { valid: false, nilai: '', pesan: `Pilihan varian wajib diisi untuk tingkat ${tingkat}.` };
      return { valid: true, nilai: '', pesan: '' };
    }
    const c = mentah.toLowerCase();
    const cocok = kandidat.find((k) =>
      k.nama.toLowerCase() === c ||
      (k.singkatan && k.singkatan.toLowerCase() === c) ||
      (c === 'seni' && k.nama.toLowerCase().includes('seni'))
    );
    if (cocok) return { valid: true, nilai: cocok.nama, pesan: '' };
    if (wajib) return { valid: false, nilai: '', pesan: `Varian "${mentah}" tidak valid untuk tingkat ${tingkat}.` };
    return { valid: true, nilai: mentah, pesan: '' };
  };

  const susunResponSiswaDemo = (idTa) => {
    const konteks = ambilKonteksSiswaDemo(idTa);
    const riwayatPerSiswa = {};
    for (const rw of db.riwayat_kelas || []) {
      if (!riwayatPerSiswa[rw.id_siswa]) riwayatPerSiswa[rw.id_siswa] = [];
      riwayatPerSiswa[rw.id_siswa].push(rw);
    }

    const ringkasan = {
      total_semua: 0,
      total_aktif: 0,
      total_keluar: 0,
      total_lulus: 0,
      belum_punya_kelas_di_ta: 0,
      per_tingkat: { '7': 0, '8': 0, '9': 0 },
      per_varian: {}
    };

    const daftar = (db.siswa || []).map((s) => {
      const riw = riwayatPerSiswa[s.id_siswa] || [];
      let penempatanTa = null;
      let kelasAsal7 = '';
      for (const r of riw) {
        const kInfo = konteks.petaSemuaKelas[r.id_kelas];
        if (kInfo && kInfo.tingkat === '7') kelasAsal7 = kInfo.nama_kelas;
        if (r.id_ta === idTa) {
          if (!r.tanggal_selesai || !penempatanTa) penempatanTa = r;
          else if (penempatanTa.tanggal_selesai) penempatanTa = r;
        }
      }
      const kAktif = penempatanTa ? (konteks.petaKelasTaById[penempatanTa.id_kelas] || null) : null;
      const st = s.status || 'aktif';
      ringkasan.total_semua += 1;
      if (st === 'aktif') {
        ringkasan.total_aktif += 1;
        if (kAktif) ringkasan.per_tingkat[kAktif.tingkat] = (ringkasan.per_tingkat[kAktif.tingkat] || 0) + 1;
        else ringkasan.belum_punya_kelas_di_ta += 1;
        const kv = s.id_varian_pilihan || 'Belum dipilih';
        ringkasan.per_varian[kv] = (ringkasan.per_varian[kv] || 0) + 1;
      } else if (st === 'keluar') ringkasan.total_keluar += 1;
      else if (st === 'lulus') ringkasan.total_lulus += 1;

      return {
        id_siswa: s.id_siswa,
        nisn: s.nisn || '',
        nis: s.nis || '',
        nama: s.nama,
        jenis_kelamin: s.jenis_kelamin,
        tanggal_lahir: s.tanggal_lahir,
        id_varian_pilihan: s.id_varian_pilihan || '',
        status: st,
        tanggal_masuk: s.tanggal_masuk || '',
        tanggal_keluar: s.tanggal_keluar || '',
        catatan: s.catatan || '',
        id_kelas: kAktif ? kAktif.id_kelas : '',
        nama_kelas: kAktif ? kAktif.nama_kelas : '',
        tingkat: kAktif ? kAktif.tingkat : '',
        rombel: kAktif ? kAktif.rombel : '',
        kelas_asal_7: kelasAsal7,
        jumlah_riwayat: riw.length
      };
    }).sort((a, b) => {
      const ta = a.tingkat ? Number(a.tingkat) : 99;
      const tb = b.tingkat ? Number(b.tingkat) : 99;
      if (ta !== tb) return ta - tb;
      if (a.nama_kelas !== b.nama_kelas) return a.nama_kelas.localeCompare(b.nama_kelas);
      return a.nama.localeCompare(b.nama);
    });

    return {
      id_ta: idTa,
      tahun_ajaran: konteks.daftarTa,
      kelas: konteks.daftarKelasTa,
      slot_multivarian: konteks.slotMultivarian,
      daftar_varian_pilihan: konteks.daftarVarianPilihan,
      daftar,
      ringkasan
    };
  };

  if (aksi === 'ambilDaftarSiswa') {
    if (!punyaAkses(['admin', 'standar_penilaian'])) return balasanError('AKSES_DITOLAK', 'Akses ditolak.');
    return balasanSukses(susunResponSiswaDemo(selesaikanTa(data.id_ta)));
  }

  if (aksi === 'ambilDetailRiwayatSiswa') {
    if (!punyaAkses(['admin', 'standar_penilaian'])) return balasanError('AKSES_DITOLAK', 'Akses ditolak.');
    const sis = (db.siswa || []).find((s) => s.id_siswa === data.id_siswa);
    if (!sis) return balasanError('SISWA_TIDAK_DITEMUKAN', 'Data siswa tidak ditemukan.');
    const petaTa = Object.fromEntries((db.tahun_ajaran || []).map((t) => [t.id_ta, t.nama]));
    const petaKls = Object.fromEntries((db.kelas || []).map((k) => [k.id_kelas, k]));
    const riwayat = (db.riwayat_kelas || [])
      .filter((r) => r.id_siswa === sis.id_siswa)
      .map((r) => {
        const kl = petaKls[r.id_kelas] || {};
        return { ...r, nama_ta: petaTa[r.id_ta] || r.id_ta, nama_kelas: kl.nama_kelas || r.id_kelas, tingkat: kl.tingkat || '', rombel: kl.rombel || '' };
      });
    const { pin_hash, ...siswaAman } = sis;
    return balasanSukses({ siswa: siswaAman, riwayat });
  }

  if (aksi === 'simpanSiswa') {
    if (!punyaAkses(['admin'])) return balasanError('AKSES_DITOLAK', 'Akses ditolak.');
    const idTa = selesaikanTa(data.id_ta);
    const idSiswa = String(data.id_siswa || '').trim();
    const nisn = String(data.nisn || '').trim();
    const nis = String(data.nis || '').trim();
    const nama = String(data.nama || '').trim();
    const jk = String(data.jenis_kelamin || '').trim().toUpperCase();
    const tglLahir = normTanggalDemo(data.tanggal_lahir);
    const tglMasuk = normTanggalDemo(data.tanggal_masuk) || new Date().toISOString().slice(0, 10);
    if (!nama || (!nisn && !nis) || !['L', 'P'].includes(jk) || !tglLahir) {
      return balasanError('VALIDASI_GAGAL', 'Nama, minimal NISN/NIS, jenis kelamin, dan tanggal lahir wajib diisi valid.');
    }
    for (const s of db.siswa || []) {
      if (s.id_siswa === idSiswa) continue;
      if (nisn && s.nisn === nisn) return balasanError('NISN_DUPLIKAT', `NISN "${nisn}" sudah dipakai oleh ${s.nama}.`);
      if (nis && s.nis === nis) return balasanError('NIS_DUPLIKAT', `NIS "${nis}" sudah dipakai oleh ${s.nama}.`);
    }
    const konteks = ambilKonteksSiswaDemo(idTa);
    const kObj = data.id_kelas ? konteks.petaKelasTaById[data.id_kelas] : null;
    const resVar = selesaikanVarianDemo(data.id_varian_pilihan, konteks, kObj ? kObj.tingkat : '');
    if (!resVar.valid) return balasanError('VARIAN_WAJIB', resVar.pesan);

    let catatan = String(data.catatan || '').trim();
    if (data.sekolah_asal && !catatan.toLowerCase().includes(String(data.sekolah_asal).toLowerCase())) {
      catatan = `Pindahan dari ${data.sekolah_asal}${catatan ? ` · ${catatan}` : ''}`;
    }

    const hariIni = new Date().toISOString().slice(0, 10);
    let idFinal = idSiswa;
    if (!idFinal) {
      idFinal = buatIdDemo('SIS');
      db.siswa.push({
        id_siswa: idFinal, nisn, nis, nama, jenis_kelamin: jk, tanggal_lahir: tglLahir,
        id_varian_pilihan: resVar.nilai, status: data.status || 'aktif',
        tanggal_masuk: tglMasuk, tanggal_keluar: '', pin_hash: '', catatan
      });
    } else {
      const target = db.siswa.find((s) => s.id_siswa === idFinal);
      if (!target) return balasanError('SISWA_TIDAK_DITEMUKAN', 'Siswa tidak ditemukan.');
      Object.assign(target, { nisn, nis, nama, jenis_kelamin: jk, tanggal_lahir: tglLahir, id_varian_pilihan: resVar.nilai, tanggal_masuk: tglMasuk, catatan });
    }

    if (kObj) {
      const aktifRw = db.riwayat_kelas.find((r) => r.id_siswa === idFinal && r.id_ta === idTa && !r.tanggal_selesai);
      if (aktifRw && aktifRw.id_kelas !== kObj.id_kelas) {
        aktifRw.tanggal_selesai = hariIni;
        aktifRw.catatan = `${aktifRw.catatan ? `${aktifRw.catatan} · ` : ''}Pindah ke ${kObj.nama_kelas}`;
      }
      if (!aktifRw || aktifRw.id_kelas !== kObj.id_kelas) {
        db.riwayat_kelas.push({
          id_siswa: idFinal, id_ta: idTa, id_kelas: kObj.id_kelas,
          tanggal_mulai: tglMasuk, tanggal_selesai: '', id_batch: '',
          catatan: data.sekolah_asal ? `Masuk/pindahan dari ${data.sekolah_asal}` : (idSiswa ? 'Perubahan kelas' : 'Penempatan awal')
        });
      }
    }
    simpanDbDemo(db);
    return balasanSukses(susunResponSiswaDemo(idTa));
  }

  if (aksi === 'ubahStatusSiswa') {
    if (!punyaAkses(['admin'])) return balasanError('AKSES_DITOLAK', 'Akses ditolak.');
    const sis = db.siswa.find((s) => s.id_siswa === data.id_siswa);
    if (!sis) return balasanError('SISWA_TIDAK_DITEMUKAN', 'Siswa tidak ditemukan.');
    const st = String(data.status || '').toLowerCase();
    const alasan = String(data.alasan || '').trim();
    const tgl = normTanggalDemo(data.tanggal_keluar) || new Date().toISOString().slice(0, 10);
    if (st === 'keluar' && !alasan) return balasanError('VALIDASI_GAGAL', 'Alasan mutasi keluar wajib diisi.');
    sis.status = st;
    sis.tanggal_keluar = st === 'aktif' ? '' : tgl;
    if (alasan) sis.catatan = `${sis.catatan ? `${sis.catatan} · ` : ''}${st === 'keluar' ? 'Keluar' : st}: ${alasan}`;
    if (st === 'keluar' || st === 'lulus') {
      for (const r of db.riwayat_kelas) {
        if (r.id_siswa === sis.id_siswa && !r.tanggal_selesai) {
          r.tanggal_selesai = tgl;
          if (alasan) r.catatan = `${r.catatan ? `${r.catatan} · ` : ''}${st}: ${alasan}`;
        }
      }
    }
    simpanDbDemo(db);
    return balasanSukses(susunResponSiswaDemo(selesaikanTa(data.id_ta)));
  }

  if (aksi === 'hapusSiswaPermanen') {
    if (!punyaAkses(['admin'])) return balasanError('AKSES_DITOLAK', 'Akses ditolak.');
    const idS = data.id_siswa;
    if ((db.nilai || []).some((n) => n.id_siswa === idS) || (db.riwayat_kelas || []).some((r) => r.id_siswa === idS)) {
      return balasanError('SISWA_PUNYA_RIWAYAT', 'Siswa ini memiliki riwayat kelas atau nilai sehingga tidak dapat dihapus permanen.');
    }
    db.siswa = db.siswa.filter((s) => s.id_siswa !== idS);
    simpanDbDemo(db);
    return balasanSukses(susunResponSiswaDemo(selesaikanTa(data.id_ta)));
  }

  if (aksi === 'imporSiswaMassal') {
    if (!punyaAkses(['admin'])) return balasanError('AKSES_DITOLAK', 'Akses ditolak.');
    const idTa = selesaikanTa(data.id_ta);
    const konteks = ambilKonteksSiswaDemo(idTa);
    const baris = Array.isArray(data.baris) ? data.baris : [];
    if (baris.length === 0) return balasanError('IMPOR_KOSONG', 'Data impor kosong.');

    const byNisn = new Map(db.siswa.filter((s) => s.nisn).map((s) => [s.nisn, s]));
    const byNis = new Map(db.siswa.filter((s) => s.nis).map((s) => [s.nis, s]));
    const seenNisn = new Set();
    const seenNis = new Set();
    const galat = [];
    const rencana = [];
    const hariIni = new Date().toISOString().slice(0, 10);

    for (let i = 0; i < baris.length; i++) {
      const b = baris[i];
      const no = b.nomor_baris || i + 2;
      const nisn = String(b.nisn || '').trim();
      const nis = String(b.nis || '').trim();
      const nama = String(b.nama || '').trim();
      const jk = String(b.jenis_kelamin || '').trim().toUpperCase();
      const tglLahir = normTanggalDemo(b.tanggal_lahir);
      const tglMasuk = normTanggalDemo(b.tanggal_masuk) || hariIni;
      const nmKelas = String(b.nama_kelas || '').trim().toUpperCase();
      const kObj = nmKelas ? konteks.petaKelasTaByNama[nmKelas] : null;
      const err = [];
      if (!nama) err.push('Nama kosong');
      if (!nisn && !nis) err.push('NISN/NIS kosong');
      if (!['L', 'P'].includes(jk)) err.push('JK harus L/P');
      if (!tglLahir) err.push('Tanggal lahir tidak valid');
      if (nisn && seenNisn.has(nisn)) err.push(`Duplikat NISN ${nisn}`);
      if (nis && seenNis.has(nis)) err.push(`Duplikat NIS ${nis}`);
      if (nisn) seenNisn.add(nisn);
      if (nis) seenNis.add(nis);
      const ex1 = nisn ? byNisn.get(nisn) : null;
      const ex2 = nis ? byNis.get(nis) : null;
      if (ex1 && ex2 && ex1.id_siswa !== ex2.id_siswa) err.push('NISN & NIS konflik');
      const ex = ex1 || ex2;
      if (nmKelas && !kObj) err.push(`Kelas "${b.nama_kelas}" tidak dikenal`);
      if (!nmKelas && !ex) err.push('Kelas wajib diisi untuk siswa baru');
      const resV = selesaikanVarianDemo(b.varian, konteks, kObj ? kObj.tingkat : '');
      if (!resV.valid) err.push(resV.pesan);
      if (err.length > 0) galat.push(`Baris ${no}: ${err.join('; ')}`);
      else rencana.push({ ex, nisn, nis, nama, jk, tglLahir, tglMasuk, kObj, varian: resV.nilai || (ex ? ex.id_varian_pilihan : ''), catatan: String(b.catatan || '').trim() });
    }
    if (galat.length > 0) return balasanError('VALIDASI_IMPOR_GAGAL', galat.slice(0, 6).join('\n'));

    const idBatch = buatIdDemo('IMP');
    let jumlah_ditambah = 0;
    let jumlah_diperbarui = 0;
    for (const op of rencana) {
      let idS;
      if (op.ex) {
        idS = op.ex.id_siswa;
        Object.assign(op.ex, {
          nisn: op.nisn || op.ex.nisn, nis: op.nis || op.ex.nis, nama: op.nama,
          jenis_kelamin: op.jk, tanggal_lahir: op.tglLahir, id_varian_pilihan: op.varian,
          catatan: op.catatan !== '' ? op.catatan : op.ex.catatan
        });
        jumlah_diperbarui += 1;
      } else {
        idS = buatIdDemo('SIS');
        db.siswa.push({
          id_siswa: idS, nisn: op.nisn, nis: op.nis, nama: op.nama, jenis_kelamin: op.jk,
          tanggal_lahir: op.tglLahir, id_varian_pilihan: op.varian, status: 'aktif',
          tanggal_masuk: op.tglMasuk, tanggal_keluar: '', pin_hash: '', catatan: op.catatan
        });
        jumlah_ditambah += 1;
      }
      if (op.kObj) {
        const aktifRw = db.riwayat_kelas.find((r) => r.id_siswa === idS && r.id_ta === idTa && !r.tanggal_selesai);
        if (aktifRw && aktifRw.id_kelas !== op.kObj.id_kelas) {
          aktifRw.tanggal_selesai = hariIni;
        }
        if (!aktifRw || aktifRw.id_kelas !== op.kObj.id_kelas) {
          db.riwayat_kelas.push({
            id_siswa: idS, id_ta: idTa, id_kelas: op.kObj.id_kelas,
            tanggal_mulai: op.tglMasuk, tanggal_selesai: '', id_batch: idBatch, catatan: 'Impor Excel siswa'
          });
        }
      }
    }
    simpanDbDemo(db);
    const res = susunResponSiswaDemo(idTa);
    res.hasil_impor = { id_batch: idBatch, jumlah_ditambah, jumlah_diperbarui };
    return balasanSukses(res);
  }

  if (aksi === 'terapkanVarianMassal') {
    if (!punyaAkses(['admin'])) return balasanError('AKSES_DITOLAK', 'Akses ditolak.');
    const idTa = selesaikanTa(data.id_ta);
    const setK = new Set(data.daftar_id_kelas || []);
    const konteks = ambilKonteksSiswaDemo(idTa);
    const setSis = new Set(db.riwayat_kelas.filter((r) => r.id_ta === idTa && !r.tanggal_selesai && setK.has(r.id_kelas)).map((r) => r.id_siswa));
    let jml = 0;
    for (const s of db.siswa) {
      if (setSis.has(s.id_siswa) && s.status === 'aktif') {
        s.id_varian_pilihan = String(data.varian || '').trim();
        jml += 1;
      }
    }
    if (jml === 0) return balasanError('SISWA_KELAS_KOSONG', 'Tidak ada siswa aktif di kelas terpilih.');
    simpanDbDemo(db);
    const res = susunResponSiswaDemo(idTa);
    res.hasil_varian = { varian: data.varian, jumlah_diperbarui: jml, daftar_kelas: [...setK].map((id) => (konteks.petaKelasTaById[id] || {}).nama_kelas || id) };
    return balasanSukses(res);
  }

  if (aksi === 'pratinjauNaikKelas') {
    if (!punyaAkses(['admin'])) return balasanError('AKSES_DITOLAK', 'Akses ditolak.');
    const { id_ta_sumber, id_ta_tujuan, mode, tingkat_manual = '7', pemetaan_impor = [], penempatan_manual = [] } = data;
    if (mode !== '9_ke_lulus' && (!id_ta_tujuan || id_ta_tujuan === id_ta_sumber)) {
      return balasanError('VALIDASI_GAGAL', 'Pilih tahun ajaran tujuan yang berbeda dari tahun ajaran asal.');
    }
    const kSumber = ambilKonteksSiswaDemo(id_ta_sumber);
    const kTujuan = mode === '9_ke_lulus' ? kSumber : ambilKonteksSiswaDemo(id_ta_tujuan);
    const petaManual = new Map((penempatan_manual || []).map((p) => [p.id_siswa, p.id_kelas_tujuan]));
    const sudahDiTujuan = new Set(
      mode === '9_ke_lulus' ? [] : db.riwayat_kelas.filter((r) => r.id_ta === id_ta_tujuan && !r.tanggal_selesai).map((r) => r.id_siswa)
    );

    const kumpulkan = (tg) => {
      const hasil = [];
      for (const s of db.siswa) {
        if (s.status !== 'aktif') continue;
        const riw = db.riwayat_kelas.filter((r) => r.id_siswa === s.id_siswa);
        let klsAsal = null;
        let kls7 = null;
        for (const r of riw) {
          const ki = kSumber.petaSemuaKelas[r.id_kelas];
          if (!ki) continue;
          if (ki.tingkat === '7') kls7 = ki;
          if (r.id_ta === id_ta_sumber && !r.tanggal_selesai) klsAsal = ki;
        }
        if (klsAsal && (!tg || klsAsal.tingkat === tg)) hasil.push({ siswa: s, kelas_asal: klsAsal, kelas_7: kls7 });
      }
      return hasil;
    };

    const siap_diproses = [];
    const perlu_penempatan_manual = [];
    const galat_impor = [];
    let daftar_kelas_tujuan = [];

    if (mode === '7_ke_8') {
      daftar_kelas_tujuan = kTujuan.daftarKelasTa.filter((k) => k.tingkat === '8');
      const kand = kumpulkan('7');
      const byNisn = new Map(kand.filter((c) => c.siswa.nisn).map((c) => [c.siswa.nisn, c]));
      const byNis = new Map(kand.filter((c) => c.siswa.nis).map((c) => [c.siswa.nis, c]));
      const k8Map = new Map(daftar_kelas_tujuan.map((k) => [k.nama_kelas.toUpperCase(), k]));
      const mapped = new Set();

      for (const row of pemetaan_impor) {
        const c = (row.nisn ? byNisn.get(row.nisn) : null) || (row.nis ? byNis.get(row.nis) : null);
        if (!c) { galat_impor.push(`Baris ${row.nomor_baris}: Siswa "${row.nisn || row.nis}" bukan kelas 7 aktif di TA asal.`); continue; }
        if (mapped.has(c.siswa.id_siswa)) { galat_impor.push(`Baris ${row.nomor_baris}: Duplikat siswa "${c.siswa.nama}".`); continue; }
        const k8 = k8Map.get(String(row.nama_kelas_tujuan || '').toUpperCase());
        if (!k8) { galat_impor.push(`Baris ${row.nomor_baris}: Kelas tujuan "${row.nama_kelas_tujuan}" bukan kelas 8 di TA tujuan.`); continue; }
        if (sudahDiTujuan.has(c.siswa.id_siswa)) { galat_impor.push(`Baris ${row.nomor_baris}: "${c.siswa.nama}" sudah ditempatkan di TA tujuan.`); continue; }
        mapped.add(c.siswa.id_siswa);
        siap_diproses.push({ id_siswa: c.siswa.id_siswa, nisn: c.siswa.nisn, nis: c.siswa.nis, nama: c.siswa.nama, varian: c.siswa.id_varian_pilihan, kelas_asal: c.kelas_asal.nama_kelas, id_kelas_tujuan: k8.id_kelas, kelas_tujuan: k8.nama_kelas, sumber_pemetaan: 'Impor Excel (Acak)' });
      }
      for (const c of kand) {
        if (mapped.has(c.siswa.id_siswa) || sudahDiTujuan.has(c.siswa.id_siswa)) continue;
        const kMan = petaManual.has(c.siswa.id_siswa) ? kTujuan.petaKelasTaById[petaManual.get(c.siswa.id_siswa)] : null;
        if (kMan && kMan.tingkat === '8') {
          siap_diproses.push({ id_siswa: c.siswa.id_siswa, nisn: c.siswa.nisn, nis: c.siswa.nis, nama: c.siswa.nama, varian: c.siswa.id_varian_pilihan, kelas_asal: c.kelas_asal.nama_kelas, id_kelas_tujuan: kMan.id_kelas, kelas_tujuan: kMan.nama_kelas, sumber_pemetaan: 'Penempatan Manual' });
        } else {
          perlu_penempatan_manual.push({ id_siswa: c.siswa.id_siswa, nisn: c.siswa.nisn, nis: c.siswa.nis, nama: c.siswa.nama, varian: c.siswa.id_varian_pilihan, kelas_asal: c.kelas_asal.nama_kelas, alasan: pemetaan_impor.length > 0 ? 'Tidak tercantum dalam berkas Excel kelas 8' : 'Menunggu impor Excel atau penempatan manual' });
        }
      }
    } else if (mode === '8_ke_9') {
      daftar_kelas_tujuan = kTujuan.daftarKelasTa.filter((k) => k.tingkat === '9');
      const k9ByRombel = new Map(daftar_kelas_tujuan.map((k) => [k.rombel, k]));
      for (const c of kumpulkan('8')) {
        if (sudahDiTujuan.has(c.siswa.id_siswa)) continue;
        const kMan = petaManual.has(c.siswa.id_siswa) ? kTujuan.petaKelasTaById[petaManual.get(c.siswa.id_siswa)] : null;
        if (kMan && kMan.tingkat === '9') {
          siap_diproses.push({ id_siswa: c.siswa.id_siswa, nisn: c.siswa.nisn, nis: c.siswa.nis, nama: c.siswa.nama, varian: c.siswa.id_varian_pilihan, kelas_asal: c.kelas_asal.nama_kelas, id_kelas_tujuan: kMan.id_kelas, kelas_tujuan: kMan.nama_kelas, sumber_pemetaan: 'Penempatan Manual' });
        } else if (c.kelas_7 && k9ByRombel.has(c.kelas_7.rombel)) {
          const k9 = k9ByRombel.get(c.kelas_7.rombel);
          siap_diproses.push({ id_siswa: c.siswa.id_siswa, nisn: c.siswa.nisn, nis: c.siswa.nis, nama: c.siswa.nama, varian: c.siswa.id_varian_pilihan, kelas_asal: c.kelas_asal.nama_kelas, id_kelas_tujuan: k9.id_kelas, kelas_tujuan: k9.nama_kelas, sumber_pemetaan: `Otomatis dari ${c.kelas_7.nama_kelas}` });
        } else {
          perlu_penempatan_manual.push({ id_siswa: c.siswa.id_siswa, nisn: c.siswa.nisn, nis: c.siswa.nis, nama: c.siswa.nama, varian: c.siswa.id_varian_pilihan, kelas_asal: c.kelas_asal.nama_kelas, alasan: !c.kelas_7 ? 'Siswa pindahan (tidak memiliki riwayat kelas 7)' : `Kelas tujuan 9${c.kelas_7.rombel} belum dibuat pada TA tujuan` });
        }
      }
    } else if (mode === '9_ke_lulus') {
      for (const c of kumpulkan('9')) {
        siap_diproses.push({ id_siswa: c.siswa.id_siswa, nisn: c.siswa.nisn, nis: c.siswa.nis, nama: c.siswa.nama, varian: c.siswa.id_varian_pilihan, kelas_asal: c.kelas_asal.nama_kelas, id_kelas_tujuan: '', kelas_tujuan: 'Lulus', sumber_pemetaan: 'Kelulusan tingkat 9' });
      }
    } else if (mode === 'manual') {
      daftar_kelas_tujuan = kTujuan.daftarKelasTa;
      for (const c of kumpulkan(tingkat_manual === 'semua' ? '' : tingkat_manual)) {
        if (sudahDiTujuan.has(c.siswa.id_siswa)) continue;
        const kMan = petaManual.has(c.siswa.id_siswa) ? kTujuan.petaKelasTaById[petaManual.get(c.siswa.id_siswa)] : null;
        if (kMan) {
          siap_diproses.push({ id_siswa: c.siswa.id_siswa, nisn: c.siswa.nisn, nis: c.siswa.nis, nama: c.siswa.nama, varian: c.siswa.id_varian_pilihan, kelas_asal: c.kelas_asal.nama_kelas, id_kelas_tujuan: kMan.id_kelas, kelas_tujuan: kMan.nama_kelas, sumber_pemetaan: 'Penempatan Manual' });
        } else {
          perlu_penempatan_manual.push({ id_siswa: c.siswa.id_siswa, nisn: c.siswa.nisn, nis: c.siswa.nis, nama: c.siswa.nama, varian: c.siswa.id_varian_pilihan, kelas_asal: c.kelas_asal.nama_kelas, alasan: 'Pilih kelas tujuan secara manual' });
        }
      }
    }

    const petaRing = {};
    for (const s of siap_diproses) {
      const k = s.kelas_tujuan || 'Lulus';
      if (!petaRing[k]) petaRing[k] = { nama_kelas_tujuan: k, jumlah: 0, varian: {}, asal: {} };
      petaRing[k].jumlah += 1;
      const v = s.varian || 'Belum dipilih';
      petaRing[k].varian[v] = (petaRing[k].varian[v] || 0) + 1;
      petaRing[k].asal[s.kelas_asal] = (petaRing[k].asal[s.kelas_asal] || 0) + 1;
    }
    const ringkasan_kelas = Object.values(petaRing).sort((a, b) => a.nama_kelas_tujuan.localeCompare(b.nama_kelas_tujuan)).map((g) => ({
      nama_kelas_tujuan: g.nama_kelas_tujuan,
      jumlah: g.jumlah,
      rincian_varian: Object.entries(g.varian).map(([k, v]) => `${k}: ${v}`).join(', '),
      daftar_asal: Object.entries(g.asal).sort().map(([k, v]) => `${k} (${v})`).join(', '),
      jumlah_jenis_varian: Object.keys(g.varian).length
    }));
    const peringatan_varian = mode === '9_ke_lulus' ? [] : ringkasan_kelas.filter((r) => r.jumlah_jenis_varian > 1).map((r) => `Kelas ${r.nama_kelas_tujuan} memiliki campuran varian (${r.rincian_varian}).`);

    return balasanSukses({ mode, id_ta_sumber, id_ta_tujuan, siap_diproses, perlu_penempatan_manual, galat_impor, peringatan_varian, ringkasan_kelas, daftar_kelas_tujuan });
  }

  if (aksi === 'eksekusiNaikKelas') {
    if (!punyaAkses(['admin'])) return balasanError('AKSES_DITOLAK', 'Akses ditolak.');
    const { id_ta_sumber, id_ta_tujuan, mode, daftar_penempatan = [], catatan = '' } = data;
    if (daftar_penempatan.length === 0) return balasanError('PENEMPATAN_KOSONG', 'Daftar penempatan kosong.');
    const idBatch = buatIdDemo('BCH');
    const hariIni = new Date().toISOString().slice(0, 10);
    const setIds = new Set(daftar_penempatan.map((p) => p.id_siswa));

    for (const r of db.riwayat_kelas) {
      if (setIds.has(r.id_siswa) && r.id_ta === id_ta_sumber && !r.tanggal_selesai) {
        r.tanggal_selesai = hariIni;
        r.catatan = `${r.catatan ? `${r.catatan} ` : ''}${mode === '9_ke_lulus' ? `[lulus:${idBatch}]` : `[tutup:${idBatch}]`}`;
        if (mode === '9_ke_lulus') r.id_batch = idBatch;
      }
    }
    if (mode === '9_ke_lulus') {
      for (const s of db.siswa) {
        if (setIds.has(s.id_siswa)) {
          s.status = 'lulus';
          s.tanggal_keluar = hariIni;
          s.catatan = `${s.catatan ? `${s.catatan} · ` : ''}Lulus (${catatan || idBatch})`;
        }
      }
    } else {
      for (const p of daftar_penempatan) {
        db.riwayat_kelas.push({
          id_siswa: p.id_siswa, id_ta: id_ta_tujuan, id_kelas: p.id_kelas_tujuan,
          tanggal_mulai: hariIni, tanggal_selesai: '', id_batch: idBatch,
          catatan: catatan || `Naik kelas ${mode.replace(/_/g, ' ')}`
        });
      }
    }
    db.log.push({
      waktu: new Date().toISOString().replace('T', ' ').slice(0, 19),
      id_pengguna: sesi.id_pengguna,
      aksi: 'NAIK_KELAS_BATCH',
      rincian: JSON.stringify({ id_batch: idBatch, mode, id_ta_sumber, id_ta_tujuan: mode === '9_ke_lulus' ? '' : id_ta_tujuan, jumlah: daftar_penempatan.length, oleh: sesi.nama_lengkap, catatan, id_siswa_list: [...setIds] })
    });
    simpanDbDemo(db);
    const listBatch = await prosesDemoBackend('ambilRiwayatBatchNaikKelas', token, {});
    return balasanSukses({ id_batch: idBatch, jumlah_diproses: daftar_penempatan.length, riwayat_batch: listBatch.data.daftar });
  }

  if (aksi === 'ambilRiwayatBatchNaikKelas') {
    if (!punyaAkses(['admin'])) return balasanError('AKSES_DITOLAK', 'Akses ditolak.');
    const petaTa = Object.fromEntries((db.tahun_ajaran || []).map((t) => [t.id_ta, t.nama]));
    const batalMap = {};
    for (const lg of db.log || []) {
      if (lg.aksi === 'BATAL_BATCH_NAIK_KELAS') {
        try { const b = JSON.parse(lg.rincian); batalMap[b.id_batch] = lg.waktu; } catch {}
      }
    }
    const daftar = [];
    for (let i = (db.log || []).length - 1; i >= 0; i--) {
      const lg = db.log[i];
      if (lg.aksi !== 'NAIK_KELAS_BATCH') continue;
      try {
        const info = JSON.parse(lg.rincian);
        const sudahBatal = Boolean(batalMap[info.id_batch]);
        daftar.push({
          id_batch: info.id_batch, mode: info.mode,
          id_ta_sumber: info.id_ta_sumber, nama_ta_sumber: petaTa[info.id_ta_sumber] || '-',
          id_ta_tujuan: info.id_ta_tujuan, nama_ta_tujuan: info.mode === '9_ke_lulus' ? 'Lulus' : (petaTa[info.id_ta_tujuan] || '-'),
          jumlah_siswa: info.jumlah, waktu: lg.waktu, oleh: info.oleh, catatan: info.catatan || '',
          status: sudahBatal ? 'dibatalkan' : 'aktif',
          bisa_dibatalkan: !sudahBatal,
          alasan_tidak_bisa: sudahBatal ? `Dibatalkan pada ${batalMap[info.id_batch]}` : ''
        });
      } catch {}
    }
    return balasanSukses({ daftar });
  }

  if (aksi === 'batalBatchNaikKelas') {
    if (!punyaAkses(['admin'])) return balasanError('AKSES_DITOLAK', 'Akses ditolak.');
    const idBatch = String(data.id_batch || '').trim();
    const lg = (db.log || []).find((l) => l.aksi === 'NAIK_KELAS_BATCH' && l.rincian.includes(idBatch));
    if (!lg) return balasanError('BATCH_TIDAK_DITEMUKAN', 'Batch tidak ditemukan.');
    const info = JSON.parse(lg.rincian);
    if (info.mode !== '9_ke_lulus' && info.id_ta_tujuan) {
      const kegTujuan = new Set((db.kegiatan || []).filter((k) => k.id_ta === info.id_ta_tujuan).map((k) => k.id_kegiatan));
      if ((db.nilai || []).some((n) => kegTujuan.has(n.id_kegiatan))) {
        return balasanError('BATAL_BATCH_DITOLAK', 'Batch tidak dapat dibatalkan karena sudah ada data nilai di tahun ajaran tujuan.');
      }
    }
    if (info.mode === '9_ke_lulus') {
      const setS = new Set(info.id_siswa_list || []);
      for (const s of db.siswa) {
        if (setS.has(s.id_siswa)) { s.status = 'aktif'; s.tanggal_keluar = ''; }
      }
      for (const r of db.riwayat_kelas) {
        if (r.id_batch === idBatch) {
          r.tanggal_selesai = '';
          r.id_batch = '';
          r.catatan = String(r.catatan || '').replace(`[lulus:${idBatch}]`, '').trim();
        }
      }
    } else {
      db.riwayat_kelas = db.riwayat_kelas.filter((r) => r.id_batch !== idBatch);
      for (const r of db.riwayat_kelas) {
        if (String(r.catatan || '').includes(`[tutup:${idBatch}]`)) {
          r.tanggal_selesai = '';
          r.catatan = r.catatan.replace(`[tutup:${idBatch}]`, '').trim();
        }
      }
    }
    db.log.push({ waktu: new Date().toISOString().replace('T', ' ').slice(0, 19), id_pengguna: sesi.id_pengguna, aksi: 'BATAL_BATCH_NAIK_KELAS', rincian: JSON.stringify({ id_batch: idBatch }) });
    simpanDbDemo(db);
    const listBatch = await prosesDemoBackend('ambilRiwayatBatchNaikKelas', token, {});
    return balasanSukses({ id_batch: idBatch, riwayat_batch: listBatch.data.daftar });
  }

  /* ========================================================================
     TAHAP 3A: KEGIATAN PENILAIAN, KKTP, PESERTA & PANEL STANDAR PENILAIAN
     ======================================================================== */

  const hariIniJakartaDemo = () => {
    try {
      return new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Jakarta' }).format(new Date());
    } catch {
      return new Date().toISOString().slice(0, 10);
    }
  };

  const normalisasiKegDemo = (k) => {
    const tp = Array.isArray(k.tingkat_peserta)
      ? k.tingkat_peserta.filter((t) => ['7', '8', '9'].includes(String(t)))
      : String(k.tingkat_peserta || '7,8,9').split(',').map((t) => t.trim()).filter((t) => ['7', '8', '9'].includes(t));
    const tingkatUnik = ['7', '8', '9'].filter((t) => tp.includes(t));
    return {
      id_kegiatan: String(k.id_kegiatan || ''),
      id_ta: String(k.id_ta || ''),
      jenis: String(k.jenis || ''),
      nama: String(k.nama || ''),
      semester: String(k.semester || '1') === '2' ? '2' : '1',
      status: ['draft', 'dibuka', 'dikunci', 'diarsipkan'].includes(String(k.status || '').toLowerCase())
        ? String(k.status).toLowerCase()
        : 'draft',
      tingkat_peserta: tingkatUnik.length > 0 ? tingkatUnik : ['7', '8', '9'],
      tanggal_buka: String(k.tanggal_buka || ''),
      tanggal_tutup: String(k.tanggal_tutup || ''),
      tanggal_dokumen: String(k.tanggal_dokumen || ''),
      mode_kktp: k.mode_kktp === 'per_mapel' ? 'per_mapel' : 'sekolah',
      kktp_sekolah: Number.isFinite(Number(k.kktp_sekolah)) ? Number(k.kktp_sekolah) : 75,
      tampil_kktp: k.tampil_kktp === undefined ? true : Boolean(k.tampil_kktp),
      dipublikasikan: Boolean(k.dipublikasikan),
      publikasi_buka: String(k.publikasi_buka || ''),
      publikasi_tutup: String(k.publikasi_tutup || ''),
      tampil_peringkat_siswa: Boolean(k.tampil_peringkat_siswa),
      tampil_pembanding_siswa: Boolean(k.tampil_pembanding_siswa),
      dikunci_pada: String(k.dikunci_pada || ''),
      alasan_buka: String(k.alasan_buka || '')
    };
  };

  const cekInputDiizinkanDemo = (keg) => {
    if (!punyaAkses(['guru'])) {
      return {
        diizinkan: false,
        kode: 'PERAN_TIDAK_BERHAK',
        pesan: 'Akun Anda tidak memiliki peran Guru atau Pengelola Penilaian untuk mengisi nilai.',
        mode: 'hanya_lihat'
      };
    }
    if (keg.status === 'draft') {
      return { diizinkan: false, kode: 'KEGIATAN_DRAFT', pesan: 'Kegiatan masih berstatus Draft. Nilai belum dapat diisi sebelum kegiatan dibuka.', mode: 'tertutup' };
    }
    if (keg.status === 'dikunci') {
      return { diizinkan: false, kode: 'KEGIATAN_DIKUNCI', pesan: 'Kegiatan telah dikunci. Pengisian atau perubahan nilai ditutup untuk semua peran sampai dibuka kembali.', mode: 'dikunci' };
    }
    if (keg.status === 'diarsipkan') {
      return { diizinkan: false, kode: 'KEGIATAN_DIARSIPKAN', pesan: 'Kegiatan sudah diarsipkan dan bersifat hanya-lihat.', mode: 'diarsipkan' };
    }
    if (punyaAkses(['standar_penilaian'])) {
      return { diizinkan: true, kode: 'OK_PENGELOLA', pesan: 'Input nilai diizinkan (Standar Penilaian/Admin tidak dibatasi jadwal tanggal selama kegiatan dibuka).', mode: 'pengelola' };
    }
    const hariIni = hariIniJakartaDemo();
    if (keg.tanggal_buka && hariIni < keg.tanggal_buka) {
      return { diizinkan: false, kode: 'BELUM_BUKA', pesan: `Jadwal input nilai guru baru dibuka pada tanggal ${keg.tanggal_buka} pukul 00:00 WIB.`, mode: 'menunggu_jadwal' };
    }
    if (keg.tanggal_tutup && hariIni > keg.tanggal_tutup) {
      return { diizinkan: false, kode: 'SUDAH_TUTUP', pesan: `Jendela input nilai guru sudah ditutup setelah tanggal ${keg.tanggal_tutup} pukul 23:59 WIB.`, mode: 'lewat_jadwal' };
    }
    return { diizinkan: true, kode: 'OK_GURU', pesan: 'Input nilai dibuka untuk guru dalam jendela jadwal yang berlaku.', mode: 'guru' };
  };

  const ambilPetaKktpDemo = (keg) => {
    const manual = {};
    for (const row of db.kktp_mapel || []) {
      if (row.id_kegiatan === keg.id_kegiatan) manual[row.id_slot] = Number(row.kktp);
    }
    const peta_slot = {};
    for (const sl of db.mapel_slot || []) {
      if (sl.id_ta === keg.id_ta && sl.aktif && keg.tingkat_peserta.includes(String(sl.tingkat))) {
        peta_slot[sl.id_slot] = (keg.mode_kktp === 'per_mapel' && manual[sl.id_slot] !== undefined)
          ? manual[sl.id_slot]
          : keg.kktp_sekolah;
      }
    }
    return { mode_kktp: keg.mode_kktp, kktp_sekolah: keg.kktp_sekolah, tampil_kktp: keg.tampil_kktp, peta_slot };
  };

  const hitungPesertaEfektifDemo = (keg) => {
    const tingkatSet = new Set(keg.tingkat_peserta);
    const kelasTarget = (db.kelas || []).filter((k) => k.id_ta === keg.id_ta && tingkatSet.has(String(k.tingkat)));
    const petaKelas = Object.fromEntries(kelasTarget.map((k) => [k.id_kelas, k]));
    const kelasSiswaTa = {};
    for (const rw of db.riwayat_kelas || []) {
      if (rw.id_ta === keg.id_ta && petaKelas[rw.id_kelas]) {
        kelasSiswaTa[rw.id_siswa] = petaKelas[rw.id_kelas];
      }
    }
    const petaManual = {};
    for (const mn of db.status_siswa_kegiatan || []) {
      if (mn.id_kegiatan === keg.id_kegiatan && ['ikut', 'susulan', 'tidak_terdaftar'].includes(mn.status)) {
        petaManual[mn.id_siswa] = mn.status;
      }
    }
    let tglDikunci = '';
    if (keg.status === 'dikunci' || keg.status === 'diarsipkan') {
      tglDikunci = keg.dikunci_pada ? String(keg.dikunci_pada).slice(0, 10) : (keg.tanggal_tutup || '');
    }

    const daftar = [];
    const ringkasan = { total: 0, ikut: 0, susulan: 0, tidak_terdaftar: 0, manual: 0 };

    for (const s of db.siswa || []) {
      const kls = kelasSiswaTa[s.id_siswa];
      if (!kls) continue;
      const stSiswa = s.status || 'aktif';
      const tglMasuk = s.tanggal_masuk || '';
      const tglKeluar = s.tanggal_keluar || '';

      let statusBawaan = 'ikut';
      let alasanBawaan = 'Siswa aktif pada tingkat peserta';

      if (stSiswa === 'keluar' || stSiswa === 'lulus') {
        if (!tglKeluar || !keg.tanggal_buka || tglKeluar < keg.tanggal_buka) {
          statusBawaan = 'tidak_terdaftar';
          alasanBawaan = stSiswa === 'lulus'
            ? 'Siswa sudah berstatus lulus sebelum kegiatan dibuka'
            : `Siswa keluar sebelum kegiatan dibuka (${tglKeluar || 'tanpa tanggal keluar'})`;
        } else if (tglDikunci && tglMasuk && tglMasuk > tglDikunci) {
          statusBawaan = 'tidak_terdaftar';
          alasanBawaan = `Siswa masuk setelah kegiatan dikunci (${tglDikunci})`;
        } else {
          statusBawaan = 'ikut';
          alasanBawaan = `Siswa masih aktif saat kegiatan dibuka (keluar ${tglKeluar})`;
        }
      } else if (tglDikunci && tglMasuk && tglMasuk > tglDikunci) {
        statusBawaan = 'tidak_terdaftar';
        alasanBawaan = `Siswa masuk setelah kegiatan dikunci (${tglDikunci})`;
      } else if (tglMasuk && keg.tanggal_buka && tglMasuk > keg.tanggal_buka) {
        statusBawaan = 'ikut';
        alasanBawaan = `Siswa masuk saat kegiatan masih dibuka (${tglMasuk})`;
      }

      const statusManual = petaManual[s.id_siswa] || '';
      const statusEfektif = statusManual || statusBawaan;
      ringkasan.total += 1;
      if (statusEfektif === 'ikut') ringkasan.ikut += 1;
      else if (statusEfektif === 'susulan') ringkasan.susulan += 1;
      else ringkasan.tidak_terdaftar += 1;
      if (statusManual) ringkasan.manual += 1;

      daftar.push({
        id_siswa: s.id_siswa,
        nisn: s.nisn || '',
        nis: s.nis || '',
        nama: s.nama || '',
        jenis_kelamin: s.jenis_kelamin || '',
        id_kelas: kls.id_kelas,
        nama_kelas: kls.nama_kelas,
        tingkat: kls.tingkat,
        id_varian_pilihan: s.id_varian_pilihan || '',
        status_siswa: stSiswa,
        tanggal_masuk: tglMasuk,
        tanggal_keluar: tglKeluar,
        status_bawaan: statusBawaan,
        alasan_bawaan: alasanBawaan,
        status_manual: statusManual,
        status_efektif: statusEfektif,
        sumber_status: statusManual ? 'manual' : 'otomatis'
      });
    }

    daftar.sort((a, b) => a.nama_kelas.localeCompare(b.nama_kelas) || a.nama.localeCompare(b.nama));
    return {
      kegiatan: keg,
      kelas: [...kelasTarget].sort((a, b) => a.nama_kelas.localeCompare(b.nama_kelas)),
      daftar,
      ringkasan
    };
  };

  const susunSlotPerTingkatDemo = (idTa) => {
    const peta = { '7': [], '8': [], '9': [] };
    for (const s of db.mapel_slot || []) {
      if (s.id_ta === idTa && s.aktif && peta[s.tingkat]) {
        peta[s.tingkat].push({
          id_slot: s.id_slot,
          tingkat: s.tingkat,
          kode: s.kode,
          nama: s.nama,
          singkatan: s.singkatan || s.nama,
          urutan: Number(s.urutan) || 0
        });
      }
    }
    ['7', '8', '9'].forEach((t) => peta[t].sort((a, b) => a.urutan - b.urutan));
    return peta;
  };

  if (aksi === 'ambilPanelStandarPenilaian') {
    if (!punyaAkses(['admin', 'standar_penilaian'])) return balasanError('AKSES_DITOLAK', 'Hanya Standar Penilaian dan Admin yang dapat membuka Panel Standar Penilaian.');
    const taAktif = (db.tahun_ajaran || []).find((t) => t.aktif) || (db.tahun_ajaran || [])[0] || null;
    const idTa = String(data.id_ta || (taAktif ? taAktif.id_ta : '')).trim();
    const semuaKeg = (db.kegiatan || []).map(normalisasiKegDemo).filter((k) => !idTa || k.id_ta === idTa);
    const ringkasan_status = { total: semuaKeg.length, dibuka: 0, draft: 0, dikunci: 0, diarsipkan: 0 };
    const kegiatan = [];
    for (const k of semuaKeg) {
      if (ringkasan_status[k.status] !== undefined) ringkasan_status[k.status] += 1;
      const pInfo = hitungPesertaEfektifDemo(k);
      const kInfo = ambilPetaKktpDemo(k);
      kegiatan.push({
        ...k,
        peta_kktp_slot: kInfo.peta_slot,
        ringkasan_peserta: pInfo.ringkasan,
        izin_input_saat_ini: cekInputDiizinkanDemo(k)
      });
    }
    kegiatan.reverse();
    const jumlah_siswa_aktif = (db.siswa || []).filter((s) => (s.status || 'aktif') === 'aktif').length;
    return balasanSukses({
      id_ta: idTa,
      tahun_ajaran_aktif: taAktif,
      tahun_ajaran: db.tahun_ajaran || [],
      jumlah_siswa_aktif,
      ringkasan_status,
      kegiatan
    });
  }

  if (aksi === 'ambilDaftarKegiatan') {
    if (!punyaAkses(['admin', 'standar_penilaian', 'guru', 'kepsek'])) return balasanError('AKSES_DITOLAK', 'Akses ditolak.');
    const taAktif = (db.tahun_ajaran || []).find((t) => t.aktif) || (db.tahun_ajaran || [])[0] || null;
    const idTa = String(data.id_ta || (taAktif ? taAktif.id_ta : '')).trim();
    const boleh_kelola = punyaAkses(['standar_penilaian']);

    const daftar = (db.kegiatan || [])
      .map(normalisasiKegDemo)
      .filter((k) => (!idTa || k.id_ta === idTa) && (boleh_kelola || k.status !== 'draft'))
      .map((k) => {
        const pInfo = hitungPesertaEfektifDemo(k);
        const kInfo = ambilPetaKktpDemo(k);
        return {
          ...k,
          peta_kktp_slot: kInfo.peta_slot,
          ringkasan_peserta: pInfo.ringkasan,
          izin_input_saat_ini: cekInputDiizinkanDemo(k)
        };
      })
      .reverse();

    const daftarJenis = String(db.pengaturan.jenis_kegiatan || 'ASLM,ASAS,ASAT,Lainnya')
      .split(',')
      .map((x) => x.trim())
      .filter(Boolean);

    return balasanSukses({
      id_ta: idTa,
      tahun_ajaran: db.tahun_ajaran || [],
      boleh_kelola,
      pengaturan_kegiatan: {
        daftar_jenis: daftarJenis.length > 0 ? daftarJenis : ['ASLM', 'ASAS', 'ASAT', 'Lainnya'],
        kktp_sekolah_default: parseInt(db.pengaturan.kktp_sekolah_default || '75', 10) || 75
      },
      slot_per_tingkat: susunSlotPerTingkatDemo(idTa),
      daftar
    });
  }

  if (aksi === 'simpanKegiatan') {
    if (!punyaAkses(['admin', 'standar_penilaian'])) return balasanError('AKSES_DITOLAK', 'Hanya Standar Penilaian dan Admin yang dapat mengelola kegiatan.');
    const idKegiatan = String(data.id_kegiatan || '').trim();
    const taAktif = (db.tahun_ajaran || []).find((t) => t.aktif) || (db.tahun_ajaran || [])[0] || null;
    const idTa = String(data.id_ta || (taAktif ? taAktif.id_ta : '')).trim();
    const jenis = String(data.jenis || '').trim();
    const nama = String(data.nama || '').trim();
    const semester = String(data.semester || '1').trim() === '2' ? '2' : '1';
    const tingkatArr = ['7', '8', '9'].filter((t) => Array.isArray(data.tingkat_peserta) && data.tingkat_peserta.map(String).includes(t));
    const tanggal_buka = String(data.tanggal_buka || '').trim();
    const tanggal_tutup = String(data.tanggal_tutup || '').trim();
    const tanggal_dokumen = String(data.tanggal_dokumen || tanggal_tutup).trim();
    const mode_kktp = data.mode_kktp === 'per_mapel' ? 'per_mapel' : 'sekolah';
    const kktp_sekolah = Number(data.kktp_sekolah);
    const tampil_kktp = data.tampil_kktp === undefined ? true : Boolean(data.tampil_kktp);
    const dipublikasikan = Boolean(data.dipublikasikan);
    const publikasi_buka = String(data.publikasi_buka || '').trim();
    const publikasi_tutup = String(data.publikasi_tutup || '').trim();
    const tampil_peringkat_siswa = Boolean(data.tampil_peringkat_siswa);
    const tampil_pembanding_siswa = Boolean(data.tampil_pembanding_siswa);
    const kktp_mapel = data.kktp_mapel && typeof data.kktp_mapel === 'object' ? data.kktp_mapel : {};

    if (!idTa || !jenis || !nama) return balasanError('VALIDASI_GAGAL', 'Tahun ajaran, jenis, dan nama kegiatan wajib diisi.');
    if (tingkatArr.length === 0) return balasanError('TINGKAT_WAJIB', 'Pilih minimal satu tingkat peserta.');
    if (!tanggal_buka || !tanggal_tutup || tanggal_buka > tanggal_tutup) return balasanError('JADWAL_SALAH', 'Tanggal buka dan tutup input wajib diisi dan valid.');
    if (publikasi_buka && publikasi_tutup && publikasi_buka > publikasi_tutup) return balasanError('JADWAL_PUBLIKASI_SALAH', 'Tanggal publikasi buka tidak boleh melebihi tanggal tutup.');
    if (!Number.isInteger(kktp_sekolah) || kktp_sekolah < 0 || kktp_sekolah > 100) return balasanError('KKTP_SALAH', 'KKTP sekolah harus bilangan bulat 0–100.');

    const idxAda = (db.kegiatan || []).findIndex((k) => k.id_kegiatan === idKegiatan);
    let idTarget = idKegiatan;
    if (idxAda !== -1) {
      if (db.kegiatan[idxAda].status === 'diarsipkan') return balasanError('KEGIATAN_DIARSIPKAN', 'Kegiatan arsip tidak dapat diubah.');
      db.kegiatan[idxAda] = {
        ...db.kegiatan[idxAda],
        id_ta: idTa,
        jenis,
        nama,
        semester,
        tingkat_peserta: tingkatArr,
        tanggal_buka,
        tanggal_tutup,
        tanggal_dokumen,
        mode_kktp,
        kktp_sekolah,
        tampil_kktp,
        dipublikasikan,
        publikasi_buka,
        publikasi_tutup,
        tampil_peringkat_siswa,
        tampil_pembanding_siswa
      };
    } else {
      idTarget = buatIdDemo('KEG');
      db.kegiatan.push({
        id_kegiatan: idTarget,
        id_ta: idTa,
        jenis,
        nama,
        semester,
        status: 'draft',
        tingkat_peserta: tingkatArr,
        tanggal_buka,
        tanggal_tutup,
        tanggal_dokumen,
        mode_kktp,
        kktp_sekolah,
        tampil_kktp,
        dipublikasikan,
        publikasi_buka,
        publikasi_tutup,
        tampil_peringkat_siswa,
        tampil_pembanding_siswa,
        dikunci_pada: '',
        alasan_buka: ''
      });
    }

    db.kktp_mapel = (db.kktp_mapel || []).filter((r) => r.id_kegiatan !== idTarget);
    if (mode_kktp === 'per_mapel') {
      for (const sl of db.mapel_slot || []) {
        if (sl.id_ta === idTa && sl.aktif && tingkatArr.includes(String(sl.tingkat))) {
          const val = kktp_mapel[sl.id_slot] !== undefined ? Number(kktp_mapel[sl.id_slot]) : kktp_sekolah;
          if (!Number.isInteger(val) || val < 0 || val > 100) {
            return balasanError('KKTP_MAPEL_SALAH', `KKTP mapel ${sl.nama} (Kelas ${sl.tingkat}) harus bilangan bulat 0–100.`);
          }
          db.kktp_mapel.push({ id_kegiatan: idTarget, id_slot: sl.id_slot, kktp: val });
        }
      }
    }

    // Tambahkan jenis baru ke pengaturan.jenis_kegiatan
    const jenisList = String(db.pengaturan.jenis_kegiatan || '').split(',').map((x) => x.trim()).filter(Boolean);
    if (!jenisList.some((x) => x.toLowerCase() === jenis.toLowerCase())) {
      jenisList.push(jenis);
      db.pengaturan.jenis_kegiatan = jenisList.join(',');
    }

    db.log.push({ waktu: new Date().toISOString().replace('T', ' ').slice(0, 19), id_pengguna: sesi.id_pengguna, aksi: idxAda !== -1 ? 'UBAH_KEGIATAN' : 'TAMBAH_KEGIATAN', rincian: nama });
    simpanDbDemo(db);
    const resList = await prosesDemoBackend('ambilDaftarKegiatan', token, { id_ta: idTa });
    resList.data.id_kegiatan_tersimpan = idTarget;
    return resList;
  }

  if (aksi === 'duplikatKegiatan') {
    if (!punyaAkses(['admin', 'standar_penilaian'])) return balasanError('AKSES_DITOLAK', 'Hanya Standar Penilaian dan Admin yang dapat menduplikasi kegiatan.');
    const sumber = (db.kegiatan || []).find((k) => k.id_kegiatan === String(data.id_kegiatan_sumber || '').trim());
    if (!sumber) return balasanError('KEGIATAN_TIDAK_DITEMUKAN', 'Kegiatan sumber tidak ditemukan.');
    const idTaTujuan = String(data.id_ta_tujuan || sumber.id_ta).trim();
    const namaBaru = String(data.nama_baru || `${sumber.nama} (Salinan)`).trim();
    if (!namaBaru) return balasanError('NAMA_WAJIB', 'Nama kegiatan salinan wajib diisi.');
    const idBaru = buatIdDemo('KEG');
    const normSumber = normalisasiKegDemo(sumber);
    db.kegiatan.push({
      ...normSumber,
      id_kegiatan: idBaru,
      id_ta: idTaTujuan,
      nama: namaBaru,
      status: 'draft',
      dipublikasikan: false,
      publikasi_buka: '',
      publikasi_tutup: '',
      dikunci_pada: '',
      alasan_buka: ''
    });
    if (normSumber.mode_kktp === 'per_mapel') {
      const kktpSumber = (db.kktp_mapel || []).filter((r) => r.id_kegiatan === normSumber.id_kegiatan);
      if (idTaTujuan === normSumber.id_ta) {
        for (const ks of kktpSumber) db.kktp_mapel.push({ id_kegiatan: idBaru, id_slot: ks.id_slot, kktp: ks.kktp });
      } else {
        const slotS = Object.fromEntries((db.mapel_slot || []).filter((s) => s.id_ta === normSumber.id_ta).map((s) => [s.id_slot, `${s.tingkat}|${String(s.kode).toUpperCase()}`]));
        const slotT = Object.fromEntries((db.mapel_slot || []).filter((s) => s.id_ta === idTaTujuan && s.aktif).map((s) => [`${s.tingkat}|${String(s.kode).toUpperCase()}`, s.id_slot]));
        for (const ks of kktpSumber) {
          const targetId = slotT[slotS[ks.id_slot]];
          if (targetId) db.kktp_mapel.push({ id_kegiatan: idBaru, id_slot: targetId, kktp: ks.kktp });
        }
      }
    }
    db.log.push({ waktu: new Date().toISOString().replace('T', ' ').slice(0, 19), id_pengguna: sesi.id_pengguna, aksi: 'DUPLIKAT_KEGIATAN', rincian: `${normSumber.nama} -> ${namaBaru}` });
    simpanDbDemo(db);
    const resList = await prosesDemoBackend('ambilDaftarKegiatan', token, { id_ta: idTaTujuan });
    resList.data.id_kegiatan_tersimpan = idBaru;
    return resList;
  }

  if (aksi === 'ubahStatusKegiatan') {
    if (!punyaAkses(['admin', 'standar_penilaian'])) return balasanError('AKSES_DITOLAK', 'Hanya Standar Penilaian dan Admin yang dapat mengubah status kegiatan.');
    const idKegiatan = String(data.id_kegiatan || '').trim();
    const statusBaru = String(data.status_baru || '').trim().toLowerCase();
    const alasan = String(data.alasan || '').trim();
    const target = (db.kegiatan || []).find((k) => k.id_kegiatan === idKegiatan);
    if (!target) return balasanError('KEGIATAN_TIDAK_DITEMUKAN', 'Kegiatan tidak ditemukan.');
    if (statusBaru === 'diarsipkan') return balasanError('BELUM_TERSEDIA', 'Status "diarsipkan" dikelola pada modul Arsip Tahap 6.');
    if (!['draft', 'dibuka', 'dikunci'].includes(statusBaru)) return balasanError('STATUS_TIDAK_VALID', 'Status tidak valid.');
    const statusLama = target.status || 'draft';
    if (statusLama === 'diarsipkan') return balasanError('KEGIATAN_DIARSIPKAN', 'Kegiatan arsip tidak dapat diubah.');
    if (statusLama === 'draft' && statusBaru !== 'dibuka') return balasanError('TRANSISI_TIDAK_SAH', 'Kegiatan Draft harus dibuka terlebih dahulu.');
    if (statusLama === 'dikunci' && statusBaru !== 'dibuka') return balasanError('TRANSISI_TIDAK_SAH', 'Kegiatan dikunci hanya dapat dibuka kembali dengan alasan.');
    if (statusLama === 'dikunci' && statusBaru === 'dibuka' && alasan.length < 5) {
      return balasanError('ALASAN_WAJIB', 'Membuka kunci kegiatan wajib mencantumkan alasan (minimal 5 karakter).');
    }
    target.status = statusBaru;
    if (statusBaru === 'dikunci') {
      target.dikunci_pada = new Date().toISOString().replace('T', ' ').slice(0, 19);
    } else if (statusLama === 'dikunci' && statusBaru === 'dibuka') {
      target.dikunci_pada = '';
      target.alasan_buka = alasan;
    }
    db.log.push({ waktu: new Date().toISOString().replace('T', ' ').slice(0, 19), id_pengguna: sesi.id_pengguna, aksi: 'UBAH_STATUS_KEGIATAN', rincian: `${target.nama}: ${statusLama} -> ${statusBaru}${alasan ? ` (${alasan})` : ''}` });
    simpanDbDemo(db);
    return prosesDemoBackend('ambilDaftarKegiatan', token, { id_ta: target.id_ta });
  }

  if (aksi === 'ambilPesertaKegiatan') {
    if (!punyaAkses(['admin', 'standar_penilaian'])) return balasanError('AKSES_DITOLAK', 'Hanya Standar Penilaian dan Admin yang dapat mengelola peserta kegiatan.');
    const keg = (db.kegiatan || []).find((k) => k.id_kegiatan === String(data.id_kegiatan || '').trim());
    if (!keg) return balasanError('KEGIATAN_TIDAK_DITEMUKAN', 'Kegiatan tidak ditemukan.');
    return balasanSukses(hitungPesertaEfektifDemo(normalisasiKegDemo(keg)));
  }

  if (aksi === 'simpanStatusPesertaKegiatan') {
    if (!punyaAkses(['admin', 'standar_penilaian'])) return balasanError('AKSES_DITOLAK', 'Hanya Standar Penilaian dan Admin yang dapat mengubah peserta kegiatan.');
    const keg = (db.kegiatan || []).find((k) => k.id_kegiatan === String(data.id_kegiatan || '').trim());
    if (!keg) return balasanError('KEGIATAN_TIDAK_DITEMUKAN', 'Kegiatan tidak ditemukan.');
    if (keg.status === 'diarsipkan') return balasanError('KEGIATAN_DIARSIPKAN', 'Kegiatan arsip tidak dapat diubah.');
    const perubahan = Array.isArray(data.perubahan) ? data.perubahan : [];
    if (perubahan.length === 0) return balasanError('TIDAK_ADA_PERUBAHAN', 'Tidak ada perubahan status peserta.');

    const petaUbah = {};
    for (const item of perubahan) {
      const st = String(item.status || '').trim().toLowerCase();
      if (st !== '' && st !== 'otomatis' && !['ikut', 'susulan', 'tidak_terdaftar'].includes(st)) {
        return balasanError('STATUS_PESERTA_SALAH', `Status peserta "${st}" tidak valid.`);
      }
      petaUbah[item.id_siswa] = st === 'otomatis' ? '' : st;
    }

    db.status_siswa_kegiatan = (db.status_siswa_kegiatan || []).filter(
      (r) => !(r.id_kegiatan === keg.id_kegiatan && Object.prototype.hasOwnProperty.call(petaUbah, r.id_siswa))
    );
    for (const [idS, stBaru] of Object.entries(petaUbah)) {
      if (stBaru) db.status_siswa_kegiatan.push({ id_kegiatan: keg.id_kegiatan, id_siswa: idS, status: stBaru });
    }
    db.log.push({ waktu: new Date().toISOString().replace('T', ' ').slice(0, 19), id_pengguna: sesi.id_pengguna, aksi: 'UBAH_PESERTA_KEGIATAN', rincian: `${keg.nama}: ${Object.keys(petaUbah).length} siswa diperbarui` });
    simpanDbDemo(db);
    return balasanSukses(hitungPesertaEfektifDemo(normalisasiKegDemo(keg)));
  }

  if (aksi === 'cekIzinInputKegiatan') {
    const keg = (db.kegiatan || []).find((k) => k.id_kegiatan === String(data.id_kegiatan || '').trim());
    if (!keg) return balasanError('KEGIATAN_TIDAK_DITEMUKAN', 'Kegiatan tidak ditemukan.');
    const norm = normalisasiKegDemo(keg);
    return balasanSukses({
      id_kegiatan: norm.id_kegiatan,
      status_kegiatan: norm.status,
      waktu_server: new Date().toISOString().replace('T', ' ').slice(0, 19),
      izin: cekInputDiizinkanDemo(norm)
    });
  }

  return balasanError('AKSI_TIDAK_DIKENAL', `Aksi "${aksi}" tidak dikenali.`);
}
