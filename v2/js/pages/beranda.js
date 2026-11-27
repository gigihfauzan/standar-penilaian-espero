/**
 * Beranda. Menggambar kerangka (sidebar, bilah atas) lalu kartu-kartu
 * sesuai peran gabungan pengguna. Menu per peran digabung tanpa
 * perlu berganti akun.
 */
import { profil, logout, punyaPeran } from '../auth.js';
import { ikon, gantiHalaman, toast, escape, keadaanKosong } from '../ui.js';
import { aturTema, aturGelap, statusTema } from '../tema.js';
import { menuju } from '../router.js';

/**
 * Daftar kartu peran. Setiap kartu hanya digambar bila pengguna punya perannya.
 * Kunci `rute` menentukan tujuan klik; kunci `tahap` menentukan label.
 */
const KARTU_PERAN = [
  {
    peran: ['guru', 'standar_penilaian', 'admin'],
    judul: 'Tugas Mengajar Saya',
    pesan: 'Daftar mapel dan kelas yang Anda ajar, serta status pengisian nilai.',
    ikon: 'book',
    rute: '#/mengajar',
    tahap: 'Tahap 3'
  },
  {
    peran: ['guru', 'standar_penilaian', 'admin', 'kepsek'],
    judul: 'Kelas Perwalian',
    pesan: 'Rekap dan laporan kelas yang Anda wali.',
    ikon: 'users',
    rute: '#/perwalian',
    tahap: 'Tahap 2'
  },
  {
    peran: ['standar_penilaian', 'admin'],
    judul: 'Panel Standar Penilaian',
    pesan: 'Kelola kegiatan penilaian, pantau progres, dan kunci nilai.',
    ikon: 'clipboard',
    rute: '#/panel-sp',
    tahap: 'Tahap 3'
  },
  {
    peran: ['admin'],
    judul: 'Administrasi',
    pesan: 'Pengaturan sekolah, akun, siswa, kelas, dan backup.',
    ikon: 'settings',
    rute: '#/pengaturan',
    tahap: 'Tahap 1'
  },
  {
    peran: ['kepsek', 'standar_penilaian', 'admin'],
    judul: 'Pemantauan Kepala Sekolah',
    pesan: 'Ringkasan progres dan hasil asesmen seluruh sekolah.',
    ikon: 'chart',
    rute: '#/pemantauan',
    tahap: 'Tahap 4'
  }
];

/** Menu sidebar. Dikelompokkan per peran dan digabung. */
const MENU_SIDEBAR = [
  {
    judul: 'Umum',
    peran: ['guru', 'standar_penilaian', 'admin', 'kepsek'],
    item: [
      { label: 'Beranda', rute: '#/', ikon: 'home' }
    ]
  },
  {
    judul: 'Pengajaran',
    peran: ['guru', 'standar_penilaian', 'admin'],
    item: [
      { label: 'Tugas Mengajar', rute: '#/mengajar', ikon: 'book' }
    ]
  },
  {
    judul: 'Standar Penilaian',
    peran: ['standar_penilaian', 'admin'],
    item: [
      { label: 'Kegiatan Penilaian', rute: '#/panel-sp', ikon: 'clipboard' }
    ]
  },
  {
    judul: 'Administrasi',
    peran: ['admin'],
    item: [
      { label: 'Pengaturan Sekolah', rute: '#/pengaturan', ikon: 'settings' }
    ]
  },
  {
    judul: 'Pemantauan',
    peran: ['kepsek', 'standar_penilaian', 'admin'],
    item: [
      { label: 'Ringkasan Sekolah', rute: '#/pemantauan', ikon: 'chart' }
    ]
  }
];

/** Memformat peran untuk tampilan ringkas. */
function labelPeran(daftar) {
  const peta = {
    admin: 'Administrator',
    standar_penilaian: 'Standar Penilaian',
    guru: 'Guru',
    kepsek: 'Kepala Sekolah'
  };
  return (daftar || []).map((r) => peta[r] || r).join(' • ');
}

/** Membangun HTML sidebar + bilah atas + konten. */
async function gambarShell(kontenHtml, opsi) {
  const p = profil() || {};
  const namaSekolah = (window.__enilai && window.__enilai.infoPublik && window.__enilai.infoPublik.nama_sekolah) || 'E-Nilai';
  const logoSrc = (window.__enilai && window.__enilai.infoPublik && window.__enilai.infoPublik.logo_data_uri)
    ? `<img src="${window.__enilai.infoPublik.logo_data_uri}" alt="">`
    : ikon('shield', 22);

  const tema = statusTema();
  const pilihanTema =
    `<select id="pilihan-tema" class="pilihan-tema" aria-label="Pilih tema">
       <option value="light-blue">Light Blue</option>
       <option value="teal">Teal</option>
       <option value="indigo">Indigo</option>
       <option value="slate">Slate</option>
       <option value="__gelap__">Mode Gelap</option>
     </select>`;
  const nilaiTerpilih = tema.gelap ? '__gelap__' : tema.tema;

  // Gabungkan menu dari semua peran pengguna (tanpa duplikasi).
  const grupTampil = MENU_SIDEBAR.filter((g) => punyaPeran(...g.peran));
  let menuHtml = '';
  grupTampil.forEach((grup) => {
    menuHtml += `<div class="nav-grup"><div class="nav-grup-judul">${escape(grup.judul)}</div>`;
    grup.item.forEach((it) => {
      const aktif = (opsi && opsi.aktif) === it.rute ? ' aria-current="page"' : '';
      menuHtml += `<a class="nav-item" href="${it.rute}"${aktif}>${ikon(it.ikon, 17)}<span>${escape(it.label)}</span></a>`;
    });
    menuHtml += `</div>`;
  });

  gantiHalaman(`
    <div class="shell">
      <aside class="sidebar" id="sidebar" aria-label="Navigasi utama">
        <div class="sidebar-kop">
          <div class="sidebar-logo">${logoSrc}</div>
          <div>
            <div class="sidebar-nama">${escape(namaSekolah)}</div>
            <div class="sidebar-sub">E-Nilai</div>
          </div>
        </div>
        <nav>${menuHtml}</nav>
      </aside>
      <div class="tirai" id="tirai"></div>

      <div>
        <header class="bilah-atas">
          <button class="tombol tombol-halus tombol-buka-sidebar" id="tombol-buka" aria-label="Buka menu" type="button">
            ${ikon('menu', 20)}
          </button>
          <div class="judul-hal">${escape(opsi && opsi.judul ? opsi.judul : 'Beranda')}</div>
          <div class="aksi">
            <div class="nama-pengguna">
              <span class="nama">${escape(p.nama || p.username || 'Pengguna')}</span>
              <span class="peran">${escape(labelPeran(p.peran))}</span>
            </div>
            <select id="pilihan-tema" class="pilihan-tema" aria-label="Pilih tema"></select>
            <button class="tombol tombol-halus" id="tombol-keluar" type="button" title="Keluar">
              ${ikon('logout', 16)}
            </button>
          </div>
        </header>
        <main class="isi-utama">
          ${kontenHtml}
        </main>
      </div>
    </div>
  `);

  // Isi ulang opsi select setelah render untuk mempertahankan atribut HTML asli.
  const sel = document.getElementById('pilihan-tema');
  sel.value = nilaiTerpilih;

  sel.addEventListener('change', (e) => {
    const v = e.target.value;
    if (v === '__gelap__') {
      // Toggle gelap terang; kembalikan nilai select ke tema yang berlaku.
      aturGelap(!statusTema().gelap);
      sel.value = statusTema().gelap ? '__gelap__' : statusTema().tema;
    } else {
      aturGelap(false);
      aturTema(v);
      sel.value = v;
    }
  });

  document.getElementById('tombol-keluar').addEventListener('click', async () => {
    await logout();
    window.__enilai.setLogin(false);
    window.__enilai.setWajibGanti(false);
    toast('Anda telah keluar.', 'info');
    menuju('#/login');
  });

  // Sidebar drawer untuk layar kecil.
  const sidebar = document.getElementById('sidebar');
  const tirai = document.getElementById('tirai');
  const buka = document.getElementById('tombol-buka');
  if (buka) buka.addEventListener('click', () => {
    sidebar.classList.add('terbuka');
    tirai.classList.add('tampil');
  });
  if (tirai) tirai.addEventListener('click', () => {
    sidebar.classList.remove('terbuka');
    tirai.classList.remove('tampil');
  });
}

/** Render beranda utama. */
export async function render() {
  const p = profil();
  if (!p) return menuju('#/login');

  const kartu = KARTU_PERAN
    .filter((k) => punyaPeran(...k.peran))
    .map((k) => `
      <a class="kartu-beranda" href="${k.rute}" style="text-decoration:none;color:inherit">
        <span class="lencana-tahap">${escape(k.tahap)}</span>
        <div class="ikon-beranda">${ikon(k.ikon, 20)}</div>
        <h3>${escape(k.judul)}</h3>
        <p>${escape(k.pesan)}</p>
      </a>
    `).join('');

  const konten = `
    <div class="kartu">
      <h2 style="margin:0 0 6px;font-size:1.1rem">Selamat datang, ${escape(p.nama || p.username)}.</h2>
      <p style="margin:0;color:var(--teks-2);font-size:.9rem">
        Ini adalah kerangka fondasi E-Nilai. Fitur bertahap akan muncul di menu sesuai peran Anda.
      </p>
    </div>
    <div class="beranda-grid">${kartu}</div>
  `;

  await gambarShell(konten, { judul: 'Beranda', aktif: '#/' });
}

/** Dipakai halaman lain yang belum tersedia (Tahap 2 dst). */
export async function halamanBelumTersedia(judul, ruteAktif) {
  const konten = keadaanKosong(
    judul,
    'Fitur ini akan tersedia pada tahap berikutnya. Fondasi aplikasi sudah siap.',
    'info'
  );
  await gambarShell(konten, { judul: judul, aktif: ruteAktif });
}
