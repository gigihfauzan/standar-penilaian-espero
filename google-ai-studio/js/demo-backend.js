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
      return JSON.parse(tersimpan);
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

  // Data awal master simulasi agar Tahap 2A langsung kaya contoh namun masih menyisakan tingkat 8 & 9 kosong
  const tahun_ajaran = [
    { id_ta: 'TA_2025_2026', nama: '2025/2026', aktif: false },
    { id_ta: 'TA_2026_2027', nama: '2026/2027', aktif: true }
  ];

  const kelas = [
    { id_kelas: 'KLS_26_7A', id_ta: 'TA_2026_2027', tingkat: '7', rombel: 'A', nama_kelas: '7A', id_wali: 'USR_DEMO_03' },
    { id_kelas: 'KLS_26_7B', id_ta: 'TA_2026_2027', tingkat: '7', rombel: 'B', nama_kelas: '7B', id_wali: '' },
    { id_kelas: 'KLS_26_7C', id_ta: 'TA_2026_2027', tingkat: '7', rombel: 'C', nama_kelas: '7C', id_wali: '' },
    { id_kelas: 'KLS_26_8A', id_ta: 'TA_2026_2027', tingkat: '8', rombel: 'A', nama_kelas: '8A', id_wali: '' },
    { id_kelas: 'KLS_26_9A', id_ta: 'TA_2026_2027', tingkat: '9', rombel: 'A', nama_kelas: '9A', id_wali: '' }
  ];

  // Isi contoh mapel pada TA 2025/2026 (tingkat 7 & 8) untuk uji "Salin dari tahun ajaran sebelumnya"
  // dan sebagian slot di TA 2026/2027 tingkat 7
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

  // Tingkat 7 di TA 2026/2027 diberi 3 mapel awal agar ada contoh penugasan & kekurangan penugasan
  const contohAwal26 = [CONTOH_11_SLOT_DEMO[2], CONTOH_11_SLOT_DEMO[3], CONTOH_11_SLOT_DEMO[9]];
  contohAwal26.forEach((c, idx) => {
    const idSlot = `SLT_26_7_${c.kode}`;
    mapel_slot.push({
      id_slot: idSlot,
      id_ta: 'TA_2026_2027',
      tingkat: '7',
      kode: c.kode,
      nama: c.nama,
      singkatan: c.singkatan,
      urutan: idx + 1,
      aktif: true
    });
    c.varian.forEach((v, vIdx) => {
      mapel_varian.push({
        id_varian: `VAR_26_7_${c.kode}_${vIdx}`,
        id_slot: idSlot,
        nama: v.nama,
        singkatan: v.singkatan
      });
    });
  });

  const penugasan = [
    { id_penugasan: 'TUG_DEMO_1', id_ta: 'TA_2026_2027', id_pengguna: 'USR_DEMO_03', id_varian: 'VAR_26_7_IND_0', id_kelas: 'KLS_26_7A' },
    { id_penugasan: 'TUG_DEMO_2', id_ta: 'TA_2026_2027', id_pengguna: 'USR_DEMO_03', id_varian: 'VAR_26_7_IND_0', id_kelas: 'KLS_26_7B' }
  ];

  const db = {
    pengaturan: { ...PENGATURAN_AWAL_DEMO },
    pengguna,
    tahun_ajaran,
    kelas,
    mapel_slot,
    mapel_varian,
    penugasan,
    sesi: {},
    gagal_login: {},
    log: []
  };
  localStorage.setItem(KUNCI_DB_DEMO, JSON.stringify(db));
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

  return balasanError('AKSI_TIDAK_DIKENAL', `Aksi "${aksi}" tidak dikenali.`);
}
