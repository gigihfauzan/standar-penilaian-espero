/**
 * js/demo-backend.js
 * Simulator backend lokal yang aktif otomatis HANYA ketika WEB_APP_URL pada config.js kosong.
 * Mencerminkan kontrak API, kebijakan keamanan, hierarki peran, dan penyimpanan pengaturan
 * Google Apps Script agar antarmuka dapat diuji langsung di pratinjau lokal.
 */

const KUNCI_DB_DEMO = 'enilai_demo_db_v1';

const PERAN_VALID_DEMO = ['admin', 'standar_penilaian', 'guru', 'kepsek'];
const HIERARKI_DEMO = {
  admin: ['admin', 'standar_penilaian', 'guru', 'kepsek'],
  standar_penilaian: ['standar_penilaian', 'guru', 'kepsek'],
  guru: ['guru'],
  kepsek: ['kepsek']
};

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

/**
 * Daftar akun simulasi untuk menguji setiap kombinasi peran dan wajib ganti password.
 * Kata sandi di-hash saat inisialisasi pertama memakai Web Crypto API (tidak disimpan polos di DB).
 */
const AKUN_AWAL_DEMO = [
  {
    id_pengguna: 'USR_DEMO_01',
    username: 'admin',
    nama_lengkap: 'Rina Kusuma, S.Kom.',
    nip: '19850412 201001 2 015',
    peran: 'admin',
    password_awal: 'Admin1234',
    wajib_ganti_password: false,
    status: 'aktif'
  },
  {
    id_pengguna: 'USR_DEMO_02',
    username: 'standar',
    nama_lengkap: 'Ahmad Fauzan, M.Pd.',
    nip: '19820919 200801 1 011',
    peran: 'standar_penilaian',
    password_awal: 'Standar123',
    wajib_ganti_password: false,
    status: 'aktif'
  },
  {
    id_pengguna: 'USR_DEMO_03',
    username: 'guru',
    nama_lengkap: 'Siti Aminah, S.Pd.',
    nip: '19900210 201502 2 003',
    peran: 'guru',
    password_awal: 'Guru12345',
    wajib_ganti_password: false,
    status: 'aktif'
  },
  {
    id_pengguna: 'USR_DEMO_04',
    username: 'kepsek',
    nama_lengkap: 'Drs. Budi Santoso, M.Pd.',
    nip: '19680514 199403 1 007',
    peran: 'kepsek',
    password_awal: 'Kepsek123',
    wajib_ganti_password: false,
    status: 'aktif'
  },
  {
    id_pengguna: 'USR_DEMO_05',
    username: 'guru_baru',
    nama_lengkap: 'Dimas Pratama, S.Pd.',
    nip: '19950708 202203 1 006',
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

async function hashSha256Demo(password, salt) {
  const enc = new TextEncoder();
  let data = enc.encode(`${salt}:${password}`);
  let digest = await crypto.subtle.digest('SHA-256', data);
  // 250 putaran di browser cukup ringan untuk simulasi sekaligus konsisten dengan format server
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
      // Lanjut buat ulang jika corrupt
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

  const db = {
    pengaturan: { ...PENGATURAN_AWAL_DEMO },
    pengguna,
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

function perluasPeranDemo(peranString) {
  const asli = String(peranString || '')
    .split(',')
    .map((p) => p.trim().toLowerCase())
    .filter((p) => PERAN_VALID_DEMO.includes(p));

  const efektif = [];
  for (const p of asli) {
    for (const turunan of HIERARKI_DEMO[p] || [p]) {
      if (!efektif.includes(turunan)) efektif.push(turunan);
    }
  }
  return { asli, efektif };
}

function profilPenggunaDemo(sesi) {
  return {
    id_pengguna: sesi.id_pengguna,
    username: sesi.username,
    nama_lengkap: sesi.nama_lengkap,
    nip: sesi.nip,
    peran_asli: sesi.peran_asli,
    peran_efektif: sesi.peran_efektif,
    wajib_ganti_password: sesi.wajib_ganti_password,
    kelas_perwalian: []
  };
}

/**
 * Mengembalikan daftar ringkas akun demo (tanpa password) untuk ditampilkan di panel bantuan login.
 */
export function daftarAkunDemoUntukBantuan() {
  return AKUN_AWAL_DEMO.map((a) => ({
    username: a.username,
    password: a.password_awal,
    nama_lengkap: a.nama_lengkap,
    peran: a.peran,
    wajib_ganti: a.wajib_ganti_password
  }));
}

/**
 * Memproses permintaan API pada Mode Simulasi Lokal.
 */
export async function prosesDemoBackend(aksi, token, data = {}) {
  // Simulasikan latensi jaringan singkat agar perilaku loading UI terlihat nyata
  await new Promise((r) => setTimeout(r, 180));

  const db = await muatAtauInisialisasiDbDemo();

  const ambilSesi = () => {
    if (!token || !db.sesi[token]) return null;
    const s = db.sesi[token];
    if (s.kedaluwarsa_pada < Date.now()) {
      delete db.sesi[token];
      simpanDbDemo(db);
      return null;
    }
    s.kedaluwarsa_pada = Date.now() + 21600 * 1000;
    simpanDbDemo(db);
    return s;
  };

  const balasanError = (kode, pesan) => ({
    ok: false,
    data: null,
    error: { kode, pesan }
  });

  const balasanSukses = (hasil) => ({
    ok: true,
    data: hasil,
    error: null
  });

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
      const hashUji = await hashSha256Demo(password, pengguna.salt);
      cocok = hashUji === pengguna.password_hash;
    }

    if (!pengguna || !cocok) {
      const jumlah = ((catatanGagal && catatanGagal.jumlah) || 0) + 1;
      const blokir_sampai = jumlah >= 5 ? Date.now() + 300 * 1000 : 0;
      db.gagal_login[username] = { jumlah, blokir_sampai };
      db.log.push({ waktu: new Date().toISOString(), id_pengguna: pengguna ? pengguna.id_pengguna : '-', aksi: 'LOGIN_GAGAL', rincian: username });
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
    db.log.push({ waktu: new Date().toISOString(), id_pengguna: pengguna.id_pengguna, aksi: 'LOGIN_BERHASIL', rincian: asli.join(', ') });
    simpanDbDemo(db);

    return balasanSukses({
      token: tokenBaru,
      masa_berlaku_detik: 21600,
      pengguna: profilPenggunaDemo(sesiBaru)
    });
  }

  // Semua aksi di bawah memerlukan sesi valid
  const sesi = ambilSesi();
  if (!sesi) {
    return balasanError('SESI_TIDAK_VALID', 'Sesi Anda telah berakhir atau tidak valid. Silakan masuk kembali.');
  }

  if (aksi === 'cekSesi') {
    return balasanSukses({
      pengguna: profilPenggunaDemo(sesi),
      masa_berlaku_detik: 21600
    });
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
    if (!lama || !baru || !konfirmasi) {
      return balasanError('INPUT_TIDAK_LENGKAP', 'Semua kolom kata sandi wajib diisi.');
    }
    if (baru.length < 8) {
      return balasanError('PASSWORD_TERLALU_PENDEK', 'Kata sandi baru minimal 8 karakter.');
    }
    if (baru !== konfirmasi) {
      return balasanError('KONFIRMASI_TIDAK_COCOK', 'Konfirmasi kata sandi baru tidak cocok.');
    }
    if (baru === lama) {
      return balasanError('PASSWORD_SAMA', 'Kata sandi baru harus berbeda dari kata sandi saat ini.');
    }

    const pengguna = db.pengguna.find((u) => u.id_pengguna === sesi.id_pengguna);
    if (!pengguna) return balasanError('PENGGUNA_TIDAK_DITEMUKAN', 'Data akun tidak ditemukan.');

    const hashLama = await hashSha256Demo(lama, pengguna.salt);
    if (hashLama !== pengguna.password_hash) {
      return balasanError('PASSWORD_LAMA_SALAH', 'Kata sandi saat ini tidak sesuai.');
    }

    const saltBaru = buatSaltAcak();
    pengguna.salt = saltBaru;
    pengguna.password_hash = await hashSha256Demo(baru, saltBaru);
    pengguna.wajib_ganti_password = false;
    sesi.wajib_ganti_password = false;
    simpanDbDemo(db);

    return balasanSukses({
      pengguna: profilPenggunaDemo(sesi),
      pesan: 'Kata sandi berhasil diperbarui.'
    });
  }

  if (sesi.wajib_ganti_password) {
    return balasanError('WAJIB_GANTI_PASSWORD', 'Anda harus mengganti kata sandi awal sebelum mengakses fitur lain.');
  }

  if (aksi === 'ambilPengaturan') {
    return balasanSukses({ ...db.pengaturan });
  }

  if (aksi === 'simpanPengaturan') {
    if (!sesi.peran_efektif.includes('admin')) {
      return balasanError('AKSES_DITOLAK', 'Anda tidak memiliki hak akses untuk melakukan tindakan ini.');
    }
    const kktp = Number(data.kktp_sekolah_default);
    if (!String(data.nama_aplikasi || '').trim() || !String(data.nama_sekolah || '').trim()) {
      return balasanError('VALIDASI_GAGAL', 'Nama aplikasi dan nama sekolah wajib diisi.');
    }
    if (isNaN(kktp) || Math.round(kktp) !== kktp || kktp < 0 || kktp > 100) {
      return balasanError('VALIDASI_GAGAL', 'KKTP sekolah bawaan harus bilangan bulat 0–100.');
    }
    if (data.logo_data_uri && String(data.logo_data_uri).length > 45000) {
      return balasanError('LOGO_TERLALU_BESAR', 'Ukuran logo melebihi batas 45.000 karakter.');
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

  return balasanError('AKSI_TIDAK_DIKENAL', `Aksi "${aksi}" tidak dikenali.`);
}
