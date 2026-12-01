/**
 * js/pages/pengaturan.js
 * Halaman Pengaturan Sekolah (khusus peran Admin) dengan kompresi logo di browser
 * agar muat di bawah batas 50.000 karakter sel Google Sheets dan pratinjau kop surat langsung.
 */

import {
  ambilPengaturanSekolah,
  muatPengaturanLengkap,
  punyaPeran,
  simpanPengaturanSekolah
} from '../auth.js';
import { navigasiKe } from '../router.js';
import { DAFTAR_TEMA } from '../theme.js';
import {
  apakahLogoDataUriAman,
  bersihkan,
  buatElemen,
  buatKotakPesan,
  formatTanggalIndonesia,
  ikonLucide,
  segarkanIkon,
  tampilkanToast
} from '../ui.js';

const BATAS_LOGO_KARAKTER = 45000;

/**
 * Mengecilkan berkas gambar logo di browser via Canvas hingga string Data URI
 * muat dalam batas karakter sel Google Sheets.
 * @param {File} file
 * @return {Promise<string>}
 */
function kecilkanLogoKeDataUri(file) {
  return new Promise((resolve, reject) => {
    const tipeDiizinkan = ['image/png', 'image/jpeg', 'image/webp'];
    if (!tipeDiizinkan.includes(file.type)) {
      reject(new Error('Format logo harus PNG, JPG, atau WebP.'));
      return;
    }

    const pembaca = new FileReader();
    pembaca.onerror = () => reject(new Error('Gagal membaca berkas gambar.'));
    pembaca.onload = () => {
      const img = new Image();
      img.onerror = () => reject(new Error('Berkas gambar tidak dapat diproses.'));
      img.onload = () => {
        const dimensiList = [220, 160, 120];
        const canvas = document.createElement('canvas');
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          reject(new Error('Browser tidak mendukung pemrosesan kanvas gambar.'));
          return;
        }

        for (const maksSisi of dimensiList) {
          const skala = Math.min(1, maksSisi / Math.max(img.width, img.height));
          const lebar = Math.max(1, Math.round(img.width * skala));
          const tinggi = Math.max(1, Math.round(img.height * skala));
          canvas.width = lebar;
          canvas.height = tinggi;

          ctx.clearRect(0, 0, lebar, tinggi);
          ctx.drawImage(img, 0, 0, lebar, tinggi);

          // Coba PNG terlebih dahulu jika file asli PNG agar transparansi terjaga
          if (file.type === 'image/png') {
            const pngUri = canvas.toDataURL('image/png');
            if (pngUri.length <= BATAS_LOGO_KARAKTER) {
              resolve(pngUri);
              return;
            }
          }

          // Jika terlalu besar atau bukan PNG, pakai JPEG dengan kualitas bertahap
          // Isi latar putih terlebih dahulu agar area transparan tidak menjadi hitam
          ctx.fillStyle = '#ffffff';
          ctx.fillRect(0, 0, lebar, tinggi);
          ctx.drawImage(img, 0, 0, lebar, tinggi);

          for (const kualitas of [0.85, 0.72, 0.58, 0.45]) {
            const jpgUri = canvas.toDataURL('image/jpeg', kualitas);
            if (jpgUri.length <= BATAS_LOGO_KARAKTER) {
              resolve(jpgUri);
              return;
            }
          }
        }

        reject(new Error('Ukuran gambar masih terlalu besar setelah dikecilkan. Gunakan logo yang lebih sederhana.'));
      };
      img.src = String(pembaca.result || '');
    };
    pembaca.readAsDataURL(file);
  });
}

export async function renderHalamanPengaturan(wadah) {
  bersihkan(wadah);

  if (!punyaPeran('admin')) {
    const ditolak = buatElemen('div', { className: 'keadaan-kosong' }, [
      buatElemen('div', { className: 'ikon-keadaan-kosong' }, [ikonLucide('shield-alert', 'ikon-besar')]),
      buatElemen('h2', { textContent: 'Akses Terbatas' }),
      buatElemen('p', { textContent: 'Halaman Pengaturan Sekolah hanya dapat diakses oleh pengguna dengan peran Admin.' }),
      buatElemen('button', {
        type: 'button',
        className: 'tombol tombol-utama',
        onClick: () => navigasiKe('#beranda')
      }, [
        ikonLucide('arrow-left'),
        buatElemen('span', { textContent: 'Kembali ke Beranda' })
      ])
    ]);
    wadah.appendChild(ditolak);
    segarkanIkon(ditolak);
    return;
  }

  // Tampilkan keadaan memuat ringkas sambil mengambil data terbaru dari server
  const muatEl = buatElemen('div', { className: 'kartu' }, [
    buatElemen('div', { style: 'display:flex; align-items:center; gap:10px;' }, [
      buatElemen('span', { className: 'pemutar pemutar-kecil', 'aria-hidden': 'true' }),
      buatElemen('span', { textContent: 'Memuat pengaturan sekolah terbaru...' })
    ])
  ]);
  wadah.appendChild(muatEl);

  try {
    await muatPengaturanLengkap(false);
  } catch {
    // Tetap gunakan cache lokal di auth jika server lambat, tampilkan info
  }

  if (!wadah.isConnected) return;

  bersihkan(wadah);
  const awal = ambilPengaturanSekolah();
  const nilaiForm = {
    ...awal,
    wajib_pin_siswa: awal.wajib_pin_siswa || 'tidak'
  };

  const wadahPesan = buatElemen('div');
  let sedangMenyimpan = false;

  // Elemen-elemen pratinjau kop surat yang diperbarui langsung
  const elKopLogo = buatElemen('div', { className: 'kop-logo' });
  const elKopDinas = buatElemen('p', { className: 'kop-dinas' });
  const elKopSekolah = buatElemen('p', { className: 'kop-sekolah' });
  const elKopAlamat = buatElemen('p', { className: 'kop-alamat' });
  const elKopKontak = buatElemen('p', { className: 'kop-kontak' });
  const elKopTanggal = buatElemen('div');
  const elKopNamaKepsek = buatElemen('strong');
  const elKopNipKepsek = buatElemen('div');
  const elInfoUkuranLogo = buatElemen('span', { className: 'keterangan-input angka-tabular' });
  const elKotakPratinjauLogo = buatElemen('div', { className: 'kotak-pratinjau-logo' });

  function segarkanPratinjauKop() {
    // Logo di kop & di kotak unggah
    bersihkan(elKopLogo);
    bersihkan(elKotakPratinjauLogo);

    if (apakahLogoDataUriAman(nilaiForm.logo_data_uri)) {
      elKopLogo.classList.add('ada-gambar');
      elKopLogo.appendChild(buatElemen('img', { src: nilaiForm.logo_data_uri, alt: 'Logo Sekolah' }));
      elKotakPratinjauLogo.appendChild(buatElemen('img', { src: nilaiForm.logo_data_uri, alt: 'Pratinjau Logo' }));
      elInfoUkuranLogo.textContent = `Ukuran tersimpan: ${nilaiForm.logo_data_uri.length.toLocaleString('id-ID')} / ${BATAS_LOGO_KARAKTER.toLocaleString('id-ID')} karakter`;
    } else {
      elKopLogo.classList.remove('ada-gambar');
      elKopLogo.textContent = 'Logo';
      elKotakPratinjauLogo.appendChild(ikonLucide('image', 'ikon-besar'));
      segarkanIkon(elKotakPratinjauLogo);
      elInfoUkuranLogo.textContent = 'Belum ada logo. Gambar otomatis dikecilkan di browser (< 45.000 karakter).';
    }

    elKopDinas.textContent = nilaiForm.nama_dinas || 'Nama Dinas / Yayasan';
    elKopSekolah.textContent = nilaiForm.nama_sekolah || 'Nama Sekolah';
    elKopAlamat.textContent = nilaiForm.alamat_sekolah || 'Alamat lengkap sekolah';
    elKopKontak.textContent = nilaiForm.kontak_sekolah || 'Nomor telepon dan email sekolah';

    const tempat = (nilaiForm.tempat_ttd || 'Kota').trim();
    const tanggalTeks = formatTanggalIndonesia(new Date(), nilaiForm.format_tanggal_default);
    elKopTanggal.textContent = `${tempat}, ${tanggalTeks}`;
    elKopNamaKepsek.textContent = nilaiForm.nama_kepsek || '(Nama Kepala Sekolah)';
    elKopNipKepsek.textContent = nilaiForm.nip_kepsek ? `NIP. ${nilaiForm.nip_kepsek}` : 'NIP. -';
  }

  function buatField(id, label, kunci, opsi = {}) {
    const {
      tipe = 'text',
      placeholder = '',
      keterangan = '',
      wajib = false,
      min,
      max
    } = opsi;

    const tag = tipe === 'textarea' ? 'textarea' : 'input';
    const input = buatElemen(tag, {
      id,
      className: 'kontrol-input',
      ...(tipe !== 'textarea' ? { type: tipe } : {}),
      ...(min !== undefined ? { min } : {}),
      ...(max !== undefined ? { max } : {}),
      placeholder,
      required: wajib,
      value: nilaiForm[kunci] || '',
      onInput: (e) => {
        nilaiForm[kunci] = e.target.value;
        segarkanPratinjauKop();
      }
    });
    if (tipe === 'textarea') {
      input.value = nilaiForm[kunci] || '';
    }

    return buatElemen('div', { className: 'grup-input' }, [
      buatElemen('label', { className: 'label-input', for: id, textContent: label }),
      input,
      keterangan ? buatElemen('span', { className: 'keterangan-input', textContent: keterangan }) : null
    ]);
  }

  function buatSelect(id, label, kunci, pilihan, keterangan = '') {
    const select = buatElemen('select', {
      id,
      className: 'kontrol-input',
      onChange: (e) => {
        nilaiForm[kunci] = e.target.value;
        segarkanPratinjauKop();
      }
    });
    for (const item of pilihan) {
      const opt = buatElemen('option', {
        value: item.value,
        textContent: item.label,
        selected: (nilaiForm[kunci] || '') === item.value
      });
      select.appendChild(opt);
    }
    return buatElemen('div', { className: 'grup-input' }, [
      buatElemen('label', { className: 'label-input', for: id, textContent: label }),
      select,
      keterangan ? buatElemen('span', { className: 'keterangan-input', textContent: keterangan }) : null
    ]);
  }

  const inputFileLogo = buatElemen('input', {
    id: 'pengaturan-logo-file',
    type: 'file',
    accept: 'image/png,image/jpeg,image/webp',
    style: 'display:none;',
    onChange: async (e) => {
      const berkas = e.target.files && e.target.files[0];
      if (!berkas) return;
      try {
        const dataUri = await kecilkanLogoKeDataUri(berkas);
        nilaiForm.logo_data_uri = dataUri;
        segarkanPratinjauKop();
        tampilkanToast('Logo berhasil diproses dan siap disimpan.', 'sukses');
      } catch (err) {
        tampilkanToast(err.message || 'Gagal memproses logo.', 'bahaya');
      } finally {
        inputFileLogo.value = '';
      }
    }
  });

  const tombolSimpan = buatElemen('button', {
    type: 'submit',
    className: 'tombol tombol-utama'
  }, [
    ikonLucide('save'),
    buatElemen('span', { textContent: 'Simpan Pengaturan' })
  ]);

  const formulir = buatElemen('form', {
    className: 'kartu',
    onSubmit: async (e) => {
      e.preventDefault();
      if (sedangMenyimpan) return;

      bersihkan(wadahPesan);
      sedangMenyimpan = true;
      tombolSimpan.disabled = true;
      bersihkan(tombolSimpan);
      tombolSimpan.appendChild(buatElemen('span', { className: 'pemutar pemutar-kecil', 'aria-hidden': 'true' }));
      tombolSimpan.appendChild(buatElemen('span', { textContent: 'Menyimpan...' }));

      try {
        const tersimpan = await simpanPengaturanSekolah(nilaiForm);
        Object.assign(nilaiForm, tersimpan);
        segarkanPratinjauKop();
        wadahPesan.appendChild(buatKotakPesan('sukses', 'Pengaturan sekolah berhasil disimpan dan diperbarui untuk seluruh pengguna.'));
        segarkanIkon(wadahPesan);
        tampilkanToast('Pengaturan sekolah disimpan.', 'sukses');
      } catch (err) {
        wadahPesan.appendChild(buatKotakPesan('bahaya', err.message || 'Gagal menyimpan pengaturan sekolah.'));
        segarkanIkon(wadahPesan);
        tampilkanToast(err.message || 'Gagal menyimpan pengaturan.', 'bahaya');
      } finally {
        sedangMenyimpan = false;
        tombolSimpan.disabled = false;
        bersihkan(tombolSimpan);
        tombolSimpan.appendChild(ikonLucide('save'));
        tombolSimpan.appendChild(buatElemen('span', { textContent: 'Simpan Pengaturan' }));
        segarkanIkon(tombolSimpan);
      }
    }
  }, [
    wadahPesan,

    // Bagian 1: Identitas Sekolah & Aplikasi
    buatElemen('div', { className: 'bagian-formulir' }, [
      buatElemen('h2', { className: 'judul-bagian-formulir', textContent: 'Identitas Aplikasi & Kop Sekolah' }),
      buatElemen('div', { className: 'grid-dua-kolom' }, [
        buatField('set-nama-app', 'Nama Aplikasi', 'nama_aplikasi', { wajib: true, placeholder: 'E-Nilai' }),
        buatField('set-nama-sekolah', 'Nama Sekolah', 'nama_sekolah', { wajib: true, placeholder: 'SMP Negeri 1 ...' })
      ]),
      buatField('set-nama-dinas', 'Nama Dinas / Yayasan (untuk Kop)', 'nama_dinas', { placeholder: 'Pemerintah Kabupaten ... / Dinas Pendidikan' }),
      buatField('set-alamat', 'Alamat Sekolah', 'alamat_sekolah', { tipe: 'textarea', placeholder: 'Jalan, Kecamatan, Kabupaten, Kode Pos' }),
      buatField('set-kontak', 'Kontak Sekolah', 'kontak_sekolah', { placeholder: 'Telp. ... · email@sekolah.sch.id · situs' })
    ]),

    // Bagian 2: Kepala Sekolah & Penandatanganan
    buatElemen('div', { className: 'bagian-formulir' }, [
      buatElemen('h2', { className: 'judul-bagian-formulir', textContent: 'Kepala Sekolah & Dokumen' }),
      buatElemen('div', { className: 'grid-dua-kolom' }, [
        buatField('set-nama-kepsek', 'Nama Kepala Sekolah', 'nama_kepsek', { placeholder: 'Lengkap dengan gelar' }),
        buatField('set-nip-kepsek', 'NIP Kepala Sekolah', 'nip_kepsek', { placeholder: 'Contoh: 19680514 199403 1 007' })
      ]),
      buatElemen('div', { className: 'grid-dua-kolom' }, [
        buatField('set-tempat-ttd', 'Tempat Penandatanganan', 'tempat_ttd', { placeholder: 'Contoh: Sleman' }),
        buatSelect('set-format-tanggal', 'Format Tanggal Dokumen Default', 'format_tanggal_default', [
          { value: 'DD MMMM YYYY', label: 'DD MMMM YYYY (29 November 2026)' },
          { value: 'DD/MM/YYYY', label: 'DD/MM/YYYY (29/11/2026)' },
          { value: 'DD-MM-YYYY', label: 'DD-MM-YYYY (29-11-2026)' }
        ])
      ])
    ]),

    // Bagian 3: Penilaian & Tema Bawaan
    buatElemen('div', { className: 'bagian-formulir' }, [
      buatElemen('h2', { className: 'judul-bagian-formulir', textContent: 'Penilaian & Tema Bawaan Sekolah' }),
      buatElemen('div', { className: 'grid-dua-kolom' }, [
        buatField('set-kktp', 'KKTP Sekolah Bawaan (0–100)', 'kktp_sekolah_default', {
          tipe: 'number',
          min: 0,
          max: 100,
          wajib: true,
          keterangan: 'Digunakan sebagai nilai awal saat membuat kegiatan asesmen baru.'
        }),
        buatField('set-jenis-kegiatan', 'Daftar Jenis Kegiatan (pisah koma)', 'jenis_kegiatan', {
          placeholder: 'ASLM,ASAS,ASAT,Lainnya'
        })
      ]),
      buatElemen('div', { className: 'grid-dua-kolom' }, [
        buatSelect(
          'set-tema-bawaan',
          'Tema Warna Bawaan Sekolah',
          'tema_bawaan',
          DAFTAR_TEMA.map((t) => ({ value: t.id, label: t.nama })),
          'Pengguna tetap dapat memilih tema pribadi masing-masing.'
        ),
        buatSelect('set-mode-gelap', 'Mode Gelap Bawaan', 'mode_gelap_bawaan', [
          { value: 'tidak', label: 'Mode Terang (Bawaan)' },
          { value: 'ya', label: 'Mode Gelap' }
        ])
      ])
    ]),

    // Bagian 3B: Pengaturan Bawaan Laporan Cetak
    buatElemen('div', { className: 'bagian-formulir' }, [
      buatElemen('h2', { className: 'judul-bagian-formulir', textContent: 'Bawaan Laporan Cetak (PDF & Excel)' }),
      buatElemen('div', { className: 'grid-dua-kolom' }, [
        buatSelect('set-lap-kertas', 'Ukuran Kertas Bawaan', 'laporan_kertas_default', [
          { value: 'F4', label: 'F4 / Folio (215 × 330 mm)' },
          { value: 'A4', label: 'A4 (210 × 297 mm)' }
        ], 'Pengguna tetap dapat mengganti ukuran kertas saat mengunduh.'),
        buatSelect('set-lap-varian', 'Tanda Varian Seni / Prakarya', 'laporan_tanda_varian_default', [
          { value: 'ya', label: 'Tampilkan tanda varian (sb / pk)' },
          { value: 'tidak', label: 'Sembunyikan tanda varian' }
        ], 'Menampilkan kode kecil varian pada kolom gabungan di lembar kelas & paralel.')
      ]),
      buatElemen('div', { className: 'grid-dua-kolom' }, [
        buatSelect('set-lap-logo', 'Logo Sekolah di Kop Laporan', 'laporan_tampil_logo_default', [
          { value: 'tidak', label: 'Mati (mengikuti format Excel lama)' },
          { value: 'ya', label: 'Tampilkan logo pada kop laporan' }
        ]),
        buatSelect('set-lap-alamat', 'Alamat Sekolah di Kop Laporan', 'laporan_tampil_alamat_default', [
          { value: 'tidak', label: 'Mati (3 baris tengah standar)' },
          { value: 'ya', label: 'Tampilkan alamat sekolah di kop' }
        ])
      ]),
      buatSelect('set-lap-halaman', 'Nomor Halaman pada PDF', 'laporan_nomor_halaman_default', [
        { value: 'ya', label: 'Tampilkan nomor halaman (Halaman X dari Y)' },
        { value: 'tidak', label: 'Tanpa nomor halaman' }
      ]),
      buatElemen('div', { className: 'grid-dua-kolom' }, [
        buatSelect('set-lap-peringkat-siswa', 'Bawaan Peringkat di Laporan Siswa', 'laporan_tampil_peringkat_siswa_default', [
          { value: 'ya', label: 'Tampilkan peringkat kelas & paralel' },
          { value: 'tidak', label: 'Sembunyikan peringkat' }
        ], 'Menjadi setelan awal saat membuat kegiatan penilaian baru.'),
        buatSelect('set-lap-pembanding-siswa', 'Bawaan Pembanding Rata-Rata di Laporan Siswa', 'laporan_tampil_pembanding_siswa_default', [
          { value: 'ya', label: 'Tampilkan rata-rata kelas & tingkat' },
          { value: 'tidak', label: 'Sembunyikan pembanding rata-rata' }
        ], 'Menjadi setelan awal saat membuat kegiatan penilaian baru.')
      ])
    ]),

    // Bagian 3C: Portal Publik Cek Nilai Siswa
    buatElemen('div', { className: 'bagian-formulir' }, [
      buatElemen('h2', { className: 'judul-bagian-formulir', textContent: 'Keamanan Portal Cek Nilai Siswa' }),
      buatSelect(
        'set-wajib-pin-siswa',
        'Keamanan Portal Cek Nilai: PIN 6 Digit',
        'wajib_pin_siswa',
        [
          { value: 'tidak', label: 'Nonaktif (NISN/NIS + Tanggal Lahir)' },
          { value: 'ya', label: 'Wajibkan PIN 6 Digit (NISN/NIS + Tanggal Lahir + PIN)' }
        ],
        'Jika diaktifkan, siswa/orang tua harus memasukkan PIN 6 digit saat membuka halaman cek-nilai.html. Admin dapat membuat & membagikan PIN di menu Data Siswa → PIN Siswa.'
      )
    ]),

    // Bagian 4: Logo Sekolah
    buatElemen('div', { className: 'bagian-formulir' }, [
      buatElemen('h2', { className: 'judul-bagian-formulir', textContent: 'Logo Sekolah' }),
      buatElemen('div', { className: 'area-logo-unggah' }, [
        elKotakPratinjauLogo,
        buatElemen('div', { style: 'display:flex; flex-direction:column; gap:8px; flex:1; min-width:200px;' }, [
          buatElemen('div', { style: 'display:flex; flex-wrap:wrap; gap:8px;' }, [
            inputFileLogo,
            buatElemen('button', {
              type: 'button',
              className: 'tombol tombol-sekunder',
              onClick: () => inputFileLogo.click()
            }, [
              ikonLucide('upload'),
              buatElemen('span', { textContent: 'Unggah Logo' })
            ]),
            buatElemen('button', {
              type: 'button',
              className: 'tombol tombol-bahaya',
              onClick: () => {
                nilaiForm.logo_data_uri = '';
                segarkanPratinjauKop();
              }
            }, [
              ikonLucide('trash-2'),
              buatElemen('span', { textContent: 'Hapus Logo' })
            ])
          ]),
          elInfoUkuranLogo
        ])
      ])
    ]),

    buatElemen('div', { style: 'padding-top:14px; border-top:1px solid var(--border-halus); display:flex; justify-content:flex-end;' }, [
      tombolSimpan
    ])
  ]);

  // Kartu Pratinjau Kop Surat Resmi
  const kartuPratinjau = buatElemen('aside', { className: 'kartu kartu-pratinjau-kop' }, [
    buatElemen('div', {}, [
      buatElemen('h2', { className: 'judul-kartu', textContent: 'Pratinjau Kop Surat & Tanda Tangan' }),
      buatElemen('p', {
        className: 'subjudul-auth',
        textContent: 'Tampilan langsung kepala dokumen laporan cetak.'
      })
    ]),
    buatElemen('div', { className: 'kertas-kop' }, [
      buatElemen('div', { className: 'kop-baris' }, [
        elKopLogo,
        buatElemen('div', { className: 'kop-teks' }, [
          elKopDinas,
          elKopSekolah,
          elKopAlamat,
          elKopKontak
        ])
      ]),
      buatElemen('div', { className: 'kop-contoh-isi' }, [
        buatElemen('div', { className: 'kop-judul-dokumen', textContent: 'LAPORAN HASIL ASESMEN (CONTOH)' }),
        buatElemen('div', {
          style: 'font-size:11.5px; color:#64748b; text-align:center;',
          textContent: `KKTP Sekolah Bawaan: ${nilaiForm.kktp_sekolah_default || 75}`
        }),
        buatElemen('div', { className: 'kop-ttd' }, [
          elKopTanggal,
          buatElemen('div', { textContent: 'Kepala Sekolah,' }),
          buatElemen('div', { className: 'kop-ttd-spasi' }),
          elKopNamaKepsek,
          elKopNipKepsek
        ])
      ])
    ])
  ]);

  const kepalaHalaman = buatElemen('header', { className: 'kepala-halaman' }, [
    buatElemen('div', {}, [
      buatElemen('h1', { className: 'judul-halaman', textContent: 'Pengaturan Sekolah' }),
      buatElemen('p', {
        className: 'subjudul-halaman',
        textContent: 'Konfigurasi identitas sekolah, kepala sekolah, format tanggal dokumen, KKTP bawaan, tema default, dan logo kop surat.'
      })
    ])
  ]);

  const tataLetak = buatElemen('div', { className: 'tata-letak-pengaturan' }, [
    formulir,
    kartuPratinjau
  ]);

  wadah.appendChild(kepalaHalaman);
  wadah.appendChild(tataLetak);
  segarkanPratinjauKop();
  segarkanIkon(wadah);
}
