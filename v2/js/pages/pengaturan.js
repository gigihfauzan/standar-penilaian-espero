/**
 * Halaman Pengaturan Sekolah (admin).
 * Mengambil pengaturan dari server, mengedit, dan menyimpan.
 * Logo dikecilkan di browser sebelum diunggah sebagai data URI.
 */
import { panggil } from '../api.js';
import { profil, punyaPeran } from '../auth.js';
import { ikon, gantiHalaman, toast, escape, keadaanKosong } from '../ui.js';
import { halamanBelumTersedia } from './beranda.js';

const BATAS_LEBAR_LOGO = 240;
const BATAS_LOGO_KARAKTER = 50000;

/** Render halaman pengaturan. */
export async function render() {
  if (!punyaPeran('admin')) {
    gantiHalaman(`<div class="isi-utama" style="max-width:560px;margin:40px auto">${keadaanKosong('Akses ditolak', 'Halaman ini hanya untuk administrator.', 'lock')}</div>`);
    return;
  }

  // Tampilkan kerangka dulu, isi setelah data dimuat.
  await halamanBelumTersedia('Pengaturan Sekolah', '#/pengaturan');
  await muatDanGambar();
}

let pengaturanSaatIni = null;

async function muatDanGambar() {
  try {
    const data = await panggil('ambilPengaturan', {});
    pengaturanSaatIni = data.pengaturan || {};
  } catch (e) {
    toast(e.message || 'Gagal memuat pengaturan.', 'gagal');
    return;
  }

  const p = pengaturanSaatIni;

  gantiHalaman(`
    <div class="shell">
      ${sidebarAdmin()}
      <div class="tirai" id="tirai"></div>
      <div>
        <header class="bilah-atas">
          <button class="tombol tombol-halus tombol-buka-sidebar" id="tombol-buka" aria-label="Buka menu" type="button">
            ${ikon('menu', 20)}
          </button>
          <div class="judul-hal">Pengaturan Sekolah</div>
          <div class="aksi">
            <div class="nama-pengguna">
              <span class="nama">${escape((profil() || {}).nama || '')}</span>
              <span class="peran">Administrator</span>
            </div>
            <button class="tombol tombol-halus" id="tombol-keluar" type="button" title="Keluar">${ikon('logout', 16)}</button>
          </div>
        </header>
        <main class="isi-utama">

          <div class="kartu">
            <h2 style="margin:0 0 14px;font-size:1.05rem">Pratinjau Kop Sekolah</h2>
            <div class="pratinjau-kop">
              <div class="kop-garis">
                <div class="kop-logo" id="kop-logo">
                  ${p.logo_data_uri ? `<img src="${p.logo_data_uri}" alt="Logo">` : ''}
                </div>
                <div class="kop-teks">
                  <p>${escape(p.nama_dinas || 'Dinas Pendidikan')}</p>
                  <h3>${escape(p.nama_sekolah || 'Nama Sekolah')}</h3>
                  <p>${escape(p.alamat_sekolah || '')}</p>
                  <p>${escape(p.kontak_sekolah || '')}</p>
                </div>
                <div></div>
              </div>
              <div class="garis-ganda"></div>
            </div>
          </div>

          <form id="form-pengaturan" novalidate>
            <div class="kartu">
              <h2 style="margin:0 0 14px;font-size:1.05rem">Identitas Sekolah</h2>

              <div class="bidang">
                <label for="nama_sekolah">Nama sekolah</label>
                <input type="text" id="nama_sekolah" value="${escape(p.nama_sekolah || '')}" required>
              </div>
              <div class="bidang">
                <label for="nama_dinas">Nama dinas atau yayasan (baris atas kop)</label>
                <input type="text" id="nama_dinas" value="${escape(p.nama_dinas || '')}">
              </div>
              <div class="bidang">
                <label for="alamat_sekolah">Alamat</label>
                <textarea id="alamat_sekolah">${escape(p.alamat_sekolah || '')}</textarea>
              </div>
              <div class="bidang">
                <label for="kontak_sekolah">Kontak (telepon, email)</label>
                <input type="text" id="kontak_sekolah" value="${escape(p.kontak_sekolah || '')}">
              </div>
              <div class="bidang">
                <label for="logo_file">Logo sekolah (PNG atau JPEG)</label>
                <input type="file" id="logo_file" accept="image/png,image/jpeg">
                <p class="petunjuk">Gambar akan diperkecil otomatis. Maksimal 240 piksel dan 50.000 karakter.</p>
                <button type="button" class="tombol tombol-halus" id="tombol-hapus-logo" style="margin-top:6px">
                  Hapus logo
                </button>
              </div>
            </div>

            <div class="kartu">
              <h2 style="margin:0 0 14px;font-size:1.05rem">Pejabat Penanda Tangan</h2>

              <div class="bidang">
                <label for="kepsek_nama">Nama kepala sekolah</label>
                <input type="text" id="kepsek_nama" value="${escape(p.kepsek_nama || '')}">
              </div>
              <div class="bidang">
                <label for="kepsek_nip">NIP kepala sekolah</label>
                <input type="text" id="kepsek_nip" value="${escape(p.kepsek_nip || '')}">
              </div>
              <div class="bidang">
                <label for="ttd_tempat">Tempat penandatanganan</label>
                <input type="text" id="ttd_tempat" value="${escape(p.ttd_tempat || '')}" placeholder="Contoh: Jakarta">
              </div>
            </div>

            <div class="kartu">
              <h2 style="margin:0 0 14px;font-size:1.05rem">Nilai dan Tema</h2>

              <div class="bidang">
                <label for="format_tanggal_dokumen">Format tanggal dokumen default</label>
                <select id="format_tanggal_dokumen">
                  <option value="dd MMMM yyyy">17 Agustus 2026 (dd MMMM yyyy)</option>
                  <option value="d MMMM yyyy">7 Agustus 2026 (d MMMM yyyy)</option>
                  <option value="dd-MM-yyyy">17-08-2026 (dd-MM-yyyy)</option>
                  <option value="dd/MM/yyyy">17/08/2026 (dd/MM/yyyy)</option>
                </select>
              </div>

              <div class="bidang">
                <label for="kktp_sekolah_bawaan">KKTP sekolah bawaan</label>
                <input type="number" id="kktp_sekolah_bawaan" min="0" max="100" value="${escape(p.kktp_sekolah_bawaan || '70')}">
              </div>

              <div class="bidang">
                <label for="tema_bawaan">Tema bawaan sekolah</label>
                <select id="tema_bawaan">
                  <option value="light-blue">Light Blue</option>
                  <option value="teal">Teal</option>
                  <option value="indigo">Indigo</option>
                  <option value="slate">Slate</option>
                </select>
                <p class="petunjuk">Pengguna tetap dapat memilih tema pribadi di bilah atas.</p>
              </div>
            </div>

            <div class="kartu">
              <div class="baris" style="display:flex;gap:10px;flex-wrap:wrap">
                <button type="submit" class="tombol tombol-utama" id="tombol-simpan">
                  ${ikon('check', 16)} Simpan Pengaturan
                </button>
                <button type="button" class="tombol" id="tombol-batal">Batalkan Perubahan</button>
              </div>
            </div>
          </form>

        </main>
      </div>
    </div>
  `);

  // Isi select berkondisi setelah HTML dipasang.
  document.getElementById('format_tanggal_dokumen').value = p.format_tanggal_dokumen || 'dd MMMM yyyy';
  document.getElementById('tema_bawaan').value = p.tema_bawaan || 'light-blue';

  // Unggah logo: perbesar/kompres di browser.
  document.getElementById('logo_file').addEventListener('change', async (e) => {
    const file = e.target.files && e.target.files[0];
    if (!file) return;
    if (!/^image\/(png|jpeg)$/.test(file.type)) {
      toast('Hanya PNG atau JPEG.', 'gagal');
      return;
    }
    try {
      const dataUri = await kecilkanGambar(file, BATAS_LEBAR_LOGO);
      if (dataUri.length > BATAS_LOGO_KARAKTER) {
        toast('Logo terlalu besar setelah dikompres. Coba gambar yang lebih sederhana.', 'gagal');
        return;
      }
      pengaturanSaatIni.logo_data_uri = dataUri;
      document.getElementById('kop-logo').innerHTML = `<img src="${dataUri}" alt="Logo">`;
      toast('Logo diperbarui. Tekan Simpan untuk menerapkan.', 'info');
    } catch (err) {
      toast('Gagal memproses gambar: ' + err.message, 'gagal');
    }
  });

  document.getElementById('tombol-hapus-logo').addEventListener('click', () => {
    pengaturanSaatIni.logo_data_uri = '';
    document.getElementById('kop-logo').innerHTML = '';
    document.getElementById('logo_file').value = '';
    toast('Logo dihapus dari pratinjau. Tekan Simpan untuk menerapkan.', 'info');
  });

  // Simpan.
  document.getElementById('form-pengaturan').addEventListener('submit', async (e) => {
    e.preventDefault();
    const tombol = document.getElementById('tombol-simpan');
    tombol.disabled = true;
    tombol.textContent = 'Menyimpan...';

    const data = {
      pengaturan: {
        nama_sekolah: document.getElementById('nama_sekolah').value.trim(),
        nama_dinas: document.getElementById('nama_dinas').value.trim(),
        alamat_sekolah: document.getElementById('alamat_sekolah').value.trim(),
        kontak_sekolah: document.getElementById('kontak_sekolah').value.trim(),
        kepsek_nama: document.getElementById('kepsek_nama').value.trim(),
        kepsek_nip: document.getElementById('kepsek_nip').value.trim(),
        ttd_tempat: document.getElementById('ttd_tempat').value.trim(),
        format_tanggal_dokumen: document.getElementById('format_tanggal_dokumen').value,
        kktp_sekolah_bawaan: document.getElementById('kktp_sekolah_bawaan').value,
        tema_bawaan: document.getElementById('tema_bawaan').value,
        logo_data_uri: pengaturanSaatIni.logo_data_uri || ''
      }
    };

    try {
      await panggil('simpanPengaturan', data);
      pengaturanSaatIni = Object.assign({}, pengaturanSaatIni, data.pengaturan);
      toast('Pengaturan tersimpan.', 'sukses');
    } catch (err) {
      toast(err.message || 'Gagal menyimpan.', 'gagal');
    } finally {
      tombol.disabled = false;
      tombol.innerHTML = ikon('check', 16) + ' Simpan Pengaturan';
    }
  });

  // Batal.
  document.getElementById('tombol-batal').addEventListener('click', () => muatDanGambar());

  // Tombol keluar dan drawer.
  document.getElementById('tombol-keluar').addEventListener('click', async () => {
    const { logout } = await import('../auth.js');
    const { menuju } = await import('../router.js');
    await logout();
    window.__enilai.setLogin(false);
    window.__enilai.setWajibGanti(false);
    menuju('#/login');
  });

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

/** Sidebar minimal untuk halaman pengaturan. */
function sidebarAdmin() {
  const namaSekolah = (window.__enilai && window.__enilai.infoPublik && window.__enilai.infoPublik.nama_sekolah) || 'E-Nilai';
  const logo = (window.__enilai && window.__enilai.infoPublik && window.__enilai.infoPublik.logo_data_uri)
    ? `<img src="${window.__enilai.infoPublik.logo_data_uri}" alt="">`
    : ikon('shield', 22);
  return `
    <aside class="sidebar" id="sidebar" aria-label="Navigasi utama">
      <div class="sidebar-kop">
        <div class="sidebar-logo">${logo}</div>
        <div>
          <div class="sidebar-nama">${escape(namaSekolah)}</div>
          <div class="sidebar-sub">E-Nilai</div>
        </div>
      </div>
      <nav>
        <div class="nav-grup">
          <div class="nav-grup-judul">Umum</div>
          <a class="nav-item" href="#/">${ikon('home', 17)}<span>Beranda</span></a>
        </div>
        <div class="nav-grup">
          <div class="nav-grup-judul">Administrasi</div>
          <a class="nav-item" href="#/pengaturan" aria-current="page">${ikon('settings', 17)}<span>Pengaturan Sekolah</span></a>
        </div>
      </nav>
    </aside>
  `;
}

/**
 * Mengecilkan gambar di browser memakai canvas.
 * Mengembalikan data URI JPEG kualitas 0,82 yang muat di batas sel.
 */
function kecilkanGambar(file, sisiMaks) {
  return new Promise((resolve, reject) => {
    const pembaca = new FileReader();
    pembaca.onload = () => {
      const img = new Image();
      img.onload = () => {
        let w = img.width, h = img.height;
        const rasio = Math.min(sisiMaks / w, sisiMaks / h, 1);
        w = Math.round(w * rasio);
        h = Math.round(h * rasio);

        // Coba beberapa kualitas sampai muat di batas.
        const kanvas = document.createElement('canvas');
        kanvas.width = w; kanvas.height = h;
        kanvas.getContext('2d').drawImage(img, 0, 0, w, h);
        let kualitas = 0.85;
        let hasil = kanvas.toDataURL('image/jpeg', kualitas);
        while (hasil.length > BATAS_LOGO_KARAKTER && kualitas > 0.4) {
          kualitas -= 0.1;
          hasil = kanvas.toDataURL('image/jpeg', kualitas);
        }
        if (hasil.length > BATAS_LOGO_KARAKTER) {
          reject(new Error('Gambar terlalu rumit untuk dikompres. Coba logo yang lebih sederhana.'));
        } else {
          resolve(hasil);
        }
      };
      img.onerror = () => reject(new Error('Gambar tidak dapat dibaca.'));
      img.src = pembaca.result;
    };
    pembaca.onerror = () => reject(new Error('Gagal membaca berkas.'));
    pembaca.readAsDataURL(file);
  });
}
