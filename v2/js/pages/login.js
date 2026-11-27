/**
 * Halaman login.
 * Memakai info publik (nama sekolah, logo) untuk kop.
 */
import { login, ambilToken, bersihkanSesi } from '../auth.js';
import { gantiHalaman, ikon, toast, escape } from '../ui.js';
import { menuju } from '../router.js';

export async function render() {
  const publik = (window.__enilai && window.__enilai.infoPublik) || {};
  const namaSekolah = publik.nama_sekolah || 'E-Nilai';
  const namaDinas = publik.nama_dinas || '';
  const logoSrc = publik.logo_data_uri
    ? `<img src="${publik.logo_data_uri}" alt="Logo sekolah">`
    : ikon('shield', 32);

  gantiHalaman(`
    <div class="login-layar">
      <form class="login-kartu" id="form-login" novalidate>
        <div class="login-kop">
          <div class="login-logo">${logoSrc}</div>
          <h1>${escape(namaSekolah)}</h1>
          <p>${escape(namaDinas ? namaDinas : 'Sistem Penilaian Sekolah')}</p>
        </div>

        <div id="pesan" class="pesan-galat" hidden></div>

        <div class="bidang">
          <label for="username">Username</label>
          <input type="text" id="username" autocomplete="username" required autofocus>
        </div>
        <div class="bidang">
          <label for="password">Password</label>
          <input type="password" id="password" autocomplete="current-password" required>
        </div>

        <button class="tombol tombol-utama tombol-lebar" id="tombol-masuk" type="submit">
          ${ikon('key', 16)} Masuk
        </button>
        <p class="petunjuk" style="text-align:center;margin-top:16px">
          Lupa password? Hubungi admin sekolah.
        </p>
      </form>
    </div>
  `);

  const form = document.getElementById('form-login');
  const pesan = document.getElementById('pesan');
  const tombol = document.getElementById('tombol-masuk');

  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    pesan.hidden = true;

    const username = document.getElementById('username').value.trim();
    const password = document.getElementById('password').value;
    if (!username || !password) {
      pesan.textContent = 'Username dan password wajib diisi.';
      pesan.hidden = false;
      return;
    }

    tombol.disabled = true;
    tombol.textContent = 'Memproses...';

    try {
      bersihkanSesi(); // hindari sisa token lama
      const hasil = await login(username, password);
      window.__enilai.setLogin(true);
      window.__enilai.setWajibGanti(hasil.wajibGantiPassword);

      if (hasil.wajibGantiPassword) {
        toast('Ganti password terlebih dahulu.', 'info');
        menuju('#/ganti-password');
      } else {
        toast('Selamat datang.', 'sukses');
        menuju('#/');
      }
    } catch (err) {
      pesan.textContent = err.message || 'Login gagal.';
      pesan.hidden = false;
      tombol.disabled = false;
      tombol.innerHTML = ikon('key', 16) + ' Masuk';
    }
  });
}
