/**
 * Halaman ganti password. Wajib pada login pertama, opsional setelahnya.
 */
import { gantiPassword, logout } from '../auth.js';
import { gantiHalaman, ikon, toast, escape } from '../ui.js';
import { menuju } from '../router.js';

export async function render() {
  const wajib = window.__enilai && window.__enilai.setWajibGanti
    ? false
    : false;

  gantiHalaman(`
    <div class="login-layar">
      <form class="login-kartu" id="form-gp" novalidate>
        <div class="login-kop">
          <div class="login-logo">${ikon('lock', 30)}</div>
          <h1>Ganti Password</h1>
          <p>Password baru minimal 8 karakter. Gunakan huruf besar, huruf kecil, dan angka.</p>
        </div>

        <div id="pesan" class="pesan-galat" hidden></div>

        <div class="bidang">
          <label for="lama">Password lama</label>
          <input type="password" id="lama" autocomplete="current-password" required>
        </div>
        <div class="bidang">
          <label for="baru">Password baru</label>
          <input type="password" id="baru" autocomplete="new-password" required minlength="8">
        </div>
        <div class="bidang">
          <label for="ulang">Ulangi password baru</label>
          <input type="password" id="ulang" autocomplete="new-password" required minlength="8">
        </div>

        <button class="tombol tombol-utama tombol-lebar" id="tombol-simpan" type="submit">
          ${ikon('check', 16)} Simpan Password
        </button>
        <button class="tombol tombol-halus tombol-lebar" id="tombol-keluar" type="button" style="margin-top:8px">
          ${ikon('logout', 14)} Keluar
        </button>
      </form>
    </div>
  `);

  const form = document.getElementById('form-gp');
  const pesan = document.getElementById('pesan');
  const simpan = document.getElementById('tombol-simpan');

  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    pesan.hidden = true;

    const lama = document.getElementById('lama').value;
    const baru = document.getElementById('baru').value;
    const ulang = document.getElementById('ulang').value;

    if (!lama || !baru || !ulang) {
      pesan.textContent = 'Semua kolom wajib diisi.';
      pesan.hidden = false;
      return;
    }
    if (baru.length < 8) {
      pesan.textContent = 'Password baru minimal 8 karakter.';
      pesan.hidden = false;
      return;
    }
    if (baru !== ulang) {
      pesan.textContent = 'Konfirmasi password tidak sama.';
      pesan.hidden = false;
      return;
    }
    if (baru === lama) {
      pesan.textContent = 'Password baru tidak boleh sama dengan yang lama.';
      pesan.hidden = false;
      return;
    }

    simpan.disabled = true;
    simpan.textContent = 'Menyimpan...';

    try {
      await gantiPassword(lama, baru);
      toast('Password berhasil diubah.', 'sukses');
      window.__enilai.setWajibGanti(false);
      menuju('#/');
    } catch (err) {
      pesan.textContent = err.message || 'Gagal mengganti password.';
      pesan.hidden = false;
      simpan.disabled = false;
      simpan.innerHTML = ikon('check', 16) + ' Simpan Password';
    }
  });

  document.getElementById('tombol-keluar').addEventListener('click', async () => {
    await logout();
    window.__enilai.setLogin(false);
    window.__enilai.setWajibGanti(false);
    menuju('#/login');
  });
}
