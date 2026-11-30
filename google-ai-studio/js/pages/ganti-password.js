/**
 * js/pages/ganti-password.js
 * Halaman ganti kata sandi (wajib pada login pertama atau sukarela dari menu pengguna).
 */

import {
  ambilPengguna,
  keluarAplikasi,
  kirimGantiPassword
} from '../auth.js';
import { navigasiKe } from '../router.js';
import {
  bersihkan,
  buatElemen,
  buatKotakPesan,
  ikonLucide,
  segarkanIkon,
  tampilkanToast
} from '../ui.js';

export function renderHalamanGantiPassword(wadah, modeMandiri = false) {
  bersihkan(wadah);
  const pengguna = ambilPengguna();
  const wajib = Boolean(pengguna && pengguna.wajib_ganti_password);

  let sedangMemuat = false;
  const wadahPesan = buatElemen('div');

  if (wajib) {
    wadahPesan.appendChild(
      buatKotakPesan(
        'peringatan',
        'Ini adalah login pertama Anda. Buat kata sandi baru minimal 8 karakter sebelum menggunakan aplikasi.'
      )
    );
  }

  function buatInputSandi(id, label, placeholder, autocomplete) {
    let terlihat = false;
    const input = buatElemen('input', {
      id,
      type: 'password',
      className: 'kontrol-input',
      placeholder,
      autocomplete,
      required: true
    });

    const tombol = buatElemen('button', {
      type: 'button',
      className: 'tombol-intip-sandi',
      'aria-label': `Tampilkan ${label}`,
      onClick: () => {
        terlihat = !terlihat;
        input.type = terlihat ? 'text' : 'password';
        bersihkan(tombol);
        tombol.appendChild(ikonLucide(terlihat ? 'eye-off' : 'eye'));
        segarkanIkon(tombol);
      }
    }, [ikonLucide('eye')]);

    const grup = buatElemen('div', { className: 'grup-input' }, [
      buatElemen('label', { className: 'label-input', for: id, textContent: label }),
      buatElemen('div', { className: 'pembungkus-sandi' }, [input, tombol])
    ]);

    return { grup, input };
  }

  const kolomLama = buatInputSandi('gp-lama', 'Kata Sandi Saat Ini', 'Masukkan kata sandi saat ini', 'current-password');
  const kolomBaru = buatInputSandi('gp-baru', 'Kata Sandi Baru', 'Minimal 8 karakter', 'new-password');
  const kolomKonfirmasi = buatInputSandi('gp-konfirmasi', 'Ulangi Kata Sandi Baru', 'Ketik ulang kata sandi baru', 'new-password');

  const tombolSimpan = buatElemen('button', {
    type: 'submit',
    className: 'tombol tombol-utama'
  }, [
    ikonLucide('key-round'),
    buatElemen('span', { textContent: 'Simpan Kata Sandi Baru' })
  ]);

  function setStatus(pesan, tipe = 'bahaya') {
    bersihkan(wadahPesan);
    if (pesan) {
      wadahPesan.appendChild(buatKotakPesan(tipe, pesan));
      segarkanIkon(wadahPesan);
    }
  }

  const form = buatElemen('form', {
    className: 'formulir-auth',
    onSubmit: async (e) => {
      e.preventDefault();
      if (sedangMemuat) return;

      const lama = kolomLama.input.value;
      const baru = kolomBaru.input.value;
      const konfirmasi = kolomKonfirmasi.input.value;

      if (baru.length < 8) {
        setStatus('Kata sandi baru minimal 8 karakter.');
        return;
      }
      if (baru !== konfirmasi) {
        setStatus('Konfirmasi kata sandi baru tidak cocok.');
        return;
      }
      if (baru === lama) {
        setStatus('Kata sandi baru harus berbeda dari kata sandi saat ini.');
        return;
      }

      sedangMemuat = true;
      tombolSimpan.disabled = true;
      bersihkan(tombolSimpan);
      tombolSimpan.appendChild(buatElemen('span', { className: 'pemutar pemutar-kecil', 'aria-hidden': 'true' }));
      tombolSimpan.appendChild(buatElemen('span', { textContent: 'Menyimpan...' }));

      try {
        await kirimGantiPassword(lama, baru, konfirmasi);
        kolomLama.input.value = '';
        kolomBaru.input.value = '';
        kolomKonfirmasi.input.value = '';
        tampilkanToast('Kata sandi berhasil diperbarui.', 'sukses');
        navigasiKe('#beranda');
      } catch (err) {
        setStatus(err.message || 'Gagal memperbarui kata sandi.');
      } finally {
        sedangMemuat = false;
        tombolSimpan.disabled = false;
        bersihkan(tombolSimpan);
        tombolSimpan.appendChild(ikonLucide('key-round'));
        tombolSimpan.appendChild(buatElemen('span', { textContent: 'Simpan Kata Sandi Baru' }));
        segarkanIkon(tombolSimpan);
      }
    }
  }, [
    wadahPesan,
    kolomLama.grup,
    kolomBaru.grup,
    kolomKonfirmasi.grup,
    buatElemen('div', { style: 'display:flex; gap:10px; flex-wrap:wrap; margin-top:4px;' }, [
      tombolSimpan,
      wajib
        ? buatElemen('button', {
            type: 'button',
            className: 'tombol tombol-sekunder',
            onClick: async () => {
              await keluarAplikasi();
              navigasiKe('#login');
            }
          }, [
            ikonLucide('log-out'),
            buatElemen('span', { textContent: 'Keluar' })
          ])
        : buatElemen('button', {
            type: 'button',
            className: 'tombol tombol-sekunder',
            onClick: () => navigasiKe('#beranda')
          }, [
            buatElemen('span', { textContent: 'Kembali' })
          ])
    ])
  ]);

  const kartu = buatElemen('section', { className: 'kartu-auth' }, [
    buatElemen('div', {}, [
      buatElemen('h1', {
        className: 'judul-auth',
        textContent: wajib ? 'Wajib Ganti Kata Sandi' : 'Ganti Kata Sandi'
      }),
      buatElemen('p', {
        className: 'subjudul-auth',
        textContent: `${pengguna ? pengguna.nama_lengkap : ''} · Minimal 8 karakter`
      })
    ]),
    form
  ]);

  if (modeMandiri) {
    const halaman = buatElemen('main', { className: 'halaman-auth' }, [
      buatElemen('div', { className: 'wadah-auth' }, [kartu])
    ]);
    wadah.appendChild(halaman);
    segarkanIkon(halaman);
  } else {
    const pembungkus = buatElemen('div', { style: 'max-width:520px;' }, [kartu]);
    wadah.appendChild(pembungkus);
    segarkanIkon(pembungkus);
  }
}
