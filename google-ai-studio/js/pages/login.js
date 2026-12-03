/**
 * js/pages/login.js
 * Halaman masuk pengguna dengan dukungan Mode Simulasi Lokal saat URL Web App belum diisi.
 */

import {
  ambilPengaturanSekolah,
  masukDenganKredensial
} from '../auth.js';
import { apakahModeDemo } from '../api.js';
import { daftarAkunDemoUntukBantuan } from '../demo-backend.js';
import { navigasiKe } from '../router.js';
import {
  apakahLogoDataUriAman,
  bersihkan,
  buatElemen,
  buatKotakPesan,
  ikonLucide,
  labelPeran,
  segarkanIkon
} from '../ui.js';

export function renderHalamanLogin(wadah) {
  bersihkan(wadah);
  const pengaturan = ambilPengaturanSekolah();
  const modeDemo = apakahModeDemo();

  let pesanGalat = '';
  let sedangMemuat = false;
  let intipSandi = false;

  const kotakLogo = buatElemen('div', { className: 'logo-auth' });
  if (apakahLogoDataUriAman(pengaturan.logo_data_uri)) {
    kotakLogo.appendChild(
      buatElemen('img', {
        src: pengaturan.logo_data_uri,
        alt: `Logo ${pengaturan.nama_sekolah || 'Sekolah'}`
      })
    );
  } else {
    kotakLogo.appendChild(ikonLucide('graduation-cap', 'ikon-besar'));
  }

  const wadahPesan = buatElemen('div');

  const inputUsername = buatElemen('input', {
    id: 'login-username',
    type: 'text',
    className: 'kontrol-input',
    placeholder: 'Masukkan username',
    autocomplete: 'username',
    required: true
  });

  const inputPassword = buatElemen('input', {
    id: 'login-password',
    type: 'password',
    className: 'kontrol-input',
    placeholder: 'Masukkan kata sandi',
    autocomplete: 'current-password',
    required: true
  });

  const tombolIntip = buatElemen('button', {
    type: 'button',
    className: 'tombol-intip-sandi',
    'aria-label': 'Tampilkan atau sembunyikan kata sandi',
    onClick: () => {
      intipSandi = !intipSandi;
      inputPassword.type = intipSandi ? 'text' : 'password';
      bersihkan(tombolIntip);
      tombolIntip.appendChild(ikonLucide(intipSandi ? 'eye-off' : 'eye'));
      segarkanIkon(tombolIntip);
    }
  }, [ikonLucide('eye')]);

  const tombolMasuk = buatElemen('button', {
    type: 'submit',
    className: 'tombol tombol-utama tombol-penuh'
  }, [
    ikonLucide('log-in'),
    buatElemen('span', { textContent: 'Masuk ke Aplikasi' })
  ]);

  function perbaruiStatusTombol() {
    tombolMasuk.disabled = sedangMemuat;
    bersihkan(tombolMasuk);
    if (sedangMemuat) {
      tombolMasuk.appendChild(buatElemen('span', { className: 'pemutar pemutar-kecil', 'aria-hidden': 'true' }));
      tombolMasuk.appendChild(buatElemen('span', { textContent: 'Memeriksa...' }));
    } else {
      tombolMasuk.appendChild(ikonLucide('log-in'));
      tombolMasuk.appendChild(buatElemen('span', { textContent: 'Masuk ke Aplikasi' }));
      segarkanIkon(tombolMasuk);
    }
  }

  function tampilkanGalat(teks) {
    pesanGalat = teks;
    bersihkan(wadahPesan);
    if (pesanGalat) {
      const kotak = buatKotakPesan('bahaya', pesanGalat);
      wadahPesan.appendChild(kotak);
      segarkanIkon(kotak);
    }
  }

  const form = buatElemen('form', {
    className: 'formulir-auth',
    onSubmit: async (e) => {
      e.preventDefault();
      if (sedangMemuat) return;

      tampilkanGalat('');
      sedangMemuat = true;
      perbaruiStatusTombol();

      try {
        const pengguna = await masukDenganKredensial(
          inputUsername.value.trim(),
          inputPassword.value
        );
        // Bersihkan input password dari DOM segera setelah dikirim
        inputPassword.value = '';
        if (pengguna && pengguna.wajib_ganti_password) {
          navigasiKe('#ganti-password');
        } else {
          navigasiKe('#beranda');
        }
      } catch (err) {
        tampilkanGalat(err.message || 'Gagal masuk. Periksa kembali data Anda.');
      } finally {
        sedangMemuat = false;
        perbaruiStatusTombol();
      }
    }
  }, [
    wadahPesan,
    buatElemen('div', { className: 'grup-input' }, [
      buatElemen('label', { className: 'label-input', for: 'login-username', textContent: 'Username' }),
      inputUsername
    ]),
    buatElemen('div', { className: 'grup-input' }, [
      buatElemen('label', { className: 'label-input', for: 'login-password', textContent: 'Kata Sandi' }),
      buatElemen('div', { className: 'pembungkus-sandi' }, [
        inputPassword,
        tombolIntip
      ])
    ]),
    tombolMasuk
  ]);

  const infoPemeliharaan = pengaturan && (pengaturan.mode_pemeliharaan === true || pengaturan.mode_pemeliharaan === 'ya')
    ? buatKotakPesan(
        'peringatan',
        `${pengaturan.pesan_pemeliharaan || 'Sistem sedang dalam pemeliharaan oleh Admin.'} Hanya akun Admin yang dapat masuk sementara waktu.`
      )
    : null;

  const kartuAuth = buatElemen('section', { className: 'kartu-auth' }, [
    buatElemen('div', { className: 'kepala-auth' }, [
      kotakLogo,
      buatElemen('div', {}, [
        buatElemen('h1', {
          className: 'judul-auth',
          textContent: pengaturan.nama_aplikasi || 'E-Nilai'
        }),
        buatElemen('p', {
          className: 'subjudul-auth',
          textContent: pengaturan.nama_sekolah || 'Sistem Pengolahan Nilai Sekolah'
        })
      ])
    ]),
    infoPemeliharaan ? buatElemen('div', { style: 'margin-bottom:14px;' }, [infoPemeliharaan]) : null,
    form,
    buatElemen('div', {
      style: 'margin-top:16px; padding-top:14px; border-top:1px solid var(--batas-halus); text-align:center; font-size:13px; color:var(--teks-sekunder);'
    }, [
      buatElemen('span', { textContent: 'Siswa atau orang tua? ' }),
      buatElemen('a', {
        href: 'cek-nilai.html',
        style: 'color:var(--aksen); font-weight:600; text-decoration:none;',
        textContent: 'Buka Halaman Cek Nilai'
      })
    ])
  ]);

  const bagianWadah = [kartuAuth];

  // Tampilkan panel bantuan akun simulasi hanya saat Mode Demo Lokal aktif
  if (modeDemo) {
    const daftarAkun = daftarAkunDemoUntukBantuan();
    const gridDemo = buatElemen('div', { className: 'daftar-akun-demo' });

    for (const akun of daftarAkun) {
      const labelDaftarPeran = akun.peran
        .split(',')
        .map((p) => labelPeran(p.trim()))
        .join(' + ');

      const catatan = akun.wajib_ganti ? `${labelDaftarPeran} · Wajib ganti sandi` : labelDaftarPeran;
      const btn = buatElemen('button', {
        type: 'button',
        className: 'tombol-akun-demo',
        onClick: () => {
          inputUsername.value = akun.username;
          inputPassword.value = akun.password;
          tampilkanGalat('');
          inputUsername.focus();
        }
      }, [
        buatElemen('strong', { textContent: akun.username }),
        buatElemen('span', { textContent: catatan })
      ]);
      gridDemo.appendChild(btn);
    }

    const panelDemo = buatElemen('aside', { className: 'panel-demo-login' }, [
      buatElemen('h2', { className: 'judul-panel-demo', textContent: 'Mode Simulasi Lokal' }),
      buatElemen('p', {
        className: 'deskripsi-panel-demo',
        textContent: 'URL Web App Apps Script pada config.js masih kosong. Pilih salah satu akun contoh di bawah ini untuk menguji hak akses tiap peran:'
      }),
      gridDemo
    ]);
    bagianWadah.push(panelDemo);
  }

  const halaman = buatElemen('main', { className: 'halaman-auth' }, [
    buatElemen('div', { className: 'wadah-auth' }, bagianWadah)
  ]);

  wadah.appendChild(halaman);
  segarkanIkon(halaman);
}
