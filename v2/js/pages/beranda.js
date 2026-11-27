/**
 * Beranda dan shell. Menu data master digabung untuk standar_penilaian dan admin.
 */
import { profil, logout, punyaPeran } from '../auth.js';
import { ikon, gantiHalaman, toast, escape, keadaanKosong } from '../ui.js';
import { aturTema, aturGelap, statusTema } from '../tema.js';
import { menuju } from '../router.js';

const KARTU_PERAN = [
  { peran: ['guru','standar_penilaian','admin'], judul: 'Tugas Mengajar Saya', pesan: 'Daftar mapel dan kelas yang Anda ajar.', ikon: 'book', rute: '#/mengajar', tahap: 'Tahap 3' },
  { peran: ['guru','standar_penilaian','admin','kepsek'], judul: 'Kelas Perwalian', pesan: 'Rekap dan laporan kelas perwalian.', ikon: 'users', rute: '#/perwalian', tahap: 'Tahap 2' },
  { peran: ['standar_penilaian','admin'], judul: 'Panel Standar Penilaian', pesan: 'Kelola kegiatan penilaian dan pantau progres.', ikon: 'clipboard', rute: '#/panel-sp', tahap: 'Tahap 3' },
  { peran: ['admin'], judul: 'Administrasi', pesan: 'Dasbor, tahun ajaran, akun, kelas, mapel, penugasan, pengaturan.', ikon: 'settings', rute: '#/admin', tahap: 'Tahap 2A' },
  { peran: ['kepsek','standar_penilaian','admin'], judul: 'Pemantauan Kepala Sekolah', pesan: 'Ringkasan progres dan hasil asesmen.', ikon: 'chart', rute: '#/pemantauan', tahap: 'Tahap 4' }
];

const MENU_SIDEBAR = [
  { judul: 'Umum', peran: ['guru','standar_penilaian','admin','kepsek'], item: [
    { label: 'Beranda', rute: '#/', ikon: 'home' }
  ]},
  { judul: 'Data Master', peran: ['standar_penilaian','admin'], item: [
    { label: 'Dasbor Admin', rute: '#/admin', ikon: 'chart' },
    { label: 'Tahun Ajaran', rute: '#/admin/tahun-ajaran', ikon: 'clipboard' },
    { label: 'Pengguna & Guru', rute: '#/admin/pengguna', ikon: 'users' },
    { label: 'Kelas', rute: '#/admin/kelas', ikon: 'book' },
    { label: 'Mapel & Varian', rute: '#/admin/mapel', ikon: 'settings' },
    { label: 'Penugasan', rute: '#/admin/penugasan', ikon: 'shield' }
  ]},
  { judul: 'Pengajaran', peran: ['guru','standar_penilaian','admin'], item: [
    { label: 'Tugas Mengajar', rute: '#/mengajar', ikon: 'book' }
  ]},
  { judul: 'Standar Penilaian', peran: ['standar_penilaian','admin'], item: [
    { label: 'Kegiatan Penilaian', rute: '#/panel-sp', ikon: 'clipboard' }
  ]},
  { judul: 'Administrasi', peran: ['admin'], item: [
    { label: 'Pengaturan Sekolah', rute: '#/pengaturan', ikon: 'settings' }
  ]},
  { judul: 'Pemantauan', peran: ['kepsek','standar_penilaian','admin'], item: [
    { label: 'Ringkasan Sekolah', rute: '#/pemantauan', ikon: 'chart' }
  ]}
];

function labelPeran(daftar) {
  const peta = { admin: 'Administrator', standar_penilaian: 'Standar Penilaian', guru: 'Guru', kepsek: 'Kepala Sekolah' };
  return (daftar || []).map((r) => peta[r] || r).join(' • ');
}

export async function gambarShell(kontenHtml, opsi = {}) {
  const p = profil() || {};
  const info = (window.__enilai && window.__enilai.infoPublik) || {};
  const namaSekolah = info.nama_sekolah || 'E-Nilai';
  const logoSrc = info.logo_data_uri ? `<img src="${info.logo_data_uri}" alt="">` : ikon('shield', 22);

  const grupTampil = MENU_SIDEBAR.filter((g) => punyaPeran(...g.peran));
  let menuHtml = '';
  grupTampil.forEach((g) => {
    menuHtml += `<div class="nav-grup"><div class="nav-grup-judul">${escape(g.judul)}</div>`;
    g.item.forEach((it) => {
      const aktif = opsi.aktif === it.rute ? ' aria-current="page"' : '';
      menuHtml += `<a class="nav-item" href="${it.rute}"${aktif}>${ikon(it.ikon, 17)}<span>${escape(it.label)}</span></a>`;
    });
    menuHtml += `</div>`;
  });

  const tema = statusTema();
  const nilaiTerpilih = tema.gelap ? '__gelap__' : tema.tema;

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
          <button class="tombol tombol-halus tombol-buka-sidebar" id="tombol-buka" aria-label="Buka menu" type="button">${ikon('menu', 20)}</button>
          <div class="judul-hal">${escape(opsi.judul || 'Beranda')}</div>
          <div class="aksi">
            <div class="nama-pengguna">
              <span class="nama">${escape(p.nama || p.username || 'Pengguna')}</span>
              <span class="peran">${escape(labelPeran(p.peran))}</span>
            </div>
            <select id="pilihan-tema" class="pilihan-tema" aria-label="Pilih tema">
              <option value="light-blue">Light Blue</option>
              <option value="teal">Teal</option>
              <option value="indigo">Indigo</option>
              <option value="slate">Slate</option>
              <option value="__gelap__">Mode Gelap</option>
            </select>
            <button class="tombol tombol-halus" id="tombol-keluar" type="button" title="Keluar">${ikon('logout', 16)}</button>
          </div>
        </header>
        <main class="isi-utama">${kontenHtml}</main>
      </div>
    </div>
  `);

  const sel = document.getElementById('pilihan-tema');
  sel.value = nilaiTerpilih;
  sel.addEventListener('change', (e) => {
    const v = e.target.value;
    if (v === '__gelap__') {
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

  const sidebar = document.getElementById('sidebar');
  const tirai = document.getElementById('tirai');
  const buka = document.getElementById('tombol-buka');
  if (buka) buka.addEventListener('click', () => { sidebar.classList.add('terbuka'); tirai.classList.add('tampil'); });
  if (tirai) tirai.addEventListener('click', () => { sidebar.classList.remove('terbuka'); tirai.classList.remove('tampil'); });
}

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
      </a>`).join('');

  const konten = `
    <div class="kartu">
      <h2 style="margin:0 0 6px;font-size:1.1rem">Selamat datang, ${escape(p.nama || p.username)}.</h2>
      <p style="margin:0;color:var(--teks-2);font-size:.9rem">Pilih menu di samping atau kartu di bawah ini.</p>
    </div>
    <div class="beranda-grid">${kartu}</div>`;

  await gambarShell(konten, { judul: 'Beranda', aktif: '#/' });
}

export async function halamanBelumTersedia(judul, ruteAktif) {
  const konten = keadaanKosong(judul, 'Fitur ini akan tersedia pada tahap berikutnya.', 'info');
  await gambarShell(konten, { judul: judul, aktif: ruteAktif });
}
