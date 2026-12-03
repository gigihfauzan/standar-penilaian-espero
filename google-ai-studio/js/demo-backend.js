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
  jenis_kegiatan: 'ASLM,ASAS,ASAT,Lainnya',
  laporan_kertas_default: 'F4',
  laporan_tampil_logo_default: 'tidak',
  laporan_tampil_alamat_default: 'tidak',
  laporan_nomor_halaman_default: 'ya',
  laporan_tanda_varian_default: 'ya',
  laporan_tampil_peringkat_siswa_default: 'ya',
  laporan_tampil_pembanding_siswa_default: 'ya',
  wajib_pin_siswa: 'tidak',
  mode_pemeliharaan: 'tidak',
  pesan_pemeliharaan: 'Sistem E-Nilai sedang dalam pemeliharaan atau pemulihan data oleh Admin. Silakan coba kembali beberapa saat lagi.',
  id_folder_induk_drive: 'DRV_DEMO_INDUK',
  id_folder_arsip_drive: 'DRV_DEMO_ARSIP',
  id_folder_backup_drive: 'DRV_DEMO_BACKUP',
  backup_jadwal_aktif: 'tidak',
  backup_jadwal_frekuensi: 'mingguan',
  backup_jadwal_hari: 'MINGGU',
  backup_jadwal_jam: '2',
  backup_retensi_jumlah: '12'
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
    { id_penugasan: 'TUG_DEMO_2', id_ta: 'TA_2026_2027', id_pengguna: 'USR_DEMO_03', id_varian: 'VAR_26_7_IND_0', id_kelas: 'KLS_26_7B' },
    { id_penugasan: 'TUG_DEMO_3', id_ta: 'TA_2026_2027', id_pengguna: 'USR_DEMO_03', id_varian: 'VAR_26_9_SBK_0', id_kelas: 'KLS_26_9A' },
    { id_penugasan: 'TUG_DEMO_4', id_ta: 'TA_2026_2027', id_pengguna: 'USR_DEMO_02', id_varian: 'VAR_26_7_MTK_0', id_kelas: 'KLS_26_7A' }
  ];

  const seedSiswaDanRiwayat = buatSeedSiswaDemo();
  const seedKegiatan = buatSeedKegiatanDemo();
  const seedNilai = buatSeedNilaiDemo();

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
    nilai: seedNilai.nilai,
    status_input: seedNilai.status_input,
    _seed_nilai_v4: true,
    riwayat_nilai: [],
    sesi: {},
    gagal_login: {},
    log: [],
    log_cek_nilai: [],
    gagal_cek_nilai: { per_id: {}, global: { jumlah: 0, blokir_sampai: 0 } },
    sesi_siswa: {},
    arsip: [],
    backup: [],
    _drive_files: {},
    _unggah_chunk: {},
    _sesi_restore: null,
    _akses_drive: {
      akun_eksekutor: 'operator.enilai@belajar.id',
      spreadsheet: {
        id: 'SS_DEMO_ENILAI',
        nama: 'Database E-Nilai SMPN 1 Nusantara',
        url: '#demo-spreadsheet',
        pemilik: 'admin.sekolah@belajar.id',
        editors: ['admin.sekolah@belajar.id'],
        viewers: []
      },
      folder_induk: {
        id: 'DRV_DEMO_INDUK',
        nama: 'E-Nilai',
        url: '#demo-folder-enilai',
        pemilik: 'admin.sekolah@belajar.id',
        editors: ['admin.sekolah@belajar.id'],
        viewers: []
      },
      folder_arsip: {
        id: 'DRV_DEMO_ARSIP',
        nama: 'ARSIP',
        url: '#demo-folder-arsip',
        pemilik: 'admin.sekolah@belajar.id',
        editors: ['admin.sekolah@belajar.id', 'standar.penilaian@belajar.id'],
        viewers: ['kepsek@belajar.id']
      },
      folder_backup: {
        id: 'DRV_DEMO_BACKUP',
        nama: 'BACKUP',
        url: '#demo-folder-backup',
        pemilik: 'admin.sekolah@belajar.id',
        editors: ['admin.sekolah@belajar.id'],
        viewers: []
      }
    }
  };
  localStorage.setItem(KUNCI_DB_DEMO, JSON.stringify(db));
  return db;
}

function buatSeedNilaiDemo() {
  const waktu = new Date().toISOString().replace('T', ' ').slice(0, 19);
  const keg = 'KEG_DEMO_ASLM_1';
  const nilai = [
    // Kelas 7A: MTK sudah Final, IND dan SBK masih Draft (termasuk seri 250/235 & nilai < KKTP 75)
    { id_kegiatan: keg, id_siswa: 'SIS_DEMO_7_1', id_varian: 'VAR_26_7_IND_0', nilai: 88, status: 'draft', sumber: 'guru', diinput_oleh: 'USR_DEMO_03', atas_nama: '', waktu },
    { id_kegiatan: keg, id_siswa: 'SIS_DEMO_7_1', id_varian: 'VAR_26_7_MTK_0', nilai: 82, status: 'final', sumber: 'guru', diinput_oleh: 'USR_DEMO_02', atas_nama: '', waktu },
    { id_kegiatan: keg, id_siswa: 'SIS_DEMO_7_1', id_varian: 'VAR_26_7_SBK_0', nilai: 90, status: 'draft', sumber: 'guru', diinput_oleh: 'USR_DEMO_02', atas_nama: '', waktu },

    { id_kegiatan: keg, id_siswa: 'SIS_DEMO_7_2', id_varian: 'VAR_26_7_IND_0', nilai: 76, status: 'draft', sumber: 'guru', diinput_oleh: 'USR_DEMO_03', atas_nama: '', waktu },
    { id_kegiatan: keg, id_siswa: 'SIS_DEMO_7_2', id_varian: 'VAR_26_7_MTK_0', nilai: 80, status: 'final', sumber: 'guru', diinput_oleh: 'USR_DEMO_02', atas_nama: '', waktu },
    { id_kegiatan: keg, id_siswa: 'SIS_DEMO_7_2', id_varian: 'VAR_26_7_SBK_0', nilai: 84, status: 'draft', sumber: 'guru', diinput_oleh: 'USR_DEMO_02', atas_nama: '', waktu },

    { id_kegiatan: keg, id_siswa: 'SIS_DEMO_7_3', id_varian: 'VAR_26_7_IND_0', nilai: 80, status: 'draft', sumber: 'guru', diinput_oleh: 'USR_DEMO_03', atas_nama: '', waktu },
    { id_kegiatan: keg, id_siswa: 'SIS_DEMO_7_3', id_varian: 'VAR_26_7_MTK_0', nilai: 70, status: 'final', sumber: 'guru', diinput_oleh: 'USR_DEMO_02', atas_nama: '', waktu },
    { id_kegiatan: keg, id_siswa: 'SIS_DEMO_7_3', id_varian: 'VAR_26_7_SBK_0', nilai: 90, status: 'draft', sumber: 'guru', diinput_oleh: 'USR_DEMO_02', atas_nama: '', waktu },

    // Kelas 7B: SIS_DEMO_7_4 jumlah 240 (seri paralel dengan 7_2 dan 7_3!), SIS_DEMO_7_6 belum lengkap (SBK kosong)
    { id_kegiatan: keg, id_siswa: 'SIS_DEMO_7_4', id_varian: 'VAR_26_7_IND_0', nilai: 82, status: 'final', sumber: 'guru', diinput_oleh: 'USR_DEMO_03', atas_nama: '', waktu },
    { id_kegiatan: keg, id_siswa: 'SIS_DEMO_7_4', id_varian: 'VAR_26_7_MTK_0', nilai: 78, status: 'final', sumber: 'guru', diinput_oleh: 'USR_DEMO_02', atas_nama: '', waktu },
    { id_kegiatan: keg, id_siswa: 'SIS_DEMO_7_4', id_varian: 'VAR_26_7_SBK_0', nilai: 80, status: 'final', sumber: 'guru', diinput_oleh: 'USR_DEMO_02', atas_nama: '', waktu },

    { id_kegiatan: keg, id_siswa: 'SIS_DEMO_7_5', id_varian: 'VAR_26_7_IND_0', nilai: 74, status: 'final', sumber: 'guru', diinput_oleh: 'USR_DEMO_03', atas_nama: '', waktu },
    { id_kegiatan: keg, id_siswa: 'SIS_DEMO_7_5', id_varian: 'VAR_26_7_MTK_0', nilai: 68, status: 'final', sumber: 'guru', diinput_oleh: 'USR_DEMO_02', atas_nama: '', waktu },
    { id_kegiatan: keg, id_siswa: 'SIS_DEMO_7_5', id_varian: 'VAR_26_7_SBK_0', nilai: 78, status: 'final', sumber: 'guru', diinput_oleh: 'USR_DEMO_02', atas_nama: '', waktu },

    { id_kegiatan: keg, id_siswa: 'SIS_DEMO_7_6', id_varian: 'VAR_26_7_IND_0', nilai: 85, status: 'final', sumber: 'guru', diinput_oleh: 'USR_DEMO_03', atas_nama: '', waktu },
    { id_kegiatan: keg, id_siswa: 'SIS_DEMO_7_6', id_varian: 'VAR_26_7_MTK_0', nilai: 81, status: 'final', sumber: 'guru', diinput_oleh: 'USR_DEMO_02', atas_nama: '', waktu },

    // Kelas 7E (Prakarya): 7_7 & 7_8 terisi lengkap, 7_9 belum ada nilai sama sekali
    { id_kegiatan: keg, id_siswa: 'SIS_DEMO_7_7', id_varian: 'VAR_26_7_IND_0', nilai: 91, status: 'final', sumber: 'impor', diinput_oleh: 'USR_DEMO_02', atas_nama: '', waktu },
    { id_kegiatan: keg, id_siswa: 'SIS_DEMO_7_7', id_varian: 'VAR_26_7_MTK_0', nilai: 86, status: 'final', sumber: 'impor', diinput_oleh: 'USR_DEMO_02', atas_nama: '', waktu },
    { id_kegiatan: keg, id_siswa: 'SIS_DEMO_7_7', id_varian: 'VAR_26_7_SBK_1', nilai: 88, status: 'final', sumber: 'impor', diinput_oleh: 'USR_DEMO_02', atas_nama: '', waktu },

    { id_kegiatan: keg, id_siswa: 'SIS_DEMO_7_8', id_varian: 'VAR_26_7_IND_0', nilai: 77, status: 'final', sumber: 'impor', diinput_oleh: 'USR_DEMO_02', atas_nama: '', waktu },
    { id_kegiatan: keg, id_siswa: 'SIS_DEMO_7_8', id_varian: 'VAR_26_7_MTK_0', nilai: 72, status: 'final', sumber: 'impor', diinput_oleh: 'USR_DEMO_02', atas_nama: '', waktu },
    { id_kegiatan: keg, id_siswa: 'SIS_DEMO_7_8', id_varian: 'VAR_26_7_SBK_1', nilai: 83, status: 'final', sumber: 'impor', diinput_oleh: 'USR_DEMO_02', atas_nama: '', waktu },

    // Kelas 8A & 8E
    { id_kegiatan: keg, id_siswa: 'SIS_DEMO_8_1', id_varian: 'VAR_26_8_IND_0', nilai: 84, status: 'final', sumber: 'impor', diinput_oleh: 'USR_DEMO_02', atas_nama: '', waktu },
    { id_kegiatan: keg, id_siswa: 'SIS_DEMO_8_1', id_varian: 'VAR_26_8_MTK_0', nilai: 79, status: 'final', sumber: 'impor', diinput_oleh: 'USR_DEMO_02', atas_nama: '', waktu },
    { id_kegiatan: keg, id_siswa: 'SIS_DEMO_8_1', id_varian: 'VAR_26_8_SBK_0', nilai: 87, status: 'final', sumber: 'impor', diinput_oleh: 'USR_DEMO_02', atas_nama: '', waktu },

    { id_kegiatan: keg, id_siswa: 'SIS_DEMO_8_2', id_varian: 'VAR_26_8_IND_0', nilai: 73, status: 'final', sumber: 'impor', diinput_oleh: 'USR_DEMO_02', atas_nama: '', waktu },
    { id_kegiatan: keg, id_siswa: 'SIS_DEMO_8_2', id_varian: 'VAR_26_8_MTK_0', nilai: 75, status: 'final', sumber: 'impor', diinput_oleh: 'USR_DEMO_02', atas_nama: '', waktu },
    { id_kegiatan: keg, id_siswa: 'SIS_DEMO_8_2', id_varian: 'VAR_26_8_SBK_0', nilai: 81, status: 'final', sumber: 'impor', diinput_oleh: 'USR_DEMO_02', atas_nama: '', waktu },

    { id_kegiatan: keg, id_siswa: 'SIS_DEMO_8_5', id_varian: 'VAR_26_8_IND_0', nilai: 89, status: 'final', sumber: 'impor', diinput_oleh: 'USR_DEMO_02', atas_nama: '', waktu },
    { id_kegiatan: keg, id_siswa: 'SIS_DEMO_8_5', id_varian: 'VAR_26_8_MTK_0', nilai: 92, status: 'final', sumber: 'impor', diinput_oleh: 'USR_DEMO_02', atas_nama: '', waktu },
    { id_kegiatan: keg, id_siswa: 'SIS_DEMO_8_5', id_varian: 'VAR_26_8_SBK_1', nilai: 85, status: 'final', sumber: 'impor', diinput_oleh: 'USR_DEMO_02', atas_nama: '', waktu },

    // Kelas 9A (campuran Seni Budaya & Prakarya)
    { id_kegiatan: keg, id_siswa: 'SIS_DEMO_9_1', id_varian: 'VAR_26_9_IND_0', nilai: 86, status: 'final', sumber: 'impor', diinput_oleh: 'USR_DEMO_02', atas_nama: '', waktu },
    { id_kegiatan: keg, id_siswa: 'SIS_DEMO_9_1', id_varian: 'VAR_26_9_MTK_0', nilai: 81, status: 'final', sumber: 'impor', diinput_oleh: 'USR_DEMO_02', atas_nama: '', waktu },
    { id_kegiatan: keg, id_siswa: 'SIS_DEMO_9_1', id_varian: 'VAR_26_9_SBK_0', nilai: 92, status: 'draft', sumber: 'guru', diinput_oleh: 'USR_DEMO_03', atas_nama: '', waktu },

    { id_kegiatan: keg, id_siswa: 'SIS_DEMO_9_4', id_varian: 'VAR_26_9_IND_0', nilai: 78, status: 'final', sumber: 'impor', diinput_oleh: 'USR_DEMO_02', atas_nama: '', waktu },
    { id_kegiatan: keg, id_siswa: 'SIS_DEMO_9_4', id_varian: 'VAR_26_9_MTK_0', nilai: 71, status: 'final', sumber: 'impor', diinput_oleh: 'USR_DEMO_02', atas_nama: '', waktu },
    { id_kegiatan: keg, id_siswa: 'SIS_DEMO_9_4', id_varian: 'VAR_26_9_SBK_1', nilai: 84, status: 'final', sumber: 'impor', diinput_oleh: 'USR_DEMO_02', atas_nama: '', waktu }
  ];

  const status_input = [
    { id_kegiatan: keg, id_varian: 'VAR_26_7_IND_0', id_kelas: 'KLS_26_7A', status: 'draft', dikirim_oleh: '', waktu_kirim: '', dibuka_oleh: '', alasan_buka: '', versi: 1, waktu_ubah: waktu },
    { id_kegiatan: keg, id_varian: 'VAR_26_7_MTK_0', id_kelas: 'KLS_26_7A', status: 'final', dikirim_oleh: 'USR_DEMO_02', waktu_kirim: waktu, dibuka_oleh: '', alasan_buka: '', versi: 1, waktu_ubah: waktu },
    { id_kegiatan: keg, id_varian: 'VAR_26_7_SBK_0', id_kelas: 'KLS_26_7A', status: 'draft', dikirim_oleh: '', waktu_kirim: '', dibuka_oleh: '', alasan_buka: '', versi: 1, waktu_ubah: waktu },
    { id_kegiatan: keg, id_varian: 'VAR_26_7_IND_0', id_kelas: 'KLS_26_7B', status: 'final', dikirim_oleh: 'USR_DEMO_03', waktu_kirim: waktu, dibuka_oleh: '', alasan_buka: '', versi: 1, waktu_ubah: waktu },
    { id_kegiatan: keg, id_varian: 'VAR_26_7_MTK_0', id_kelas: 'KLS_26_7B', status: 'final', dikirim_oleh: 'USR_DEMO_02', waktu_kirim: waktu, dibuka_oleh: '', alasan_buka: '', versi: 1, waktu_ubah: waktu },
    { id_kegiatan: keg, id_varian: 'VAR_26_7_IND_0', id_kelas: 'KLS_26_7E', status: 'final', dikirim_oleh: 'USR_DEMO_02', waktu_kirim: waktu, dibuka_oleh: '', alasan_buka: '', versi: 1, waktu_ubah: waktu },
    { id_kegiatan: keg, id_varian: 'VAR_26_7_MTK_0', id_kelas: 'KLS_26_7E', status: 'final', dikirim_oleh: 'USR_DEMO_02', waktu_kirim: waktu, dibuka_oleh: '', alasan_buka: '', versi: 1, waktu_ubah: waktu },
    { id_kegiatan: keg, id_varian: 'VAR_26_7_SBK_1', id_kelas: 'KLS_26_7E', status: 'final', dikirim_oleh: 'USR_DEMO_02', waktu_kirim: waktu, dibuka_oleh: '', alasan_buka: '', versi: 1, waktu_ubah: waktu },
    { id_kegiatan: keg, id_varian: 'VAR_26_8_IND_0', id_kelas: 'KLS_26_8A', status: 'final', dikirim_oleh: 'USR_DEMO_02', waktu_kirim: waktu, dibuka_oleh: '', alasan_buka: '', versi: 1, waktu_ubah: waktu },
    { id_kegiatan: keg, id_varian: 'VAR_26_8_MTK_0', id_kelas: 'KLS_26_8A', status: 'final', dikirim_oleh: 'USR_DEMO_02', waktu_kirim: waktu, dibuka_oleh: '', alasan_buka: '', versi: 1, waktu_ubah: waktu },
    { id_kegiatan: keg, id_varian: 'VAR_26_8_SBK_0', id_kelas: 'KLS_26_8A', status: 'final', dikirim_oleh: 'USR_DEMO_02', waktu_kirim: waktu, dibuka_oleh: '', alasan_buka: '', versi: 1, waktu_ubah: waktu },
    { id_kegiatan: keg, id_varian: 'VAR_26_8_IND_0', id_kelas: 'KLS_26_8E', status: 'final', dikirim_oleh: 'USR_DEMO_02', waktu_kirim: waktu, dibuka_oleh: '', alasan_buka: '', versi: 1, waktu_ubah: waktu },
    { id_kegiatan: keg, id_varian: 'VAR_26_8_MTK_0', id_kelas: 'KLS_26_8E', status: 'final', dikirim_oleh: 'USR_DEMO_02', waktu_kirim: waktu, dibuka_oleh: '', alasan_buka: '', versi: 1, waktu_ubah: waktu },
    { id_kegiatan: keg, id_varian: 'VAR_26_8_SBK_1', id_kelas: 'KLS_26_8E', status: 'final', dikirim_oleh: 'USR_DEMO_02', waktu_kirim: waktu, dibuka_oleh: '', alasan_buka: '', versi: 1, waktu_ubah: waktu },
    { id_kegiatan: keg, id_varian: 'VAR_26_9_IND_0', id_kelas: 'KLS_26_9A', status: 'final', dikirim_oleh: 'USR_DEMO_02', waktu_kirim: waktu, dibuka_oleh: '', alasan_buka: '', versi: 1, waktu_ubah: waktu },
    { id_kegiatan: keg, id_varian: 'VAR_26_9_MTK_0', id_kelas: 'KLS_26_9A', status: 'final', dikirim_oleh: 'USR_DEMO_02', waktu_kirim: waktu, dibuka_oleh: '', alasan_buka: '', versi: 1, waktu_ubah: waktu },
    { id_kegiatan: keg, id_varian: 'VAR_26_9_SBK_0', id_kelas: 'KLS_26_9A', status: 'draft', dikirim_oleh: '', waktu_kirim: '', dibuka_oleh: '', alasan_buka: '', versi: 1, waktu_ubah: waktu },
    { id_kegiatan: keg, id_varian: 'VAR_26_9_SBK_1', id_kelas: 'KLS_26_9A', status: 'final', dikirim_oleh: 'USR_DEMO_02', waktu_kirim: waktu, dibuka_oleh: '', alasan_buka: '', versi: 1, waktu_ubah: waktu }
  ];

  return { nilai, status_input };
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
  if (!Array.isArray(db.status_input)) {
    db.status_input = [];
    berubah = true;
  }
  if (!Array.isArray(db.riwayat_nilai)) {
    db.riwayat_nilai = [];
    berubah = true;
  }
  if (!db._seed_nilai_v4 && db.nilai.length === 0 && db.status_input.length === 0) {
    const seedN = buatSeedNilaiDemo();
    db.nilai = seedN.nilai;
    db.status_input = seedN.status_input;
    db._seed_nilai_v4 = true;
    berubah = true;
  }
  if (Array.isArray(db.penugasan) && !db.penugasan.some((p) => p.id_penugasan === 'TUG_DEMO_3')) {
    if ((db.mapel_varian || []).some((v) => v.id_varian === 'VAR_26_9_SBK_0') && (db.kelas || []).some((k) => k.id_kelas === 'KLS_26_9A')) {
      db.penugasan.push({
        id_penugasan: 'TUG_DEMO_3',
        id_ta: 'TA_2026_2027',
        id_pengguna: 'USR_DEMO_03',
        id_varian: 'VAR_26_9_SBK_0',
        id_kelas: 'KLS_26_9A'
      });
      berubah = true;
    }
  }
  if (db.pengaturan) {
    for (const [kDef, vDef] of Object.entries(PENGATURAN_AWAL_DEMO)) {
      if (db.pengaturan[kDef] === undefined) {
        db.pengaturan[kDef] = vDef;
        berubah = true;
      }
    }
  }
  if (!Array.isArray(db.log_cek_nilai)) {
    db.log_cek_nilai = [];
    berubah = true;
  }
  if (!db.gagal_cek_nilai || typeof db.gagal_cek_nilai !== 'object') {
    db.gagal_cek_nilai = { per_id: {}, global: { jumlah: 0, blokir_sampai: 0 } };
    berubah = true;
  }
  if (!db.sesi_siswa || typeof db.sesi_siswa !== 'object') {
    db.sesi_siswa = {};
    berubah = true;
  }
  if (!db._seed_publik_v5c) {
    const hariIni = new Date().toISOString().slice(0, 10);
    const tahunIni = hariIni.slice(0, 4);
    if (Array.isArray(db.kegiatan) && !db.kegiatan.some((k) => k.id_kegiatan === 'KEG_DEMO_PUBLIK_1')) {
      db.kegiatan.unshift({
        id_kegiatan: 'KEG_DEMO_PUBLIK_1',
        id_ta: 'TA_2026_2027',
        jenis: 'ASLM',
        nama: 'ASLM Awal Semester 1 2026/2027',
        semester: '1',
        status: 'dikunci',
        tingkat_peserta: ['7', '8', '9'],
        tanggal_buka: `${tahunIni}-08-01`,
        tanggal_tutup: `${tahunIni}-08-15`,
        tanggal_dokumen: `${tahunIni}-08-20`,
        mode_kktp: 'sekolah',
        kktp_sekolah: 75,
        tampil_kktp: true,
        dipublikasikan: true,
        publikasi_buka: `${tahunIni}-01-01`,
        publikasi_tutup: `${Number(tahunIni) + 1}-12-31`,
        tampil_peringkat_siswa: true,
        tampil_pembanding_siswa: true,
        dikunci_pada: `${tahunIni}-08-16 10:00:00`,
        alasan_buka: ''
      });
      const waktuSeed = `${tahunIni}-08-16 09:30:00`;
      const contohNilaiPublik = [
        ['SIS_DEMO_7_1', 'VAR_26_7_IND_0', 89],
        ['SIS_DEMO_7_1', 'VAR_26_7_MTK_0', 85],
        ['SIS_DEMO_7_1', 'VAR_26_7_SBK_0', 92],
        ['SIS_DEMO_7_2', 'VAR_26_7_IND_0', 78],
        ['SIS_DEMO_7_2', 'VAR_26_7_MTK_0', 72],
        ['SIS_DEMO_7_2', 'VAR_26_7_SBK_0', 84],
        ['SIS_DEMO_7_3', 'VAR_26_7_IND_0', 91],
        ['SIS_DEMO_7_3', 'VAR_26_7_MTK_0', 88],
        ['SIS_DEMO_7_3', 'VAR_26_7_SBK_0', 90]
      ];
      for (const [idSw, idVar, val] of contohNilaiPublik) {
        db.nilai.push({
          id_kegiatan: 'KEG_DEMO_PUBLIK_1',
          id_siswa: idSw,
          id_varian: idVar,
          nilai: val,
          status: 'final',
          sumber: 'guru',
          diinput_oleh: 'USR_DEMO_03',
          atas_nama: '',
          waktu: waktuSeed
        });
      }
    }
    db._seed_publik_v5c = true;
    berubah = true;
  }
  if (!Array.isArray(db.arsip)) {
    db.arsip = [];
    berubah = true;
  }
  if (!Array.isArray(db.backup)) {
    db.backup = [];
    berubah = true;
  }
  if (!db._drive_files || typeof db._drive_files !== 'object') {
    db._drive_files = {};
    berubah = true;
  }
  if (!db._unggah_chunk || typeof db._unggah_chunk !== 'object') {
    db._unggah_chunk = {};
    berubah = true;
  }
  if (!db._akses_drive || typeof db._akses_drive !== 'object') {
    db._akses_drive = {
      akun_eksekutor: 'operator.enilai@belajar.id',
      spreadsheet: { id: 'SS_DEMO_ENILAI', nama: 'Database E-Nilai SMPN 1 Nusantara', url: '#demo-spreadsheet', pemilik: 'admin.sekolah@belajar.id', editors: ['admin.sekolah@belajar.id'], viewers: [] },
      folder_induk: { id: 'DRV_DEMO_INDUK', nama: 'E-Nilai', url: '#demo-folder-enilai', pemilik: 'admin.sekolah@belajar.id', editors: ['admin.sekolah@belajar.id'], viewers: [] },
      folder_arsip: { id: 'DRV_DEMO_ARSIP', nama: 'ARSIP', url: '#demo-folder-arsip', pemilik: 'admin.sekolah@belajar.id', editors: ['admin.sekolah@belajar.id', 'standar.penilaian@belajar.id'], viewers: ['kepsek@belajar.id'] },
      folder_backup: { id: 'DRV_DEMO_BACKUP', nama: 'BACKUP', url: '#demo-folder-backup', pemilik: 'admin.sekolah@belajar.id', editors: ['admin.sekolah@belajar.id'], viewers: [] }
    };
    berubah = true;
  }
  for (const t of db.tahun_ajaran || []) {
    if (t.status_tutup === undefined) {
      t.status_tutup = 'terbuka';
      t.ditutup_pada = t.ditutup_pada || '';
      t.ditutup_oleh = t.ditutup_oleh || '';
      t.dipangkas_pada = t.dipangkas_pada || '';
      berubah = true;
    }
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
      alamat_sekolah: p.alamat_sekolah || '',
      kontak_sekolah: p.kontak_sekolah || '',
      tema_bawaan: p.tema_bawaan,
      mode_gelap_bawaan: p.mode_gelap_bawaan,
      logo_data_uri: p.logo_data_uri,
      wajib_pin_siswa: String(p.wajib_pin_siswa || 'tidak') === 'ya',
      mode_pemeliharaan: String(p.mode_pemeliharaan || 'tidak') === 'ya',
      pesan_pemeliharaan: String(p.pesan_pemeliharaan || PENGATURAN_AWAL_DEMO.pesan_pemeliharaan)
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
    const { asli, efektif } = perluasPeranDemo(pengguna.peran);
    if (String(db.pengaturan.mode_pemeliharaan || 'tidak') === 'ya' && !efektif.includes('admin')) {
      return balasanError(
        'MODE_PEMELIHARAAN',
        db.pengaturan.pesan_pemeliharaan || 'Sistem sedang dalam pemeliharaan oleh Admin. Hanya akun Admin yang dapat masuk sementara waktu.'
      );
    }
    pengguna.login_terakhir = new Date().toISOString();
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

  const aksiPublikSiswa = ['verifikasiAksesSiswa', 'ambilLaporanPublikSiswa', 'keluarPublikSiswa'].includes(aksi);
  const sesi = !aksiPublikSiswa && token && db.sesi[token] ? db.sesi[token] : null;
  if (!aksiPublikSiswa) {
    if (!sesi || sesi.kedaluwarsa_pada < Date.now()) {
      if (sesi) {
        delete db.sesi[token];
        simpanDbDemo(db);
      }
      return balasanError('SESI_TIDAK_VALID', 'Sesi Anda telah berakhir atau tidak valid. Silakan masuk kembali.');
    }
    sesi.kedaluwarsa_pada = Date.now() + 21600 * 1000;
    simpanDbDemo(db);

    if (aksi === 'logout') {
      delete db.sesi[token];
      simpanDbDemo(db);
      return balasanSukses({ pesan: 'Anda telah keluar dari sistem.' });
    }

    if (String(db.pengaturan.mode_pemeliharaan || 'tidak') === 'ya' && !sesi.peran_efektif.includes('admin')) {
      return balasanError(
        'MODE_PEMELIHARAAN',
        db.pengaturan.pesan_pemeliharaan || 'Sistem sedang dalam pemeliharaan oleh Admin. Silakan coba kembali setelah pemeliharaan selesai.'
      );
    }

    if (aksi === 'cekSesi') {
      return balasanSukses({ pengguna: profilPenggunaDemo(db, sesi), masa_berlaku_detik: 21600 });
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
  }

  const punyaAkses = (daftar) => Boolean(sesi && daftar.some((p) => sesi.peran_efektif.includes(p)));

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
      jenis_kegiatan: String(data.jenis_kegiatan || 'ASLM,ASAS,ASAT,Lainnya').trim(),
      laporan_kertas_default: String(data.laporan_kertas_default || 'F4').toUpperCase() === 'A4' ? 'A4' : 'F4',
      laporan_tampil_logo_default: data.laporan_tampil_logo_default === 'ya' ? 'ya' : 'tidak',
      laporan_tampil_alamat_default: data.laporan_tampil_alamat_default === 'ya' ? 'ya' : 'tidak',
      laporan_nomor_halaman_default: data.laporan_nomor_halaman_default === 'tidak' ? 'tidak' : 'ya',
      laporan_tanda_varian_default: data.laporan_tanda_varian_default === 'tidak' ? 'tidak' : 'ya',
      laporan_tampil_peringkat_siswa_default: data.laporan_tampil_peringkat_siswa_default === 'tidak' ? 'tidak' : 'ya',
      laporan_tampil_pembanding_siswa_default: data.laporan_tampil_pembanding_siswa_default === 'tidak' ? 'tidak' : 'ya',
      wajib_pin_siswa: data.wajib_pin_siswa === 'ya' ? 'ya' : 'tidak'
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
        aktif: !db.tahun_ajaran.some((t) => t.aktif),
        status_tutup: 'terbuka',
        ditutup_pada: '',
        ditutup_oleh: '',
        dipangkas_pada: ''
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
      total_punya_pin: 0,
      total_tanpa_tgl_lahir: 0,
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
      const adaPin = Boolean(String(s.pin_hash || '').trim());
      ringkasan.total_semua += 1;
      if (adaPin) ringkasan.total_punya_pin += 1;
      if (st === 'aktif' && !normTanggalDemo(s.tanggal_lahir)) ringkasan.total_tanpa_tgl_lahir += 1;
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
        ada_pin: adaPin,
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
    buatBackupDemoInternal(sesi, 'sebelum_operasi', `Otomatis sebelum naik kelas (${mode})`);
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
        kktp_sekolah_default: parseInt(db.pengaturan.kktp_sekolah_default || '75', 10) || 75,
        tampil_peringkat_siswa_default: String(db.pengaturan.laporan_tampil_peringkat_siswa_default || 'ya') !== 'tidak',
        tampil_pembanding_siswa_default: String(db.pengaturan.laporan_tampil_pembanding_siswa_default || 'ya') !== 'tidak'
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
    const defaultPeringkatDemo = String(db.pengaturan.laporan_tampil_peringkat_siswa_default || 'ya') !== 'tidak';
    const defaultPembandingDemo = String(db.pengaturan.laporan_tampil_pembanding_siswa_default || 'ya') !== 'tidak';
    const tampil_peringkat_siswa = data.tampil_peringkat_siswa === undefined ? defaultPeringkatDemo : Boolean(data.tampil_peringkat_siswa);
    const tampil_pembanding_siswa = data.tampil_pembanding_siswa === undefined ? defaultPembandingDemo : Boolean(data.tampil_pembanding_siswa);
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
      if (dipublikasikan && db.kegiatan[idxAda].status !== 'dikunci') {
        return balasanError('HARUS_DIKUNCI', 'Hanya kegiatan berstatus Dikunci yang boleh dipublikasikan ke halaman Cek Nilai siswa.');
      }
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
      if (dipublikasikan) {
        return balasanError('HARUS_DIKUNCI', 'Kegiatan baru berstatus Draft belum dapat dipublikasikan sebelum dikunci.');
      }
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
    if (statusBaru === 'diarsipkan') return balasanError('GUNAKAN_MODUL_ARSIP', 'Untuk mengarsipkan kegiatan, buka menu Arsip Kegiatan.');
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
      target.dipublikasikan = false;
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

  /* ========================================================================
     TAHAP 3B: INPUT NILAI GURU, PROGRES, ATAS NAMA & IMPOR EXCEL GURU
     ======================================================================== */

  const normalisasiNilaiDemo = (nilaiMentah) => {
    if (nilaiMentah === null || nilaiMentah === undefined) {
      return { valid: true, kosong: true, nilai: '', dibulatkan: false, nilai_asli: '', pesan: '' };
    }
    if (typeof nilaiMentah === 'number') {
      if (!Number.isFinite(nilaiMentah)) return { valid: false, kosong: false, nilai: '', dibulatkan: false, nilai_asli: '', pesan: 'Nilai harus berupa angka.' };
      if (nilaiMentah < 0 || nilaiMentah > 100) return { valid: false, kosong: false, nilai: '', dibulatkan: false, nilai_asli: nilaiMentah, pesan: 'Nilai harus 0–100.' };
      const b = Math.round(nilaiMentah);
      return { valid: true, kosong: false, nilai: b, dibulatkan: Math.abs(nilaiMentah - b) > 1e-9, nilai_asli: nilaiMentah, pesan: '' };
    }
    const teks = String(nilaiMentah).trim();
    if (!teks) return { valid: true, kosong: true, nilai: '', dibulatkan: false, nilai_asli: '', pesan: '' };
    const norm = teks.replace(',', '.');
    if (!/^-?\d+(?:\.\d+)?$/.test(norm)) {
      return { valid: false, kosong: false, nilai: '', dibulatkan: false, nilai_asli: teks, pesan: `Nilai "${teks}" bukan angka yang sah.` };
    }
    const angka = parseFloat(norm);
    if (!Number.isFinite(angka) || angka < 0 || angka > 100) {
      return { valid: false, kosong: false, nilai: '', dibulatkan: false, nilai_asli: teks, pesan: `Nilai "${teks}" harus berada pada rentang 0–100.` };
    }
    const bulat = Math.round(angka);
    return { valid: true, kosong: false, nilai: bulat, dibulatkan: Math.abs(angka - bulat) > 1e-9, nilai_asli: angka, pesan: '' };
  };

  const bangunRefInputDemo = (idTa) => {
    const petaSlot = {};
    for (const sl of db.mapel_slot || []) {
      if (sl.id_ta === idTa) petaSlot[sl.id_slot] = { ...sl };
    }
    const petaVarian = {};
    const petaVarianBySlot = {};
    for (const vr of db.mapel_varian || []) {
      const slot = petaSlot[vr.id_slot];
      if (!slot) continue;
      const obj = { ...vr, slot };
      petaVarian[vr.id_varian] = obj;
      if (!petaVarianBySlot[vr.id_slot]) petaVarianBySlot[vr.id_slot] = [];
      petaVarianBySlot[vr.id_slot].push(obj);
    }
    const petaKelas = {};
    for (const kl of db.kelas || []) {
      if (kl.id_ta === idTa) petaKelas[kl.id_kelas] = { ...kl };
    }
    const petaPengguna = {};
    for (const u of db.pengguna || []) {
      petaPengguna[u.id_pengguna] = {
        id_pengguna: u.id_pengguna,
        username: u.username,
        nama_lengkap: u.nama_lengkap,
        nip: u.nip || ''
      };
    }
    const petaPenugasanByKey = {};
    const daftarPenugasanTa = [];
    for (const tg of db.penugasan || []) {
      if (tg.id_ta !== idTa) continue;
      if (!petaVarian[tg.id_varian] || !petaKelas[tg.id_kelas]) continue;
      const obj = { ...tg, guru: petaPengguna[tg.id_pengguna] || { id_pengguna: tg.id_pengguna, nama_lengkap: tg.id_pengguna, username: '' } };
      petaPenugasanByKey[`${tg.id_varian}|${tg.id_kelas}`] = obj;
      daftarPenugasanTa.push(obj);
    }
    return { petaSlot, petaVarian, petaVarianBySlot, petaKelas, petaPengguna, petaPenugasanByKey, daftarPenugasanTa };
  };

  const saringVarianDemo = (pesertaKelas, varianObj, varianSeSlot) => {
    const multi_varian = Array.isArray(varianSeSlot) && varianSeSlot.length > 1;
    const kId = String(varianObj.id_varian || '').toLowerCase();
    const kNm = String(varianObj.nama || '').toLowerCase();
    const kSg = String(varianObj.singkatan || '').toLowerCase();
    const daftar = [];
    let tanpa_varian = 0;
    for (const s of pesertaKelas) {
      if (s.status_efektif !== 'ikut' && s.status_efektif !== 'susulan') continue;
      if (multi_varian) {
        const pil = String(s.id_varian_pilihan || '').trim().toLowerCase();
        if (!pil) {
          tanpa_varian += 1;
          continue;
        }
        if (pil !== kId && pil !== kNm && pil !== kSg) continue;
      }
      daftar.push(s);
    }
    return { daftar, tanpa_varian, multi_varian };
  };

  const hitungStatistikDemo = (siswaTarget, petaNilai, kktp) => {
    let terisi = 0;
    let jumlah = 0;
    let tertinggi = null;
    let terendah = null;
    let di_bawah_kktp = 0;
    for (const s of siswaTarget) {
      const v = petaNilai[s.id_siswa];
      if (v === '' || v === null || v === undefined) continue;
      const n = Number(v);
      if (Number.isNaN(n)) continue;
      terisi += 1;
      jumlah += n;
      if (tertinggi === null || n > tertinggi) tertinggi = n;
      if (terendah === null || n < terendah) terendah = n;
      if (n < kktp) di_bawah_kktp += 1;
    }
    return {
      total: siswaTarget.length,
      terisi,
      kosong: siswaTarget.length - terisi,
      rata_rata: terisi > 0 ? Math.round((jumlah / terisi) * 100) / 100 : null,
      tertinggi,
      terendah,
      di_bawah_kktp
    };
  };

  const siapkanKonteksInputDemo = (idKegiatan, idVarian, idKelas, wajibMilik) => {
    const mentahKeg = (db.kegiatan || []).find((k) => k.id_kegiatan === String(idKegiatan || '').trim());
    if (!mentahKeg) return { error: balasanError('KEGIATAN_TIDAK_DITEMUKAN', 'Kegiatan tidak ditemukan.') };
    const keg = normalisasiKegDemo(mentahKeg);
    const ref = bangunRefInputDemo(keg.id_ta);
    const varian = ref.petaVarian[String(idVarian || '').trim()];
    const kelas = ref.petaKelas[String(idKelas || '').trim()];
    if (!varian || !varian.slot || !varian.slot.aktif) return { error: balasanError('VARIAN_TIDAK_DITEMUKAN', 'Varian mapel tidak ditemukan atau tidak aktif.') };
    if (!kelas) return { error: balasanError('KELAS_TIDAK_DITEMUKAN', 'Kelas tidak ditemukan.') };
    if (String(varian.slot.tingkat) !== String(kelas.tingkat)) return { error: balasanError('TINGKAT_TIDAK_COCOK', 'Tingkat varian tidak cocok dengan tingkat kelas.') };
    if (!keg.tingkat_peserta.includes(String(kelas.tingkat))) return { error: balasanError('TINGKAT_BUKAN_PESERTA', 'Tingkat kelas tidak termasuk peserta kegiatan.') };

    const penugasan = ref.petaPenugasanByKey[`${varian.id_varian}|${kelas.id_kelas}`] || null;
    const adalah_pengelola = punyaAkses(['standar_penilaian']);
    if (wajibMilik && !adalah_pengelola) {
      if (!penugasan || penugasan.id_pengguna !== sesi.id_pengguna) {
        return { error: balasanError('BUKAN_PENUGASAN_ANDA', 'Anda tidak memiliki penugasan mengajar untuk mapel dan kelas ini.') };
      }
    }
    const guru_penugasan = penugasan ? penugasan.guru : null;
    const mode_atas_nama = Boolean(adalah_pengelola && (!guru_penugasan || guru_penugasan.id_pengguna !== sesi.id_pengguna));
    return { keg, ref, varian, slot: varian.slot, kelas, penugasan, guru_penugasan, adalah_pengelola, mode_atas_nama };
  };

  const ambilStatusInputRowDemo = (idKegiatan, idVarian, idKelas) => {
    const row = (db.status_input || []).find(
      (r) => r.id_kegiatan === idKegiatan && r.id_varian === idVarian && r.id_kelas === idKelas
    );
    if (!row) {
      return { status: 'kosong', versi: 0, dikirim_oleh: '', waktu_kirim: '', dibuka_oleh: '', alasan_buka: '', waktu_ubah: '' };
    }
    return { ...row, versi: Number(row.versi) || 0 };
  };

  const jalankanSimpanBatchDemo = (konteks, { versi_klien, daftar_nilai, sumber, final_sekaligus }) => {
    const { keg, ref, varian, slot, kelas, guru_penugasan, mode_atas_nama } = konteks;
    const versiNum = Number(versi_klien);
    if (!Number.isInteger(versiNum) || versiNum < 0) {
      return { error: balasanError('VERSI_TIDAK_VALID', 'Nomor versi penyimpanan tidak valid.') };
    }
    const izin = cekInputDiizinkanDemo(keg);
    if (!izin.diizinkan) {
      return { error: balasanError(izin.kode, izin.pesan) };
    }
    const statusInfo = ambilStatusInputRowDemo(keg.id_kegiatan, varian.id_varian, kelas.id_kelas);
    if (statusInfo.status === 'final') {
      return { error: balasanError('NILAI_SUDAH_FINAL', 'Status input sudah Final dan terkunci. Standar Penilaian harus membuka kunci dengan alasan terlebih dahulu.') };
    }
    if (versiNum !== statusInfo.versi) {
      return {
        error: balasanError(
          'VERSI_KONFLIK',
          `Data nilai telah diperbarui oleh pengguna lain (versi server: ${statusInfo.versi}${statusInfo.waktu_ubah ? ` pada ${statusInfo.waktu_ubah}` : ''}). Muat ulang data server sebelum menyimpan.`
        )
      };
    }

    const pesertaInfo = hitungPesertaEfektifDemo(keg);
    const pesertaKelas = pesertaInfo.daftar.filter((p) => p.id_kelas === kelas.id_kelas);
    const saring = saringVarianDemo(pesertaKelas, varian, ref.petaVarianBySlot[slot.id_slot] || [varian]);
    const siswaValid = saring.daftar;
    const petaValid = Object.fromEntries(siswaValid.map((s) => [s.id_siswa, s]));

    const petaDikirim = {};
    const dibulatkan = [];
    if (Array.isArray(daftar_nilai)) {
      for (const item of daftar_nilai) {
        if (!item || !item.id_siswa) continue;
        if (!petaValid[item.id_siswa]) {
          return { error: balasanError('SISWA_TIDAK_VALID', `Siswa ${item.id_siswa} bukan peserta efektif varian ini.`) };
        }
        const nm = normalisasiNilaiDemo(item.nilai);
        if (!nm.valid) {
          return { error: balasanError('NILAI_TIDAK_VALID', `${petaValid[item.id_siswa].nama}: ${nm.pesan}`) };
        }
        petaDikirim[item.id_siswa] = nm.kosong ? '' : nm.nilai;
        if (nm.dibulatkan) {
          dibulatkan.push({ id_siswa: item.id_siswa, nama: petaValid[item.id_siswa].nama, nilai_asli: nm.nilai_asli, nilai_bulat: nm.nilai });
        }
      }
    }

    const sumberFinal = sumber === 'impor' ? 'impor' : (mode_atas_nama || sumber === 'manual' ? 'manual' : 'guru');
    const atasNama = guru_penugasan ? guru_penugasan.id_pengguna : sesi.id_pengguna;
    const sekarang = new Date().toISOString().replace('T', ' ').slice(0, 19);
    const statusNilaiTarget = final_sekaligus ? 'final' : 'draft';
    const petaNilaiAkhir = {};
    let jumlahBerubah = 0;

    for (const sw of siswaValid) {
      const idxLama = (db.nilai || []).findIndex(
        (n) => n.id_kegiatan === keg.id_kegiatan && n.id_siswa === sw.id_siswa && n.id_varian === varian.id_varian
      );
      const rowLama = idxLama !== -1 ? db.nilai[idxLama] : null;
      const lamaStr = rowLama && rowLama.nilai !== '' && rowLama.nilai !== undefined ? String(rowLama.nilai) : '';
      const punyaBaru = Object.prototype.hasOwnProperty.call(petaDikirim, sw.id_siswa);
      const targetVal = punyaBaru ? petaDikirim[sw.id_siswa] : (lamaStr !== '' ? Number(lamaStr) : '');
      const targetStr = targetVal === '' ? '' : String(targetVal);

      if (targetStr !== '') petaNilaiAkhir[sw.id_siswa] = Number(targetStr);
      if (punyaBaru && targetStr !== lamaStr) {
        jumlahBerubah += 1;
        db.riwayat_nilai.push({
          id_kegiatan: keg.id_kegiatan,
          id_siswa: sw.id_siswa,
          id_varian: varian.id_varian,
          nilai_lama: lamaStr,
          nilai_baru: targetStr,
          diubah_oleh: sesi.id_pengguna,
          atas_nama: atasNama,
          sumber: sumberFinal,
          waktu: sekarang
        });
      }

      if (targetStr === '') {
        if (idxLama !== -1) db.nilai.splice(idxLama, 1);
      } else if (rowLama) {
        if (targetStr !== lamaStr || rowLama.status !== statusNilaiTarget) {
          db.nilai[idxLama] = {
            ...rowLama,
            nilai: Number(targetStr),
            status: statusNilaiTarget,
            sumber: punyaBaru && targetStr !== lamaStr ? sumberFinal : rowLama.sumber,
            diinput_oleh: punyaBaru && targetStr !== lamaStr ? sesi.id_pengguna : rowLama.diinput_oleh,
            atas_nama: punyaBaru && targetStr !== lamaStr ? atasNama : rowLama.atas_nama,
            waktu: punyaBaru && targetStr !== lamaStr ? sekarang : rowLama.waktu
          };
        }
      } else {
        db.nilai.push({
          id_kegiatan: keg.id_kegiatan,
          id_siswa: sw.id_siswa,
          id_varian: varian.id_varian,
          nilai: Number(targetStr),
          status: statusNilaiTarget,
          sumber: sumberFinal,
          diinput_oleh: sesi.id_pengguna,
          atas_nama: atasNama,
          waktu: sekarang
        });
      }
    }

    const kktpInfo = ambilPetaKktpDemo(keg);
    const kktpEfektif = kktpInfo.peta_slot[slot.id_slot] ?? keg.kktp_sekolah;
    const statistik = hitungStatistikDemo(siswaValid, petaNilaiAkhir, kktpEfektif);
    const statusBaru = final_sekaligus ? 'final' : (statistik.terisi > 0 ? 'draft' : 'kosong');
    const versiBaru = statusInfo.versi + 1;

    const idxSt = (db.status_input || []).findIndex(
      (r) => r.id_kegiatan === keg.id_kegiatan && r.id_varian === varian.id_varian && r.id_kelas === kelas.id_kelas
    );
    const rowStBaru = {
      id_kegiatan: keg.id_kegiatan,
      id_varian: varian.id_varian,
      id_kelas: kelas.id_kelas,
      status: statusBaru,
      dikirim_oleh: final_sekaligus ? sesi.id_pengguna : statusInfo.dikirim_oleh,
      waktu_kirim: final_sekaligus ? sekarang : statusInfo.waktu_kirim,
      dibuka_oleh: statusInfo.dibuka_oleh,
      alasan_buka: statusInfo.alasan_buka,
      versi: versiBaru,
      waktu_ubah: sekarang
    };
    if (idxSt !== -1) db.status_input[idxSt] = rowStBaru;
    else db.status_input.push(rowStBaru);

    const aksiLog = final_sekaligus ? 'KIRIM_FINAL_NILAI' : (sumberFinal === 'impor' ? 'IMPOR_NILAI_EXCEL' : 'SIMPAN_DRAFT_NILAI');
    db.log.push({
      waktu: sekarang,
      id_pengguna: sesi.id_pengguna,
      aksi: aksiLog,
      rincian: `${keg.nama} | ${kelas.nama_kelas} - ${varian.nama}: berubah ${jumlahBerubah}, terisi ${statistik.terisi}/${statistik.total}`
    });

    return {
      ok: true,
      hasil: {
        id_kegiatan: keg.id_kegiatan,
        id_varian: varian.id_varian,
        id_kelas: kelas.id_kelas,
        status: statusBaru,
        versi: versiBaru,
        waktu_ubah: sekarang,
        sumber: sumberFinal,
        jumlah_berubah: jumlahBerubah,
        dibulatkan,
        statistik
      }
    };
  };

  if (aksi === 'ambilTugasMengajar') {
    if (!punyaAkses(['admin', 'standar_penilaian', 'guru'])) return balasanError('AKSES_DITOLAK', 'Akses ditolak.');
    const taAktif = (db.tahun_ajaran || []).find((t) => t.aktif) || (db.tahun_ajaran || [])[0] || null;
    const idTa = String(data.id_ta || (taAktif ? taAktif.id_ta : '')).trim();
    const kegiatanDibuka = (db.kegiatan || []).map(normalisasiKegDemo).filter((k) => (!idTa || k.id_ta === idTa) && k.status === 'dibuka').reverse();
    const kegTerpilih = kegiatanDibuka.find((k) => k.id_kegiatan === String(data.id_kegiatan || '').trim()) || kegiatanDibuka[0] || null;

    if (!kegTerpilih) {
      return balasanSukses({ id_ta: idTa, tahun_ajaran: db.tahun_ajaran || [], kegiatan_dibuka: [], kegiatan_terpilih: null, izin_input: null, tugas: [], ringkasan: { total_tugas: 0, kosong: 0, draft: 0, final: 0 } });
    }

    const ref = bangunRefInputDemo(kegTerpilih.id_ta);
    const pesertaInfo = hitungPesertaEfektifDemo(kegTerpilih);
    const kktpInfo = ambilPetaKktpDemo(kegTerpilih);
    const tugasSaya = ref.daftarPenugasanTa
      .filter((p) => p.id_pengguna === sesi.id_pengguna && kegTerpilih.tingkat_peserta.includes(String(ref.petaKelas[p.id_kelas].tingkat)))
      .sort((a, b) => ref.petaKelas[a.id_kelas].nama_kelas.localeCompare(ref.petaKelas[b.id_kelas].nama_kelas) || ref.petaVarian[a.id_varian].slot.urutan - ref.petaVarian[b.id_varian].slot.urutan);

    const ringkasan = { total_tugas: 0, kosong: 0, draft: 0, final: 0 };
    const tugas = tugasSaya.map((tg) => {
      const vr = ref.petaVarian[tg.id_varian];
      const kl = ref.petaKelas[tg.id_kelas];
      const saring = saringVarianDemo(pesertaInfo.daftar.filter((p) => p.id_kelas === kl.id_kelas), vr, ref.petaVarianBySlot[vr.id_slot] || [vr]);
      let terisi = 0;
      for (const sw of saring.daftar) {
        if ((db.nilai || []).some((n) => n.id_kegiatan === kegTerpilih.id_kegiatan && n.id_varian === vr.id_varian && n.id_siswa === sw.id_siswa && n.nilai !== '' && n.nilai !== undefined)) {
          terisi += 1;
        }
      }
      const st = ambilStatusInputRowDemo(kegTerpilih.id_kegiatan, vr.id_varian, kl.id_kelas);
      const status = st.status === 'final' ? 'final' : (terisi > 0 ? 'draft' : 'kosong');
      ringkasan.total_tugas += 1;
      ringkasan[status] += 1;
      return {
        id_penugasan: tg.id_penugasan,
        id_kegiatan: kegTerpilih.id_kegiatan,
        id_varian: vr.id_varian,
        nama_varian: vr.nama,
        singkatan_varian: vr.singkatan,
        id_slot: vr.id_slot,
        nama_slot: vr.slot.nama,
        multi_varian: saring.multi_varian,
        id_kelas: kl.id_kelas,
        nama_kelas: kl.nama_kelas,
        tingkat: kl.tingkat,
        terisi,
        total: saring.daftar.length,
        tanpa_varian: saring.tanpa_varian,
        status,
        versi: st.versi,
        waktu_ubah: st.waktu_ubah,
        kktp: kktpInfo.tampil_kktp ? (kktpInfo.peta_slot[vr.id_slot] ?? kegTerpilih.kktp_sekolah) : null,
        tampil_kktp: kktpInfo.tampil_kktp
      };
    });

    return balasanSukses({
      id_ta: kegTerpilih.id_ta,
      tahun_ajaran: db.tahun_ajaran || [],
      kegiatan_dibuka: kegiatanDibuka.map((k) => ({ ...k, izin_input: cekInputDiizinkanDemo(k) })),
      kegiatan_terpilih: kegTerpilih,
      izin_input: cekInputDiizinkanDemo(kegTerpilih),
      tugas,
      ringkasan
    });
  }

  if (aksi === 'ambilKonteksPilihanInput') {
    if (!punyaAkses(['admin', 'standar_penilaian', 'guru'])) return balasanError('AKSES_DITOLAK', 'Akses ditolak.');
    const taAktif = (db.tahun_ajaran || []).find((t) => t.aktif) || (db.tahun_ajaran || [])[0] || null;
    const idTa = String(data.id_ta || (taAktif ? taAktif.id_ta : '')).trim();
    const adalah_pengelola = punyaAkses(['standar_penilaian']);
    const kegList = (db.kegiatan || []).map(normalisasiKegDemo).filter((k) => (!idTa || k.id_ta === idTa) && k.status !== 'draft').reverse();
    const kegAktif = kegList.find((k) => k.id_kegiatan === String(data.id_kegiatan || '').trim()) || kegList.find((k) => k.status === 'dibuka') || kegList[0] || null;

    const opsi_penugasan = [];
    if (kegAktif) {
      const ref = bangunRefInputDemo(kegAktif.id_ta);
      if (adalah_pengelola) {
        const listKls = Object.values(ref.petaKelas).filter((kl) => kegAktif.tingkat_peserta.includes(String(kl.tingkat))).sort((a, b) => a.nama_kelas.localeCompare(b.nama_kelas));
        const listVar = Object.values(ref.petaVarian).filter((vr) => vr.slot.aktif && kegAktif.tingkat_peserta.includes(String(vr.slot.tingkat))).sort((a, b) => Number(a.slot.tingkat) - Number(b.slot.tingkat) || a.slot.urutan - b.slot.urutan || a.nama.localeCompare(b.nama));
        for (const kl of listKls) {
          for (const vr of listVar) {
            if (String(kl.tingkat) !== String(vr.slot.tingkat)) continue;
            const tug = ref.petaPenugasanByKey[`${vr.id_varian}|${kl.id_kelas}`] || null;
            opsi_penugasan.push({
              id_varian: vr.id_varian,
              nama_varian: vr.nama,
              nama_slot: vr.slot.nama,
              id_kelas: kl.id_kelas,
              nama_kelas: kl.nama_kelas,
              tingkat: kl.tingkat,
              nama_guru: tug ? tug.guru.nama_lengkap : '(Belum ada guru penugasan)',
              milik_sendiri: Boolean(tug && tug.id_pengguna === sesi.id_pengguna)
            });
          }
        }
      } else {
        for (const tg of ref.daftarPenugasanTa) {
          if (tg.id_pengguna !== sesi.id_pengguna) continue;
          const vr = ref.petaVarian[tg.id_varian];
          const kl = ref.petaKelas[tg.id_kelas];
          if (!vr || !vr.slot.aktif || !kl || !kegAktif.tingkat_peserta.includes(String(kl.tingkat))) continue;
          opsi_penugasan.push({
            id_varian: vr.id_varian,
            nama_varian: vr.nama,
            nama_slot: vr.slot.nama,
            id_kelas: kl.id_kelas,
            nama_kelas: kl.nama_kelas,
            tingkat: kl.tingkat,
            nama_guru: tg.guru.nama_lengkap,
            milik_sendiri: true
          });
        }
        opsi_penugasan.sort((a, b) => a.nama_kelas.localeCompare(b.nama_kelas) || a.nama_varian.localeCompare(b.nama_varian));
      }
    }

    return balasanSukses({
      id_ta: idTa,
      adalah_pengelola,
      kegiatan: kegList.map((k) => ({ id_kegiatan: k.id_kegiatan, nama: k.nama, jenis: k.jenis, semester: k.semester, status: k.status, tanggal_buka: k.tanggal_buka, tanggal_tutup: k.tanggal_tutup })),
      kegiatan_terpilih: kegAktif ? kegAktif.id_kegiatan : '',
      opsi_penugasan
    });
  }

  if (aksi === 'ambilTabelInputNilai') {
    if (!punyaAkses(['admin', 'standar_penilaian', 'guru'])) return balasanError('AKSES_DITOLAK', 'Akses ditolak.');
    const konteks = siapkanKonteksInputDemo(data.id_kegiatan, data.id_varian, data.id_kelas, true);
    if (konteks.error) return konteks.error;
    const { keg, ref, varian, slot, kelas, guru_penugasan, adalah_pengelola, mode_atas_nama } = konteks;

    const izin_input = cekInputDiizinkanDemo(keg);
    const status_input = ambilStatusInputRowDemo(keg.id_kegiatan, varian.id_varian, kelas.id_kelas);
    const pesertaInfo = hitungPesertaEfektifDemo(keg);
    const saring = saringVarianDemo(pesertaInfo.daftar.filter((p) => p.id_kelas === kelas.id_kelas), varian, ref.petaVarianBySlot[slot.id_slot] || [varian]);
    const petaNilai = {};
    const petaRowNilai = {};
    for (const n of db.nilai || []) {
      if (n.id_kegiatan === keg.id_kegiatan && n.id_varian === varian.id_varian) {
        petaRowNilai[n.id_siswa] = n;
        if (n.nilai !== '' && n.nilai !== undefined && n.nilai !== null) petaNilai[n.id_siswa] = Number(n.nilai);
      }
    }
    const kktpInfo = ambilPetaKktpDemo(keg);
    const kktp_efektif = kktpInfo.peta_slot[slot.id_slot] ?? keg.kktp_sekolah;
    const statistik = hitungStatistikDemo(saring.daftar, petaNilai, kktp_efektif);

    return balasanSukses({
      kegiatan: { id_kegiatan: keg.id_kegiatan, id_ta: keg.id_ta, jenis: keg.jenis, nama: keg.nama, semester: keg.semester, status: keg.status, tanggal_buka: keg.tanggal_buka, tanggal_tutup: keg.tanggal_tutup, tampil_kktp: keg.tampil_kktp },
      penugasan: { id_varian: varian.id_varian, nama_varian: varian.nama, singkatan_varian: varian.singkatan, id_slot: slot.id_slot, nama_slot: slot.nama, multi_varian: saring.multi_varian, id_kelas: kelas.id_kelas, nama_kelas: kelas.nama_kelas, tingkat: kelas.tingkat, guru: guru_penugasan, mode_atas_nama },
      kktp_efektif,
      tampil_kktp: keg.tampil_kktp,
      izin_input,
      bisa_edit: izin_input.diizinkan && status_input.status !== 'final',
      boleh_kelola: adalah_pengelola,
      status_input,
      tanpa_varian_count: saring.tanpa_varian,
      siswa: saring.daftar.map((sw, idx) => {
        const rn = petaRowNilai[sw.id_siswa] || null;
        return {
          nomor: idx + 1,
          id_siswa: sw.id_siswa,
          nisn: sw.nisn,
          nis: sw.nis,
          nama: sw.nama,
          status_peserta: sw.status_efektif,
          siswa_baru: Boolean(sw.tanggal_masuk && keg.tanggal_buka && sw.tanggal_masuk > keg.tanggal_buka),
          susulan: sw.status_efektif === 'susulan',
          id_varian_pilihan: sw.id_varian_pilihan,
          nilai: petaNilai[sw.id_siswa] !== undefined ? petaNilai[sw.id_siswa] : '',
          sumber: rn ? rn.sumber : '',
          diinput_oleh: rn ? rn.diinput_oleh : '',
          atas_nama: rn ? rn.atas_nama : '',
          waktu: rn ? rn.waktu : ''
        };
      }),
      statistik
    });
  }

  if (aksi === 'simpanNilaiBatch') {
    if (!punyaAkses(['admin', 'standar_penilaian', 'guru'])) return balasanError('AKSES_DITOLAK', 'Akses ditolak.');
    const konteks = siapkanKonteksInputDemo(data.id_kegiatan, data.id_varian, data.id_kelas, true);
    if (konteks.error) return konteks.error;
    const res = jalankanSimpanBatchDemo(konteks, {
      versi_klien: data.versi_klien,
      daftar_nilai: Array.isArray(data.daftar_nilai) ? data.daftar_nilai : [],
      sumber: data.sumber || '',
      final_sekaligus: false
    });
    if (res.error) return res.error;
    simpanDbDemo(db);
    return balasanSukses(res.hasil);
  }

  if (aksi === 'kirimFinalNilai') {
    if (!punyaAkses(['admin', 'standar_penilaian', 'guru'])) return balasanError('AKSES_DITOLAK', 'Akses ditolak.');
    const konteks = siapkanKonteksInputDemo(data.id_kegiatan, data.id_varian, data.id_kelas, true);
    if (konteks.error) return konteks.error;
    const res = jalankanSimpanBatchDemo(konteks, {
      versi_klien: data.versi_klien,
      daftar_nilai: Array.isArray(data.daftar_nilai) ? data.daftar_nilai : undefined,
      sumber: data.sumber || '',
      final_sekaligus: true
    });
    if (res.error) return res.error;
    simpanDbDemo(db);
    return balasanSukses(res.hasil);
  }

  if (aksi === 'bukaKunciInputNilai') {
    if (!punyaAkses(['admin', 'standar_penilaian'])) return balasanError('AKSES_DITOLAK', 'Hanya Standar Penilaian dan Admin yang dapat membuka kunci nilai final.');
    const alasan = String(data.alasan || '').trim();
    if (alasan.length < 5) return balasanError('ALASAN_WAJIB', 'Alasan membuka kunci wajib diisi (minimal 5 karakter).');
    const konteks = siapkanKonteksInputDemo(data.id_kegiatan, data.id_varian, data.id_kelas, false);
    if (konteks.error) return konteks.error;
    const { keg, ref, varian, slot, kelas } = konteks;
    if (keg.status === 'diarsipkan') return balasanError('KEGIATAN_DIARSIPKAN', 'Kegiatan arsip tidak dapat diubah.');

    const idxSt = (db.status_input || []).findIndex((r) => r.id_kegiatan === keg.id_kegiatan && r.id_varian === varian.id_varian && r.id_kelas === kelas.id_kelas);
    const statusInfo = ambilStatusInputRowDemo(keg.id_kegiatan, varian.id_varian, kelas.id_kelas);
    if (statusInfo.status !== 'final') return balasanError('BUKAN_STATUS_FINAL', 'Status input saat ini bukan Final.');

    const pesertaInfo = hitungPesertaEfektifDemo(keg);
    const saring = saringVarianDemo(pesertaInfo.daftar.filter((p) => p.id_kelas === kelas.id_kelas), varian, ref.petaVarianBySlot[slot.id_slot] || [varian]);
    const validIds = new Set(saring.daftar.map((s) => s.id_siswa));
    let terisi = 0;
    for (const nr of db.nilai || []) {
      if (nr.id_kegiatan === keg.id_kegiatan && nr.id_varian === varian.id_varian && validIds.has(nr.id_siswa)) {
        if (nr.nilai !== '' && nr.nilai !== undefined) terisi += 1;
        if (nr.status === 'final') nr.status = 'draft';
      }
    }

    const sekarang = new Date().toISOString().replace('T', ' ').slice(0, 19);
    const statusBaru = terisi > 0 ? 'draft' : 'kosong';
    const versiBaru = statusInfo.versi + 1;
    const rowBaru = {
      ...statusInfo,
      id_kegiatan: keg.id_kegiatan,
      id_varian: varian.id_varian,
      id_kelas: kelas.id_kelas,
      status: statusBaru,
      dibuka_oleh: sesi.id_pengguna,
      alasan_buka: alasan,
      versi: versiBaru,
      waktu_ubah: sekarang
    };
    if (idxSt !== -1) db.status_input[idxSt] = rowBaru;
    else db.status_input.push(rowBaru);

    db.log.push({ waktu: sekarang, id_pengguna: sesi.id_pengguna, aksi: 'BUKA_KUNCI_NILAI', rincian: `${keg.nama} | ${kelas.nama_kelas} - ${varian.nama} (alasan: ${alasan})` });
    simpanDbDemo(db);
    return balasanSukses({ id_kegiatan: keg.id_kegiatan, id_varian: varian.id_varian, id_kelas: kelas.id_kelas, status: statusBaru, versi: versiBaru, alasan_buka: alasan, waktu_ubah: sekarang });
  }

  if (aksi === 'ambilMatriksProgres') {
    if (!punyaAkses(['admin', 'standar_penilaian', 'kepsek'])) return balasanError('AKSES_DITOLAK', 'Akses ditolak.');
    const taAktif = (db.tahun_ajaran || []).find((t) => t.aktif) || (db.tahun_ajaran || [])[0] || null;
    const idTa = String(data.id_ta || (taAktif ? taAktif.id_ta : '')).trim();
    const boleh_kelola = punyaAkses(['standar_penilaian']);
    const kegList = (db.kegiatan || []).map(normalisasiKegDemo).filter((k) => (!idTa || k.id_ta === idTa) && (boleh_kelola || k.status !== 'draft')).reverse();
    const keg = kegList.find((k) => k.id_kegiatan === String(data.id_kegiatan || '').trim()) || kegList.find((k) => k.status === 'dibuka') || kegList[0] || null;

    if (!keg) {
      return balasanSukses({ id_ta: idTa, tahun_ajaran: db.tahun_ajaran || [], boleh_kelola, boleh_input: false, kegiatan: [], kegiatan_terpilih: null, ringkasan: { total: 0, final: 0, draft: 0, kosong: 0, persen_final: 0 }, daftar_guru: [], daftar_baris: [] });
    }

    const ref = bangunRefInputDemo(keg.id_ta);
    const pesertaInfo = hitungPesertaEfektifDemo(keg);
    const terisiSet = new Set();
    for (const nr of db.nilai || []) {
      if (nr.id_kegiatan === keg.id_kegiatan && nr.nilai !== '' && nr.nilai !== undefined && nr.nilai !== null) {
        terisiSet.add(`${nr.id_varian}|${nr.id_siswa}`);
      }
    }

    const listKls = Object.values(ref.petaKelas).filter((kl) => keg.tingkat_peserta.includes(String(kl.tingkat))).sort((a, b) => Number(a.tingkat) - Number(b.tingkat) || a.nama_kelas.localeCompare(b.nama_kelas));
    const listVar = Object.values(ref.petaVarian).filter((vr) => vr.slot.aktif && keg.tingkat_peserta.includes(String(vr.slot.tingkat))).sort((a, b) => Number(a.slot.tingkat) - Number(b.slot.tingkat) || a.slot.urutan - b.slot.urutan || a.nama.localeCompare(b.nama));

    const daftar_baris = [];
    const guruMap = {};
    const ringkasan = { total: 0, final: 0, draft: 0, kosong: 0, persen_final: 0 };

    for (const kl of listKls) {
      const siswaKls = pesertaInfo.daftar.filter((p) => p.id_kelas === kl.id_kelas);
      for (const vr of listVar) {
        if (String(kl.tingkat) !== String(vr.slot.tingkat)) continue;
        const saring = saringVarianDemo(siswaKls, vr, ref.petaVarianBySlot[vr.id_slot] || [vr]);
        const tug = ref.petaPenugasanByKey[`${vr.id_varian}|${kl.id_kelas}`] || null;
        if (saring.daftar.length === 0 && !tug) continue;

        let terisi = 0;
        for (const sw of saring.daftar) {
          if (terisiSet.has(`${vr.id_varian}|${sw.id_siswa}`)) terisi += 1;
        }
        const stInfo = ambilStatusInputRowDemo(keg.id_kegiatan, vr.id_varian, kl.id_kelas);
        const statusSel = stInfo.status === 'final' ? 'final' : (terisi > 0 ? 'draft' : 'kosong');
        ringkasan.total += 1;
        ringkasan[statusSel] += 1;

        const id_guru = tug ? tug.id_pengguna : '';
        const nama_guru = tug ? tug.guru.nama_lengkap : 'Belum Ditugaskan';
        if (id_guru && !guruMap[id_guru]) guruMap[id_guru] = { id_pengguna: id_guru, nama_lengkap: nama_guru };

        daftar_baris.push({
          id_varian: vr.id_varian,
          nama_varian: vr.nama,
          singkatan_varian: vr.singkatan,
          nama_slot: vr.slot.nama,
          id_kelas: kl.id_kelas,
          nama_kelas: kl.nama_kelas,
          tingkat: kl.tingkat,
          id_guru,
          nama_guru,
          terisi,
          total: saring.daftar.length,
          kosong: Math.max(0, saring.daftar.length - terisi),
          status: statusSel,
          versi: stInfo.versi,
          waktu_ubah: stInfo.waktu_ubah,
          alasan_buka: stInfo.alasan_buka
        });
      }
    }

    ringkasan.persen_final = ringkasan.total > 0 ? Math.round((ringkasan.final / ringkasan.total) * 100) : 0;
    const daftar_guru = Object.values(guruMap).sort((a, b) => a.nama_lengkap.localeCompare(b.nama_lengkap));
    const izinSaatIni = cekInputDiizinkanDemo(keg);

    return balasanSukses({
      id_ta: keg.id_ta,
      tahun_ajaran: db.tahun_ajaran || [],
      boleh_kelola,
      boleh_input: boleh_kelola && izinSaatIni.diizinkan,
      kegiatan: kegList.map((k) => ({ id_kegiatan: k.id_kegiatan, id_ta: k.id_ta, jenis: k.jenis, nama: k.nama, semester: k.semester, status: k.status, tanggal_buka: k.tanggal_buka, tanggal_tutup: k.tanggal_tutup })),
      kegiatan_terpilih: keg,
      ringkasan,
      daftar_guru,
      daftar_baris
    });
  }

  if (aksi === 'ambilKonteksImporExcel') {
    if (!punyaAkses(['admin', 'standar_penilaian'])) return balasanError('AKSES_DITOLAK', 'Hanya Standar Penilaian dan Admin yang dapat mengimpor nilai Excel guru.');
    const taAktif = (db.tahun_ajaran || []).find((t) => t.aktif) || (db.tahun_ajaran || [])[0] || null;
    const idTa = String(data.id_ta || (taAktif ? taAktif.id_ta : '')).trim();
    const kegList = (db.kegiatan || []).map(normalisasiKegDemo).filter((k) => (!idTa || k.id_ta === idTa) && k.status === 'dibuka').reverse();
    const keg = kegList.find((k) => k.id_kegiatan === String(data.id_kegiatan || '').trim()) || kegList[0] || null;

    if (!keg) {
      return balasanSukses({ id_ta: idTa, kegiatan_dibuka: [], kegiatan_terpilih: null, kelas: [], varian: [], penugasan: {}, status_input: {}, peserta_per_kelas: {} });
    }

    const ref = bangunRefInputDemo(keg.id_ta);
    const pesertaInfo = hitungPesertaEfektifDemo(keg);
    const listKls = Object.values(ref.petaKelas).filter((kl) => keg.tingkat_peserta.includes(String(kl.tingkat))).sort((a, b) => Number(a.tingkat) - Number(b.tingkat) || a.nama_kelas.localeCompare(b.nama_kelas));
    const listVar = Object.values(ref.petaVarian).filter((vr) => vr.slot.aktif && keg.tingkat_peserta.includes(String(vr.slot.tingkat))).sort((a, b) => Number(a.slot.tingkat) - Number(b.slot.tingkat) || a.slot.urutan - b.slot.urutan || a.nama.localeCompare(b.nama));

    const peserta_per_kelas = {};
    for (const sw of pesertaInfo.daftar) {
      if (sw.status_efektif !== 'ikut' && sw.status_efektif !== 'susulan') continue;
      if (!peserta_per_kelas[sw.id_kelas]) peserta_per_kelas[sw.id_kelas] = [];
      peserta_per_kelas[sw.id_kelas].push({ id_siswa: sw.id_siswa, nisn: sw.nisn, nis: sw.nis, nama: sw.nama, id_varian_pilihan: sw.id_varian_pilihan, status_peserta: sw.status_efektif });
    }
    const penugasan = {};
    for (const tg of ref.daftarPenugasanTa) penugasan[`${tg.id_varian}|${tg.id_kelas}`] = tg.guru.nama_lengkap;
    const status_input = {};
    for (const st of db.status_input || []) {
      if (st.id_kegiatan === keg.id_kegiatan) status_input[`${st.id_varian}|${st.id_kelas}`] = { ...st, versi: Number(st.versi) || 0 };
    }

    return balasanSukses({
      id_ta: keg.id_ta,
      kegiatan_dibuka: kegList.map((k) => ({ id_kegiatan: k.id_kegiatan, nama: k.nama, jenis: k.jenis, semester: k.semester, tingkat_peserta: k.tingkat_peserta, tanggal_buka: k.tanggal_buka, tanggal_tutup: k.tanggal_tutup })),
      kegiatan_terpilih: keg,
      kelas: listKls,
      varian: listVar.map((v) => ({ id_varian: v.id_varian, id_slot: v.id_slot, nama: v.nama, singkatan: v.singkatan, nama_slot: v.slot.nama, tingkat: v.slot.tingkat, multi_varian: (ref.petaVarianBySlot[v.id_slot] || []).length > 1 })),
      penugasan,
      status_input,
      peserta_per_kelas
    });
  }

  if (aksi === 'imporNilaiExcelGuru') {
    if (!punyaAkses(['admin', 'standar_penilaian'])) return balasanError('AKSES_DITOLAK', 'Hanya Standar Penilaian dan Admin yang dapat mengimpor nilai Excel guru.');
    const idKegiatan = String(data.id_kegiatan || '').trim();
    const paketList = Array.isArray(data.paket_kelas) ? data.paket_kelas : [];
    if (!idKegiatan || paketList.length === 0) return balasanError('PAKET_IMPOR_KOSONG', 'Pilih minimal satu kelas dan daftar nilai.');

    const hasil_per_kelas = [];
    let total_berubah = 0;
    const dibulatkan = [];

    for (const pk of paketList) {
      const konteks = siapkanKonteksInputDemo(idKegiatan, pk.id_varian, pk.id_kelas, false);
      if (konteks.error) return konteks.error;
      const res = jalankanSimpanBatchDemo(konteks, {
        versi_klien: pk.versi_klien !== undefined ? pk.versi_klien : 0,
        daftar_nilai: Array.isArray(pk.daftar_nilai) ? pk.daftar_nilai : [],
        sumber: 'impor',
        final_sekaligus: false
      });
      if (res.error) return res.error;
      total_berubah += res.hasil.jumlah_berubah;
      for (const dbItem of res.hasil.dibulatkan) {
        dibulatkan.push({ kelas: konteks.kelas.nama_kelas, ...dbItem });
      }
      hasil_per_kelas.push({
        id_kelas: konteks.kelas.id_kelas,
        nama_kelas: konteks.kelas.nama_kelas,
        id_varian: konteks.varian.id_varian,
        nama_varian: konteks.varian.nama,
        versi_baru: res.hasil.versi,
        jumlah_berubah: res.hasil.jumlah_berubah,
        statistik: res.hasil.statistik
      });
    }

    db.log.push({
      waktu: new Date().toISOString().replace('T', ' ').slice(0, 19),
      id_pengguna: sesi.id_pengguna,
      aksi: 'RINGKASAN_IMPOR_EXCEL',
      rincian: `${idKegiatan}: ${hasil_per_kelas.length} kelas diimpor sebagai draft, ${total_berubah} nilai diperbarui.`
    });
    simpanDbDemo(db);
    return balasanSukses({ id_kegiatan: idKegiatan, jumlah_kelas: hasil_per_kelas.length, total_berubah, dibulatkan, hasil_per_kelas });
  }

  /* ========================================================================
     TAHAP 4: MESIN PERHITUNGAN TERPUSAT & PEMANTAUAN NILAI
     ======================================================================== */

  const RENTANG_HISTOGRAM_DEMO = [
    { kunci: '0_49', label: '0–49', min: 0, max: 49 },
    { kunci: '50_59', label: '50–59', min: 50, max: 59 },
    { kunci: '60_69', label: '60–69', min: 60, max: 69 },
    { kunci: '70_79', label: '70–79', min: 70, max: 79 },
    { kunci: '80_89', label: '80–89', min: 80, max: 89 },
    { kunci: '90_100', label: '90–100', min: 90, max: 100 }
  ];

  const bulatkanDuaDesimalDemo = (angka) => {
    if (angka === null || angka === undefined || Number.isNaN(angka) || !Number.isFinite(angka)) return null;
    const n = Number(angka);
    const tanda = n < 0 ? -1 : 1;
    const abs = Math.abs(n);
    if (abs < 1e-6) return 0;
    const tetap = abs.toFixed(10);
    return tanda * Number(`${Math.round(Number(`${tetap}e2`))}e-2`);
  };

  const hitungStatKumpulanDemo = (nilaiList, totalPeserta, kktp) => {
    const terisi = nilaiList.length;
    let jumlah = 0;
    let tertinggi = null;
    let terendah = null;
    let tuntas = 0;
    let belum_tuntas = 0;
    for (const v of nilaiList) {
      jumlah += v;
      if (tertinggi === null || v > tertinggi) tertinggi = v;
      if (terendah === null || v < terendah) terendah = v;
      if (v >= kktp) tuntas += 1;
      else belum_tuntas += 1;
    }
    return {
      total_peserta: totalPeserta,
      terisi,
      kosong: Math.max(0, totalPeserta - terisi),
      rata_rata: terisi > 0 ? bulatkanDuaDesimalDemo(jumlah / terisi) : null,
      tertinggi,
      terendah,
      tuntas,
      belum_tuntas,
      persen_tuntas: terisi > 0 ? bulatkanDuaDesimalDemo((tuntas / terisi) * 100) : null
    };
  };

  const hitungHistogramDemo = (nilaiList) => {
    const counts = RENTANG_HISTOGRAM_DEMO.map(() => 0);
    for (const v of nilaiList) {
      for (let i = 0; i < RENTANG_HISTOGRAM_DEMO.length; i++) {
        if (v >= RENTANG_HISTOGRAM_DEMO[i].min && v <= RENTANG_HISTOGRAM_DEMO[i].max) {
          counts[i] += 1;
          break;
        }
      }
    }
    return {
      labels: RENTANG_HISTOGRAM_DEMO.map((r) => r.label),
      counts,
      total: nilaiList.length
    };
  };

  const cocokkanVarianSiswaDemo = (swObj, daftarVarian) => {
    if (!daftarVarian || daftarVarian.length === 0) return null;
    if (daftarVarian.length === 1) return daftarVarian[0];
    const pil = String(swObj.id_varian_pilihan || '').trim().toLowerCase();
    if (!pil) return null;
    return daftarVarian.find((vr) =>
      String(vr.id_varian || '').trim().toLowerCase() === pil ||
      String(vr.nama || '').trim().toLowerCase() === pil ||
      String(vr.singkatan || '').trim().toLowerCase() === pil
    ) || null;
  };

  const terapkanPeringkatKompetisiDemo = (daftar, propRank) => {
    const berperingkat = [];
    for (const item of daftar) {
      if (item.ada_nilai && item.jumlah !== null) berperingkat.push(item);
      else item[propRank] = null;
    }
    berperingkat.sort((a, b) => (b.jumlah !== a.jumlah ? b.jumlah - a.jumlah : String(a.nama).localeCompare(String(b.nama))));
    let posisi = 0;
    let prev = null;
    let rank = 0;
    for (const item of berperingkat) {
      posisi += 1;
      if (prev === null || item.jumlah !== prev) {
        rank = posisi;
        prev = item.jumlah;
      }
      item[propRank] = rank;
    }
  };

  const evaluasiAksesPemantauanDemo = () => {
    const adalah_pengelola = punyaAkses(['standar_penilaian']);
    const adalah_kepsek = punyaAkses(['kepsek']);
    const kelasWaliSemua = (db.kelas || []).filter((k) => String(k.id_wali || '').trim() === sesi.id_pengguna);
    if (!adalah_pengelola && !adalah_kepsek && kelasWaliSemua.length === 0) {
      return { error: balasanError('AKSES_DITOLAK', 'Halaman pemantauan hanya tersedia bagi Admin, Standar Penilaian, Kepala Sekolah, atau Wali Kelas.') };
    }
    const mode_akses = adalah_pengelola ? 'penuh' : (adalah_kepsek ? 'hanya_lihat_sekolah' : 'wali_kelas');
    return {
      mode_akses,
      boleh_lihat_semua_kelas: adalah_pengelola || adalah_kepsek,
      adalah_pengelola,
      adalah_kepsek,
      kelasWaliSemua
    };
  };

  const hitungMesinNilaiDemo = (kegMentah, hanyaFinal) => {
    const keg = normalisasiKegDemo(kegMentah);
    const ref = bangunRefInputDemo(keg.id_ta);
    const petaPengguna = Object.fromEntries((db.pengguna || []).map((u) => [u.id_pengguna, { nama: u.nama_lengkap, nip: u.nip || '' }]));
    const daftarKelas = (db.kelas || [])
      .filter((k) => k.id_ta === keg.id_ta && keg.tingkat_peserta.includes(String(k.tingkat)))
      .map((k) => ({
        ...k,
        id_wali: String(k.id_wali || '').trim(),
        nama_wali: k.id_wali && petaPengguna[k.id_wali] ? petaPengguna[k.id_wali].nama : '',
        nip_wali: k.id_wali && petaPengguna[k.id_wali] ? petaPengguna[k.id_wali].nip : ''
      }))
      .sort((a, b) => (a.tingkat !== b.tingkat ? Number(a.tingkat) - Number(b.tingkat) : a.nama_kelas.localeCompare(b.nama_kelas)));

    const petaKktp = ambilPetaKktpDemo(keg);
    const slotPerTingkat = { '7': [], '8': [], '9': [] };
    for (const sl of db.mapel_slot || []) {
      if (sl.id_ta === keg.id_ta && sl.aktif && keg.tingkat_peserta.includes(String(sl.tingkat))) {
        const vList = (ref.petaVarianBySlot[sl.id_slot] || []).map((v) => ({ id_varian: v.id_varian, id_slot: v.id_slot, nama: v.nama, singkatan: v.singkatan }));
        slotPerTingkat[sl.tingkat].push({
          id_slot: sl.id_slot,
          tingkat: String(sl.tingkat),
          kode: sl.kode,
          nama: sl.nama,
          singkatan: sl.singkatan || sl.nama,
          urutan: Number(sl.urutan) || 0,
          kktp: petaKktp.peta_slot[sl.id_slot] ?? keg.kktp_sekolah,
          varian: vList,
          multi_varian: vList.length > 1
        });
      }
    }
    for (const tg of keg.tingkat_peserta) {
      slotPerTingkat[tg].sort((a, b) => (a.urutan !== b.urutan ? a.urutan - b.urutan : a.nama.localeCompare(b.nama)));
    }

    const pesertaInfo = hitungPesertaEfektifDemo(keg);
    const pesertaAktif = pesertaInfo.daftar.filter((p) => p.status_efektif === 'ikut' || p.status_efektif === 'susulan');
    const pesertaPerKelasMentah = {};
    for (const sw of pesertaAktif) {
      if (!pesertaPerKelasMentah[sw.id_kelas]) pesertaPerKelasMentah[sw.id_kelas] = [];
      pesertaPerKelasMentah[sw.id_kelas].push(sw);
    }

    let belum_final_count = 0;
    for (const kl of daftarKelas) {
      const siswaKls = pesertaPerKelasMentah[kl.id_kelas] || [];
      for (const sl of slotPerTingkat[kl.tingkat] || []) {
        for (const vr of sl.varian) {
          const adaTug = Boolean(ref.petaPenugasanByKey[`${vr.id_varian}|${kl.id_kelas}`]);
          const saring = saringVarianDemo(siswaKls, vr, sl.varian);
          if (saring.daftar.length === 0 && !adaTug) continue;
          const stInfo = ambilStatusInputRowDemo(keg.id_kegiatan, vr.id_varian, kl.id_kelas);
          if (stInfo.status !== 'final') belum_final_count += 1;
        }
      }
    }

    const petaNilaiMentah = {};
    for (const nr of db.nilai || []) {
      if (nr.id_kegiatan !== keg.id_kegiatan) continue;
      const stN = String(nr.status || 'draft').trim().toLowerCase();
      if (hanyaFinal && stN !== 'final') continue;
      if (nr.nilai === '' || nr.nilai === null || nr.nilai === undefined) continue;
      const num = Number(nr.nilai);
      if (Number.isNaN(num) || num < 0 || num > 100) continue;
      petaNilaiMentah[`${nr.id_siswa}|${nr.id_varian}`] = { nilai: Math.round(num), status: stN };
    }

    const siswaPerKelas = Object.fromEntries(daftarKelas.map((k) => [k.id_kelas, []]));
    const siswaPerTingkat = Object.fromEntries(keg.tingkat_peserta.map((t) => [t, []]));
    const daftar_remedial = [];
    const daftar_belum_lengkap = [];

    for (const sw of pesertaAktif) {
      const slotTg = slotPerTingkat[sw.tingkat] || [];
      const pembagi = slotTg.length;
      const nilai_per_slot = {};
      const mapel_kosong = [];
      let jumlah = 0;
      let terisi_count = 0;

      for (const sl of slotTg) {
        let vr = cocokkanVarianSiswaDemo(sw, sl.varian);
        if (!vr && sl.multi_varian) {
          const terisiVr = sl.varian.filter((v) => petaNilaiMentah[`${sw.id_siswa}|${v.id_varian}`]);
          if (terisiVr.length === 1) vr = terisiVr[0];
        }
        const entri = vr ? (petaNilaiMentah[`${sw.id_siswa}|${vr.id_varian}`] || null) : null;
        if (entri) {
          const di_bawah_kktp = entri.nilai < sl.kktp;
          jumlah += entri.nilai;
          terisi_count += 1;
          nilai_per_slot[sl.id_slot] = {
            nilai: entri.nilai,
            kosong: false,
            status_nilai: entri.status,
            id_varian: vr.id_varian,
            nama_varian: vr.nama,
            tag_varian: sl.multi_varian ? vr.nama.toLowerCase() : '',
            kktp: sl.kktp,
            di_bawah_kktp
          };
          if (di_bawah_kktp) {
            daftar_remedial.push({
              id_siswa: sw.id_siswa,
              nisn: sw.nisn,
              nama: sw.nama,
              id_kelas: sw.id_kelas,
              nama_kelas: sw.nama_kelas,
              tingkat: sw.tingkat,
              id_slot: sl.id_slot,
              nama_slot: sl.nama,
              singkatan_slot: sl.singkatan,
              id_varian: vr.id_varian,
              nama_varian: vr.nama,
              nilai: entri.nilai,
              kktp: sl.kktp,
              selisih: sl.kktp - entri.nilai
            });
          }
        } else {
          mapel_kosong.push({ id_slot: sl.id_slot, nama_slot: sl.nama, singkatan_slot: sl.singkatan });
          nilai_per_slot[sl.id_slot] = {
            nilai: null,
            kosong: true,
            status_nilai: '',
            id_varian: vr ? vr.id_varian : '',
            nama_varian: vr ? vr.nama : '',
            tag_varian: sl.multi_varian && vr ? vr.nama.toLowerCase() : '',
            kktp: sl.kktp,
            di_bawah_kktp: false
          };
        }
      }

      const ada_nilai = terisi_count > 0;
      const status_kelengkapan = !ada_nilai ? 'belum_ada_nilai' : (mapel_kosong.length > 0 ? 'belum_lengkap' : 'lengkap');
      const baris = {
        id_siswa: sw.id_siswa,
        nisn: sw.nisn,
        nis: sw.nis,
        nama: sw.nama,
        jenis_kelamin: sw.jenis_kelamin,
        id_kelas: sw.id_kelas,
        nama_kelas: sw.nama_kelas,
        tingkat: sw.tingkat,
        id_varian_pilihan: sw.id_varian_pilihan,
        status_peserta: sw.status_efektif,
        nilai_per_slot,
        jumlah: ada_nilai ? jumlah : null,
        rata_rata: (ada_nilai && pembagi > 0) ? bulatkanDuaDesimalDemo(jumlah / pembagi) : null,
        terisi_count,
        total_slot: pembagi,
        ada_nilai,
        status_kelengkapan,
        mapel_kosong,
        peringkat_kelas: null,
        peringkat_paralel: null
      };
      if (siswaPerKelas[sw.id_kelas]) siswaPerKelas[sw.id_kelas].push(baris);
      if (siswaPerTingkat[sw.tingkat]) siswaPerTingkat[sw.tingkat].push(baris);
      if (status_kelengkapan !== 'lengkap') {
        daftar_belum_lengkap.push({
          id_siswa: sw.id_siswa,
          nisn: sw.nisn,
          nama: sw.nama,
          id_kelas: sw.id_kelas,
          nama_kelas: sw.nama_kelas,
          tingkat: sw.tingkat,
          status_peserta: sw.status_efektif,
          status_kelengkapan,
          terisi_count,
          total_slot: pembagi,
          mapel_kosong: mapel_kosong.map((m) => m.nama_slot)
        });
      }
    }

    for (const kl of daftarKelas) terapkanPeringkatKompetisiDemo(siswaPerKelas[kl.id_kelas] || [], 'peringkat_kelas');
    for (const tg of keg.tingkat_peserta) terapkanPeringkatKompetisiDemo(siswaPerTingkat[tg] || [], 'peringkat_paralel');

    const bangunStatKelompokDemo = (barisList, slotList) => {
      const statistik_slot = {};
      const semua_nilai = [];
      const rekap_varian = [];
      let totalTerisi = 0;
      let totalTuntas = 0;

      for (const sl of slotList) {
        const nilaiSlot = [];
        for (const b of barisList) {
          const sel = b.nilai_per_slot[sl.id_slot];
          if (sel && !sel.kosong && sel.nilai !== null) {
            nilaiSlot.push(sel.nilai);
            semua_nilai.push(sel.nilai);
            totalTerisi += 1;
            if (sel.nilai >= sl.kktp) totalTuntas += 1;
          }
        }
        const st = { ...hitungStatKumpulanDemo(nilaiSlot, barisList.length, sl.kktp), id_slot: sl.id_slot, kode: sl.kode, nama: sl.nama, singkatan: sl.singkatan, kktp: sl.kktp, multi_varian: sl.multi_varian, per_varian: [] };
        if (sl.multi_varian) {
          for (const vr of sl.varian) {
            const nilaiV = [];
            let pesertaV = 0;
            for (const swRow of barisList) {
              const cocok = cocokkanVarianSiswaDemo(swRow, sl.varian);
              const sel = swRow.nilai_per_slot[sl.id_slot];
              if ((cocok && cocok.id_varian === vr.id_varian) || (!cocok && sel && !sel.kosong && sel.id_varian === vr.id_varian)) {
                pesertaV += 1;
                if (sel && !sel.kosong && sel.nilai !== null) nilaiV.push(sel.nilai);
              }
            }
            const sv = { ...hitungStatKumpulanDemo(nilaiV, pesertaV, sl.kktp), id_varian: vr.id_varian, id_slot: sl.id_slot, nama_slot: sl.nama, nama: vr.nama, singkatan: vr.singkatan, kktp: sl.kktp };
            st.per_varian.push(sv);
            rekap_varian.push(sv);
          }
        }
        statistik_slot[sl.id_slot] = st;
      }

      let peserta_ada_nilai = 0;
      let peserta_lengkap = 0;
      let peserta_belum_lengkap = 0;
      let peserta_belum_ada_nilai = 0;
      let sumJumlah = 0;
      for (const b of barisList) {
        if (b.ada_nilai && b.jumlah !== null) {
          peserta_ada_nilai += 1;
          sumJumlah += b.jumlah;
        }
        if (b.status_kelengkapan === 'lengkap') peserta_lengkap += 1;
        else if (b.status_kelengkapan === 'belum_lengkap') peserta_belum_lengkap += 1;
        else peserta_belum_ada_nilai += 1;
      }

      return {
        statistik_slot,
        rekap_varian,
        semua_nilai,
        ringkasan: {
          jumlah_peserta: barisList.length,
          peserta_ada_nilai,
          peserta_lengkap,
          peserta_belum_lengkap,
          peserta_belum_ada_nilai,
          rata_rata_jumlah: peserta_ada_nilai > 0 ? bulatkanDuaDesimalDemo(sumJumlah / peserta_ada_nilai) : null,
          rata_rata_seluruh_slot: (peserta_ada_nilai > 0 && slotList.length > 0) ? bulatkanDuaDesimalDemo(sumJumlah / (peserta_ada_nilai * slotList.length)) : null,
          persen_tuntas_keseluruhan: totalTerisi > 0 ? bulatkanDuaDesimalDemo((totalTuntas / totalTerisi) * 100) : null,
          total_sel_terisi: totalTerisi,
          total_sel_tuntas: totalTuntas
        }
      };
    };

    const lembar_per_kelas = {};
    for (const kl of daftarKelas) {
      const barisKls = [...(siswaPerKelas[kl.id_kelas] || [])].sort((a, b) => a.nama.localeCompare(b.nama));
      const statKls = bangunStatKelompokDemo(barisKls, slotPerTingkat[kl.tingkat] || []);
      lembar_per_kelas[kl.id_kelas] = { kelas: kl, slot_mapel: slotPerTingkat[kl.tingkat] || [], baris_siswa: barisKls, ...statKls };
    }

    const lembar_paralel_per_tingkat = {};
    const rekap_per_tingkat = {};
    const semuaNilaiSekolah = [];
    let totalTerisiSek = 0;
    let totalTuntasSek = 0;
    let totalPesertaSek = 0;
    let totalAdaNilaiSek = 0;
    let totalLengkapSek = 0;
    let totalBelumLengkapSek = 0;
    let totalBelumAdaNilaiSek = 0;
    let sumRataSek = 0;
    let bobotSek = 0;
    const rekapVarianMap = {};

    for (const tg of keg.tingkat_peserta) {
      const slotTg = slotPerTingkat[tg] || [];
      const barisPar = [...(siswaPerTingkat[tg] || [])].sort((a, b) => {
        if (a.peringkat_paralel !== null && b.peringkat_paralel !== null) {
          if (a.peringkat_paralel !== b.peringkat_paralel) return a.peringkat_paralel - b.peringkat_paralel;
        } else if (a.peringkat_paralel !== null) return -1;
        else if (b.peringkat_paralel !== null) return 1;
        return a.nama.localeCompare(b.nama) || a.nama_kelas.localeCompare(b.nama_kelas);
      });
      const statTg = bangunStatKelompokDemo(barisPar, slotTg);
      lembar_paralel_per_tingkat[tg] = { tingkat: tg, slot_mapel: slotTg, baris_siswa: barisPar, ...statTg };

      const sebaran_per_slot = {};
      for (const sl of slotTg) {
        sebaran_per_slot[sl.id_slot] = hitungHistogramDemo(barisPar.map((b) => b.nilai_per_slot[sl.id_slot]).filter((sel) => sel && !sel.kosong && sel.nilai !== null).map((sel) => sel.nilai));
      }

      const daftar_kelas_tg = daftarKelas.filter((k) => k.tingkat === tg).map((k) => ({
        id_kelas: k.id_kelas,
        nama_kelas: k.nama_kelas,
        nama_wali: k.nama_wali,
        ringkasan: lembar_per_kelas[k.id_kelas].ringkasan,
        statistik_slot: lembar_per_kelas[k.id_kelas].statistik_slot,
        rekap_varian: lembar_per_kelas[k.id_kelas].rekap_varian
      }));

      rekap_per_tingkat[tg] = {
        tingkat: tg,
        slot_mapel: slotTg,
        daftar_kelas: daftar_kelas_tg,
        statistik_slot: statTg.statistik_slot,
        rekap_varian: statTg.rekap_varian,
        ringkasan: statTg.ringkasan,
        sebaran_nilai: hitungHistogramDemo(statTg.semua_nilai),
        sebaran_per_slot
      };

      semuaNilaiSekolah.push(...statTg.semua_nilai);
      totalTerisiSek += statTg.ringkasan.total_sel_terisi;
      totalTuntasSek += statTg.ringkasan.total_sel_tuntas;
      totalPesertaSek += statTg.ringkasan.jumlah_peserta;
      totalAdaNilaiSek += statTg.ringkasan.peserta_ada_nilai;
      totalLengkapSek += statTg.ringkasan.peserta_lengkap;
      totalBelumLengkapSek += statTg.ringkasan.peserta_belum_lengkap;
      totalBelumAdaNilaiSek += statTg.ringkasan.peserta_belum_ada_nilai;
      for (const b of barisPar) {
        if (b.ada_nilai && b.jumlah !== null && slotTg.length > 0) {
          sumRataSek += b.jumlah;
          bobotSek += slotTg.length;
        }
      }
      for (const rv of statTg.rekap_varian) {
        const keyV = rv.nama.toLowerCase();
        if (!rekapVarianMap[keyV]) rekapVarianMap[keyV] = { nama: rv.nama, singkatan: rv.singkatan, nilai_list: [], total_peserta: 0, tuntas: 0 };
        rekapVarianMap[keyV].total_peserta += rv.total_peserta;
        rekapVarianMap[keyV].tuntas += rv.tuntas;
        for (const bp of barisPar) {
          const slItem = bp.nilai_per_slot[rv.id_slot];
          if (slItem && !slItem.kosong && slItem.id_varian === rv.id_varian && slItem.nilai !== null) rekapVarianMap[keyV].nilai_list.push(slItem.nilai);
        }
      }
    }

    const rekap_varian = Object.values(rekapVarianMap).sort((a, b) => a.nama.localeCompare(b.nama)).map((g) => {
      const s = hitungStatKumpulanDemo(g.nilai_list, g.total_peserta, keg.kktp_sekolah);
      s.tuntas = g.tuntas;
      s.belum_tuntas = Math.max(0, g.nilai_list.length - g.tuntas);
      s.persen_tuntas = g.nilai_list.length > 0 ? bulatkanDuaDesimalDemo((g.tuntas / g.nilai_list.length) * 100) : null;
      return { ...s, nama: g.nama, singkatan: g.singkatan };
    });

    daftar_remedial.sort((a, b) => Number(a.tingkat) - Number(b.tingkat) || a.nama_kelas.localeCompare(b.nama_kelas) || a.nama.localeCompare(b.nama) || a.nama_slot.localeCompare(b.nama_slot));
    daftar_belum_lengkap.sort((a, b) => Number(a.tingkat) - Number(b.tingkat) || a.nama_kelas.localeCompare(b.nama_kelas) || a.nama.localeCompare(b.nama));

    return {
      kegiatan: keg,
      hanya_final: Boolean(hanyaFinal),
      belum_final_count,
      daftar_kelas: daftarKelas,
      slot_per_tingkat: slotPerTingkat,
      lembar_per_kelas,
      lembar_paralel_per_tingkat,
      rekap_per_tingkat,
      ringkasan_sekolah: {
        jumlah_peserta: totalPesertaSek,
        peserta_ada_nilai: totalAdaNilaiSek,
        peserta_lengkap: totalLengkapSek,
        peserta_belum_lengkap: totalBelumLengkapSek,
        peserta_belum_ada_nilai: totalBelumAdaNilaiSek,
        rata_rata_seluruh_slot: bobotSek > 0 ? bulatkanDuaDesimalDemo(sumRataSek / bobotSek) : null,
        persen_tuntas_keseluruhan: totalTerisiSek > 0 ? bulatkanDuaDesimalDemo((totalTuntasSek / totalTerisiSek) * 100) : null,
        rekap_varian
      },
      sebaran_sekolah: hitungHistogramDemo(semuaNilaiSekolah),
      daftar_remedial,
      daftar_belum_lengkap
    };
  };

  if (aksi === 'ambilKonteksPemantauan') {
    const akses = evaluasiAksesPemantauanDemo();
    if (akses.error) return akses.error;
    const idTaDiminta = String(data.id_ta || '').trim();
    const kegList = (db.kegiatan || []).map(normalisasiKegDemo).filter((k) => (!idTaDiminta || k.id_ta === idTaDiminta) && (akses.adalah_pengelola || k.status !== 'draft')).reverse();
    let kegTerpilih = kegList.find((k) => k.id_kegiatan === String(data.id_kegiatan || '').trim()) || null;
    if (!kegTerpilih && kegList.length > 0) {
      const taAktif = (db.tahun_ajaran || []).find((t) => t.aktif) || (db.tahun_ajaran || [])[0];
      const kandidat = taAktif ? kegList.filter((k) => k.id_ta === taAktif.id_ta) : kegList;
      const sumber = kandidat.length > 0 ? kandidat : kegList;
      kegTerpilih = sumber.find((k) => k.status === 'dibuka' || k.status === 'dikunci') || sumber[0];
    }
    const petaPengguna = Object.fromEntries((db.pengguna || []).map((u) => [u.id_pengguna, u.nama_lengkap]));
    const daftarKelas = kegTerpilih ? (db.kelas || []).filter((kl) =>
      kl.id_ta === kegTerpilih.id_ta &&
      kegTerpilih.tingkat_peserta.includes(String(kl.tingkat)) &&
      (akses.boleh_lihat_semua_kelas || String(kl.id_wali || '').trim() === sesi.id_pengguna)
    ).map((kl) => ({ ...kl, id_wali: String(kl.id_wali || '').trim(), nama_wali: kl.id_wali ? (petaPengguna[kl.id_wali] || '') : '' }))
      .sort((a, b) => Number(a.tingkat) - Number(b.tingkat) || a.nama_kelas.localeCompare(b.nama_kelas)) : [];

    return balasanSukses({
      mode_akses: akses.mode_akses,
      boleh_lihat_paralel: akses.boleh_lihat_semua_kelas,
      boleh_lihat_rekap: akses.boleh_lihat_semua_kelas,
      boleh_lihat_grafik: akses.boleh_lihat_semua_kelas,
      boleh_lihat_remedial: akses.boleh_lihat_semua_kelas,
      boleh_kelola_progres: akses.adalah_pengelola,
      tahun_ajaran: db.tahun_ajaran || [],
      id_ta: kegTerpilih ? kegTerpilih.id_ta : (idTaDiminta || selesaikanTa('')),
      kegiatan: kegList.map((k) => ({ id_kegiatan: k.id_kegiatan, id_ta: k.id_ta, jenis: k.jenis, nama: k.nama, semester: k.semester, status: k.status, tingkat_peserta: k.tingkat_peserta, tanggal_buka: k.tanggal_buka, tanggal_tutup: k.tanggal_tutup, mode_kktp: k.mode_kktp, kktp_sekolah: k.kktp_sekolah, tampil_kktp: k.tampil_kktp })),
      kegiatan_terpilih: kegTerpilih,
      kelas: daftarKelas
    });
  }

  if (aksi === 'ambilLembarKelas') {
    const akses = evaluasiAksesPemantauanDemo();
    if (akses.error) return akses.error;
    const kegMentah = (db.kegiatan || []).find((k) => k.id_kegiatan === String(data.id_kegiatan || '').trim());
    if (!kegMentah) return balasanError('KEGIATAN_TIDAK_DITEMUKAN', 'Kegiatan tidak ditemukan.');
    const keg = normalisasiKegDemo(kegMentah);
    if (!akses.adalah_pengelola && keg.status === 'draft') return balasanError('AKSES_DITOLAK', 'Kegiatan Draft tidak tersedia untuk tampilan Anda.');

    let idKelas = String(data.id_kelas || '').trim();
    if (!idKelas) {
      if (!akses.boleh_lihat_semua_kelas) {
        const kWali = (db.kelas || []).filter((k) => k.id_ta === keg.id_ta && String(k.id_wali || '').trim() === sesi.id_pengguna && keg.tingkat_peserta.includes(String(k.tingkat)));
        if (kWali.length === 0) return balasanError('AKSES_DITOLAK', 'Anda bukan wali kelas peserta kegiatan ini.');
        idKelas = kWali[0].id_kelas;
      } else {
        return balasanError('KELAS_WAJIB', 'Pilih kelas yang akan ditampilkan.');
      }
    }
    const kTarget = (db.kelas || []).find((k) => k.id_kelas === idKelas && k.id_ta === keg.id_ta);
    if (!kTarget) return balasanError('KELAS_TIDAK_DITEMUKAN', 'Kelas tidak ditemukan pada tahun ajaran kegiatan.');
    if (!akses.boleh_lihat_semua_kelas && String(kTarget.id_wali || '').trim() !== sesi.id_pengguna) {
      return balasanError('AKSES_DITOLAK', 'Anda hanya berhak melihat Lembar Kelas untuk kelas perwalian Anda.');
    }
    const hasilMesin = hitungMesinNilaiDemo(keg, Boolean(data.hanya_final));
    const lembar = hasilMesin.lembar_per_kelas[idKelas];
    if (!lembar) return balasanError('KELAS_BUKAN_PESERTA', 'Kelas ini tidak termasuk peserta kegiatan.');
    return balasanSukses({ mode_akses: akses.mode_akses, kegiatan: hasilMesin.kegiatan, hanya_final: hasilMesin.hanya_final, belum_final_count: hasilMesin.belum_final_count, kelas: lembar.kelas, slot_mapel: lembar.slot_mapel, baris_siswa: lembar.baris_siswa, statistik_slot: lembar.statistik_slot, rekap_varian: lembar.rekap_varian, ringkasan: lembar.ringkasan });
  }

  if (aksi === 'ambilLembarParalel') {
    const akses = evaluasiAksesPemantauanDemo();
    if (akses.error) return akses.error;
    if (!akses.boleh_lihat_semua_kelas) return balasanError('AKSES_DITOLAK', 'Lembar Paralel hanya tersedia untuk Admin, Standar Penilaian, atau Kepala Sekolah.');
    const kegMentah = (db.kegiatan || []).find((k) => k.id_kegiatan === String(data.id_kegiatan || '').trim());
    if (!kegMentah) return balasanError('KEGIATAN_TIDAK_DITEMUKAN', 'Kegiatan tidak ditemukan.');
    const keg = normalisasiKegDemo(kegMentah);
    if (!akses.adalah_pengelola && keg.status === 'draft') return balasanError('AKSES_DITOLAK', 'Kegiatan Draft tidak tersedia untuk tampilan Anda.');
    const hasilMesin = hitungMesinNilaiDemo(keg, Boolean(data.hanya_final));
    const tgTersedia = hasilMesin.kegiatan.tingkat_peserta || [];
    const tg = tgTersedia.includes(String(data.tingkat || '').trim()) ? String(data.tingkat).trim() : (tgTersedia[0] || '');
    const dp = hasilMesin.lembar_paralel_per_tingkat[tg] || { tingkat: tg, slot_mapel: [], baris_siswa: [], statistik_slot: {}, rekap_varian: [], ringkasan: { jumlah_peserta: 0, peserta_ada_nilai: 0, peserta_lengkap: 0, peserta_belum_lengkap: 0, peserta_belum_ada_nilai: 0, rata_rata_jumlah: null, rata_rata_seluruh_slot: null, persen_tuntas_keseluruhan: null } };
    return balasanSukses({ mode_akses: akses.mode_akses, kegiatan: hasilMesin.kegiatan, hanya_final: hasilMesin.hanya_final, belum_final_count: hasilMesin.belum_final_count, tingkat: tg, tingkat_tersedia: tgTersedia, ...dp });
  }

  if (aksi === 'ambilRekapDanGrafik') {
    const akses = evaluasiAksesPemantauanDemo();
    if (akses.error) return akses.error;
    if (!akses.boleh_lihat_semua_kelas) return balasanError('AKSES_DITOLAK', 'Rekapitulasi dan Grafik hanya tersedia untuk Admin, Standar Penilaian, atau Kepala Sekolah.');
    const kegMentah = (db.kegiatan || []).find((k) => k.id_kegiatan === String(data.id_kegiatan || '').trim());
    if (!kegMentah) return balasanError('KEGIATAN_TIDAK_DITEMUKAN', 'Kegiatan tidak ditemukan.');
    const keg = normalisasiKegDemo(kegMentah);
    if (!akses.adalah_pengelola && keg.status === 'draft') return balasanError('AKSES_DITOLAK', 'Kegiatan Draft tidak tersedia untuk tampilan Anda.');
    const hasilMesin = hitungMesinNilaiDemo(keg, Boolean(data.hanya_final));
    return balasanSukses({ mode_akses: akses.mode_akses, kegiatan: hasilMesin.kegiatan, hanya_final: hasilMesin.hanya_final, belum_final_count: hasilMesin.belum_final_count, tingkat_tersedia: hasilMesin.kegiatan.tingkat_peserta, ringkasan_sekolah: hasilMesin.ringkasan_sekolah, rekap_per_tingkat: hasilMesin.rekap_per_tingkat, sebaran_sekolah: hasilMesin.sebaran_sekolah });
  }

  if (aksi === 'ambilDaftarRemedial') {
    const akses = evaluasiAksesPemantauanDemo();
    if (akses.error) return akses.error;
    if (!akses.boleh_lihat_semua_kelas) return balasanError('AKSES_DITOLAK', 'Daftar Remedial hanya tersedia untuk Admin, Standar Penilaian, atau Kepala Sekolah.');
    const kegMentah = (db.kegiatan || []).find((k) => k.id_kegiatan === String(data.id_kegiatan || '').trim());
    if (!kegMentah) return balasanError('KEGIATAN_TIDAK_DITEMUKAN', 'Kegiatan tidak ditemukan.');
    const keg = normalisasiKegDemo(kegMentah);
    if (!akses.adalah_pengelola && keg.status === 'draft') return balasanError('AKSES_DITOLAK', 'Kegiatan Draft tidak tersedia untuk tampilan Anda.');
    const hasilMesin = hitungMesinNilaiDemo(keg, Boolean(data.hanya_final));
    const fTg = String(data.tingkat || '').trim();
    const fKls = String(data.id_kelas || '').trim();
    const fSlot = String(data.id_slot || '').trim();
    const remedial = hasilMesin.daftar_remedial.filter((x) => (!fTg || x.tingkat === fTg) && (!fKls || x.id_kelas === fKls) && (!fSlot || x.id_slot === fSlot));
    const belum_lengkap = hasilMesin.daftar_belum_lengkap.filter((x) => (!fTg || x.tingkat === fTg) && (!fKls || x.id_kelas === fKls));
    const slotFilter = [];
    for (const tg of hasilMesin.kegiatan.tingkat_peserta) {
      if (fTg && tg !== fTg) continue;
      for (const s of hasilMesin.slot_per_tingkat[tg] || []) slotFilter.push({ id_slot: s.id_slot, tingkat: tg, nama: s.nama, singkatan: s.singkatan, kktp: s.kktp });
    }
    return balasanSukses({
      mode_akses: akses.mode_akses,
      kegiatan: hasilMesin.kegiatan,
      hanya_final: hasilMesin.hanya_final,
      belum_final_count: hasilMesin.belum_final_count,
      opsi_filter: { tingkat: hasilMesin.kegiatan.tingkat_peserta, kelas: hasilMesin.daftar_kelas.filter((k) => !fTg || k.tingkat === fTg), slot: slotFilter },
      ringkasan: {
        jumlah_kasus_remedial: remedial.length,
        jumlah_siswa_remedial: new Set(remedial.map((r) => r.id_siswa)).size,
        jumlah_belum_lengkap: belum_lengkap.length,
        jumlah_belum_ada_nilai: belum_lengkap.filter((b) => b.status_kelengkapan === 'belum_ada_nilai').length
      },
      remedial,
      belum_lengkap
    });
  }

  /* ========================================================================
     TAHAP 5A: LAPORAN CETAK RESMI (PDF & EXCEL)
     ======================================================================== */
  const romawiTingkatDemo = (t) => ({ '7': 'VII', '8': 'VIII', '9': 'IX' }[String(t || '').trim()] || String(t || ''));
  const formatKelasRomawiDemo = (kl) => {
    if (!kl) return '';
    const r = romawiTingkatDemo(kl.tingkat);
    const rb = String(kl.rombel || '').trim() || String(kl.nama_kelas || '').replace(/^(7|8|9)/, '').trim();
    return rb ? `${r} ${rb}` : String(kl.nama_kelas || r);
  };
  const evaluasiAksesLaporanDemo = () => {
    const adalah_pengelola = punyaAkses(['standar_penilaian']);
    const kelasWaliSemua = (db.kelas || []).filter((k) => String(k.id_wali || '').trim() === sesi.id_pengguna);
    if (!adalah_pengelola && kelasWaliSemua.length === 0) {
      return { error: balasanError('AKSES_DITOLAK', 'Fitur unduh laporan hanya tersedia bagi Admin, Standar Penilaian, atau Wali Kelas untuk kelas perwaliannya.') };
    }
    return {
      mode_akses: adalah_pengelola ? 'penuh' : 'wali_kelas',
      adalah_pengelola,
      boleh_semua_laporan: adalah_pengelola,
      boleh_matikan_belum_final: adalah_pengelola,
      kelasWaliSemua
    };
  };
  const susunPengaturanLaporanDemo = () => ({
    nama_sekolah: String(db.pengaturan.nama_sekolah || PENGATURAN_AWAL_DEMO.nama_sekolah),
    nama_dinas: String(db.pengaturan.nama_dinas || ''),
    alamat_sekolah: String(db.pengaturan.alamat_sekolah || ''),
    kontak_sekolah: String(db.pengaturan.kontak_sekolah || ''),
    nama_kepsek: String(db.pengaturan.nama_kepsek || ''),
    nip_kepsek: String(db.pengaturan.nip_kepsek || ''),
    tempat_ttd: String(db.pengaturan.tempat_ttd || PENGATURAN_AWAL_DEMO.tempat_ttd),
    format_tanggal_default: String(db.pengaturan.format_tanggal_default || 'DD MMMM YYYY'),
    logo_data_uri: String(db.pengaturan.logo_data_uri || ''),
    laporan_kertas_default: String(db.pengaturan.laporan_kertas_default || 'F4').toUpperCase() === 'A4' ? 'A4' : 'F4',
    laporan_tampil_logo_default: String(db.pengaturan.laporan_tampil_logo_default || 'tidak') === 'ya',
    laporan_tampil_alamat_default: String(db.pengaturan.laporan_tampil_alamat_default || 'tidak') === 'ya',
    laporan_nomor_halaman_default: String(db.pengaturan.laporan_nomor_halaman_default || 'ya') !== 'tidak',
    laporan_tanda_varian_default: String(db.pengaturan.laporan_tanda_varian_default || 'ya') !== 'tidak',
    laporan_tampil_peringkat_siswa_default: String(db.pengaturan.laporan_tampil_peringkat_siswa_default || 'ya') !== 'tidak',
    laporan_tampil_pembanding_siswa_default: String(db.pengaturan.laporan_tampil_pembanding_siswa_default || 'ya') !== 'tidak'
  });
  const hitungBelumFinalCakupanDemo = (hasilMesin, idKelasTarget) => {
    const keg = hasilMesin.kegiatan;
    const ref = bangunRefInputDemo(keg.id_ta);
    let belum = 0;
    for (const idKls of idKelasTarget) {
      const lembar = hasilMesin.lembar_per_kelas[idKls];
      if (!lembar) continue;
      for (const sl of hasilMesin.slot_per_tingkat[lembar.kelas.tingkat] || []) {
        for (const vr of sl.varian) {
          const adaTug = Boolean(ref.petaPenugasanByKey[`${vr.id_varian}|${idKls}`]);
          const adaPes = !sl.multi_varian
            ? (lembar.baris_siswa || []).length > 0
            : (lembar.baris_siswa || []).some((sw) => {
                const p = String(sw.id_varian_pilihan || '').trim().toLowerCase();
                return p === vr.id_varian.toLowerCase() || p === vr.nama.toLowerCase() || p === vr.singkatan.toLowerCase();
              });
          if (!adaPes && !adaTug) continue;
          if (ambilStatusInputRowDemo(keg.id_kegiatan, vr.id_varian, idKls).status !== 'final') belum += 1;
        }
      }
    }
    return belum;
  };
  const hitungKelengkapanDemo = (barisList) => {
    let siswa_belum_lengkap = 0;
    let sel_kosong = 0;
    for (const b of barisList) {
      if (b.status_kelengkapan !== 'lengkap') siswa_belum_lengkap += 1;
      sel_kosong += Math.max(0, (Number(b.total_slot) || 0) - (Number(b.terisi_count) || 0));
    }
    return { siswa_belum_lengkap, sel_kosong };
  };

  if (aksi === 'ambilKonteksLaporan') {
    const akses = evaluasiAksesLaporanDemo();
    if (akses.error) return akses.error;
    const idTaDiminta = String(data.id_ta || '').trim();
    const kegList = (db.kegiatan || []).map(normalisasiKegDemo).filter((k) => (!idTaDiminta || k.id_ta === idTaDiminta) && (akses.adalah_pengelola || k.status !== 'draft')).reverse();
    let kegTerpilih = kegList.find((k) => k.id_kegiatan === String(data.id_kegiatan || '').trim()) || null;
    if (!kegTerpilih && kegList.length > 0) {
      const taAktif = (db.tahun_ajaran || []).find((t) => t.aktif) || (db.tahun_ajaran || [])[0];
      const kandidat = taAktif ? kegList.filter((k) => k.id_ta === taAktif.id_ta) : kegList;
      const sumber = kandidat.length > 0 ? kandidat : kegList;
      kegTerpilih = sumber.find((k) => k.status === 'dibuka' || k.status === 'dikunci') || sumber[0];
    }
    const petaPengguna = Object.fromEntries((db.pengguna || []).map((u) => [u.id_pengguna, { nama: u.nama_lengkap, nip: u.nip || '' }]));
    const daftarKelas = kegTerpilih ? (db.kelas || []).filter((kl) =>
      kl.id_ta === kegTerpilih.id_ta &&
      kegTerpilih.tingkat_peserta.includes(String(kl.tingkat)) &&
      (akses.boleh_semua_laporan || String(kl.id_wali || '').trim() === sesi.id_pengguna)
    ).map((kl) => ({
      ...kl,
      id_wali: String(kl.id_wali || '').trim(),
      nama_wali: kl.id_wali && petaPengguna[kl.id_wali] ? petaPengguna[kl.id_wali].nama : '',
      nip_wali: kl.id_wali && petaPengguna[kl.id_wali] ? petaPengguna[kl.id_wali].nip : ''
    })).sort((a, b) => Number(a.tingkat) - Number(b.tingkat) || a.nama_kelas.localeCompare(b.nama_kelas)) : [];
    const idTaEfektif = kegTerpilih ? kegTerpilih.id_ta : (idTaDiminta || selesaikanTa(''));
    const taObj = (db.tahun_ajaran || []).find((t) => t.id_ta === idTaEfektif);
    return balasanSukses({
      mode_akses: akses.mode_akses,
      boleh_semua_laporan: akses.boleh_semua_laporan,
      boleh_matikan_belum_final: akses.boleh_matikan_belum_final,
      jenis_laporan_tersedia: akses.boleh_semua_laporan ? ['kelas', 'paralel', 'rekap'] : ['kelas'],
      tahun_ajaran: db.tahun_ajaran || [],
      id_ta: idTaEfektif,
      tahun_ajaran_nama: taObj ? taObj.nama : '',
      kegiatan: kegList,
      kegiatan_terpilih: kegTerpilih,
      kelas: daftarKelas,
      tingkat_tersedia: kegTerpilih ? kegTerpilih.tingkat_peserta : [],
      pengaturan_laporan: susunPengaturanLaporanDemo()
    });
  }

  if (aksi === 'ambilDataLaporan') {
    const akses = evaluasiAksesLaporanDemo();
    if (akses.error) return akses.error;
    const jenisLaporan = String(data.jenis_laporan || 'kelas').trim().toLowerCase();
    if (!['kelas', 'paralel', 'rekap'].includes(jenisLaporan)) return balasanError('JENIS_LAPORAN_SALAH', 'Jenis laporan tidak valid.');
    if (!akses.boleh_semua_laporan && jenisLaporan !== 'kelas') return balasanError('AKSES_DITOLAK', 'Wali kelas hanya berhak mengunduh Lembar Nilai Kelas perwaliannya.');
    const kegMentah = (db.kegiatan || []).find((k) => k.id_kegiatan === String(data.id_kegiatan || '').trim());
    if (!kegMentah) return balasanError('KEGIATAN_TIDAK_DITEMUKAN', 'Kegiatan tidak ditemukan.');
    const keg = normalisasiKegDemo(kegMentah);
    if (!akses.adalah_pengelola && keg.status === 'draft') return balasanError('AKSES_DITOLAK', 'Kegiatan Draft tidak tersedia untuk diunduh.');

    const hasilMesin = hitungMesinNilaiDemo(keg, Boolean(data.hanya_final));
    const taObj = (db.tahun_ajaran || []).find((t) => t.id_ta === keg.id_ta);
    const tahun_ajaran_nama = taObj ? taObj.nama : '';
    const pengaturan_kop = susunPengaturanLaporanDemo();
    const cakupan = data.cakupan && typeof data.cakupan === 'object' ? data.cakupan : {};

    if (jenisLaporan === 'kelas') {
      let mode_cakupan = String(cakupan.mode || 'satu_kelas').trim().toLowerCase();
      let idKelasTarget = [];
      if (!akses.boleh_semua_laporan) {
        const waliIds = hasilMesin.daftar_kelas.filter((k) => k.id_wali === sesi.id_pengguna).map((k) => k.id_kelas);
        if (waliIds.length === 0) return balasanError('AKSES_DITOLAK', 'Anda tidak tercatat sebagai wali kelas pada kegiatan ini.');
        if (Array.isArray(cakupan.id_kelas_list) && cakupan.id_kelas_list.length > 0) {
          for (const idM of cakupan.id_kelas_list) {
            if (!waliIds.includes(idM)) return balasanError('AKSES_DITOLAK', 'Anda hanya berhak mengunduh Lembar Kelas untuk kelas perwalian Anda.');
            if (!idKelasTarget.includes(idM)) idKelasTarget.push(idM);
          }
        } else if (mode_cakupan === 'semua_perwalian') {
          idKelasTarget = [...waliIds];
        } else {
          idKelasTarget = [waliIds[0]];
        }
        mode_cakupan = idKelasTarget.length > 1 ? 'beberapa_kelas' : 'satu_kelas';
      } else {
        if (mode_cakupan === 'seluruh_sekolah') {
          idKelasTarget = hasilMesin.daftar_kelas.map((k) => k.id_kelas);
        } else if (mode_cakupan === 'satu_tingkat') {
          idKelasTarget = hasilMesin.daftar_kelas.filter((k) => k.tingkat === String(cakupan.tingkat || '')).map((k) => k.id_kelas);
        } else {
          const raw = Array.isArray(cakupan.id_kelas_list) ? cakupan.id_kelas_list : (cakupan.id_kelas ? [cakupan.id_kelas] : []);
          idKelasTarget = [...new Set(raw.filter((idK) => Boolean(hasilMesin.lembar_per_kelas[idK])))];
        }
      }
      if (idKelasTarget.length === 0) return balasanError('KELAS_WAJIB', 'Pilih minimal satu kelas yang valid.');
      const urutan = Object.fromEntries(hasilMesin.daftar_kelas.map((k, idx) => [k.id_kelas, idx]));
      idKelasTarget.sort((a, b) => (urutan[a] || 0) - (urutan[b] || 0));

      const daftar_lembar = idKelasTarget.map((idK) => hasilMesin.lembar_per_kelas[idK]).filter(Boolean);
      let siswa_belum_lengkap_cakupan = 0;
      let sel_kosong_cakupan = 0;
      for (const l of daftar_lembar) {
        const kel = hitungKelengkapanDemo(l.baris_siswa || []);
        siswa_belum_lengkap_cakupan += kel.siswa_belum_lengkap;
        sel_kosong_cakupan += kel.sel_kosong;
      }
      const belum_final_cakupan = hitungBelumFinalCakupanDemo(hasilMesin, idKelasTarget);
      const label_cakupan = mode_cakupan === 'seluruh_sekolah'
        ? 'SELURUH SEKOLAH'
        : (mode_cakupan === 'satu_tingkat' ? `KELAS ${romawiTingkatDemo(cakupan.tingkat)}` : (daftar_lembar.length === 1 ? `KELAS ${formatKelasRomawiDemo(daftar_lembar[0].kelas)}` : `${daftar_lembar.length} KELAS`));

      return balasanSukses({
        mode_akses: akses.mode_akses,
        boleh_matikan_belum_final: akses.boleh_matikan_belum_final,
        jenis_laporan: 'kelas',
        mode_cakupan,
        label_cakupan,
        tahun_ajaran_nama,
        kegiatan: hasilMesin.kegiatan,
        hanya_final: hasilMesin.hanya_final,
        pengaturan_kop,
        status_peringatan: {
          belum_final_kegiatan: hasilMesin.belum_final_count,
          belum_final_cakupan,
          siswa_belum_lengkap_cakupan,
          sel_kosong_cakupan,
          ada_belum_final: belum_final_cakupan > 0,
          ada_peringatan: belum_final_cakupan > 0 || siswa_belum_lengkap_cakupan > 0 || sel_kosong_cakupan > 0
        },
        daftar_lembar
      });
    }

    if (jenisLaporan === 'paralel') {
      let mode_cakupan = String(cakupan.mode || 'satu_tingkat').trim().toLowerCase();
      const tgTersedia = hasilMesin.kegiatan.tingkat_peserta || [];
      let tgTarget = [];
      if (mode_cakupan === 'semua_tingkat' || mode_cakupan === 'seluruh_sekolah') {
        tgTarget = [...tgTersedia];
        mode_cakupan = 'semua_tingkat';
      } else {
        const tg = String(cakupan.tingkat || tgTersedia[0] || '');
        if (!tgTersedia.includes(tg)) return balasanError('TINGKAT_TIDAK_VALID', 'Tingkat tidak termasuk peserta kegiatan.');
        tgTarget = [tg];
        mode_cakupan = 'satu_tingkat';
      }
      const daftar_paralel = tgTarget.map((tg) => hasilMesin.lembar_paralel_per_tingkat[tg]).filter(Boolean);
      let siswa_belum_lengkap_cakupan = 0;
      let sel_kosong_cakupan = 0;
      for (const p of daftar_paralel) {
        const kel = hitungKelengkapanDemo(p.baris_siswa || []);
        siswa_belum_lengkap_cakupan += kel.siswa_belum_lengkap;
        sel_kosong_cakupan += kel.sel_kosong;
      }
      const idKlsTarget = hasilMesin.daftar_kelas.filter((k) => tgTarget.includes(k.tingkat)).map((k) => k.id_kelas);
      const belum_final_cakupan = hitungBelumFinalCakupanDemo(hasilMesin, idKlsTarget);
      return balasanSukses({
        mode_akses: akses.mode_akses,
        boleh_matikan_belum_final: akses.boleh_matikan_belum_final,
        jenis_laporan: 'paralel',
        mode_cakupan,
        label_cakupan: mode_cakupan === 'semua_tingkat' ? 'SEMUA TINGKAT' : `KELAS ${romawiTingkatDemo(tgTarget[0])}`,
        tahun_ajaran_nama,
        kegiatan: hasilMesin.kegiatan,
        hanya_final: hasilMesin.hanya_final,
        pengaturan_kop,
        status_peringatan: {
          belum_final_kegiatan: hasilMesin.belum_final_count,
          belum_final_cakupan,
          siswa_belum_lengkap_cakupan,
          sel_kosong_cakupan,
          ada_belum_final: belum_final_cakupan > 0,
          ada_peringatan: belum_final_cakupan > 0 || siswa_belum_lengkap_cakupan > 0 || sel_kosong_cakupan > 0
        },
        daftar_paralel
      });
    }

    // Rekap
    const tgRekap = hasilMesin.kegiatan.tingkat_peserta || [];
    const daftar_rekap = tgRekap.map((tg) => hasilMesin.rekap_per_tingkat[tg]).filter(Boolean);
    let siswa_belum_lengkap_cakupan = 0;
    let sel_kosong_cakupan = 0;
    for (const tg of tgRekap) {
      const p = hasilMesin.lembar_paralel_per_tingkat[tg];
      if (p) {
        const kel = hitungKelengkapanDemo(p.baris_siswa || []);
        siswa_belum_lengkap_cakupan += kel.siswa_belum_lengkap;
        sel_kosong_cakupan += kel.sel_kosong;
      }
    }
    const idKlsAll = hasilMesin.daftar_kelas.map((k) => k.id_kelas);
    const belum_final_cakupan = hitungBelumFinalCakupanDemo(hasilMesin, idKlsAll);
    return balasanSukses({
      mode_akses: akses.mode_akses,
      boleh_matikan_belum_final: akses.boleh_matikan_belum_final,
      jenis_laporan: 'rekap',
      mode_cakupan: 'seluruh_sekolah',
      label_cakupan: `TINGKAT ${tgRekap.map(romawiTingkatDemo).join(' ')}`,
      tahun_ajaran_nama,
      kegiatan: hasilMesin.kegiatan,
      hanya_final: hasilMesin.hanya_final,
      pengaturan_kop,
      status_peringatan: {
        belum_final_kegiatan: hasilMesin.belum_final_count,
        belum_final_cakupan,
        siswa_belum_lengkap_cakupan,
        sel_kosong_cakupan,
        ada_belum_final: belum_final_cakupan > 0,
        ada_peringatan: belum_final_cakupan > 0 || siswa_belum_lengkap_cakupan > 0 || sel_kosong_cakupan > 0
      },
      daftar_rekap,
      ringkasan_sekolah: hasilMesin.ringkasan_sekolah
    });
  }

  if (aksi === 'catatUnduhanLaporan') {
    const akses = evaluasiAksesLaporanDemo();
    if (akses.error) return akses.error;
    const jenisLaporan = String(data.jenis_laporan || '').trim().toLowerCase();
    const formatFile = String(data.format_file || '').trim().toLowerCase();
    if (!['kelas', 'paralel', 'rekap'].includes(jenisLaporan)) return balasanError('JENIS_LAPORAN_SALAH', 'Jenis laporan tidak valid.');
    if (!['pdf', 'xlsx'].includes(formatFile)) return balasanError('FORMAT_SALAH', 'Format file harus pdf atau xlsx.');
    if (!akses.boleh_semua_laporan && jenisLaporan !== 'kelas') return balasanError('AKSES_DITOLAK', 'Wali kelas hanya berhak mengunduh Lembar Kelas.');
    const keg = (db.kegiatan || []).find((k) => k.id_kegiatan === String(data.id_kegiatan || '').trim());
    if (!keg) return balasanError('KEGIATAN_TIDAK_DITEMUKAN', 'Kegiatan tidak ditemukan.');
    if (!akses.adalah_pengelola && keg.status === 'draft') return balasanError('AKSES_DITOLAK', 'Kegiatan Draft tidak tersedia.');
    const waktu = new Date().toISOString().replace('T', ' ').slice(0, 19);
    db.log.push({
      waktu,
      id_pengguna: sesi.id_pengguna,
      aksi: 'UNDUH_LAPORAN',
      rincian: `${formatFile.toUpperCase()} | jenis=${jenisLaporan} | kegiatan=${keg.nama} | cakupan=${data.label_cakupan || '-'} | file=${data.nama_file || '-'}`
    });
    simpanDbDemo(db);
    return balasanSukses({ tercatat: true, waktu });
  }

  /* ========================================================================
     TAHAP 5B: GRAFIK REKAPITULASI & LAPORAN HASIL PER SISWA
     ======================================================================== */

  const evaluasiAksesGrafikDemo = () => {
    if (!punyaAkses(['admin', 'standar_penilaian'])) {
      return { error: balasanError('AKSES_DITOLAK', 'Fitur unduh grafik rekapitulasi hanya tersedia bagi Admin dan Standar Penilaian.') };
    }
    return { ok: true };
  };

  if (aksi === 'ambilDataGrafikLaporan') {
    const cek = evaluasiAksesGrafikDemo();
    if (cek.error) return cek.error;
    const kegMentah = (db.kegiatan || []).find((k) => k.id_kegiatan === String(data.id_kegiatan || '').trim());
    if (!kegMentah) return balasanError('KEGIATAN_TIDAK_DITEMUKAN', 'Kegiatan tidak ditemukan.');
    const keg = normalisasiKegDemo(kegMentah);
    const hasilMesin = hitungMesinNilaiDemo(keg, Boolean(data.hanya_final));
    const tersedia = keg.tingkat_peserta || [];
    let tingkatTarget = Array.isArray(data.tingkat_list) && data.tingkat_list.length > 0
      ? tersedia.filter((t) => data.tingkat_list.map(String).includes(String(t)))
      : (data.tingkat && String(data.tingkat).toLowerCase() !== 'semua'
          ? tersedia.filter((t) => String(t) === String(data.tingkat))
          : [...tersedia]);
    if (tingkatTarget.length === 0) return balasanError('TINGKAT_TIDAK_VALID', 'Tingkat tidak termasuk peserta kegiatan.');

    const namaKegAtas = String(keg.nama || keg.jenis || 'PENILAIAN').trim().toUpperCase();
    const grafik_per_tingkat = {};
    for (const tg of tingkatTarget) {
      const rekap = hasilMesin.rekap_per_tingkat[tg];
      if (!rekap) continue;
      const slotItems = (rekap.slot_mapel || []).map((sl) => {
        const st = (rekap.statistik_slot && rekap.statistik_slot[sl.id_slot]) || {};
        return {
          id_slot: sl.id_slot,
          kode: sl.kode,
          nama: sl.nama,
          singkatan: sl.singkatan || sl.nama,
          kktp: sl.kktp,
          total_peserta: Number(st.total_peserta) || 0,
          terisi: Number(st.terisi) || 0,
          tertinggi: st.tertinggi !== null && st.tertinggi !== undefined ? Number(st.tertinggi) : null,
          terendah: st.terendah !== null && st.terendah !== undefined ? Number(st.terendah) : null,
          rata_rata: st.rata_rata !== null && st.rata_rata !== undefined ? Number(st.rata_rata) : null,
          tuntas: Number(st.tuntas) || 0,
          belum_tuntas: Number(st.belum_tuntas) || 0,
          persen_tuntas: st.persen_tuntas !== null && st.persen_tuntas !== undefined ? Number(st.persen_tuntas) : null
        };
      });
      const rombelItems = (rekap.daftar_kelas || []).map((kl) => {
        const rk = kl.ringkasan || {};
        return {
          id_kelas: kl.id_kelas,
          nama_kelas: kl.nama_kelas,
          nama_kelas_romawi: formatKelasRomawiDemo({ tingkat: tg, nama_kelas: kl.nama_kelas }),
          jumlah_peserta: Number(rk.jumlah_peserta) || 0,
          peserta_ada_nilai: Number(rk.peserta_ada_nilai) || 0,
          rata_rata_seluruh_slot: rk.rata_rata_seluruh_slot !== null && rk.rata_rata_seluruh_slot !== undefined ? Number(rk.rata_rata_seluruh_slot) : null,
          persen_tuntas_keseluruhan: rk.persen_tuntas_keseluruhan !== null && rk.persen_tuntas_keseluruhan !== undefined ? Number(rk.persen_tuntas_keseluruhan) : null
        };
      });
      grafik_per_tingkat[tg] = {
        tingkat: tg,
        tingkat_romawi: romawiTingkatDemo(tg),
        judul_grafik: `GRAFIK NILAI ${namaKegAtas} TINGKAT ${tg}`,
        judul_ketuntasan: `KETUNTASAN PER MAPEL ${namaKegAtas} TINGKAT ${tg}`,
        judul_rombel: `PERBANDINGAN RATA-RATA ANTAR ROMBEL TINGKAT ${tg}`,
        slot_items: slotItems,
        rombel_items: rombelItems,
        ringkasan: rekap.ringkasan || {}
      };
    }

    const idKlsTarget = hasilMesin.daftar_kelas.filter((k) => tingkatTarget.includes(String(k.tingkat))).map((k) => k.id_kelas);
    let siswa_belum_lengkap_cakupan = 0;
    let sel_kosong_cakupan = 0;
    for (const tg of tingkatTarget) {
      const p = hasilMesin.lembar_paralel_per_tingkat[tg];
      if (p) {
        const kel = hitungKelengkapanDemo(p.baris_siswa || []);
        siswa_belum_lengkap_cakupan += kel.siswa_belum_lengkap;
        sel_kosong_cakupan += kel.sel_kosong;
      }
    }
    const belum_final_cakupan = hitungBelumFinalCakupanDemo(hasilMesin, idKlsTarget);
    const taObj = (db.tahun_ajaran || []).find((t) => t.id_ta === keg.id_ta);

    return balasanSukses({
      mode_akses: 'penuh',
      boleh_matikan_belum_final: true,
      jenis_laporan: 'grafik',
      tahun_ajaran_nama: taObj ? taObj.nama : '',
      kegiatan: hasilMesin.kegiatan,
      hanya_final: hasilMesin.hanya_final,
      tingkat_tersedia: tersedia,
      tingkat_terpilih: tingkatTarget,
      label_cakupan: tingkatTarget.length === tersedia.length
        ? `TINGKAT ${tingkatTarget.map(romawiTingkatDemo).join(' ')}`
        : `TINGKAT ${tingkatTarget.map(romawiTingkatDemo).join(', ')}`,
      pengaturan_kop: susunPengaturanLaporanDemo(),
      status_peringatan: {
        belum_final_kegiatan: hasilMesin.belum_final_count,
        belum_final_cakupan,
        siswa_belum_lengkap_cakupan,
        sel_kosong_cakupan,
        ada_belum_final: belum_final_cakupan > 0,
        ada_peringatan: belum_final_cakupan > 0 || siswa_belum_lengkap_cakupan > 0 || sel_kosong_cakupan > 0
      },
      grafik_per_tingkat
    });
  }

  if (aksi === 'eksporGrafikExcelAsli') {
    const cek = evaluasiAksesGrafikDemo();
    if (cek.error) return cek.error;
    return balasanError(
      'FITUR_BUTUH_APPS_SCRIPT',
      'Grafik Excel yang dapat diedit (native EmbeddedChart) membutuhkan Google Drive dan Google Sheets melalui backend Google Apps Script. Pada Mode Demo lokal, silakan gunakan opsi Tipe Gambar (Excel dengan sisipan gambar grafik atau PDF).'
    );
  }

  if (aksi === 'catatUnduhanGrafik') {
    const cek = evaluasiAksesGrafikDemo();
    if (cek.error) return cek.error;
    const keg = (db.kegiatan || []).find((k) => k.id_kegiatan === String(data.id_kegiatan || '').trim());
    if (!keg) return balasanError('KEGIATAN_TIDAK_DITEMUKAN', 'Kegiatan tidak ditemukan.');
    const waktu = new Date().toISOString().replace('T', ' ').slice(0, 19);
    db.log.push({
      waktu,
      id_pengguna: sesi.id_pengguna,
      aksi: 'UNDUH_GRAFIK',
      rincian: `${String(data.format_file || 'png').toUpperCase()} | kegiatan=${keg.nama} | tingkat=${data.tingkat_info || '-'} | file=${data.nama_file || '-'}`
    });
    simpanDbDemo(db);
    return balasanSukses({ tercatat: true, waktu });
  }

  const evaluasiAksesLaporanSiswaDemo = () => {
    const adalah_pengelola = punyaAkses(['standar_penilaian']);
    const kelasWaliSemua = (db.kelas || []).filter((k) => String(k.id_wali || '').trim() === sesi.id_pengguna);
    if (!adalah_pengelola && kelasWaliSemua.length === 0) {
      return { error: balasanError('AKSES_DITOLAK', 'Laporan Hasil per Siswa hanya tersedia bagi Admin, Standar Penilaian, atau Wali Kelas untuk kelas perwaliannya.') };
    }
    return {
      mode_akses: adalah_pengelola ? 'penuh' : 'wali_kelas',
      adalah_pengelola,
      boleh_semua_tingkat: adalah_pengelola,
      boleh_lihat_sebagai_siswa: adalah_pengelola,
      boleh_matikan_belum_final: adalah_pengelola,
      kelasWaliSemua
    };
  };

  const dataLaporanSiswaDemo = (keg, idSiswa, opsi, hasilMesin) => {
    let barisSiswa = null;
    let lembarKelas = null;
    let kelasObj = null;
    for (const lk of Object.values(hasilMesin.lembar_per_kelas || {})) {
      const ketemu = (lk.baris_siswa || []).find((b) => b.id_siswa === idSiswa);
      if (ketemu) {
        barisSiswa = ketemu;
        lembarKelas = lk;
        kelasObj = lk.kelas;
        break;
      }
    }
    const pesertaSemua = hitungPesertaEfektifDemo(keg).daftar || [];
    const infoFallback = !barisSiswa ? pesertaSemua.find((p) => p.id_siswa === idSiswa) : null;
    const siswaRec = (db.siswa || []).find((s) => s.id_siswa === idSiswa) || null;
    if (!barisSiswa && !infoFallback && !siswaRec) {
      throw new Error('Data siswa tidak ditemukan.');
    }
    if (!lembarKelas && infoFallback && infoFallback.id_kelas) {
      lembarKelas = hasilMesin.lembar_per_kelas[infoFallback.id_kelas] || null;
      kelasObj = lembarKelas ? lembarKelas.kelas : null;
    }

    const statusPeserta = barisSiswa ? barisSiswa.status_peserta : (infoFallback ? infoFallback.status_efektif : 'tidak_terdaftar');
    const infoSiswa = barisSiswa || infoFallback || siswaRec;
    const tingkat = String((kelasObj && kelasObj.tingkat) || infoSiswa.tingkat || '').trim();
    const slotTingkat = (tingkat && hasilMesin.slot_per_tingkat[tingkat]) || [];
    const rekapTingkat = (tingkat && hasilMesin.rekap_per_tingkat[tingkat]) || null;
    const statKelas = (lembarKelas && lembarKelas.statistik_slot) || {};
    const statTingkat = (rekapTingkat && rekapTingkat.statistik_slot) || {};

    const tampilkanPeringkat = opsi.tampilkan_peringkat !== undefined ? Boolean(opsi.tampilkan_peringkat) : Boolean(keg.tampil_peringkat_siswa);
    const tampilkanPembanding = opsi.tampilkan_pembanding !== undefined ? Boolean(opsi.tampilkan_pembanding) : Boolean(keg.tampil_pembanding_siswa);
    const modeLihatSiswa = Boolean(opsi.mode_lihat_siswa);
    const isTidakTerdaftar = statusPeserta === 'tidak_terdaftar';

    let jumlahDiBawahKktp = 0;
    const daftar_mapel = slotTingkat.map((sl, idx) => {
      const sel = (!isTidakTerdaftar && barisSiswa && barisSiswa.nilai_per_slot) ? (barisSiswa.nilai_per_slot[sl.id_slot] || null) : null;
      let varianSiswa = (sel && sel.nama_varian) ? String(sel.nama_varian) : '';
      if (!varianSiswa && sl.multi_varian) {
        const pil = String((infoSiswa && infoSiswa.id_varian_pilihan) || (siswaRec && siswaRec.id_varian_pilihan) || '').trim().toLowerCase();
        const vrCocok = (sl.varian || []).find((v) => v.id_varian.toLowerCase() === pil || v.nama.toLowerCase() === pil || (v.singkatan || '').toLowerCase() === pil);
        if (vrCocok) varianSiswa = vrCocok.nama;
      }
      const nama_tampil = sl.multi_varian ? (varianSiswa || `${sl.nama} (Varian belum dipilih)`) : sl.nama;
      const nilai = (!isTidakTerdaftar && sel && !sel.kosong && sel.nilai !== null) ? Number(sel.nilai) : null;
      const kosong = nilai === null;
      const di_bawah_kktp = Boolean(!kosong && keg.tampil_kktp && nilai < sl.kktp);
      if (di_bawah_kktp) jumlahDiBawahKktp += 1;
      const keterangan_ketuntasan = isTidakTerdaftar
        ? 'Tidak terdaftar pada kegiatan ini'
        : (kosong ? 'Belum ada nilai' : (!keg.tampil_kktp ? 'Tercatat' : (di_bawah_kktp ? 'Perlu Pembinaan (< KKTP)' : 'Tuntas (>= KKTP)')));
      const stK = statKelas[sl.id_slot];
      const stT = statTingkat[sl.id_slot];

      return {
        no: idx + 1,
        id_slot: sl.id_slot,
        kode: sl.kode,
        nama_mapel: sl.nama,
        nama_tampil,
        singkatan: sl.multi_varian && varianSiswa ? varianSiswa : (sl.singkatan || sl.nama),
        multi_varian: Boolean(sl.multi_varian),
        varian_siswa: varianSiswa,
        nilai,
        kosong,
        kktp: keg.tampil_kktp ? sl.kktp : null,
        di_bawah_kktp,
        keterangan_ketuntasan,
        rata_rata_kelas: (tampilkanPembanding && stK && stK.rata_rata !== null) ? Number(stK.rata_rata) : null,
        rata_rata_tingkat: (tampilkanPembanding && stT && stT.rata_rata !== null) ? Number(stT.rata_rata) : null
      };
    });

    const adaNilaiSiswa = Boolean(!isTidakTerdaftar && barisSiswa && barisSiswa.ada_nilai);
    let status_kelengkapan = 'tidak ada data';
    if (!isTidakTerdaftar && barisSiswa) {
      if (!barisSiswa.ada_nilai) status_kelengkapan = 'belum ada nilai';
      else if (barisSiswa.status_kelengkapan === 'belum_lengkap') status_kelengkapan = 'belum lengkap';
      else status_kelengkapan = 'lengkap';
    }
    const pengaturan_kop = susunPengaturanLaporanDemo();
    const taObj = (db.tahun_ajaran || []).find((t) => t.id_ta === keg.id_ta);
    const namaKegAtas = String(keg.nama || keg.jenis || 'PENILAIAN').trim().toUpperCase();
    const namaKelasAsli = String((kelasObj && kelasObj.nama_kelas) || infoSiswa.nama_kelas || '-');
    const namaKelasRomawi = kelasObj ? formatKelasRomawiDemo(kelasObj) : (namaKelasAsli !== '-' ? formatKelasRomawiDemo({ tingkat, nama_kelas: namaKelasAsli }) : '-');

    return {
      identitas_siswa: {
        id_siswa: infoSiswa.id_siswa,
        nisn: String(infoSiswa.nisn || (siswaRec && siswaRec.nisn) || ''),
        nis: String(infoSiswa.nis || (siswaRec && siswaRec.nis) || ''),
        nama: String(infoSiswa.nama || (siswaRec && siswaRec.nama) || ''),
        jenis_kelamin: String(infoSiswa.jenis_kelamin || (siswaRec && siswaRec.jenis_kelamin) || ''),
        id_kelas: String((kelasObj && kelasObj.id_kelas) || infoSiswa.id_kelas || ''),
        nama_kelas: namaKelasAsli,
        nama_kelas_romawi: namaKelasRomawi,
        tingkat,
        status_peserta: statusPeserta || 'tidak_terdaftar'
      },
      konteks_kegiatan: {
        id_kegiatan: keg.id_kegiatan,
        jenis: keg.jenis,
        nama: keg.nama,
        judul_laporan: namaKegAtas.startsWith('LAPORAN HASIL') ? namaKegAtas : `LAPORAN HASIL ${namaKegAtas}`,
        semester: keg.semester,
        tahun_ajaran: taObj ? taObj.nama : '',
        tanggal_dokumen: keg.tanggal_dokumen || keg.tanggal_tutup || '',
        tampil_kktp: Boolean(keg.tampil_kktp),
        hanya_final: Boolean(opsi.hanya_final)
      },
      opsi_tampil: {
        tampilkan_peringkat: tampilkanPeringkat,
        tampilkan_pembanding: tampilkanPembanding,
        mode_lihat_siswa: modeLihatSiswa
      },
      daftar_mapel,
      ringkasan: {
        jumlah_nilai: adaNilaiSiswa ? Number(barisSiswa.jumlah) : null,
        rata_rata: adaNilaiSiswa ? Number(barisSiswa.rata_rata) : null,
        jumlah_terisi: (!isTidakTerdaftar && barisSiswa) ? Number(barisSiswa.terisi_count) : 0,
        total_slot: slotTingkat.length,
        status_kelengkapan,
        jumlah_di_bawah_kktp: (!isTidakTerdaftar && keg.tampil_kktp) ? jumlahDiBawahKktp : null,
        peringkat_kelas: (tampilkanPeringkat && adaNilaiSiswa) ? barisSiswa.peringkat_kelas : null,
        jumlah_peserta_kelas: (tampilkanPeringkat && adaNilaiSiswa && lembarKelas && lembarKelas.ringkasan) ? Number(lembarKelas.ringkasan.peserta_ada_nilai) : null,
        peringkat_paralel: (tampilkanPeringkat && adaNilaiSiswa) ? barisSiswa.peringkat_paralel : null,
        jumlah_peserta_paralel: (tampilkanPeringkat && adaNilaiSiswa && rekapTingkat && rekapTingkat.ringkasan) ? Number(rekapTingkat.ringkasan.peserta_ada_nilai) : null
      },
      penandatangan: {
        tempat: pengaturan_kop.tempat_ttd,
        tanggal_dokumen: keg.tanggal_dokumen || keg.tanggal_tutup || '',
        nama_kepsek: pengaturan_kop.nama_kepsek,
        nip_kepsek: pengaturan_kop.nip_kepsek,
        nama_wali: kelasObj ? String(kelasObj.nama_wali || '') : '',
        nip_wali: kelasObj ? String(kelasObj.nip_wali || '') : '',
        kelas_wali_label: namaKelasRomawi !== '-' ? `Wali Kelas ${namaKelasRomawi}` : 'Wali Kelas'
      },
      pengaturan_kop
    };
  };

  if (aksi === 'ambilKonteksLaporanSiswa') {
    const akses = evaluasiAksesLaporanSiswaDemo();
    if (akses.error) return akses.error;
    const idTaDiminta = String(data.id_ta || '').trim();
    const kegList = (db.kegiatan || []).map(normalisasiKegDemo).filter((k) => (!idTaDiminta || k.id_ta === idTaDiminta) && (akses.adalah_pengelola || k.status !== 'draft')).reverse();
    let kegTerpilih = kegList.find((k) => k.id_kegiatan === String(data.id_kegiatan || '').trim()) || null;
    if (!kegTerpilih && kegList.length > 0) {
      const taAktif = (db.tahun_ajaran || []).find((t) => t.aktif) || (db.tahun_ajaran || [])[0];
      const kandidat = taAktif ? kegList.filter((k) => k.id_ta === taAktif.id_ta) : kegList;
      const sumber = kandidat.length > 0 ? kandidat : kegList;
      kegTerpilih = sumber.find((k) => k.status === 'dibuka' || k.status === 'dikunci') || sumber[0];
    }
    const petaPengguna = Object.fromEntries((db.pengguna || []).map((u) => [u.id_pengguna, { nama: u.nama_lengkap, nip: u.nip || '' }]));
    const kelas = [];
    const siswa_per_kelas = {};
    if (kegTerpilih) {
      for (const kl of (db.kelas || [])) {
        if (kl.id_ta !== kegTerpilih.id_ta) continue;
        if (!kegTerpilih.tingkat_peserta.includes(String(kl.tingkat))) continue;
        if (!akses.adalah_pengelola && String(kl.id_wali || '').trim() !== sesi.id_pengguna) continue;
        const infoW = kl.id_wali ? petaPengguna[kl.id_wali] : null;
        kelas.push({
          ...kl,
          id_wali: String(kl.id_wali || '').trim(),
          nama_wali: infoW ? infoW.nama : '',
          nip_wali: infoW ? infoW.nip : ''
        });
        siswa_per_kelas[kl.id_kelas] = [];
      }
      kelas.sort((a, b) => Number(a.tingkat) - Number(b.tingkat) || a.nama_kelas.localeCompare(b.nama_kelas));
      const peserta = hitungPesertaEfektifDemo(kegTerpilih).daftar || [];
      for (const sw of peserta) {
        if (siswa_per_kelas[sw.id_kelas]) {
          siswa_per_kelas[sw.id_kelas].push({
            id_siswa: sw.id_siswa,
            nisn: sw.nisn,
            nis: sw.nis,
            nama: sw.nama,
            id_kelas: sw.id_kelas,
            nama_kelas: sw.nama_kelas,
            tingkat: sw.tingkat,
            status_efektif: sw.status_efektif
          });
        }
      }
      Object.values(siswa_per_kelas).forEach((arr) => arr.sort((a, b) => a.nama.localeCompare(b.nama)));
    }
    const taObj = kegTerpilih ? (db.tahun_ajaran || []).find((t) => t.id_ta === kegTerpilih.id_ta) : null;
    return balasanSukses({
      mode_akses: akses.mode_akses,
      boleh_semua_tingkat: akses.boleh_semua_tingkat,
      boleh_lihat_sebagai_siswa: akses.boleh_lihat_sebagai_siswa,
      boleh_matikan_belum_final: akses.boleh_matikan_belum_final,
      tahun_ajaran_nama: taObj ? taObj.nama : '',
      kegiatan: kegList,
      kegiatan_terpilih: kegTerpilih,
      kelas,
      siswa_per_kelas,
      tingkat_tersedia: kegTerpilih ? kegTerpilih.tingkat_peserta : [],
      pengaturan_laporan: susunPengaturanLaporanDemo()
    });
  }

  if (aksi === 'ambilDataLaporanSiswaBatch') {
    const akses = evaluasiAksesLaporanSiswaDemo();
    if (akses.error) return akses.error;
    const kegMentah = (db.kegiatan || []).find((k) => k.id_kegiatan === String(data.id_kegiatan || '').trim());
    if (!kegMentah) return balasanError('KEGIATAN_TIDAK_DITEMUKAN', 'Kegiatan tidak ditemukan.');
    const keg = normalisasiKegDemo(kegMentah);
    if (!akses.adalah_pengelola && keg.status === 'draft') return balasanError('AKSES_DITOLAK', 'Kegiatan Draft tidak tersedia untuk diunduh.');

    const cakupan = data.cakupan && typeof data.cakupan === 'object' ? data.cakupan : {};
    const mode_cakupan = String(cakupan.mode || 'satu_siswa').trim().toLowerCase();
    const modeLihatSiswa = Boolean(data.mode_lihat_siswa);
    if (!['satu_siswa', 'beberapa_siswa', 'satu_kelas', 'satu_tingkat'].includes(mode_cakupan)) {
      return balasanError('CAKUPAN_TIDAK_VALID', 'Cakupan tidak valid.');
    }
    if (!akses.boleh_semua_tingkat && mode_cakupan === 'satu_tingkat') {
      return balasanError('AKSES_DITOLAK', 'Wali kelas hanya berhak mengunduh laporan siswa untuk kelas perwaliannya.');
    }
    if (!akses.boleh_lihat_sebagai_siswa && modeLihatSiswa) {
      return balasanError('AKSES_DITOLAK', 'Mode "Lihat sebagai siswa" hanya tersedia bagi Admin dan Standar Penilaian.');
    }

    const hanyaFinal = Boolean(data.hanya_final);
    const hasilMesin = hitungMesinNilaiDemo(keg, hanyaFinal);
    const waliIds = !akses.adalah_pengelola
      ? hasilMesin.daftar_kelas.filter((k) => k.id_wali === sesi.id_pengguna).map((k) => k.id_kelas)
      : [];
    if (!akses.adalah_pengelola && waliIds.length === 0) {
      return balasanError('AKSES_DITOLAK', 'Anda tidak tercatat sebagai wali kelas pada kegiatan ini.');
    }

    const pesertaSemua = hitungPesertaEfektifDemo(keg).daftar || [];
    const petaSiswa = Object.fromEntries(pesertaSemua.map((p) => [p.id_siswa, p]));

    let idSiswaTarget = [];
    const idKelasTerdampak = new Set();
    let label_cakupan = '';

    if (mode_cakupan === 'satu_tingkat') {
      const tg = String(cakupan.tingkat || '');
      if (!keg.tingkat_peserta.includes(tg)) return balasanError('TINGKAT_TIDAK_VALID', 'Tingkat tidak valid.');
      const par = hasilMesin.lembar_paralel_per_tingkat[tg];
      const rows = par ? [...(par.baris_siswa || [])] : [];
      rows.sort((a, b) => a.nama_kelas.localeCompare(b.nama_kelas) || a.nama.localeCompare(b.nama));
      for (const r of rows) {
        idSiswaTarget.push(r.id_siswa);
        idKelasTerdampak.add(r.id_kelas);
      }
      label_cakupan = `KELAS ${romawiTingkatDemo(tg)}`;
    } else if (mode_cakupan === 'satu_kelas') {
      const idK = String(cakupan.id_kelas || (!akses.adalah_pengelola ? waliIds[0] : ''));
      const lk = hasilMesin.lembar_per_kelas[idK];
      if (!lk) return balasanError('KELAS_WAJIB', 'Pilih kelas yang valid.');
      if (!akses.adalah_pengelola && !waliIds.includes(idK)) return balasanError('AKSES_DITOLAK', 'Anda hanya berhak mengakses siswa di kelas perwalian Anda.');
      idSiswaTarget = (lk.baris_siswa || []).map((b) => b.id_siswa);
      idKelasTerdampak.add(idK);
      label_cakupan = `KELAS ${formatKelasRomawiDemo(lk.kelas)}`;
    } else {
      const rawIds = mode_cakupan === 'satu_siswa'
        ? (cakupan.id_siswa ? [String(cakupan.id_siswa)] : [])
        : (Array.isArray(cakupan.id_siswa_list) ? cakupan.id_siswa_list.map(String) : []);
      const seen = new Set();
      for (const idSw of rawIds) {
        if (!idSw || seen.has(idSw)) continue;
        const info = petaSiswa[idSw];
        if (!info) return balasanError('SISWA_TIDAK_DITEMUKAN', 'Salah satu siswa tidak termasuk peserta kegiatan.');
        if (!akses.adalah_pengelola && !waliIds.includes(info.id_kelas)) {
          return balasanError('AKSES_DITOLAK', 'Anda hanya berhak mengakses siswa di kelas perwalian Anda.');
        }
        seen.add(idSw);
        idSiswaTarget.push(idSw);
        idKelasTerdampak.add(info.id_kelas);
      }
      if (idSiswaTarget.length === 0) return balasanError('SISWA_WAJIB', 'Pilih minimal satu siswa.');
      label_cakupan = idSiswaTarget.length === 1 ? (petaSiswa[idSiswaTarget[0]]?.nama || '1 SISWA') : `${idSiswaTarget.length} SISWA`;
    }

    const tampilkan_peringkat = data.tampilkan_peringkat !== undefined ? Boolean(data.tampilkan_peringkat) : Boolean(keg.tampil_peringkat_siswa);
    const tampilkan_pembanding = data.tampilkan_pembanding !== undefined ? Boolean(data.tampilkan_pembanding) : Boolean(keg.tampil_pembanding_siswa);
    const daftar_laporan_siswa = idSiswaTarget.map((idSw) =>
      dataLaporanSiswaDemo(keg, idSw, {
        hanya_final: hanyaFinal,
        tampilkan_peringkat,
        tampilkan_pembanding,
        mode_lihat_siswa: modeLihatSiswa
      }, hasilMesin)
    );

    let siswa_belum_lengkap_cakupan = 0;
    let sel_kosong_cakupan = 0;
    for (const lap of daftar_laporan_siswa) {
      if (lap.ringkasan.status_kelengkapan !== 'lengkap') siswa_belum_lengkap_cakupan += 1;
      sel_kosong_cakupan += Math.max(0, lap.ringkasan.total_slot - lap.ringkasan.jumlah_terisi);
    }
    const belum_final_cakupan = hitungBelumFinalCakupanDemo(hasilMesin, [...idKelasTerdampak]);
    const taObj = (db.tahun_ajaran || []).find((t) => t.id_ta === keg.id_ta);

    return balasanSukses({
      mode_akses: akses.mode_akses,
      boleh_matikan_belum_final: akses.boleh_matikan_belum_final,
      boleh_lihat_sebagai_siswa: akses.boleh_lihat_sebagai_siswa,
      jenis_laporan: 'siswa',
      mode_cakupan,
      label_cakupan,
      tahun_ajaran_nama: taObj ? taObj.nama : '',
      kegiatan: hasilMesin.kegiatan,
      hanya_final: hasilMesin.hanya_final,
      opsi_tampil: { tampilkan_peringkat, tampilkan_pembanding, mode_lihat_siswa: modeLihatSiswa },
      pengaturan_kop: susunPengaturanLaporanDemo(),
      status_peringatan: {
        belum_final_kegiatan: hasilMesin.belum_final_count,
        belum_final_cakupan,
        siswa_belum_lengkap_cakupan,
        sel_kosong_cakupan,
        ada_belum_final: belum_final_cakupan > 0,
        ada_peringatan: belum_final_cakupan > 0 || siswa_belum_lengkap_cakupan > 0 || sel_kosong_cakupan > 0
      },
      daftar_laporan_siswa
    });
  }

  if (aksi === 'catatUnduhanLaporanSiswa') {
    const akses = evaluasiAksesLaporanSiswaDemo();
    if (akses.error) return akses.error;
    const keg = (db.kegiatan || []).find((k) => k.id_kegiatan === String(data.id_kegiatan || '').trim());
    if (!keg) return balasanError('KEGIATAN_TIDAK_DITEMUKAN', 'Kegiatan tidak ditemukan.');
    if (!akses.adalah_pengelola && keg.status === 'draft') return balasanError('AKSES_DITOLAK', 'Kegiatan Draft tidak tersedia.');
    const waktu = new Date().toISOString().replace('T', ' ').slice(0, 19);
    db.log.push({
      waktu,
      id_pengguna: sesi.id_pengguna,
      aksi: 'UNDUH_LAPORAN_SISWA',
      rincian: `${String(data.format_file || 'pdf').toUpperCase()} | kegiatan=${keg.nama} | cakupan=${data.label_cakupan || '-'} | jumlah=${data.jumlah_siswa || 0} | file=${data.nama_file || '-'}`
    });
    simpanDbDemo(db);
    return balasanSukses({ tercatat: true, waktu });
  }

  /* ============================================================================
     TAHAP 5C: PIN 6 DIGIT, PUBLIKASI NILAI, RIWAYAT AKSES & CEK NILAI PUBLIK
     ============================================================================ */

  const buatPin6DigitDemo = () => {
    const arr = new Uint32Array(6);
    crypto.getRandomValues(arr);
    return Array.from(arr, (n) => String(n % 10)).join('');
  };

  const bandingkanAmanDemo = (a, b) => {
    const sA = String(a || '');
    const sB = String(b || '');
    const maks = Math.max(sA.length, sB.length);
    let diff = sA.length ^ sB.length;
    for (let i = 0; i < maks; i++) {
      const cA = i < sA.length ? sA.charCodeAt(i) : 0;
      const cB = i < sB.length ? sB.charCodeAt(i) : 0;
      diff |= (cA ^ cB);
    }
    return diff === 0;
  };

  const verifikasiPinDemo = async (pinInput, pinHashDb) => {
    const mentah = String(pinHashDb || '').trim();
    const pinTeks = String(pinInput || '').trim();
    if (!mentah || !/^\d{6}$/.test(pinTeks)) return false;
    const idx = mentah.indexOf(':');
    if (idx <= 0) return false;
    const salt = mentah.slice(0, idx);
    const hash = mentah.slice(idx + 1);
    const hasil = await hashSha256Demo(pinTeks, salt);
    return bandingkanAmanDemo(hasil, hash);
  };

  const catatLogCekNilaiDemo = (idSiswa, nisnNisInput, idKegiatan, namaKegiatan, hasil, rincian) => {
    if (!Array.isArray(db.log_cek_nilai)) db.log_cek_nilai = [];
    db.log_cek_nilai.push({
      waktu: new Date().toISOString().replace('T', ' ').slice(0, 19),
      id_siswa: String(idSiswa || '-'),
      nisn_nis_input: String(nisnNisInput || '-').trim().slice(0, 32),
      id_kegiatan: String(idKegiatan || '-'),
      nama_kegiatan: String(namaKegiatan || '-'),
      hasil: String(hasil || 'INFO'),
      rincian: String(rincian || '')
    });
  };

  const dalamJendelaPublikasiDemo = (keg, hariIni) => {
    if (!keg || keg.status !== 'dikunci' || !keg.dipublikasikan) return false;
    if (keg.publikasi_buka && hariIni < keg.publikasi_buka) return false;
    if (keg.publikasi_tutup && hariIni > keg.publikasi_tutup) return false;
    return true;
  };

  const daftarKegiatanPublikSiswaDemo = (idSiswa) => {
    const hariIni = hariIniJakartaDemo();
    const petaKelas = Object.fromEntries((db.kelas || []).map((k) => [k.id_kelas, k]));
    const petaTa = Object.fromEntries((db.tahun_ajaran || []).map((t) => [t.id_ta, t.nama]));
    const tingkatPerTa = {};
    for (const rw of db.riwayat_kelas || []) {
      if (rw.id_siswa !== idSiswa) continue;
      const kl = petaKelas[rw.id_kelas];
      if (!kl) continue;
      if (!rw.tanggal_selesai || !tingkatPerTa[kl.id_ta]) {
        tingkatPerTa[kl.id_ta] = kl;
      }
    }
    const kegPunyaNilai = new Set((db.nilai || []).filter((n) => n.id_siswa === idSiswa).map((n) => n.id_kegiatan));
    const daftar = [];
    const petaId = {};
    for (const rawK of db.kegiatan || []) {
      const k = normalisasiKegDemo(rawK);
      if (!dalamJendelaPublikasiDemo(k, hariIni)) continue;
      const klsTa = tingkatPerTa[k.id_ta] || null;
      const cocokTingkat = Boolean(klsTa && k.tingkat_peserta.includes(String(klsTa.tingkat)));
      if (!cocokTingkat && !kegPunyaNilai.has(k.id_kegiatan)) continue;
      daftar.push({
        id_kegiatan: k.id_kegiatan,
        id_ta: k.id_ta,
        tahun_ajaran: petaTa[k.id_ta] || '-',
        jenis: k.jenis,
        nama: k.nama,
        semester: k.semester,
        tanggal_dokumen: k.tanggal_dokumen || k.tanggal_tutup || '',
        publikasi_buka: k.publikasi_buka || '',
        publikasi_tutup: k.publikasi_tutup || '',
        tampil_peringkat_siswa: Boolean(k.tampil_peringkat_siswa),
        tampil_pembanding_siswa: Boolean(k.tampil_pembanding_siswa),
        nama_kelas: klsTa ? klsTa.nama_kelas : '-'
      });
      petaId[k.id_kegiatan] = k;
    }
    daftar.reverse();
    return { daftar, petaId };
  };

  if (aksi === 'buatPinSiswaBatch') {
    if (!punyaAkses(['admin'])) return balasanError('AKSES_DITOLAK', 'Hanya Admin yang dapat mengelola PIN siswa.');
    const mode = String(data.mode || 'belum_punya_pin').trim().toLowerCase();
    const idTa = selesaikanTa(data.id_ta);
    const idSiswaTarget = String(data.id_siswa || '').trim();
    const idKelasTarget = String(data.id_kelas || '').trim();
    const timpa = Boolean(data.timpa_yang_ada);
    if (!['satu_siswa', 'per_kelas', 'belum_punya_pin', 'semua'].includes(mode)) {
      return balasanError('MODE_PIN_SALAH', 'Mode pembuatan PIN siswa tidak valid.');
    }
    if (mode === 'satu_siswa' && !idSiswaTarget) return balasanError('SISWA_WAJIB', 'Pilih siswa target.');
    if (mode === 'per_kelas' && !idKelasTarget) return balasanError('KELAS_WAJIB', 'Pilih kelas target.');

    const konteks = ambilKonteksSiswaDemo(idTa);
    const kelasSiswaTa = {};
    for (const rw of db.riwayat_kelas || []) {
      if (rw.id_ta !== idTa) continue;
      const kl = konteks.petaKelasTaById[rw.id_kelas];
      if (!kl) continue;
      if (!rw.tanggal_selesai || !kelasSiswaTa[rw.id_siswa]) kelasSiswaTa[rw.id_siswa] = kl;
    }

    const daftarPinBaru = [];
    let jumlahDilewati = 0;
    for (const s of db.siswa || []) {
      const st = s.status || 'aktif';
      const kl = kelasSiswaTa[s.id_siswa] || null;
      const sudahAda = Boolean(String(s.pin_hash || '').trim());
      let terpilih = false;
      if (mode === 'satu_siswa') terpilih = s.id_siswa === idSiswaTarget;
      else if (st === 'aktif') {
        if (mode === 'per_kelas') {
          terpilih = Boolean(kl && kl.id_kelas === idKelasTarget);
          if (terpilih && sudahAda && !timpa) {
            terpilih = false;
            jumlahDilewati += 1;
          }
        } else if (mode === 'belum_punya_pin') {
          terpilih = !sudahAda;
        } else if (mode === 'semua') {
          terpilih = true;
        }
      }
      if (terpilih) {
        const pinBaru = buatPin6DigitDemo();
        const salt = buatSaltAcak();
        s.pin_hash = `${salt}:${await hashSha256Demo(pinBaru, salt)}`;
        daftarPinBaru.push({
          id_siswa: s.id_siswa,
          nisn: s.nisn || '',
          nis: s.nis || '',
          nama: s.nama,
          nama_kelas: kl ? kl.nama_kelas : '-',
          pin: pinBaru
        });
      }
    }
    if (mode === 'satu_siswa' && daftarPinBaru.length === 0) {
      return balasanError('SISWA_TIDAK_DITEMUKAN', 'Data siswa tidak ditemukan.');
    }
    daftarPinBaru.sort((a, b) => a.nama_kelas.localeCompare(b.nama_kelas) || a.nama.localeCompare(b.nama));
    if (daftarPinBaru.length > 0) {
      db.log.push({ waktu: new Date().toISOString().replace('T', ' ').slice(0, 19), id_pengguna: sesi.id_pengguna, aksi: 'BUAT_PIN_SISWA', rincian: `Mode=${mode}, jumlah=${daftarPinBaru.length}` });
      simpanDbDemo(db);
    }
    const respon = susunResponSiswaDemo(idTa);
    respon.hasil_pin = {
      mode,
      jumlah_dibuat: daftarPinBaru.length,
      jumlah_dilewati: jumlahDilewati,
      daftar_pin_sekali_lihat: daftarPinBaru
    };
    return balasanSukses(respon);
  }

  if (aksi === 'resetPinSiswa') {
    if (!punyaAkses(['admin'])) return balasanError('AKSES_DITOLAK', 'Hanya Admin yang dapat mereset PIN siswa.');
    const mode = String(data.mode || 'satu_siswa').trim().toLowerCase();
    const idTa = selesaikanTa(data.id_ta);
    const idSiswaTarget = String(data.id_siswa || '').trim();
    const idKelasTarget = String(data.id_kelas || '').trim();
    const konteks = ambilKonteksSiswaDemo(idTa);
    const kelasSiswaTa = {};
    for (const rw of db.riwayat_kelas || []) {
      if (rw.id_ta !== idTa) continue;
      const kl = konteks.petaKelasTaById[rw.id_kelas];
      if (kl && (!rw.tanggal_selesai || !kelasSiswaTa[rw.id_siswa])) kelasSiswaTa[rw.id_siswa] = kl;
    }
    let jumlahDireset = 0;
    let ketemu = false;
    for (const s of db.siswa || []) {
      let targetReset = false;
      if (mode === 'satu_siswa') {
        if (s.id_siswa === idSiswaTarget) { ketemu = true; targetReset = true; }
      } else if (mode === 'per_kelas') {
        targetReset = Boolean(kelasSiswaTa[s.id_siswa] && kelasSiswaTa[s.id_siswa].id_kelas === idKelasTarget);
      } else if (mode === 'semua') {
        targetReset = Boolean(s.pin_hash);
      }
      if (targetReset && s.pin_hash) {
        s.pin_hash = '';
        jumlahDireset += 1;
      }
    }
    if (mode === 'satu_siswa' && !ketemu) return balasanError('SISWA_TIDAK_DITEMUKAN', 'Data siswa tidak ditemukan.');
    db.log.push({ waktu: new Date().toISOString().replace('T', ' ').slice(0, 19), id_pengguna: sesi.id_pengguna, aksi: 'RESET_PIN_SISWA', rincian: `Mode=${mode}, direset=${jumlahDireset}` });
    simpanDbDemo(db);
    const respon = susunResponSiswaDemo(idTa);
    respon.jumlah_direset = jumlahDireset;
    return balasanSukses(respon);
  }

  if (aksi === 'ambilKonteksPublikasiNilai') {
    if (!punyaAkses(['admin', 'standar_penilaian'])) return balasanError('AKSES_DITOLAK', 'Hanya Admin dan Standar Penilaian yang dapat mengelola publikasi nilai.');
    const taAktif = (db.tahun_ajaran || []).find((t) => t.aktif) || (db.tahun_ajaran || [])[0] || null;
    const idTa = String(data.id_ta || (taAktif ? taAktif.id_ta : '')).trim();
    const hariIni = hariIniJakartaDemo();
    const petaSiswaRaw = Object.fromEntries((db.siswa || []).map((s) => [s.id_siswa, s]));
    const daftar = (db.kegiatan || [])
      .map(normalisasiKegDemo)
      .filter((k) => !idTa || k.id_ta === idTa)
      .map((k) => {
        const peserta = hitungPesertaEfektifDemo(k);
        const tanpaTglLahir = [];
        for (const p of peserta.daftar || []) {
          if (p.status_efektif === 'tidak_terdaftar') continue;
          const rawS = petaSiswaRaw[p.id_siswa];
          if (!rawS || !normTanggalDemo(rawS.tanggal_lahir)) {
            tanpaTglLahir.push({
              id_siswa: p.id_siswa,
              nisn: p.nisn || '',
              nis: p.nis || '',
              nama: p.nama || '',
              nama_kelas: p.nama_kelas || '-'
            });
          }
        }
        const mapelBelumFinal = (db.status_input || []).filter((st) => st.id_kegiatan === k.id_kegiatan && String(st.status || '').toLowerCase() !== 'final').length;
        const nilaiDraftCount = (db.nilai || []).filter((n) => n.id_kegiatan === k.id_kegiatan && String(n.status || '').toLowerCase() === 'draft').length;
        return {
          ...k,
          aktif_di_portal_saat_ini: dalamJendelaPublikasiDemo(k, hariIni),
          kesiapan: {
            total_peserta_aktif: (peserta.ringkasan.ikut || 0) + (peserta.ringkasan.susulan || 0),
            jumlah_tanpa_tgl_lahir: tanpaTglLahir.length,
            siswa_tanpa_tgl_lahir: tanpaTglLahir,
            mapel_belum_final: mapelBelumFinal,
            nilai_draft_count: nilaiDraftCount
          }
        };
      })
      .reverse();

    return balasanSukses({
      id_ta: idTa,
      hari_ini: hariIni,
      wajib_pin_siswa: String(db.pengaturan.wajib_pin_siswa || 'tidak') === 'ya',
      tahun_ajaran: db.tahun_ajaran || [],
      daftar
    });
  }

  if (aksi === 'simpanPublikasiKegiatan') {
    if (!punyaAkses(['admin', 'standar_penilaian'])) return balasanError('AKSES_DITOLAK', 'Hanya Admin dan Standar Penilaian yang dapat mengelola publikasi nilai.');
    const idKegiatan = String(data.id_kegiatan || '').trim();
    const target = (db.kegiatan || []).find((k) => k.id_kegiatan === idKegiatan);
    if (!target) return balasanError('KEGIATAN_TIDAK_DITEMUKAN', 'Kegiatan tidak ditemukan.');
    if (target.status === 'diarsipkan') return balasanError('KEGIATAN_DIARSIPKAN', 'Kegiatan arsip tidak dapat diubah.');
    const dipublikasikan = Boolean(data.dipublikasikan);
    const pubBuka = String(data.publikasi_buka || '').trim();
    const pubTutup = String(data.publikasi_tutup || '').trim();
    if (pubBuka && pubTutup && pubBuka > pubTutup) return balasanError('JADWAL_PUBLIKASI_SALAH', 'Tanggal buka publikasi tidak boleh melebihi tanggal tutup.');
    if (dipublikasikan && target.status !== 'dikunci') {
      return balasanError('HARUS_DIKUNCI', `Kegiatan "${target.nama}" masih berstatus "${target.status}". Kunci kegiatan terlebih dahulu sebelum mempublikasikan nilai.`);
    }
    target.dipublikasikan = dipublikasikan;
    target.publikasi_buka = pubBuka;
    target.publikasi_tutup = pubTutup;
    target.tampil_peringkat_siswa = Boolean(data.tampil_peringkat_siswa);
    target.tampil_pembanding_siswa = Boolean(data.tampil_pembanding_siswa);
    db.log.push({ waktu: new Date().toISOString().replace('T', ' ').slice(0, 19), id_pengguna: sesi.id_pengguna, aksi: 'SIMPAN_PUBLIKASI_KEGIATAN', rincian: `${target.nama} | publikasi=${dipublikasikan ? 'aktif' : 'nonaktif'}` });
    simpanDbDemo(db);
    return prosesDemoBackend('ambilKonteksPublikasiNilai', token, { id_ta: target.id_ta });
  }

  if (aksi === 'ambilRiwayatCekNilai') {
    if (!punyaAkses(['admin', 'standar_penilaian'])) return balasanError('AKSES_DITOLAK', 'Akses riwayat Cek Nilai ditolak.');
    const tglMulai = String(data.tanggal_mulai || '').trim();
    const tglSelesai = String(data.tanggal_selesai || '').trim();
    const idKegFilter = String(data.id_kegiatan || '').trim();
    const hasilFilter = String(data.hasil || '').trim().toUpperCase();
    const cari = String(data.cari || '').trim().toLowerCase();
    const petaSiswa = Object.fromEntries((db.siswa || []).map((s) => [s.id_siswa, s]));

    const ringkasan = { total: 0, berhasil: 0, gagal: 0, diblokir: 0, ditolak: 0 };
    const daftar = [];
    for (let i = (db.log_cek_nilai || []).length - 1; i >= 0; i--) {
      const row = db.log_cek_nilai[i];
      const tgl = String(row.waktu || '').slice(0, 10);
      const sw = petaSiswa[row.id_siswa] || null;
      const namaSiswa = sw ? sw.nama : '-';
      const hasil = String(row.hasil || '').toUpperCase();
      if (tglMulai && tgl && tgl < tglMulai) continue;
      if (tglSelesai && tgl && tgl > tglSelesai) continue;
      if (idKegFilter && row.id_kegiatan !== idKegFilter) continue;
      if (hasilFilter && hasil !== hasilFilter) continue;
      if (cari) {
        const gab = [row.nisn_nis_input, namaSiswa, row.nama_kegiatan, hasil, row.rincian].join(' ').toLowerCase();
        if (!gab.includes(cari)) continue;
      }
      ringkasan.total += 1;
      if (hasil === 'BERHASIL' || hasil === 'VERIFIKASI_BERHASIL') ringkasan.berhasil += 1;
      else if (hasil === 'GAGAL') ringkasan.gagal += 1;
      else if (hasil === 'DIBLOKIR') ringkasan.diblokir += 1;
      else if (hasil === 'DITOLAK') ringkasan.ditolak += 1;
      if (daftar.length < 250) {
        daftar.push({ ...row, nama_siswa: namaSiswa, hasil });
      }
    }
    const daftar_kegiatan = (db.kegiatan || []).map((k) => ({ id_kegiatan: k.id_kegiatan, nama: k.nama, jenis: k.jenis, semester: k.semester })).reverse();
    return balasanSukses({ daftar, ringkasan, daftar_kegiatan });
  }

  if (aksi === 'verifikasiAksesSiswa') {
    if (String(db.pengaturan.mode_pemeliharaan || 'tidak') === 'ya') {
      return balasanError('MODE_PEMELIHARAAN', db.pengaturan.pesan_pemeliharaan || 'Portal Cek Nilai sedang dalam pemeliharaan. Silakan coba kembali nanti.');
    }
    const mulaiMs = Date.now();
    const padDemo = async () => {
      const selisih = 320 - (Date.now() - mulaiMs);
      if (selisih > 0) await new Promise((r) => setTimeout(r, selisih));
    };
    const identitasRaw = String(data.nisn_atau_nis || data.nisn || data.nis || '').trim();
    const identitasNorm = identitasRaw.replace(/\s+/g, '').toLowerCase();
    const tglLahirInput = normTanggalDemo(data.tanggal_lahir);
    const pinInput = String(data.pin || '').trim();
    const wajibPin = String(db.pengaturan.wajib_pin_siswa || 'tidak') === 'ya';

    if (!identitasNorm || !tglLahirInput || (wajibPin && !pinInput)) {
      await padDemo();
      return balasanError('INPUT_TIDAK_LENGKAP', wajibPin ? 'Lengkapi NISN atau NIS, tanggal lahir, dan PIN 6 digit.' : 'Lengkapi NISN atau NIS serta tanggal lahir.');
    }

    const sekarang = Date.now();
    const stGlobal = db.gagal_cek_nilai.global || { jumlah: 0, blokir_sampai: 0 };
    const stId = (db.gagal_cek_nilai.per_id && db.gagal_cek_nilai.per_id[identitasNorm]) || { jumlah: 0, blokir_sampai: 0 };
    if (stGlobal.blokir_sampai > sekarang || stId.blokir_sampai > sekarang) {
      catatLogCekNilaiDemo('-', identitasRaw, '-', '-', 'DIBLOKIR', 'Akses ditunda sementara (rate limit)');
      simpanDbDemo(db);
      await padDemo();
      return balasanError('CEK_NILAI_DIBLOKIR', 'Terlalu banyak percobaan gagal. Demi keamanan data siswa, silakan coba kembali setelah 15 menit.');
    }

    const kandidat = (db.siswa || []).find((s) =>
      (s.nisn && s.nisn.trim().toLowerCase() === identitasNorm) ||
      (s.nis && s.nis.trim().toLowerCase() === identitasNorm)
    ) || null;

    let cocok = false;
    let alasan = 'Identitas tidak ditemukan';
    if (kandidat) {
      const tglDb = normTanggalDemo(kandidat.tanggal_lahir);
      if (!tglDb || !bandingkanAmanDemo(tglLahirInput, tglDb)) {
        await hashSha256Demo('dummy', 'dummy');
        alasan = 'Tanggal lahir tidak cocok';
      } else if (wajibPin) {
        if (await verifikasiPinDemo(pinInput, kandidat.pin_hash)) {
          cocok = true;
        } else {
          alasan = kandidat.pin_hash ? 'PIN tidak cocok' : 'PIN belum dibuat';
        }
      } else {
        cocok = true;
      }
    } else {
      await hashSha256Demo('dummy', 'dummy');
    }

    if (!cocok) {
      if (!db.gagal_cek_nilai.per_id) db.gagal_cek_nilai.per_id = {};
      const perIdBaru = { jumlah: (stId.jumlah || 0) + 1, blokir_sampai: 0 };
      if (perIdBaru.jumlah >= 5) perIdBaru.blokir_sampai = sekarang + 900 * 1000;
      db.gagal_cek_nilai.per_id[identitasNorm] = perIdBaru;

      const globalBaru = { jumlah: (stGlobal.jumlah || 0) + 1, blokir_sampai: 0 };
      if (globalBaru.jumlah >= 20) globalBaru.blokir_sampai = sekarang + 900 * 1000;
      db.gagal_cek_nilai.global = globalBaru;

      const baruDiblokir = perIdBaru.blokir_sampai > sekarang || globalBaru.blokir_sampai > sekarang;
      catatLogCekNilaiDemo(kandidat ? kandidat.id_siswa : '-', identitasRaw, '-', '-', baruDiblokir ? 'DIBLOKIR' : 'GAGAL', `${alasan} (percobaan ke-${perIdBaru.jumlah})`);
      simpanDbDemo(db);
      await padDemo();
      if (baruDiblokir) {
        return balasanError('CEK_NILAI_DIBLOKIR', 'Terlalu banyak percobaan gagal. Demi keamanan data siswa, silakan coba kembali setelah 15 menit.');
      }
      return balasanError('VERIFIKASI_GAGAL', 'Data tidak cocok. Periksa kembali NISN/NIS, tanggal lahir, dan PIN Anda.');
    }

    if (db.gagal_cek_nilai.per_id) delete db.gagal_cek_nilai.per_id[identitasNorm];
    const tokenSiswa = buatSaltAcak() + buatSaltAcak();
    db.sesi_siswa[tokenSiswa] = {
      id_siswa: kandidat.id_siswa,
      nisn: kandidat.nisn || '',
      nis: kandidat.nis || '',
      kedaluwarsa_pada: sekarang + 900 * 1000
    };
    const infoKeg = daftarKegiatanPublikSiswaDemo(kandidat.id_siswa);
    catatLogCekNilaiDemo(kandidat.id_siswa, identitasRaw, '-', '-', 'VERIFIKASI_BERHASIL', `Verifikasi berhasil (${infoKeg.daftar.length} kegiatan tersedia)`);
    simpanDbDemo(db);
    await padDemo();

    return balasanSukses({
      token_siswa: tokenSiswa,
      masa_berlaku_detik: 900,
      wajib_pin_siswa: wajibPin,
      siswa_ringkas: {
        nama: kandidat.nama,
        nisn: kandidat.nisn || '',
        nis: kandidat.nis || '',
        nama_kelas: infoKeg.daftar.length > 0 ? infoKeg.daftar[0].nama_kelas : '-'
      },
      kegiatan_tersedia: infoKeg.daftar
    });
  }

  if (aksi === 'ambilLaporanPublikSiswa') {
    if (String(db.pengaturan.mode_pemeliharaan || 'tidak') === 'ya') {
      return balasanError('MODE_PEMELIHARAAN', db.pengaturan.pesan_pemeliharaan || 'Portal Cek Nilai sedang dalam pemeliharaan. Silakan coba kembali nanti.');
    }
    const tokenSiswa = String(data.token_siswa || token || '').trim();
    const sSiswa = tokenSiswa && db.sesi_siswa ? db.sesi_siswa[tokenSiswa] : null;
    if (!sSiswa || sSiswa.kedaluwarsa_pada < Date.now()) {
      if (sSiswa) {
        delete db.sesi_siswa[tokenSiswa];
        simpanDbDemo(db);
      }
      return balasanError('SESI_SISWA_TIDAK_VALID', 'Sesi Cek Nilai telah berakhir (maksimal 15 menit). Silakan verifikasi ulang.');
    }
    const idKegiatan = String(data.id_kegiatan || '').trim();
    if (!idKegiatan) return balasanError('KEGIATAN_WAJIB', 'Pilih kegiatan penilaian yang akan dilihat.');
    const infoKeg = daftarKegiatanPublikSiswaDemo(sSiswa.id_siswa);
    const kegTarget = infoKeg.petaId[idKegiatan];
    if (!kegTarget) {
      catatLogCekNilaiDemo(sSiswa.id_siswa, sSiswa.nisn || sSiswa.nis || '-', idKegiatan, '-', 'DITOLAK', 'Kegiatan tidak tersedia atau di luar jendela publikasi');
      simpanDbDemo(db);
      return balasanError('KEGIATAN_TIDAK_TERSEDIA', 'Kegiatan tersebut belum dipublikasikan atau berada di luar masa publikasi.');
    }
    const hasilMesin = hitungMesinNilaiDemo(kegTarget, false);
    const laporan = dataLaporanSiswaDemo(kegTarget, sSiswa.id_siswa, {
      hanya_final: false,
      tampilkan_peringkat: Boolean(kegTarget.tampil_peringkat_siswa),
      tampilkan_pembanding: Boolean(kegTarget.tampil_pembanding_siswa),
      mode_lihat_siswa: false
    }, hasilMesin);
    sSiswa.kedaluwarsa_pada = Date.now() + 900 * 1000;
    catatLogCekNilaiDemo(sSiswa.id_siswa, sSiswa.nisn || sSiswa.nis || '-', kegTarget.id_kegiatan, kegTarget.nama, 'BERHASIL', 'Membuka laporan hasil siswa');
    simpanDbDemo(db);
    laporan.waktu_akses = new Date().toISOString().replace('T', ' ').slice(0, 19);
    return balasanSukses(laporan);
  }

  if (aksi === 'keluarPublikSiswa') {
    const tokenSiswa = String(data.token_siswa || token || '').trim();
    if (tokenSiswa && db.sesi_siswa && db.sesi_siswa[tokenSiswa]) {
      delete db.sesi_siswa[tokenSiswa];
      simpanDbDemo(db);
    }
    return balasanSukses({ keluar: true });
  }

  /* ============================================================================
     TAHAP 6A: ARSIP KEGIATAN, BACKUP, RESTORE, PEMELIHARAAN, TUTUP TA & AKSES
     ============================================================================ */

  const sha256HexBytesDemo = async (uint8) => {
    const dig = await crypto.subtle.digest('SHA-256', uint8);
    return Array.from(new Uint8Array(dig), (b) => b.toString(16).padStart(2, '0')).join('');
  };

  const teksKeBase64Demo = (teks) => {
    const bytes = new TextEncoder().encode(String(teks || ''));
    let bin = '';
    for (let i = 0; i < bytes.length; i++) bin += String.fromCharCode(bytes[i]);
    return btoa(bin);
  };

  const base64KeTeksDemo = (b64) => {
    const bin = atob(String(b64 || ''));
    const bytes = new Uint8Array(bin.length);
    for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
    return new TextDecoder().decode(bytes);
  };

  const base64KeBytesDemo = (b64) => {
    const bin = atob(String(b64 || ''));
    const bytes = new Uint8Array(bin.length);
    for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
    return bytes;
  };

  const buatNamaFileArsipDemo = (keg, taNama, eks) => {
    const j = String(keg.jenis || keg.nama || 'ARSIP').trim().toUpperCase().replace(/[^A-Z0-9_-]/g, '_');
    const s = String(keg.semester || '1').trim();
    const ta = String(taNama || '').trim().replace(/\//g, '-');
    return `${j}_SEMESTER ${s}_TAHUN AJARAN ${ta || 'ARSIP'}.${eks || 'xlsx'}`;
  };

  const jalankanDenganSnapshotDemo = (snap, fn) => {
    const cadangan = {
      kelas: db.kelas,
      mapel_slot: db.mapel_slot,
      mapel_varian: db.mapel_varian,
      penugasan: db.penugasan,
      pengguna: db.pengguna,
      siswa: db.siswa,
      riwayat_kelas: db.riwayat_kelas,
      kktp_mapel: db.kktp_mapel,
      status_siswa_kegiatan: db.status_siswa_kegiatan,
      nilai: db.nilai,
      status_input: db.status_input,
      tahun_ajaran: db.tahun_ajaran,
      pengaturan: db.pengaturan
    };
    try {
      db.kelas = snap.kelas || [];
      db.mapel_slot = snap.mapel_slot || [];
      db.mapel_varian = snap.mapel_varian || [];
      db.penugasan = snap.penugasan || [];
      db.pengguna = snap.wali_pengguna || [];
      db.siswa = snap.siswa || [];
      db.riwayat_kelas = snap.riwayat_kelas || [];
      db.kktp_mapel = snap.kktp_mapel || [];
      db.status_siswa_kegiatan = snap.status_siswa_kegiatan || [];
      db.nilai = snap.nilai || [];
      db.status_input = snap.status_input || [];
      db.tahun_ajaran = [{ id_ta: snap.kegiatan.id_ta, nama: snap.tahun_ajaran_nama || '-', aktif: true }];
      db.pengaturan = { ...db.pengaturan, ...(snap.pengaturan_kop || {}) };
      return fn();
    } finally {
      Object.assign(db, cadangan);
    }
  };

  const susunGrafikDariHasilMesinDemo = (keg, hasilMesin) => {
    const namaKegAtas = String(keg.nama || keg.jenis || 'PENILAIAN').trim().toUpperCase();
    const grafik_per_tingkat = {};
    for (const tg of keg.tingkat_peserta || []) {
      const rekap = hasilMesin.rekap_per_tingkat[tg];
      if (!rekap) continue;
      const slotItems = (rekap.slot_mapel || []).map((sl) => {
        const st = (rekap.statistik_slot && rekap.statistik_slot[sl.id_slot]) || {};
        return {
          id_slot: sl.id_slot,
          kode: sl.kode,
          nama: sl.nama,
          singkatan: sl.singkatan || sl.nama,
          kktp: sl.kktp,
          total_peserta: Number(st.total_peserta) || 0,
          terisi: Number(st.terisi) || 0,
          tertinggi: st.tertinggi !== null && st.tertinggi !== undefined ? Number(st.tertinggi) : null,
          terendah: st.terendah !== null && st.terendah !== undefined ? Number(st.terendah) : null,
          rata_rata: st.rata_rata !== null && st.rata_rata !== undefined ? Number(st.rata_rata) : null,
          tuntas: Number(st.tuntas) || 0,
          belum_tuntas: Number(st.belum_tuntas) || 0,
          persen_tuntas: st.persen_tuntas !== null && st.persen_tuntas !== undefined ? Number(st.persen_tuntas) : null
        };
      });
      const rombelItems = (rekap.daftar_kelas || []).map((kl) => {
        const rk = kl.ringkasan || {};
        return {
          id_kelas: kl.id_kelas,
          nama_kelas: kl.nama_kelas,
          nama_kelas_romawi: formatKelasRomawiDemo({ tingkat: tg, nama_kelas: kl.nama_kelas }),
          jumlah_peserta: Number(rk.jumlah_peserta) || 0,
          peserta_ada_nilai: Number(rk.peserta_ada_nilai) || 0,
          rata_rata_seluruh_slot: rk.rata_rata_seluruh_slot !== null && rk.rata_rata_seluruh_slot !== undefined ? Number(rk.rata_rata_seluruh_slot) : null,
          persen_tuntas_keseluruhan: rk.persen_tuntas_keseluruhan !== null && rk.persen_tuntas_keseluruhan !== undefined ? Number(rk.persen_tuntas_keseluruhan) : null
        };
      });
      grafik_per_tingkat[tg] = {
        tingkat: tg,
        tingkat_romawi: romawiTingkatDemo(tg),
        judul_grafik: `GRAFIK NILAI ${namaKegAtas} TINGKAT ${tg}`,
        judul_ketuntasan: `KETUNTASAN PER MAPEL ${namaKegAtas} TINGKAT ${tg}`,
        judul_rombel: `PERBANDINGAN RATA-RATA ANTAR ROMBEL TINGKAT ${tg}`,
        slot_items: slotItems,
        rombel_items: rombelItems,
        ringkasan: rekap.ringkasan || {}
      };
    }
    return grafik_per_tingkat;
  };

  const SKEMA_TAB_DEMO_ORDER = [
    'pengaturan', 'pengguna', 'tahun_ajaran', 'kelas', 'siswa', 'riwayat_kelas',
    'mapel_slot', 'mapel_varian', 'penugasan', 'kegiatan', 'kktp_mapel',
    'status_siswa_kegiatan', 'nilai', 'log', 'arsip', 'status_input',
    'backup', 'riwayat_nilai', 'sampah', 'log_cek_nilai'
  ];

  const ambilSnapshotSemuaTabDemo = () => {
    const out = {};
    for (const tab of SKEMA_TAB_DEMO_ORDER) {
      if (tab === 'pengaturan') {
        out[tab] = Object.entries(db.pengaturan || {}).map(([kunci, nilai]) => ({ kunci, nilai }));
      } else {
        out[tab] = JSON.parse(JSON.stringify(Array.isArray(db[tab]) ? db[tab] : []));
      }
    }
    return out;
  };

  function buatBackupDemoInternal(sesiAktif, jenis, catatan) {
    const jenisNorm = ['manual', 'terjadwal', 'sebelum_operasi'].includes(String(jenis || '').toLowerCase())
      ? String(jenis).toLowerCase()
      : 'manual';
    const waktu = new Date().toISOString().replace('T', ' ').slice(0, 19);
    const stamp = waktu.replace(/[-: ]/g, '').slice(0, 14);
    const namaFile = `BACKUP_${jenisNorm.toUpperCase()}_${stamp}`;
    const snapTabs = ambilSnapshotSemuaTabDemo();
    const ringkasan = {};
    for (const tab of SKEMA_TAB_DEMO_ORDER) {
      ringkasan[tab] = (snapTabs[tab] || []).length;
    }
    const teks = JSON.stringify(snapTabs);
    const idFile = buatIdDemo('BKPDRV');
    db._drive_files[idFile] = {
      id: idFile,
      nama: `${namaFile}.json`,
      mimeType: 'application/json',
      base64: teksKeBase64Demo(teks),
      ukuran: teks.length,
      tabs: snapTabs
    };
    const entri = {
      id_backup: buatIdDemo('BKP'),
      id_file_drive: idFile,
      nama_file: namaFile,
      jenis: jenisNorm,
      ukuran: teks.length,
      waktu,
      dibuat_oleh: sesiAktif ? sesiAktif.nama_lengkap : 'Jadwal Otomatis',
      catatan: String(catatan || ''),
      ringkasan_baris_json: JSON.stringify(ringkasan)
    };
    if (!Array.isArray(db.backup)) db.backup = [];
    db.backup.push(entri);

    // Terapkan retensi hanya untuk manual/terjadwal; sebelum_operasi SELALU dilindungi
    let retensi = parseInt(db.pengaturan.backup_retensi_jumlah || '12', 10);
    if (Number.isNaN(retensi) || retensi < 3) retensi = 12;
    const kandidatHapus = db.backup.filter((b) => b.jenis !== 'sebelum_operasi');
    if (kandidatHapus.length > retensi) {
      const jumlahHapus = kandidatHapus.length - retensi;
      const setHapus = new Set(kandidatHapus.slice(0, jumlahHapus).map((b) => b.id_backup));
      db.backup = db.backup.filter((b) => !setHapus.has(b.id_backup));
    }
    simpanDbDemo(db);
    return entri;
  }

  // --- ARSIP KEGIATAN ---
  if (aksi === 'ambilDaftarArsip') {
    if (!punyaAkses(['admin', 'standar_penilaian', 'kepsek'])) return balasanError('AKSES_DITOLAK', 'Akses modul arsip ditolak.');
    const tampilkanUsang = Boolean(data.tampilkan_usang);
    const petaTa = Object.fromEntries((db.tahun_ajaran || []).map((t) => [t.id_ta, t.nama]));
    const semuaKeg = (db.kegiatan || []).map(normalisasiKegDemo).filter((k) => k.status !== 'draft');
    const petaKeg = Object.fromEntries(semuaKeg.map((k) => [k.id_kegiatan, k]));
    const semuaArsip = db.arsip || [];
    const jumlahUsang = semuaArsip.filter((a) => a.status_arsip === 'usang').length;

    const arsipPerKeg = {};
    for (const item of semuaArsip) {
      if (item.status_arsip === 'usang' && !tampilkanUsang) continue;
      if (!arsipPerKeg[item.id_kegiatan]) arsipPerKeg[item.id_kegiatan] = [];
      arsipPerKeg[item.id_kegiatan].push(item);
    }

    const kegiatanList = [...semuaKeg].reverse().map((k) => {
      const berkas = [...(arsipPerKeg[k.id_kegiatan] || [])].reverse();
      const snapAktif = berkas.find((b) => b.jenis === 'snapshot_json' && b.status_arsip === 'aktif') || null;
      return {
        id_kegiatan: k.id_kegiatan,
        id_ta: k.id_ta,
        tahun_ajaran_nama: petaTa[k.id_ta] || '-',
        jenis: k.jenis,
        nama: k.nama,
        semester: k.semester,
        status: k.status,
        tingkat_peserta: k.tingkat_peserta,
        tanggal_dokumen: k.tanggal_dokumen,
        punya_snapshot_aktif: Boolean(snapAktif),
        id_arsip_snapshot_aktif: snapAktif ? snapAktif.id_arsip : '',
        arsip_berkas: berkas
      };
    });

    const daftar_arsip = semuaArsip
      .filter((r) => tampilkanUsang || r.status_arsip !== 'usang')
      .map((r) => {
        const kr = petaKeg[r.id_kegiatan] || null;
        return {
          ...r,
          nama_kegiatan: kr ? kr.nama : r.id_kegiatan,
          tahun_ajaran_nama: kr ? (petaTa[kr.id_ta] || '-') : '-',
          semester: kr ? kr.semester : '-'
        };
      })
      .reverse();

    return balasanSukses({
      boleh_arsipkan: punyaAkses(['standar_penilaian']),
      boleh_buka_kembali: punyaAkses(['admin']),
      jumlah_arsip_usang: jumlahUsang,
      tampilkan_usang: tampilkanUsang,
      id_folder_arsip_drive: db.pengaturan.id_folder_arsip_drive || 'DRV_DEMO_ARSIP',
      kegiatan: kegiatanList,
      daftar_arsip
    });
  }

  if (aksi === 'mulaiArsipKegiatan') {
    if (!punyaAkses(['admin', 'standar_penilaian'])) return balasanError('AKSES_DITOLAK', 'Hanya Standar Penilaian dan Admin yang dapat mengarsipkan kegiatan.');
    const idKegiatan = String(data.id_kegiatan || '').trim();
    const kunciDulu = Boolean(data.kunci_dulu);
    const kegMentah = (db.kegiatan || []).find((k) => k.id_kegiatan === idKegiatan);
    if (!kegMentah) return balasanError('KEGIATAN_TIDAK_DITEMUKAN', 'Kegiatan penilaian tidak ditemukan.');
    if (kegMentah.status === 'draft') return balasanError('STATUS_TIDAK_VALID', 'Kegiatan berstatus Draft tidak dapat diarsipkan.');
    if (kegMentah.status === 'diarsipkan') return balasanError('SUDAH_DIARSIPKAN', 'Kegiatan ini sudah berstatus Diarsipkan.');
    if (kegMentah.status === 'dibuka') {
      if (!kunciDulu) return balasanError('KEGIATAN_BELUM_DIKUNCI', 'Kegiatan masih berstatus Dibuka. Kunci kegiatan terlebih dahulu sebelum mengarsipkan.');
      kegMentah.status = 'dikunci';
      kegMentah.dikunci_pada = new Date().toISOString().replace('T', ' ').slice(0, 19);
    }
    const jumlahDraft = (db.nilai || []).filter((n) => n.id_kegiatan === idKegiatan && String(n.status || '').toLowerCase() === 'draft').length;
    if (jumlahDraft > 0) {
      return balasanError('MASIH_ADA_NILAI_DRAFT', `Tidak dapat mengarsipkan: masih terdapat ${jumlahDraft} sel nilai berstatus Draft. Finalkan seluruh nilai terlebih dahulu.`);
    }

    const keg = normalisasiKegDemo(kegMentah);
    const taObj = (db.tahun_ajaran || []).find((t) => t.id_ta === keg.id_ta);
    const taNama = taObj ? taObj.nama : '-';
    const slotTa = (db.mapel_slot || []).filter((s) => s.id_ta === keg.id_ta);
    const setSlot = new Set(slotTa.map((s) => s.id_slot));
    const varianTa = (db.mapel_varian || []).filter((v) => setSlot.has(v.id_slot));
    const siswaBersih = (db.siswa || []).map((s) => ({ ...s, pin_hash: '' }));
    const waliPengguna = (db.pengguna || []).map((u) => ({
      id_pengguna: u.id_pengguna,
      username: u.username,
      nama_lengkap: u.nama_lengkap,
      nip: u.nip || '',
      peran: u.peran,
      status: u.status
    }));

    const snapshotObj = {
      manifest: {
        versi_format: '1.0',
        dibuat_pada: new Date().toISOString().replace('T', ' ').slice(0, 19),
        dibuat_oleh: sesi.nama_lengkap,
        id_kegiatan: keg.id_kegiatan,
        nama_kegiatan: keg.nama,
        tahun_ajaran: taNama,
        semester: keg.semester,
        jumlah_baris: {
          kelas: (db.kelas || []).filter((k) => k.id_ta === keg.id_ta).length,
          siswa: siswaBersih.length,
          nilai: (db.nilai || []).filter((n) => n.id_kegiatan === keg.id_kegiatan).length
        }
      },
      kegiatan: keg,
      tahun_ajaran_nama: taNama,
      pengaturan_kop: susunPengaturanLaporanDemo(),
      kelas: (db.kelas || []).filter((k) => k.id_ta === keg.id_ta),
      mapel_slot: slotTa,
      mapel_varian: varianTa,
      penugasan: (db.penugasan || []).filter((p) => p.id_ta === keg.id_ta),
      kktp_mapel: (db.kktp_mapel || []).filter((k) => k.id_kegiatan === keg.id_kegiatan),
      status_siswa_kegiatan: (db.status_siswa_kegiatan || []).filter((s) => s.id_kegiatan === keg.id_kegiatan),
      siswa: siswaBersih,
      riwayat_kelas: (db.riwayat_kelas || []).filter((r) => r.id_ta === keg.id_ta),
      nilai: (db.nilai || []).filter((n) => n.id_kegiatan === keg.id_kegiatan),
      status_input: (db.status_input || []).filter((s) => s.id_kegiatan === keg.id_kegiatan),
      wali_pengguna: waliPengguna
    };

    const namaFileJson = `${buatNamaFileArsipDemo(keg, taNama, 'xlsx').replace(/\.xlsx$/i, '')}_SNAPSHOT.json.gz`;
    const teksSnap = JSON.stringify(snapshotObj);
    const bytesSnap = new TextEncoder().encode(teksSnap);
    const checksum = await sha256HexBytesDemo(bytesSnap);
    const idFile = buatIdDemo('ARSDRV');
    db._drive_files[idFile] = {
      id: idFile,
      nama: namaFileJson,
      mimeType: 'application/gzip',
      base64: teksKeBase64Demo(teksSnap),
      ukuran: bytesSnap.length,
      checksum
    };

    const barisArsip = {
      id_arsip: buatIdDemo('ARS'),
      id_kegiatan: keg.id_kegiatan,
      jenis: 'snapshot_json',
      nama_file: namaFileJson,
      id_file_drive: idFile,
      checksum,
      ukuran: bytesSnap.length,
      dibuat_oleh: sesi.nama_lengkap,
      waktu: new Date().toISOString().replace('T', ' ').slice(0, 19),
      status_verifikasi: 'terverifikasi',
      status_arsip: 'aktif',
      alasan_buka: '',
      dibuka_ulang_oleh: '',
      dibuka_ulang_pada: ''
    };
    db.arsip.push(barisArsip);

    const hasilMesin = jalankanDenganSnapshotDemo(snapshotObj, () => hitungMesinNilaiDemo(keg, true));
    const tingkatList = keg.tingkat_peserta || [];
    const daftar_lembar = (hasilMesin.daftar_kelas || []).map((kl) => hasilMesin.lembar_per_kelas[kl.id_kelas]).filter(Boolean);
    const daftar_paralel = tingkatList.map((tg) => hasilMesin.lembar_paralel_per_tingkat[tg]).filter(Boolean);
    const daftar_rekap = tingkatList.map((tg) => hasilMesin.rekap_per_tingkat[tg]).filter(Boolean);
    const grafik_per_tingkat = susunGrafikDariHasilMesinDemo(keg, hasilMesin);

    db.log.push({ waktu: new Date().toISOString().replace('T', ' ').slice(0, 19), id_pengguna: sesi.id_pengguna, aksi: 'BUAT_SNAPSHOT_ARSIP', rincian: `Snapshot ${namaFileJson}` });
    simpanDbDemo(db);

    return balasanSukses({
      arsip_snapshot: barisArsip,
      manifest: snapshotObj.manifest,
      nama_file_excel_target: buatNamaFileArsipDemo(keg, taNama, 'xlsx'),
      data_arsip_excel: {
        kegiatan: hasilMesin.kegiatan,
        tahun_ajaran_nama: taNama,
        hanya_final: true,
        pengaturan_kop: snapshotObj.pengaturan_kop,
        daftar_lembar,
        daftar_paralel,
        daftar_rekap,
        ringkasan_sekolah: hasilMesin.ringkasan_sekolah,
        grafik_per_tingkat
      }
    });
  }

  if (aksi === 'mulaiUnggahChunkDrive') {
    if (!punyaAkses(['admin', 'standar_penilaian'])) return balasanError('AKSES_DITOLAK', 'Akses ditolak.');
    const idKegiatan = String(data.id_kegiatan || '').trim();
    const namaFile = String(data.nama_file || '').trim();
    const totalChunk = parseInt(data.total_chunk, 10);
    if (!idKegiatan || !namaFile || Number.isNaN(totalChunk) || totalChunk < 1 || totalChunk > 60) {
      return balasanError('UNGGAH_TIDAK_VALID', 'Parameter unggahan bertahap tidak valid.');
    }
    const idUnggah = buatIdDemo('UP');
    db._unggah_chunk[idUnggah] = {
      id_unggah: idUnggah,
      id_pengguna: sesi.id_pengguna,
      id_kegiatan: idKegiatan,
      nama_file: namaFile,
      mime_type: String(data.mime_type || 'application/octet-stream'),
      total_chunk: totalChunk,
      jenis_arsip: String(data.jenis_arsip || 'excel_arsip'),
      checksum_sha256: String(data.checksum_sha256 || '').toLowerCase(),
      chunks: {}
    };
    simpanDbDemo(db);
    return balasanSukses({ id_unggah: idUnggah, total_chunk: totalChunk });
  }

  if (aksi === 'kirimChunkDrive') {
    if (!punyaAkses(['admin', 'standar_penilaian'])) return balasanError('AKSES_DITOLAK', 'Akses ditolak.');
    const idUnggah = String(data.id_unggah || '').trim();
    const indeks = parseInt(data.indeks, 10);
    const isiBase64 = String(data.isi_base64 || '');
    const meta = db._unggah_chunk[idUnggah];
    if (!meta) return balasanError('SESI_UNGGAH_HABIS', 'Sesi unggah kedaluwarsa.');
    if (meta.id_pengguna !== sesi.id_pengguna) return balasanError('AKSES_DITOLAK', 'Sesi unggah milik pengguna lain.');
    if (Number.isNaN(indeks) || indeks < 0 || indeks >= meta.total_chunk || !isiBase64) {
      return balasanError('CHUNK_TIDAK_VALID', 'Potongan berkas tidak valid.');
    }
    meta.chunks[indeks] = isiBase64;
    simpanDbDemo(db);
    return balasanSukses({ id_unggah: idUnggah, indeks, diterima: true });
  }

  if (aksi === 'selesaikanUnggahChunkDrive') {
    if (!punyaAkses(['admin', 'standar_penilaian'])) return balasanError('AKSES_DITOLAK', 'Akses ditolak.');
    const idUnggah = String(data.id_unggah || '').trim();
    const meta = db._unggah_chunk[idUnggah];
    if (!meta) return balasanError('SESI_UNGGAH_HABIS', 'Sesi unggah tidak ditemukan.');
    const bagian = [];
    for (let i = 0; i < meta.total_chunk; i++) {
      if (!meta.chunks[i]) return balasanError('CHUNK_HILANG', `Potongan ke-${i + 1} hilang.`);
      bagian.push(meta.chunks[i]);
    }
    const gabB64 = bagian.join('');
    const bytes = base64KeBytesDemo(gabB64);
    const checksumAktual = await sha256HexBytesDemo(bytes);
    if (meta.checksum_sha256 && checksumAktual !== meta.checksum_sha256) {
      return balasanError('CHECKSUM_UNGGAH_GAGAL', 'Checksum berkas yang diterima tidak cocok.');
    }
    const idFile = buatIdDemo('ARSDRV');
    db._drive_files[idFile] = {
      id: idFile,
      nama: meta.nama_file,
      mimeType: meta.mime_type,
      base64: gabB64,
      ukuran: bytes.length,
      checksum: checksumAktual
    };
    const barisArsip = {
      id_arsip: buatIdDemo('ARS'),
      id_kegiatan: meta.id_kegiatan,
      jenis: meta.jenis_arsip || 'excel_arsip',
      nama_file: meta.nama_file,
      id_file_drive: idFile,
      checksum: checksumAktual,
      ukuran: bytes.length,
      dibuat_oleh: sesi.nama_lengkap,
      waktu: new Date().toISOString().replace('T', ' ').slice(0, 19),
      status_verifikasi: 'terverifikasi',
      status_arsip: 'aktif',
      alasan_buka: '',
      dibuka_ulang_oleh: '',
      dibuka_ulang_pada: ''
    };
    db.arsip.push(barisArsip);
    delete db._unggah_chunk[idUnggah];
    db.log.push({ waktu: new Date().toISOString().replace('T', ' ').slice(0, 19), id_pengguna: sesi.id_pengguna, aksi: 'UNGGAH_ARSIP_DRIVE', rincian: meta.nama_file });
    simpanDbDemo(db);
    return balasanSukses({ arsip: barisArsip });
  }

  if (aksi === 'finalisasiArsipKegiatan') {
    if (!punyaAkses(['admin', 'standar_penilaian'])) return balasanError('AKSES_DITOLAK', 'Akses ditolak.');
    const idKegiatan = String(data.id_kegiatan || '').trim();
    const punyaSnap = (db.arsip || []).some((a) => a.id_kegiatan === idKegiatan && a.jenis === 'snapshot_json' && a.status_arsip === 'aktif');
    if (!punyaSnap) return balasanError('SNAPSHOT_BELUM_ADA', 'Snapshot arsip aktif belum dibuat.');
    const keg = (db.kegiatan || []).find((k) => k.id_kegiatan === idKegiatan);
    if (!keg) return balasanError('KEGIATAN_TIDAK_DITEMUKAN', 'Kegiatan tidak ditemukan.');
    if (keg.status !== 'dikunci' && keg.status !== 'diarsipkan') {
      return balasanError('STATUS_TIDAK_VALID', 'Kegiatan harus berstatus Dikunci sebelum difinalkan menjadi Diarsipkan.');
    }
    keg.status = 'diarsipkan';
    db.log.push({ waktu: new Date().toISOString().replace('T', ' ').slice(0, 19), id_pengguna: sesi.id_pengguna, aksi: 'ARSIPKAN_KEGIATAN', rincian: keg.nama });
    simpanDbDemo(db);
    return balasanSukses({ id_kegiatan: idKegiatan, status: 'diarsipkan', nama_kegiatan: keg.nama });
  }

  if (aksi === 'bukaSnapshotArsip') {
    if (!punyaAkses(['admin', 'standar_penilaian', 'kepsek'])) return balasanError('AKSES_DITOLAK', 'Akses ditolak.');
    const idArsip = String(data.id_arsip || '').trim();
    const idKegiatan = String(data.id_kegiatan || '').trim();
    const mode = String(data.mode || 'ringkas').trim().toLowerCase();
    const target = [...(db.arsip || [])].reverse().find((a) =>
      (idArsip && a.id_arsip === idArsip) ||
      (!idArsip && idKegiatan && a.id_kegiatan === idKegiatan && a.jenis === 'snapshot_json' && a.status_arsip === 'aktif')
    );
    if (!target || target.jenis !== 'snapshot_json') return balasanError('SNAPSHOT_TIDAK_DITEMUKAN', 'Snapshot arsip tidak ditemukan.');
    const file = db._drive_files[target.id_file_drive];
    if (!file) return balasanError('ARSIP_FILE_HILANG', 'Berkas snapshot di Drive tidak ditemukan.');
    const teksJson = base64KeTeksDemo(file.base64);
    const checksumAktual = await sha256HexBytesDemo(new TextEncoder().encode(teksJson));
    if (target.checksum && checksumAktual !== target.checksum) {
      target.status_verifikasi = 'rusak';
      simpanDbDemo(db);
      return balasanError('INTEGRITAS_ARSIP_GAGAL', `Checksum berkas arsip "${target.nama_file}" tidak cocok.`);
    }
    const snap = JSON.parse(teksJson);
    if (mode === 'laporan_siswa') {
      const idSiswa = String(data.id_siswa || '').trim();
      if (!idSiswa) return balasanError('SISWA_WAJIB', 'Pilih siswa target.');
      const lap = jalankanDenganSnapshotDemo(snap, () => {
        const hm = hitungMesinNilaiDemo(snap.kegiatan, true);
        return dataLaporanSiswaDemo(snap.kegiatan, idSiswa, {
          hanya_final: true,
          tampilkan_peringkat: data.tampilkan_peringkat !== undefined ? Boolean(data.tampilkan_peringkat) : Boolean(snap.kegiatan.tampil_peringkat_siswa),
          tampilkan_pembanding: data.tampilkan_pembanding !== undefined ? Boolean(data.tampilkan_pembanding) : Boolean(snap.kegiatan.tampil_pembanding_siswa),
          mode_lihat_siswa: false
        }, hm);
      });
      return balasanSukses({ mode_arsip: true, arsip: target, laporan_siswa: lap });
    }
    const hasilMesin = jalankanDenganSnapshotDemo(snap, () => hitungMesinNilaiDemo(snap.kegiatan, true));
    const grafik_per_tingkat = susunGrafikDariHasilMesinDemo(snap.kegiatan, hasilMesin);
    return balasanSukses({
      mode_arsip: true,
      arsip: target,
      manifest: snap.manifest || {},
      tahun_ajaran_nama: snap.tahun_ajaran_nama,
      pengaturan_kop: snap.pengaturan_kop,
      hasil_mesin: hasilMesin,
      grafik_per_tingkat
    });
  }

  if (aksi === 'verifikasiIntegritasArsip') {
    if (!punyaAkses(['admin', 'standar_penilaian', 'kepsek'])) return balasanError('AKSES_DITOLAK', 'Akses ditolak.');
    const target = (db.arsip || []).find((a) => a.id_arsip === String(data.id_arsip || '').trim());
    if (!target) return balasanError('ARSIP_TIDAK_DITEMUKAN', 'Catatan arsip tidak ditemukan.');
    const file = db._drive_files[target.id_file_drive];
    if (!file) return balasanError('ARSIP_FILE_HILANG', 'Berkas arsip tidak ditemukan.');
    const bytes = base64KeBytesDemo(file.base64);
    const checksumAktual = await sha256HexBytesDemo(bytes);
    if (target.checksum && checksumAktual !== target.checksum) {
      target.status_verifikasi = 'rusak';
      simpanDbDemo(db);
      return balasanError('INTEGRITAS_ARSIP_GAGAL', `Checksum berkas arsip "${target.nama_file}" tidak cocok.`);
    }
    target.status_verifikasi = 'terverifikasi';
    simpanDbDemo(db);
    return balasanSukses({ id_arsip: target.id_arsip, nama_file: target.nama_file, status_verifikasi: 'terverifikasi', ukuran: bytes.length, checksum: checksumAktual });
  }

  if (aksi === 'unduhBerkasArsipDrive') {
    if (!punyaAkses(['admin', 'standar_penilaian', 'kepsek'])) return balasanError('AKSES_DITOLAK', 'Akses ditolak.');
    const target = (db.arsip || []).find((a) => a.id_arsip === String(data.id_arsip || '').trim());
    if (!target) return balasanError('ARSIP_TIDAK_DITEMUKAN', 'Catatan arsip tidak ditemukan.');
    const file = db._drive_files[target.id_file_drive];
    if (!file) return balasanError('ARSIP_FILE_HILANG', 'Berkas arsip tidak ditemukan.');
    return balasanSukses({
      id_arsip: target.id_arsip,
      nama_file: target.nama_file,
      mime_type: file.mimeType || 'application/octet-stream',
      ukuran: file.ukuran || 0,
      checksum: target.checksum || file.checksum || '',
      isi_base64: file.base64
    });
  }

  if (aksi === 'bukaKembaliArsipKegiatan') {
    if (!punyaAkses(['admin'])) return balasanError('AKSES_DITOLAK', 'Hanya Admin yang dapat membuka kembali arsip kegiatan.');
    const idKegiatan = String(data.id_kegiatan || '').trim();
    const alasan = String(data.alasan || '').trim();
    if (alasan.length < 10) return balasanError('ALASAN_TERLALU_PENDEK', 'Alasan pembukaan kembali arsip wajib diisi minimal 10 karakter.');
    const keg = (db.kegiatan || []).find((k) => k.id_kegiatan === idKegiatan);
    if (!keg) return balasanError('KEGIATAN_TIDAK_DITEMUKAN', 'Kegiatan tidak ditemukan.');
    if (keg.status !== 'diarsipkan') return balasanError('STATUS_TIDAK_VALID', 'Hanya kegiatan berstatus Diarsipkan yang dapat dibuka kembali.');
    const waktu = new Date().toISOString().replace('T', ' ').slice(0, 19);
    keg.status = 'dikunci';
    keg.alasan_buka = `[Buka Arsip] ${alasan}`;
    let jumlahUsang = 0;
    for (const a of db.arsip || []) {
      if (a.id_kegiatan === idKegiatan && a.status_arsip !== 'usang') {
        a.status_arsip = 'usang';
        a.alasan_buka = alasan;
        a.dibuka_ulang_oleh = sesi.nama_lengkap;
        a.dibuka_ulang_pada = waktu;
        jumlahUsang += 1;
      }
    }
    db.log.push({ waktu, id_pengguna: sesi.id_pengguna, aksi: 'BUKA_KEMBALI_ARSIP', rincian: `${keg.nama}: ${alasan}` });
    simpanDbDemo(db);
    return balasanSukses({ id_kegiatan: idKegiatan, status_baru: 'dikunci', jumlah_arsip_usang: jumlahUsang });
  }

  // --- BACKUP & PEMELIHARAAN ---
  const susunStatusBackupDemo = () => {
    const daftarBackup = [...(db.backup || [])].reverse();
    const terakhir = daftarBackup[0] || null;
    const umurHari = terakhir
      ? Math.max(0, Math.floor((Date.now() - new Date(terakhir.waktu.replace(' ', 'T')).getTime()) / (24 * 3600 * 1000)))
      : null;
    let retensi = parseInt(db.pengaturan.backup_retensi_jumlah || '12', 10);
    if (Number.isNaN(retensi) || retensi < 3) retensi = 12;
    return {
      backup_terakhir: terakhir,
      umur_hari_backup_terakhir: umurHari,
      perlu_pengingat_backup: !terakhir || umurHari > 8,
      batas_hari_pengingat: 8,
      retensi_jumlah: retensi,
      jumlah_pra_operasi_terlindungi: daftarBackup.filter((b) => b.jenis === 'sebelum_operasi').length,
      id_folder_backup_drive: db.pengaturan.id_folder_backup_drive || 'DRV_DEMO_BACKUP',
      jadwal: {
        aktif: String(db.pengaturan.backup_jadwal_aktif || 'tidak') === 'ya',
        frekuensi: db.pengaturan.backup_jadwal_frekuensi || 'mingguan',
        hari: String(db.pengaturan.backup_jadwal_hari || 'MINGGU').toUpperCase(),
        jam: parseInt(db.pengaturan.backup_jadwal_jam || '2', 10)
      },
      mode_pemeliharaan: {
        aktif: String(db.pengaturan.mode_pemeliharaan || 'tidak') === 'ya',
        pesan: db.pengaturan.pesan_pemeliharaan || PENGATURAN_AWAL_DEMO.pesan_pemeliharaan
      },
      daftar_backup: daftarBackup
    };
  };

  if (aksi === 'ambilStatusBackupDanPemeliharaan') {
    if (!punyaAkses(['admin'])) return balasanError('AKSES_DITOLAK', 'Hanya Admin yang dapat mengelola backup dan pemeliharaan.');
    return balasanSukses(susunStatusBackupDemo());
  }

  if (aksi === 'buatBackupSekarang') {
    if (!punyaAkses(['admin'])) return balasanError('AKSES_DITOLAK', 'Hanya Admin yang dapat membuat cadangan.');
    const baru = buatBackupDemoInternal(sesi, 'manual', data.catatan || 'Cadangan manual oleh Admin');
    db.log.push({ waktu: baru.waktu, id_pengguna: sesi.id_pengguna, aksi: 'BACKUP_MANUAL', rincian: baru.nama_file });
    simpanDbDemo(db);
    return balasanSukses({ ...susunStatusBackupDemo(), backup_baru: baru });
  }

  if (aksi === 'simpanJadwalBackup') {
    if (!punyaAkses(['admin'])) return balasanError('AKSES_DITOLAK', 'Hanya Admin yang dapat mengatur jadwal backup.');
    const retensi = parseInt(data.retensi_jumlah !== undefined ? data.retensi_jumlah : '12', 10);
    const jam = parseInt(data.jam !== undefined ? data.jam : '2', 10);
    if (Number.isNaN(retensi) || retensi < 3 || retensi > 60) return balasanError('RETENSI_TIDAK_VALID', 'Retensi harus antara 3 sampai 60 cadangan.');
    if (Number.isNaN(jam) || jam < 0 || jam > 23) return balasanError('JAM_TIDAK_VALID', 'Jam harus antara 0 sampai 23.');
    db.pengaturan.backup_jadwal_aktif = data.aktif ? 'ya' : 'tidak';
    db.pengaturan.backup_jadwal_frekuensi = String(data.frekuensi || 'mingguan');
    db.pengaturan.backup_jadwal_hari = String(data.hari || 'MINGGU').toUpperCase();
    db.pengaturan.backup_jadwal_jam = String(jam);
    db.pengaturan.backup_retensi_jumlah = String(retensi);
    simpanDbDemo(db);
    return balasanSukses(susunStatusBackupDemo());
  }

  if (aksi === 'simpanModePemeliharaan') {
    if (!punyaAkses(['admin'])) return balasanError('AKSES_DITOLAK', 'Hanya Admin yang dapat mengatur Mode Pemeliharaan.');
    const aktif = Boolean(data.aktif);
    const pesan = String(data.pesan || PENGATURAN_AWAL_DEMO.pesan_pemeliharaan).trim() || PENGATURAN_AWAL_DEMO.pesan_pemeliharaan;
    db.pengaturan.mode_pemeliharaan = aktif ? 'ya' : 'tidak';
    db.pengaturan.pesan_pemeliharaan = pesan;
    db.log.push({ waktu: new Date().toISOString().replace('T', ' ').slice(0, 19), id_pengguna: sesi.id_pengguna, aksi: 'MODE_PEMELIHARAAN', rincian: `${aktif ? 'Aktif' : 'Nonaktif'}: ${pesan}` });
    simpanDbDemo(db);
    return balasanSukses({ aktif, pesan });
  }

  if (aksi === 'eksporDatabaseMentah') {
    if (!punyaAkses(['admin'])) return balasanError('AKSES_DITOLAK', 'Hanya Admin yang dapat mengekspor database mentah.');
    const sertakanKredensial = Boolean(data.sertakan_kredensial);
    const snap = ambilSnapshotSemuaTabDemo();
    const tabs = {};
    for (const namaTab of SKEMA_TAB_DEMO_ORDER) {
      const baris = snap[namaTab] || [];
      const kolom = baris.length > 0 ? Object.keys(baris[0]) : (namaTab === 'pengaturan' ? ['kunci', 'nilai'] : []);
      const barisBersih = baris.map((row) => {
        const salin = { ...row };
        if (!sertakanKredensial) {
          if (salin.password_hash) salin.password_hash = '[TERLINDUNGI]';
          if (salin.salt) salin.salt = '[TERLINDUNGI]';
          if (salin.pin_hash) salin.pin_hash = '[TERLINDUNGI]';
        }
        return salin;
      });
      tabs[namaTab] = { kolom, baris: barisBersih };
    }
    const stamp = new Date().toISOString().replace(/[-:T]/g, '').slice(0, 12);
    return balasanSukses({
      nama_file: `CADANGAN_DATABASE_ENILAI_${stamp}.xlsx`,
      waktu_ekspor: new Date().toISOString().replace('T', ' ').slice(0, 19),
      sertakan_kredensial: sertakanKredensial,
      tabs
    });
  }

  // --- RESTORE BERTAHAP PER TAB ---
  if (aksi === 'pratinjauRestoreBackup') {
    if (!punyaAkses(['admin'])) return balasanError('AKSES_DITOLAK', 'Hanya Admin yang dapat melakukan restore.');
    const target = (db.backup || []).find((b) => b.id_backup === String(data.id_backup || '').trim());
    if (!target) return balasanError('BACKUP_TIDAK_DITEMUKAN', 'Data cadangan tidak ditemukan.');
    const file = db._drive_files[target.id_file_drive];
    if (!file || !file.tabs) return balasanError('BACKUP_FILE_HILANG', 'Berkas cadangan tidak ditemukan.');
    const saatIni = ambilSnapshotSemuaTabDemo();
    const perbandingan_tab = SKEMA_TAB_DEMO_ORDER.filter((t) => t !== 'backup').map((namaTab) => {
      const barisCad = (file.tabs[namaTab] || []).length;
      const barisAkt = (saatIni[namaTab] || []).length;
      return {
        nama_tab: namaTab,
        ada_di_cadangan: Boolean(file.tabs[namaTab]),
        baris_cadangan: barisCad,
        baris_saat_ini: barisAkt,
        selisih: barisCad - barisAkt
      };
    });
    return balasanSukses({ backup: target, perbandingan_tab });
  }

  if (aksi === 'mulaiSesiRestore') {
    if (!punyaAkses(['admin'])) return balasanError('AKSES_DITOLAK', 'Hanya Admin yang dapat melakukan restore.');
    const idBackup = String(data.id_backup || '').trim();
    if (String(data.konfirmasi || '').trim().toUpperCase() !== 'PULIHKAN') {
      return balasanError('KONFIRMASI_TIDAK_COCOK', 'Ketik "PULIHKAN" untuk menyetujui pemulihan database.');
    }
    const target = (db.backup || []).find((b) => b.id_backup === idBackup);
    if (!target) return balasanError('BACKUP_TIDAK_DITEMUKAN', 'Data cadangan tidak ditemukan.');
    const file = db._drive_files[target.id_file_drive];
    if (!file || !file.tabs) return balasanError('BACKUP_FILE_HILANG', 'Berkas cadangan tidak ditemukan.');
    db.pengaturan.mode_pemeliharaan = 'ya';
    const pra = buatBackupDemoInternal(sesi, 'sebelum_operasi', `Otomatis sebelum restore dari "${target.nama_file}"`);
    const idSesiRestore = buatIdDemo('RST');
    db._sesi_restore = {
      id_sesi_restore: idSesiRestore,
      id_backup: target.id_backup,
      id_file_drive: target.id_file_drive,
      daftar_tab: SKEMA_TAB_DEMO_ORDER.filter((t) => t !== 'backup' && Array.isArray(file.tabs[t])),
      selesai_tab: []
    };
    simpanDbDemo(db);
    return balasanSukses({
      id_sesi_restore: idSesiRestore,
      id_backup_pra_operasi: pra.id_backup,
      daftar_tab: db._sesi_restore.daftar_tab
    });
  }

  if (aksi === 'prosesLangkahRestoreTab') {
    if (!punyaAkses(['admin'])) return balasanError('AKSES_DITOLAK', 'Akses ditolak.');
    const sr = db._sesi_restore;
    if (!sr || sr.id_sesi_restore !== String(data.id_sesi_restore || '').trim()) {
      return balasanError('SESI_RESTORE_TIDAK_ADA', 'Tidak ada sesi pemulihan aktif.');
    }
    const namaTab = String(data.nama_tab || '').trim();
    const file = db._drive_files[sr.id_file_drive];
    if (!file || !file.tabs || !Array.isArray(file.tabs[namaTab])) {
      return balasanError('TAB_SUMBER_HILANG', `Tab "${namaTab}" tidak ada di cadangan.`);
    }
    const barisSumber = JSON.parse(JSON.stringify(file.tabs[namaTab]));
    if (namaTab === 'pengaturan') {
      const petaBaru = {};
      for (const item of barisSumber) {
        if (item.kunci) petaBaru[item.kunci] = item.nilai;
      }
      db.pengaturan = { ...PENGATURAN_AWAL_DEMO, ...petaBaru, mode_pemeliharaan: 'ya' };
    } else if (namaTab !== 'backup') {
      db[namaTab] = barisSumber;
    }
    if (!sr.selesai_tab.includes(namaTab)) sr.selesai_tab.push(namaTab);
    simpanDbDemo(db);
    return balasanSukses({
      nama_tab: namaTab,
      jumlah_baris_dipulihkan: barisSumber.length,
      selesai_jumlah: sr.selesai_tab.length,
      total_tab: sr.daftar_tab.length
    });
  }

  if (aksi === 'selesaikanSesiRestore') {
    if (!punyaAkses(['admin'])) return balasanError('AKSES_DITOLAK', 'Akses ditolak.');
    const nonaktifkan = data.nonaktifkan_pemeliharaan !== undefined ? Boolean(data.nonaktifkan_pemeliharaan) : true;
    if (nonaktifkan) db.pengaturan.mode_pemeliharaan = 'tidak';
    db._sesi_restore = null;
    simpanDbDemo(db);
    return balasanSukses({ selesai: true, mode_pemeliharaan_aktif: !nonaktifkan });
  }

  // --- TUTUP TAHUN AJARAN ---
  if (aksi === 'pratinjauTutupTahunAjaran') {
    if (!punyaAkses(['admin'])) return balasanError('AKSES_DITOLAK', 'Hanya Admin yang dapat mengakses penutupan tahun ajaran.');
    const idTa = String(data.id_ta || '').trim();
    const daftarTa = [...(db.tahun_ajaran || [])].sort((a, b) => (a.aktif !== b.aktif ? (a.aktif ? -1 : 1) : b.nama.localeCompare(a.nama)));
    const taTarget = daftarTa.find((t) => (idTa ? t.id_ta === idTa : !t.aktif && t.status_tutup !== 'ditutup')) || daftarTa[0] || null;
    const arsipValid = new Set(
      (db.arsip || [])
        .filter((a) => a.jenis === 'snapshot_json' && a.status_arsip === 'aktif' && a.status_verifikasi === 'terverifikasi')
        .map((a) => a.id_kegiatan)
    );
    const kegTa = taTarget ? (db.kegiatan || []).map(normalisasiKegDemo).filter((k) => k.id_ta === taTarget.id_ta) : [];
    const setKeg = new Set(kegTa.map((k) => k.id_kegiatan));
    const rincian_kegiatan = kegTa.map((k) => {
      const punya = arsipValid.has(k.id_kegiatan);
      return { id_kegiatan: k.id_kegiatan, nama: k.nama, semester: k.semester, status: k.status, punya_arsip_terverifikasi: punya, siap: k.status === 'diarsipkan' && punya };
    });
    const belum_siap = rincian_kegiatan.filter((r) => !r.siap);
    const jumlah_baris_nilai_aktif = (db.nilai || []).filter((n) => setKeg.has(n.id_kegiatan)).length;
    return balasanSukses({
      daftar_tahun_ajaran: daftarTa,
      tahun_ajaran_target: taTarget,
      total_kegiatan: kegTa.length,
      rincian_kegiatan,
      belum_siap,
      semua_kegiatan_diarsipkan: taTarget ? belum_siap.length === 0 : false,
      jumlah_baris_nilai_aktif
    });
  }

  if (aksi === 'eksekusiTutupTahunAjaran') {
    if (!punyaAkses(['admin'])) return balasanError('AKSES_DITOLAK', 'Hanya Admin yang dapat menutup tahun ajaran.');
    const idTa = String(data.id_ta || '').trim();
    const pangkasNilai = Boolean(data.pangkas_nilai);
    const taTarget = (db.tahun_ajaran || []).find((t) => t.id_ta === idTa);
    if (!taTarget) return balasanError('TA_TIDAK_ADA', 'Tahun ajaran tidak ditemukan.');
    const harapan = `TUTUP ${taTarget.nama}`.toUpperCase();
    if (String(data.konfirmasi || '').trim().toUpperCase() !== harapan) {
      return balasanError('KONFIRMASI_TIDAK_COCOK', `Ketik tepat "${harapan}" untuk menutup tahun ajaran.`);
    }
    const arsipValid = new Set(
      (db.arsip || [])
        .filter((a) => a.jenis === 'snapshot_json' && a.status_arsip === 'aktif' && a.status_verifikasi === 'terverifikasi')
        .map((a) => a.id_kegiatan)
    );
    const kegTa = (db.kegiatan || []).map(normalisasiKegDemo).filter((k) => k.id_ta === idTa);
    const masalah = kegTa.filter((k) => k.status !== 'diarsipkan' || !arsipValid.has(k.id_kegiatan)).map((k) => k.nama);
    if (masalah.length > 0) {
      return balasanError('KEGIATAN_BELUM_DIARSIPKAN', `Masih ada kegiatan yang belum diarsipkan: ${masalah.join(', ')}`);
    }
    const pra = buatBackupDemoInternal(sesi, 'sebelum_operasi', `Otomatis sebelum tutup tahun ajaran ${taTarget.nama}`);
    const waktu = new Date().toISOString().replace('T', ' ').slice(0, 19);
    const setKeg = new Set(kegTa.map((k) => k.id_kegiatan));
    const jumlah_dipangkas = { nilai: 0, status_input: 0, status_siswa_kegiatan: 0, kktp_mapel: 0 };
    if (pangkasNilai && setKeg.size > 0) {
      for (const tab of ['nilai', 'status_input', 'status_siswa_kegiatan', 'kktp_mapel']) {
        const asal = db[tab] || [];
        const sisa = asal.filter((r) => !setKeg.has(r.id_kegiatan));
        jumlah_dipangkas[tab] = asal.length - sisa.length;
        db[tab] = sisa;
      }
    }
    taTarget.status_tutup = 'ditutup';
    taTarget.ditutup_pada = waktu;
    taTarget.ditutup_oleh = sesi.nama_lengkap;
    if (pangkasNilai) taTarget.dipangkas_pada = waktu;
    db.log.push({ waktu, id_pengguna: sesi.id_pengguna, aksi: 'TUTUP_TAHUN_AJARAN', rincian: `${taTarget.nama} (pangkas=${pangkasNilai})` });
    simpanDbDemo(db);
    return balasanSukses({
      id_ta: idTa,
      nama_ta: taTarget.nama,
      status_tutup: 'ditutup',
      id_backup_pra_operasi: pra.id_backup,
      pangkas_nilai: pangkasNilai,
      jumlah_dipangkas
    });
  }

  // --- KEPEMILIKAN & AKSES FOLDER DRIVE ---
  if (aksi === 'ambilInfoKepemilikanDanAkses') {
    if (!punyaAkses(['admin'])) return balasanError('AKSES_DITOLAK', 'Hanya Admin yang dapat melihat kepemilikan dan akses.');
    return balasanSukses(JSON.parse(JSON.stringify(db._akses_drive)));
  }

  if (aksi === 'kelolaAksesFolderBackupArsip') {
    if (!punyaAkses(['admin'])) return balasanError('AKSES_DITOLAK', 'Hanya Admin yang dapat mengelola akses folder Drive.');
    const email = String(data.email || '').trim().toLowerCase();
    const operasi = String(data.operasi || 'tambah').trim().toLowerCase();
    const peranDrive = String(data.peran_drive || 'editor').trim().toLowerCase();
    const targetFolder = String(data.target || 'keduanya').trim().toLowerCase();
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return balasanError('EMAIL_TIDAK_VALID', 'Masukkan alamat email Google / belajar.id yang valid.');
    if (!['tambah', 'hapus'].includes(operasi)) return balasanError('OPERASI_TIDAK_VALID', 'Operasi tidak valid.');
    if (!['editor', 'viewer'].includes(peranDrive)) return balasanError('PERAN_DRIVE_SALAH', 'Peran akses tidak valid.');

    const daftarTarget = [];
    if (targetFolder === 'arsip') daftarTarget.push(db._akses_drive.folder_arsip);
    else if (targetFolder === 'backup') daftarTarget.push(db._akses_drive.folder_backup);
    else daftarTarget.push(db._akses_drive.folder_arsip, db._akses_drive.folder_backup);

    for (const f of daftarTarget) {
      f.editors = (f.editors || []).filter((e) => e !== email);
      f.viewers = (f.viewers || []).filter((e) => e !== email);
      if (operasi === 'tambah') {
        if (peranDrive === 'editor') f.editors.push(email);
        else f.viewers.push(email);
      }
    }
    db.log.push({ waktu: new Date().toISOString().replace('T', ' ').slice(0, 19), id_pengguna: sesi.id_pengguna, aksi: 'KELOLA_AKSES_DRIVE', rincian: `${operasi} ${peranDrive} ${email}` });
    simpanDbDemo(db);
    return balasanSukses(JSON.parse(JSON.stringify(db._akses_drive)));
  }

  return balasanError('AKSI_TIDAK_DIKENAL', `Aksi "${aksi}" tidak dikenali.`);
}
