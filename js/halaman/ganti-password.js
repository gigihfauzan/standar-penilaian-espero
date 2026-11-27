import { el, medan, tombolMemuat, toast } from '../ui.js';
import { gantiPassword } from '../auth.js';

// wajib=true: ditampilkan penuh pada login pertama (tidak bisa dilewati kecuali keluar).
export function renderGantiPassword(wadah, { wajib = false, selesai, keluarFn }) {
  const galat = el('div', { class: 'pesan-galat', role: 'alert' });
  const lama = el('input', { type: 'password', id: 'pw-lama', autocomplete: 'current-password', required: true });
  const baru = el('input', { type: 'password', id: 'pw-baru', autocomplete: 'new-password', required: true });
  const ulang = el('input', { type: 'password', id: 'pw-ulang', autocomplete: 'new-password', required: true });
  const kirim = el('button', { type: 'submit', class: 'tombol' }, 'Simpan password baru');

  const form = el('form', { novalidate: true, onsubmit: async (ev) => {
    ev.preventDefault();
    galat.textContent = '';
    if (baru.value.length < 8) { galat.textContent = 'Password baru minimal 8 karakter.'; return; }
    if (baru.value !== ulang.value) { galat.textContent = 'Pengulangan password baru tidak sama.'; return; }
    tombolMemuat(kirim, true);
    try {
      await gantiPassword(lama.value, baru.value);
      lama.value = baru.value = ulang.value = '';
      toast('Password berhasil diganti.', 'sukses');
      if (selesai) selesai();
    } catch (e) { galat.textContent = e.message; }
    finally { tombolMemuat(kirim, false); }
  } },
    galat,
    medan('Password lama', lama),
    medan('Password baru', baru, 'Minimal 8 karakter dan tidak sama dengan username.'),
    medan('Ulangi password baru', ulang),
    el('div', { class: 'logo-aksi' }, kirim,
      wajib && keluarFn ? el('button', { type: 'button', class: 'tombol-sekunder', onclick: keluarFn }, 'Keluar') : null));

  wadah.replaceChildren(
    el('h1', {}, wajib ? 'Ganti password Anda' : 'Ganti Password'),
    wajib ? el('p', {}, 'Demi keamanan, Anda perlu mengganti password sementara sebelum melanjutkan.') : null,
    form);
}