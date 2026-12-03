/**
 * js/pages/master.js
 * Modul Data Master Dasar Tahap 2A:
 * - Dasbor Admin
 * - Tahun Ajaran
 * - Akun Guru & Pengguna (manual, multi-peran, reset sandi, impor massal Excel, unduh akun awal satu kali)
 * - Kelas & Wali Kelas (pembuat cepat rombel & penetapan wali)
 * - Slot & Varian Mapel (muat contoh 11 slot, salin tahun sebelumnya, varian per slot)
 * - Penugasan Guru (pemilih cepat, matriks & beban guru, impor Excel)
 *
 * Catatan hak akses:
 * Pengecekan di frontend bersifat kosmetik; seluruh otorisasi tetap ditegakkan di server.
 */

import { ambilToken, punyaPeran } from '../auth.js';
import { panggilApi } from '../api.js';
import { navigasiKe } from '../router.js';
import {
  bacaFileExcelKeJson,
  bersihkan,
  buatElemen,
  buatKotakPesan,
  ikonLucide,
  labelPeran,
  segarkanIkon,
  tampilkanModal,
  tampilkanToast,
  unduhExcelDariObjek
} from '../ui.js';

const DAFTAR_PERAN_TERSEDIA = ['admin', 'standar_penilaian', 'guru', 'kepsek'];

const TAB_MASTER = [
  { id: 'dasbor', label: 'Dasbor Admin', ikon: 'gauge', khususAdmin: true },
  { id: 'tahun-ajaran', label: 'Tahun Ajaran', ikon: 'calendar', khususAdmin: true },
  { id: 'pengguna', label: 'Akun Guru & Pengguna', ikon: 'users', khususAdmin: true },
  { id: 'kelas', label: 'Kelas & Wali', ikon: 'school', khususAdmin: false },
  { id: 'mapel', label: 'Slot & Varian Mapel', ikon: 'book-open', khususAdmin: false },
  { id: 'penugasan', label: 'Penugasan Guru', ikon: 'clipboard-list', khususAdmin: false }
];

/* ==========================================================================
   PEMBANTU UMUM HALAMAN MASTER
   ========================================================================== */

function buatSel(teks, kelas = '') {
  return buatElemen('td', { className: kelas, textContent: teks === undefined || teks === null ? '' : String(teks) });
}

function tampilkanDialogKonfirmasi({ judul, pesan, labelSetuju = 'Ya, Lanjutkan', bahaya = false, onSetuju }) {
  let sedangProses = false;
  const kotakPesan = buatElemen('div', { className: 'formulir-auth' }, [
    buatElemen('p', { className: 'deskripsi-kartu', textContent: pesan })
  ]);

  const tombolBatal = buatElemen('button', {
    type: 'button',
    className: 'tombol tombol-sekunder',
    onClick: () => modal.tutup()
  }, [buatElemen('span', { textContent: 'Batal' })]);

  const tombolOk = buatElemen('button', {
    type: 'button',
    className: bahaya ? 'tombol tombol-bahaya' : 'tombol tombol-utama',
    onClick: async () => {
      if (sedangProses) return;
      sedangProses = true;
      tombolOk.disabled = true;
      try {
        await onSetuju();
        modal.tutup();
      } catch (err) {
        tampilkanToast(err.message || 'Gagal memproses tindakan.', 'bahaya');
        sedangProses = false;
        tombolOk.disabled = false;
      }
    }
  }, [buatElemen('span', { textContent: labelSetuju })]);

  const modal = tampilkanModal({
    judul,
    isi: kotakPesan,
    kaki: [tombolBatal, tombolOk]
  });
}

function renderStatusMemuat(wadah, teks = 'Memuat data...') {
  bersihkan(wadah);
  wadah.appendChild(
    buatElemen('div', { className: 'keadaan-kosong' }, [
      buatElemen('div', { className: 'pemutar' }),
      buatElemen('p', { textContent: teks })
    ])
  );
}

/**
 * Menampilkan modal satu kali berisi username & kata sandi awal yang baru dibuat.
 * Data sandi awal tidak disimpan di database dalam bentuk terbaca.
 */
function tampilkanModalAkunAwal(daftarAkun, judul = 'Daftar Akun Awal (Satu Kali)') {
  const daftar = Array.isArray(daftarAkun) ? daftarAkun : [daftarAkun];
  const isi = buatElemen('div', { className: 'formulir-auth' });

  isi.appendChild(
    buatKotakPesan(
      'peringatan',
      'Kata sandi awal ini hanya ditampilkan SATU KALI dan tidak disimpan dalam bentuk terbaca di server. Simpan atau unduh Excel sekarang untuk dibagikan ke guru.'
    )
  );

  if (daftar.length === 1) {
    const akun = daftar[0];
    isi.appendChild(
      buatElemen('div', { className: 'grup-input' }, [
        buatElemen('span', { className: 'label-input', textContent: `${akun.nama_lengkap} (${akun.peran})` }),
        buatElemen('span', { className: 'keterangan-input', textContent: `Username: ${akun.username}${akun.nip ? ` · NIP: ${akun.nip}` : ''}` })
      ])
    );
    isi.appendChild(
      buatElemen('div', { className: 'kotak-sandi-sekali' }, [
        buatElemen('div', {}, [
          buatElemen('div', { className: 'keterangan-input', textContent: 'Kata Sandi Awal' }),
          buatElemen('div', { className: 'sandi-monospasi', textContent: akun.password_awal })
        ]),
        buatElemen('button', {
          type: 'button',
          className: 'tombol tombol-sekunder',
          onClick: async () => {
            try {
              await navigator.clipboard.writeText(`Username: ${akun.username}\nKata Sandi Awal: ${akun.password_awal}`);
              tampilkanToast('Username dan kata sandi awal disalin.', 'sukses');
            } catch {
              tampilkanToast('Gagal menyalin otomatis. Catat kata sandi secara manual.', 'info');
            }
          }
        }, [
          ikonLucide('copy'),
          buatElemen('span', { textContent: 'Salin' })
        ])
      ])
    );
  } else {
    const tbody = buatElemen('tbody');
    for (const a of daftar) {
      tbody.appendChild(
        buatElemen('tr', {}, [
          buatSel(a.nama_lengkap),
          buatSel(a.username, 'angka-tabular'),
          buatSel(a.peran),
          buatSel(a.password_awal, 'angka-tabular')
        ])
      );
    }
    isi.appendChild(
      buatElemen('div', { className: 'pembungkus-tabel' }, [
        buatElemen('table', { className: 'tabel-data' }, [
          buatElemen('thead', {}, [
            buatElemen('tr', {}, [
              buatElemen('th', { textContent: 'Nama Lengkap' }),
              buatElemen('th', { textContent: 'Username' }),
              buatElemen('th', { textContent: 'Peran' }),
              buatElemen('th', { textContent: 'Kata Sandi Awal' })
            ])
          ]),
          tbody
        ])
      ])
    );
  }

  const tombolUnduh = buatElemen('button', {
    type: 'button',
    className: 'tombol tombol-utama',
    onClick: () => {
      try {
        const barisExcel = daftar.map((a) => ({
          nama_lengkap: a.nama_lengkap,
          nip: a.nip || '',
          username: a.username,
          peran: a.peran,
          password_awal: a.password_awal,
          catatan: 'Wajib ganti kata sandi saat login pertama'
        }));
        unduhExcelDariObjek('daftar_akun_awal_enilai.xlsx', 'Akun Awal', barisExcel);
        tampilkanToast('Berkas Excel daftar akun awal berhasil diunduh.', 'sukses');
      } catch (err) {
        tampilkanToast(err.message || 'Gagal membuat berkas Excel.', 'bahaya');
      }
    }
  }, [
    ikonLucide('download'),
    buatElemen('span', { textContent: 'Unduh Excel Akun Awal' })
  ]);

  const tombolTutup = buatElemen('button', {
    type: 'button',
    className: 'tombol tombol-sekunder',
    onClick: () => modal.tutup()
  }, [buatElemen('span', { textContent: 'Saya Sudah Menyimpannya' })]);

  const modal = tampilkanModal({
    judul,
    isi,
    kaki: [tombolUnduh, tombolTutup],
    lebar: daftar.length > 1
  });
}

/* ==========================================================================
   1. TAB DASBOR ADMIN
   ========================================================================== */

async function renderTabDasbor(wadah) {
  renderStatusMemuat(wadah, 'Memuat ringkasan data master...');
  try {
    const ring = await panggilApi('ambilRingkasanDasborAdmin', {}, ambilToken());
    bersihkan(wadah);

    const taNama = ring.tahun_ajaran_aktif ? ring.tahun_ajaran_aktif.nama : 'Belum ada TA aktif';
    const belumLengkap = Number(ring.penugasan_belum_lengkap) || 0;
    const totalWajib = Number(ring.total_kombinasi_penugasan) || 0;

    const gridKpi = buatElemen('div', { className: 'grid-kpi' }, [
      buatElemen('article', { className: 'kartu-kpi' }, [
        buatElemen('span', { className: 'label-kpi', textContent: 'Pengguna Aktif' }),
        buatElemen('span', { className: 'nilai-kpi angka-tabular', textContent: String(ring.jumlah_pengguna_aktif || 0) }),
        buatElemen('span', { className: 'keterangan-kpi', textContent: `Tahun ajaran aktif: ${taNama}` })
      ]),
      buatElemen('article', { className: 'kartu-kpi' }, [
        buatElemen('span', { className: 'label-kpi', textContent: 'Rombel / Kelas' }),
        buatElemen('span', { className: 'nilai-kpi angka-tabular', textContent: String(ring.jumlah_kelas || 0) }),
        buatElemen('span', { className: 'keterangan-kpi', textContent: 'Kelas aktif tingkat 7–9' })
      ]),
      buatElemen('article', { className: 'kartu-kpi' }, [
        buatElemen('span', { className: 'label-kpi', textContent: 'Slot Mapel Aktif' }),
        buatElemen('span', { className: 'nilai-kpi angka-tabular', textContent: String(ring.jumlah_slot_mapel || 0) }),
        buatElemen('span', { className: 'keterangan-kpi', textContent: 'Total slot mapel lintas tingkat' })
      ]),
      buatElemen('article', { className: 'kartu-kpi' }, [
        buatElemen('span', { className: 'label-kpi', textContent: 'Penugasan Belum Lengkap' }),
        buatElemen('span', {
          className: `nilai-kpi angka-tabular ${belumLengkap > 0 ? 'teks-status-peringatan' : 'teks-status-sukses'}`,
          textContent: String(belumLengkap)
        }),
        buatElemen('span', {
          className: 'keterangan-kpi',
          textContent: totalWajib > 0 ? `Dari ${totalWajib} kombinasi varian × kelas` : 'Belum ada kombinasi kelas dan mapel'
        })
      ])
    ]);

    const kartuNavigasi = buatElemen('article', { className: 'kartu' }, [
      buatElemen('div', { className: 'kepala-kartu' }, [
        buatElemen('div', {}, [
          buatElemen('p', { className: 'kicker-kartu', textContent: 'Urutan Persiapan Sekolah' }),
          buatElemen('h2', { className: 'judul-kartu', textContent: 'Kelola Data Master Dasar' })
        ])
      ]),
      buatElemen('p', {
        className: 'deskripsi-kartu',
        textContent: 'Siapkan Tahun Ajaran aktif, akun guru & staf, daftar kelas beserta wali kelas, slot & varian mata pelajaran, lalu lengkapi penugasan mengajar guru sebelum kegiatan asesmen dimulai.'
      }),
      buatElemen('div', { className: 'daftar-tautan-kartu' }, [
        buatElemen('button', {
          type: 'button',
          className: 'tombol tombol-utama',
          onClick: () => navigasiKe('#master/tahun-ajaran')
        }, [ikonLucide('calendar'), buatElemen('span', { textContent: '1. Tahun Ajaran' })]),
        buatElemen('button', {
          type: 'button',
          className: 'tombol tombol-sekunder',
          onClick: () => navigasiKe('#master/pengguna')
        }, [ikonLucide('users'), buatElemen('span', { textContent: '2. Akun Guru' })]),
        buatElemen('button', {
          type: 'button',
          className: 'tombol tombol-sekunder',
          onClick: () => navigasiKe('#master/kelas')
        }, [ikonLucide('school'), buatElemen('span', { textContent: '3. Kelas & Wali' })]),
        buatElemen('button', {
          type: 'button',
          className: 'tombol tombol-sekunder',
          onClick: () => navigasiKe('#master/mapel')
        }, [ikonLucide('book-open'), buatElemen('span', { textContent: '4. Slot Mapel' })]),
        buatElemen('button', {
          type: 'button',
          className: 'tombol tombol-sekunder',
          onClick: () => navigasiKe('#master/penugasan')
        }, [ikonLucide('clipboard-list'), buatElemen('span', { textContent: '5. Penugasan Guru' })])
      ])
    ]);

    wadah.appendChild(gridKpi);
    wadah.appendChild(kartuNavigasi);
    segarkanIkon(wadah);
  } catch (err) {
    bersihkan(wadah);
    wadah.appendChild(buatKotakPesan('bahaya', err.message || 'Gagal memuat dasbor admin.'));
    segarkanIkon(wadah);
  }
}

/* ==========================================================================
   2. TAB TAHUN AJARAN
   ========================================================================== */

async function renderTabTahunAjaran(wadah) {
  renderStatusMemuat(wadah, 'Memuat daftar tahun ajaran...');
  let daftarTa = [];

  async function muatUlang() {
    const res = await panggilApi('ambilTahunAjaran', {}, ambilToken());
    daftarTa = res.daftar || [];
    gambar();
  }

  function bukaModalTa(itemEdit = null) {
    const inputNama = buatElemen('input', {
      type: 'text',
      className: 'kontrol-input',
      placeholder: 'Contoh: 2026/2027',
      value: itemEdit ? itemEdit.nama : ''
    });
    const wadahPesan = buatElemen('div');
    const isi = buatElemen('div', { className: 'formulir-auth' }, [
      wadahPesan,
      buatElemen('div', { className: 'grup-input' }, [
        buatElemen('label', { className: 'label-input', textContent: 'Nama Tahun Ajaran' }),
        inputNama,
        buatElemen('span', {
          className: 'keterangan-input',
          textContent: 'Gunakan format dua tahun berurutan dipisah garis miring, misalnya 2026/2027.'
        })
      ])
    ]);

    const btnSimpan = buatElemen('button', {
      type: 'button',
      className: 'tombol tombol-utama',
      onClick: async () => {
        bersihkan(wadahPesan);
        const nama = inputNama.value.trim();
        const cocok = /^(\d{4})\/(\d{4})$/.exec(nama);
        if (!cocok || parseInt(cocok[2], 10) !== parseInt(cocok[1], 10) + 1) {
          wadahPesan.appendChild(buatKotakPesan('bahaya', 'Format tahun ajaran harus "YYYY/YYYY" yang berurutan (misalnya 2026/2027).'));
          segarkanIkon(wadahPesan);
          return;
        }
        btnSimpan.disabled = true;
        try {
          const res = await panggilApi('simpanTahunAjaran', {
            id_ta: itemEdit ? itemEdit.id_ta : '',
            nama
          }, ambilToken());
          daftarTa = res.daftar || [];
          modal.tutup();
          tampilkanToast('Tahun ajaran berhasil disimpan.', 'sukses');
          gambar();
        } catch (err) {
          wadahPesan.appendChild(buatKotakPesan('bahaya', err.message || 'Gagal menyimpan tahun ajaran.'));
          segarkanIkon(wadahPesan);
          btnSimpan.disabled = false;
        }
      }
    }, [buatElemen('span', { textContent: 'Simpan' })]);

    const modal = tampilkanModal({
      judul: itemEdit ? 'Ubah Tahun Ajaran' : 'Tambah Tahun Ajaran',
      isi,
      kaki: [
        buatElemen('button', {
          type: 'button',
          className: 'tombol tombol-sekunder',
          onClick: () => modal.tutup()
        }, [buatElemen('span', { textContent: 'Batal' })]),
        btnSimpan
      ]
    });
    inputNama.focus();
  }

  function gambar() {
    bersihkan(wadah);

    const bilahAlat = buatElemen('div', { className: 'bilah-alat' }, [
      buatElemen('div', { className: 'kelompok-filter' }, [
        buatElemen('span', {
          className: 'keterangan-input',
          textContent: 'Semua data kelas, mapel, dan penugasan terikat pada Tahun Ajaran yang dipilih atau aktif.'
        })
      ]),
      buatElemen('div', { className: 'kelompok-aksi' }, [
        buatElemen('button', {
          type: 'button',
          className: 'tombol tombol-utama',
          onClick: () => bukaModalTa(null)
        }, [ikonLucide('plus'), buatElemen('span', { textContent: 'Tambah Tahun Ajaran' })])
      ])
    ]);

    const tbody = buatElemen('tbody');
    if (daftarTa.length === 0) {
      tbody.appendChild(
        buatElemen('tr', {}, [
          buatElemen('td', { colSpan: 3, textContent: 'Belum ada tahun ajaran. Klik "Tambah Tahun Ajaran" untuk memulai.' })
        ])
      );
    } else {
      for (const ta of daftarTa) {
        const aksi = buatElemen('div', { className: 'aksi-baris' }, [
          buatElemen('button', {
            type: 'button',
            className: 'tombol tombol-sekunder tombol-kecil',
            onClick: () => bukaModalTa(ta)
          }, [ikonLucide('pencil'), buatElemen('span', { textContent: 'Ubah Nama' })])
        ]);

        if (!ta.aktif) {
          aksi.appendChild(
            buatElemen('button', {
              type: 'button',
              className: 'tombol tombol-utama tombol-kecil',
              onClick: () => {
                tampilkanDialogKonfirmasi({
                  judul: 'Aktifkan Tahun Ajaran',
                  pesan: `Tetapkan Tahun Ajaran ${ta.nama} sebagai Tahun Ajaran aktif sekolah?`,
                  labelSetuju: 'Ya, Aktifkan',
                  onSetuju: async () => {
                    const res = await panggilApi('aktifkanTahunAjaran', { id_ta: ta.id_ta }, ambilToken());
                    daftarTa = res.daftar || [];
                    tampilkanToast(`Tahun ajaran ${ta.nama} kini aktif.`, 'sukses');
                    gambar();
                  }
                });
              }
            }, [ikonLucide('check'), buatElemen('span', { textContent: 'Aktifkan' })])
          );
        }

        if (ta.status_tutup !== 'ditutup') {
          aksi.appendChild(
            buatElemen('button', {
              type: 'button',
              className: 'tombol tombol-sekunder tombol-kecil',
              onClick: () => navigasiKe('#tutup-tahun')
            }, [ikonLucide('folder-lock'), buatElemen('span', { textContent: 'Tutup TA' })])
          );
        }

        const statusTeks = ta.status_tutup === 'ditutup'
          ? `Ditutup (${ta.ditutup_pada || '-'})`
          : (ta.aktif ? 'Aktif' : 'Tidak Aktif');

        tbody.appendChild(
          buatElemen('tr', {}, [
            buatSel(ta.nama),
            buatElemen('td', {}, [
              buatElemen('span', {
                className: ta.status_tutup === 'ditutup'
                  ? 'teks-status-peringatan'
                  : (ta.aktif ? 'teks-status-sukses' : 'keterangan-input'),
                textContent: statusTeks
              })
            ]),
            buatElemen('td', {}, [aksi])
          ])
        );
      }
    }

    const tabel = buatElemen('div', { className: 'pembungkus-tabel' }, [
      buatElemen('table', { className: 'tabel-data' }, [
        buatElemen('thead', {}, [
          buatElemen('tr', {}, [
            buatElemen('th', { textContent: 'Tahun Ajaran' }),
            buatElemen('th', { textContent: 'Status' }),
            buatElemen('th', { textContent: 'Aksi' })
          ])
        ]),
        tbody
      ])
    ]);

    wadah.appendChild(bilahAlat);
    wadah.appendChild(tabel);
    segarkanIkon(wadah);
  }

  try {
    await muatUlang();
  } catch (err) {
    bersihkan(wadah);
    wadah.appendChild(buatKotakPesan('bahaya', err.message || 'Gagal memuat tahun ajaran.'));
    segarkanIkon(wadah);
  }
}

/* ==========================================================================
   3. TAB AKUN GURU & PENGGUNA
   ========================================================================== */

async function renderTabPengguna(wadah) {
  renderStatusMemuat(wadah, 'Memuat daftar akun pengguna...');
  let daftarPengguna = [];
  let kataCari = '';
  let filterPeran = '';
  let filterStatus = '';

  async function muatUlang() {
    const res = await panggilApi('ambilDaftarPengguna', {}, ambilToken());
    daftarPengguna = res.daftar || [];
    gambar();
  }

  function buatPemilihPeran(peranAwal = ['guru']) {
    const dipilih = new Set(peranAwal);
    const kotak = buatElemen('div', { className: 'daftar-centang' });
    const referensiInput = [];

    for (const kode of DAFTAR_PERAN_TERSEDIA) {
      const cb = buatElemen('input', {
        type: 'checkbox',
        value: kode,
        checked: dipilih.has(kode)
      });
      referensiInput.push(cb);
      kotak.appendChild(
        buatElemen('label', { className: 'item-centang' }, [
          cb,
          buatElemen('span', { textContent: labelPeran(kode) })
        ])
      );
    }

    return {
      elemen: kotak,
      ambilNilai: () => referensiInput.filter((cb) => cb.checked).map((cb) => cb.value)
    };
  }

  function bukaModalTambahAtauUbah(penggunaEdit = null) {
    const modeUbah = Boolean(penggunaEdit);
    const inputNama = buatElemen('input', {
      type: 'text',
      className: 'kontrol-input',
      placeholder: 'Contoh: Budi Santoso, S.Pd.',
      value: penggunaEdit ? penggunaEdit.nama_lengkap : ''
    });
    const inputNip = buatElemen('input', {
      type: 'text',
      className: 'kontrol-input',
      placeholder: 'Opsional',
      value: penggunaEdit ? (penggunaEdit.nip || '') : ''
    });
    const inputUsername = buatElemen('input', {
      type: 'text',
      className: 'kontrol-input',
      placeholder: 'Kosongkan untuk dibuat otomatis dari nama',
      value: penggunaEdit ? penggunaEdit.username : '',
      disabled: modeUbah
    });

    const pemilihPeran = buatPemilihPeran(penggunaEdit ? penggunaEdit.peran_asli : ['guru']);
    const wadahPesan = buatElemen('div');

    const isi = buatElemen('div', { className: 'formulir-auth' }, [
      wadahPesan,
      buatElemen('div', { className: 'grup-input' }, [
        buatElemen('label', { className: 'label-input', textContent: 'Nama Lengkap' }),
        inputNama
      ]),
      buatElemen('div', { className: 'grid-dua-kolom' }, [
        buatElemen('div', { className: 'grup-input' }, [
          buatElemen('label', { className: 'label-input', textContent: 'NIP' }),
          inputNip
        ]),
        buatElemen('div', { className: 'grup-input' }, [
          buatElemen('label', { className: 'label-input', textContent: 'Username' }),
          inputUsername,
          !modeUbah
            ? buatElemen('span', { className: 'keterangan-input', textContent: 'Kosongkan bila ingin dibuat otomatis.' })
            : null
        ])
      ]),
      buatElemen('div', { className: 'grup-input' }, [
        buatElemen('label', { className: 'label-input', textContent: 'Peran Pengguna (boleh lebih dari satu)' }),
        pemilihPeran.elemen,
        buatElemen('span', {
          className: 'keterangan-input',
          textContent: 'Admin otomatis memiliki hak Standar Penilaian, Guru, dan Kepala Sekolah. Standar Penilaian otomatis memiliki hak Guru dan Kepala Sekolah.'
        })
      ])
    ]);

    const btnSimpan = buatElemen('button', {
      type: 'button',
      className: 'tombol tombol-utama',
      onClick: async () => {
        bersihkan(wadahPesan);
        const nama_lengkap = inputNama.value.trim();
        const nip = inputNip.value.trim();
        const username = inputUsername.value.trim().toLowerCase();
        const peran = pemilihPeran.ambilNilai();

        if (!nama_lengkap || peran.length === 0) {
          wadahPesan.appendChild(buatKotakPesan('bahaya', 'Nama lengkap dan minimal satu peran wajib diisi.'));
          segarkanIkon(wadahPesan);
          return;
        }

        btnSimpan.disabled = true;
        try {
          if (modeUbah) {
            await panggilApi('ubahPengguna', {
              id_pengguna: penggunaEdit.id_pengguna,
              nama_lengkap,
              nip,
              peran
            }, ambilToken());
            modal.tutup();
            tampilkanToast('Data pengguna berhasil diperbarui.', 'sukses');
            await muatUlang();
          } else {
            const res = await panggilApi('tambahPengguna', {
              nama_lengkap,
              nip,
              username,
              peran
            }, ambilToken());
            modal.tutup();
            tampilkanToast('Akun pengguna baru berhasil dibuat.', 'sukses');
            await muatUlang();
            if (res && res.akun_awal) {
              tampilkanModalAkunAwal(res.akun_awal, 'Akun Pengguna Baru Berhasil Dibuat');
            }
          }
        } catch (err) {
          wadahPesan.appendChild(buatKotakPesan('bahaya', err.message || 'Gagal menyimpan data pengguna.'));
          segarkanIkon(wadahPesan);
          btnSimpan.disabled = false;
        }
      }
    }, [buatElemen('span', { textContent: modeUbah ? 'Simpan Perubahan' : 'Buat Akun' })]);

    const modal = tampilkanModal({
      judul: modeUbah ? `Ubah Akun: ${penggunaEdit.nama_lengkap}` : 'Tambah Akun Guru / Pengguna',
      isi,
      kaki: [
        buatElemen('button', {
          type: 'button',
          className: 'tombol tombol-sekunder',
          onClick: () => modal.tutup()
        }, [buatElemen('span', { textContent: 'Batal' })]),
        btnSimpan
      ]
    });
    inputNama.focus();
  }

  function bukaModalImporPengguna() {
    let barisTervalidasi = [];
    let jumlahBermasalah = 0;

    const wadahPratinjau = buatElemen('div', { className: 'formulir-auth' });
    const btnImpor = buatElemen('button', {
      type: 'button',
      className: 'tombol tombol-utama',
      disabled: true,
      onClick: async () => {
        if (barisTervalidasi.length === 0 || jumlahBermasalah > 0) return;
        btnImpor.disabled = true;
        try {
          const payload = barisTervalidasi.map((b) => ({
            nomor_baris: b.nomor_baris,
            nama_lengkap: b.nama_lengkap,
            nip: b.nip,
            username: b.username,
            peran: b.peran
          }));
          const res = await panggilApi('imporPenggunaMassal', { baris: payload }, ambilToken());
          modal.tutup();
          tampilkanToast(`${res.jumlah_tersimpan} akun berhasil diimpor.`, 'sukses');
          await muatUlang();
          if (res && res.akun_awal) {
            tampilkanModalAkunAwal(res.akun_awal, 'Daftar Akun Awal Hasil Impor');
          }
        } catch (err) {
          bersihkan(wadahPratinjau);
          wadahPratinjau.appendChild(buatKotakPesan('bahaya', err.message || 'Impor gagal diproses.'));
          segarkanIkon(wadahPratinjau);
          btnImpor.disabled = false;
        }
      }
    }, [
      ikonLucide('upload'),
      buatElemen('span', { textContent: 'Impor Semua Baris Valid' })
    ]);

    const inputFile = buatElemen('input', {
      type: 'file',
      className: 'kontrol-input',
      accept: '.xlsx,.xls,.csv',
      onChange: async (e) => {
        const file = e.target.files && e.target.files[0];
        if (!file) return;
        bersihkan(wadahPratinjau);
        barisTervalidasi = [];
        jumlahBermasalah = 0;
        btnImpor.disabled = true;

        try {
          const mentah = await bacaFileExcelKeJson(file);
          if (!mentah || mentah.length === 0) {
            wadahPratinjau.appendChild(buatKotakPesan('peringatan', 'Berkas kosong. Isi minimal 1 baris data setelah baris judul kolom.'));
            segarkanIkon(wadahPratinjau);
            return;
          }

          const usernameSudahAda = new Set(daftarPengguna.map((u) => u.username.toLowerCase()));
          const usernameDalamFile = new Set();

          barisTervalidasi = mentah.map((row, idx) => {
            const nomor_baris = idx + 2;
            const nama_lengkap = String(
              row.nama_lengkap ?? row['Nama Lengkap'] ?? row.nama ?? row.Nama ?? ''
            ).trim();
            const nip = String(row.nip ?? row.NIP ?? '').trim();
            const username = String(row.username ?? row.Username ?? '').trim().toLowerCase();
            const peranRaw = String(row.peran ?? row.Peran ?? '').trim();
            const daftarPeran = peranRaw
              .split(/[,;]+/)
              .map((p) => p.trim().toLowerCase())
              .filter(Boolean);

            const galat = [];
            if (!nama_lengkap) galat.push('Nama lengkap kosong');
            if (daftarPeran.length === 0) {
              galat.push('Peran kosong');
            } else {
              const peranTakKenal = daftarPeran.filter((p) => !DAFTAR_PERAN_TERSEDIA.includes(p));
              if (peranTakKenal.length > 0) {
                galat.push(`Peran tidak dikenal: ${peranTakKenal.join(', ')}`);
              }
            }
            if (username) {
              if (!/^[a-z0-9._-]{3,40}$/.test(username)) {
                galat.push('Username harus 3–40 karakter huruf kecil/angka/._-');
              } else if (usernameSudahAda.has(username)) {
                galat.push(`Username "${username}" sudah terdaftar`);
              } else if (usernameDalamFile.has(username)) {
                galat.push(`Username "${username}" duplikat di berkas`);
              } else {
                usernameDalamFile.add(username);
              }
            }

            return {
              nomor_baris,
              nama_lengkap,
              nip,
              username,
              peran: daftarPeran.join(','),
              galat
            };
          });

          jumlahBermasalah = barisTervalidasi.filter((b) => b.galat.length > 0).length;

          if (jumlahBermasalah > 0) {
            wadahPratinjau.appendChild(
              buatKotakPesan(
                'bahaya',
                `Ditemukan ${jumlahBermasalah} baris bermasalah dari ${barisTervalidasi.length} baris. Prinsip semua atau tidak sama sekali: perbaiki berkas lalu unggah ulang.`
              )
            );
          } else {
            wadahPratinjau.appendChild(
              buatKotakPesan(
                'sukses',
                `Seluruh ${barisTervalidasi.length} baris valid dan siap diimpor. Kata sandi awal acak akan dibuat per akun.`
              )
            );
          }

          const tbody = buatElemen('tbody');
          for (const b of barisTervalidasi) {
            const adaGalat = b.galat.length > 0;
            tbody.appendChild(
              buatElemen('tr', { className: adaGalat ? 'baris-bermasalah' : '' }, [
                buatSel(String(b.nomor_baris), 'angka-tabular'),
                buatSel(b.nama_lengkap || '—'),
                buatSel(b.nip || '—', 'angka-tabular'),
                buatSel(b.username || '(otomatis)', 'angka-tabular'),
                buatSel(b.peran || '—'),
                buatElemen('td', {}, [
                  buatElemen('span', {
                    className: adaGalat ? 'teks-status-bahaya' : 'teks-status-sukses',
                    textContent: adaGalat ? b.galat.join('; ') : 'Valid'
                  })
                ])
              ])
            );
          }

          wadahPratinjau.appendChild(
            buatElemen('div', { className: 'pembungkus-tabel' }, [
              buatElemen('table', { className: 'tabel-data' }, [
                buatElemen('thead', {}, [
                  buatElemen('tr', {}, [
                    buatElemen('th', { textContent: 'Baris' }),
                    buatElemen('th', { textContent: 'Nama Lengkap' }),
                    buatElemen('th', { textContent: 'NIP' }),
                    buatElemen('th', { textContent: 'Username' }),
                    buatElemen('th', { textContent: 'Peran' }),
                    buatElemen('th', { textContent: 'Pemeriksaan' })
                  ])
                ]),
                tbody
              ])
            ])
          );

          btnImpor.disabled = jumlahBermasalah > 0 || barisTervalidasi.length === 0;
          segarkanIkon(wadahPratinjau);
        } catch (err) {
          wadahPratinjau.appendChild(buatKotakPesan('bahaya', err.message || 'Gagal membaca berkas Excel/CSV.'));
          segarkanIkon(wadahPratinjau);
        }
      }
    });

    const isi = buatElemen('div', { className: 'formulir-auth' }, [
      buatKotakPesan(
        'info',
        'Kolom yang diperlukan: nama_lengkap, nip (opsional), username (opsional — dibuat otomatis jika kosong), peran (pisah koma: guru, standar_penilaian, kepsek, admin).'
      ),
      buatElemen('div', { className: 'kelompok-aksi' }, [
        buatElemen('button', {
          type: 'button',
          className: 'tombol tombol-sekunder',
          onClick: () => {
            try {
              unduhExcelDariObjek('template_impor_guru_enilai.xlsx', 'Template Akun', [
                { nama_lengkap: 'Budi Santoso, S.Pd.', nip: '199001012020121001', username: '', peran: 'guru' },
                { nama_lengkap: 'Dewi Lestari, M.Pd.', nip: '', username: 'dewi.lestari', peran: 'guru,standar_penilaian' }
              ]);
            } catch (err) {
              tampilkanToast(err.message || 'Gagal mengunduh template.', 'bahaya');
            }
          }
        }, [ikonLucide('download'), buatElemen('span', { textContent: 'Unduh Template Excel' })])
      ]),
      buatElemen('div', { className: 'grup-input' }, [
        buatElemen('label', { className: 'label-input', textContent: 'Pilih Berkas Excel (.xlsx / .xls) atau CSV' }),
        inputFile
      ]),
      wadahPratinjau
    ]);

    const modal = tampilkanModal({
      judul: 'Impor Massal Akun Guru & Pengguna',
      isi,
      kaki: [
        buatElemen('button', {
          type: 'button',
          className: 'tombol tombol-sekunder',
          onClick: () => modal.tutup()
        }, [buatElemen('span', { textContent: 'Tutup' })]),
        btnImpor
      ],
      lebar: true
    });
  }

  function gambar() {
    bersihkan(wadah);

    const hasilFilter = daftarPengguna.filter((u) => {
      if (filterPeran && !(u.peran_asli || []).includes(filterPeran)) return false;
      if (filterStatus && u.status !== filterStatus) return false;
      if (kataCari) {
        const q = kataCari.toLowerCase();
        const cocok =
          u.nama_lengkap.toLowerCase().includes(q) ||
          u.username.toLowerCase().includes(q) ||
          (u.nip || '').toLowerCase().includes(q);
        if (!cocok) return false;
      }
      return true;
    });

    const inputCari = buatElemen('input', {
      type: 'search',
      className: 'kontrol-input input-cari',
      placeholder: 'Cari nama, username, atau NIP...',
      value: kataCari,
      onInput: (e) => {
        kataCari = e.target.value;
        perbaruiIsiTabel();
      }
    });

    const selectPeran = buatElemen('select', {
      className: 'kontrol-input',
      onChange: (e) => {
        filterPeran = e.target.value;
        gambar();
      }
    }, [
      buatElemen('option', { value: '', textContent: 'Semua Peran', selected: filterPeran === '' }),
      ...DAFTAR_PERAN_TERSEDIA.map((p) =>
        buatElemen('option', { value: p, textContent: labelPeran(p), selected: filterPeran === p })
      )
    ]);

    const selectStatus = buatElemen('select', {
      className: 'kontrol-input',
      onChange: (e) => {
        filterStatus = e.target.value;
        gambar();
      }
    }, [
      buatElemen('option', { value: '', textContent: 'Semua Status', selected: filterStatus === '' }),
      buatElemen('option', { value: 'aktif', textContent: 'Aktif', selected: filterStatus === 'aktif' }),
      buatElemen('option', { value: 'nonaktif', textContent: 'Nonaktif', selected: filterStatus === 'nonaktif' })
    ]);

    const bilahAlat = buatElemen('div', { className: 'bilah-alat' }, [
      buatElemen('div', { className: 'kelompok-filter' }, [inputCari, selectPeran, selectStatus]),
      buatElemen('div', { className: 'kelompok-aksi' }, [
        buatElemen('button', {
          type: 'button',
          className: 'tombol tombol-sekunder',
          onClick: bukaModalImporPengguna
        }, [ikonLucide('file-spreadsheet'), buatElemen('span', { textContent: 'Impor Excel/CSV' })]),
        buatElemen('button', {
          type: 'button',
          className: 'tombol tombol-utama',
          onClick: () => bukaModalTambahAtauUbah(null)
        }, [ikonLucide('user-plus'), buatElemen('span', { textContent: 'Tambah Akun' })])
      ])
    ]);

    const tbody = buatElemen('tbody');

    function perbaruiIsiTabel() {
      bersihkan(tbody);
      const daftarTampil = daftarPengguna.filter((u) => {
        if (filterPeran && !(u.peran_asli || []).includes(filterPeran)) return false;
        if (filterStatus && u.status !== filterStatus) return false;
        if (kataCari) {
          const q = kataCari.toLowerCase();
          return (
            u.nama_lengkap.toLowerCase().includes(q) ||
            u.username.toLowerCase().includes(q) ||
            (u.nip || '').toLowerCase().includes(q)
          );
        }
        return true;
      });

      if (daftarTampil.length === 0) {
        tbody.appendChild(
          buatElemen('tr', {}, [
            buatElemen('td', { colSpan: 5, textContent: 'Tidak ada akun pengguna yang sesuai dengan filter.' })
          ])
        );
        return;
      }

      for (const u of daftarTampil) {
        const selNama = buatElemen('td', {}, [
          buatElemen('div', { textContent: u.nama_lengkap }),
          u.nip ? buatElemen('div', { className: 'keterangan-input angka-tabular', textContent: `NIP ${u.nip}` }) : null
        ]);

        const peranTeks = (u.peran_asli || []).map(labelPeran).join(', ');
        const selStatus = buatElemen('td', {}, [
          buatElemen('div', {
            className: u.status === 'aktif' ? 'teks-status-sukses' : 'teks-status-bahaya',
            textContent: u.status === 'aktif' ? 'Aktif' : 'Nonaktif'
          }),
          u.wajib_ganti_password
            ? buatElemen('div', { className: 'keterangan-input', textContent: 'Wajib ganti sandi' })
            : null
        ]);

        const akanStatus = u.status === 'aktif' ? 'nonaktif' : 'aktif';
        const aksi = buatElemen('div', { className: 'aksi-baris' }, [
          buatElemen('button', {
            type: 'button',
            className: 'tombol tombol-sekunder tombol-kecil',
            onClick: () => bukaModalTambahAtauUbah(u)
          }, [ikonLucide('pencil'), buatElemen('span', { textContent: 'Ubah' })]),
          buatElemen('button', {
            type: 'button',
            className: 'tombol tombol-sekunder tombol-kecil',
            onClick: () => {
              tampilkanDialogKonfirmasi({
                judul: 'Reset Kata Sandi Pengguna',
                pesan: `Buat kata sandi awal acak baru untuk "${u.nama_lengkap}" (${u.username})? Pengguna wajib menggantinya saat masuk berikutnya.`,
                labelSetuju: 'Reset Kata Sandi',
                onSetuju: async () => {
                  const res = await panggilApi('resetPasswordPengguna', { id_pengguna: u.id_pengguna }, ambilToken());
                  await muatUlang();
                  if (res && res.akun_awal) {
                    tampilkanModalAkunAwal(res.akun_awal, 'Kata Sandi Awal Baru');
                  }
                }
              });
            }
          }, [ikonLucide('key-round'), buatElemen('span', { textContent: 'Reset Sandi' })]),
          buatElemen('button', {
            type: 'button',
            className: u.status === 'aktif' ? 'tombol tombol-bahaya tombol-kecil' : 'tombol tombol-sekunder tombol-kecil',
            onClick: () => {
              tampilkanDialogKonfirmasi({
                judul: u.status === 'aktif' ? 'Nonaktifkan Akun' : 'Aktifkan Akun',
                pesan: `${u.status === 'aktif' ? 'Nonaktifkan' : 'Aktifkan kembali'} akun "${u.nama_lengkap}" (${u.username})?`,
                labelSetuju: u.status === 'aktif' ? 'Nonaktifkan' : 'Aktifkan',
                bahaya: u.status === 'aktif',
                onSetuju: async () => {
                  await panggilApi('ubahStatusPengguna', { id_pengguna: u.id_pengguna, status: akanStatus }, ambilToken());
                  tampilkanToast(`Status akun "${u.username}" diperbarui menjadi ${akanStatus}.`, 'sukses');
                  await muatUlang();
                }
              });
            }
          }, [buatElemen('span', { textContent: u.status === 'aktif' ? 'Nonaktifkan' : 'Aktifkan' })])
        ]);

        tbody.appendChild(
          buatElemen('tr', {}, [
            selNama,
            buatSel(u.username, 'angka-tabular'),
            buatSel(peranTeks),
            selStatus,
            buatElemen('td', {}, [aksi])
          ])
        );
      }
      segarkanIkon(tbody);
    }

    perbaruiIsiTabel();

    const pembungkus = buatElemen('div', { className: 'pembungkus-tabel' }, [
      buatElemen('table', { className: 'tabel-data' }, [
        buatElemen('thead', {}, [
          buatElemen('tr', {}, [
            buatElemen('th', { textContent: 'Nama & NIP' }),
            buatElemen('th', { textContent: 'Username' }),
            buatElemen('th', { textContent: 'Peran Akun' }),
            buatElemen('th', { textContent: 'Status' }),
            buatElemen('th', { textContent: 'Aksi' })
          ])
        ]),
        tbody
      ])
    ]);

    wadah.appendChild(bilahAlat);
    wadah.appendChild(
      buatElemen('p', {
        className: 'keterangan-input',
        style: 'margin: 0 0 12px;',
        textContent: `Menampilkan ${hasilFilter.length} dari ${daftarPengguna.length} akun terdaftar.`
      })
    );
    wadah.appendChild(pembungkus);
    segarkanIkon(wadah);
  }

  try {
    await muatUlang();
  } catch (err) {
    bersihkan(wadah);
    wadah.appendChild(buatKotakPesan('bahaya', err.message || 'Gagal memuat daftar pengguna.'));
    segarkanIkon(wadah);
  }
}

/* ==========================================================================
   4. TAB KELAS & WALI KELAS
   ========================================================================== */

async function renderTabKelas(wadah, adalahAdmin) {
  renderStatusMemuat(wadah, 'Memuat data kelas dan wali kelas...');
  let daftarTa = [];
  let idTaAktif = '';
  let daftarKelas = [];
  let daftarGuru = [];
  let filterTingkat = '';

  async function muatAwal() {
    const [resTa, resGuru] = await Promise.all([
      panggilApi('ambilTahunAjaran', {}, ambilToken()),
      panggilApi('ambilDaftarGuruRingkas', {}, ambilToken())
    ]);
    daftarTa = resTa.daftar || [];
    daftarGuru = resGuru.daftar || [];
    const taAktif = daftarTa.find((t) => t.aktif) || daftarTa[0];
    idTaAktif = taAktif ? taAktif.id_ta : '';
    await muatKelas();
  }

  async function muatKelas() {
    if (!idTaAktif) {
      daftarKelas = [];
      gambar();
      return;
    }
    const res = await panggilApi('ambilKelas', { id_ta: idTaAktif }, ambilToken());
    daftarKelas = res.daftar || [];
    gambar();
  }

  function bukaModalBuatCepat() {
    const selectTingkat = buatElemen('select', { className: 'kontrol-input' }, [
      buatElemen('option', { value: '7', textContent: 'Tingkat 7' }),
      buatElemen('option', { value: '8', textContent: 'Tingkat 8' }),
      buatElemen('option', { value: '9', textContent: 'Tingkat 9' })
    ]);
    const daftarHuruf = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ'.split('');
    const selectAwal = buatElemen(
      'select',
      { className: 'kontrol-input' },
      daftarHuruf.map((h) => buatElemen('option', { value: h, textContent: h, selected: h === 'A' }))
    );
    const selectAkhir = buatElemen(
      'select',
      { className: 'kontrol-input' },
      daftarHuruf.map((h) => buatElemen('option', { value: h, textContent: h, selected: h === 'G' }))
    );

    const teksPratinjau = buatElemen('div', { className: 'keterangan-input' });
    const wadahPesan = buatElemen('div');

    function segarkanPratinjau() {
      const tg = selectTingkat.value;
      const a = selectAwal.value.charCodeAt(0);
      const b = selectAkhir.value.charCodeAt(0);
      if (a > b) {
        teksPratinjau.textContent = 'Huruf akhir tidak boleh lebih kecil dari huruf awal.';
        return;
      }
      const list = [];
      for (let c = a; c <= b; c++) list.push(`${tg}${String.fromCharCode(c)}`);
      teksPratinjau.textContent = `Akan dibuat ${list.length} kelas: ${list.join(', ')}`;
    }

    selectTingkat.addEventListener('change', segarkanPratinjau);
    selectAwal.addEventListener('change', segarkanPratinjau);
    selectAkhir.addEventListener('change', segarkanPratinjau);
    segarkanPratinjau();

    const isi = buatElemen('div', { className: 'formulir-auth' }, [
      wadahPesan,
      buatElemen('div', { className: 'grup-input' }, [
        buatElemen('label', { className: 'label-input', textContent: 'Tingkat' }),
        selectTingkat
      ]),
      buatElemen('div', { className: 'grid-dua-kolom' }, [
        buatElemen('div', { className: 'grup-input' }, [
          buatElemen('label', { className: 'label-input', textContent: 'Dari Huruf' }),
          selectAwal
        ]),
        buatElemen('div', { className: 'grup-input' }, [
          buatElemen('label', { className: 'label-input', textContent: 'Sampai Huruf' }),
          selectAkhir
        ])
      ]),
      teksPratinjau
    ]);

    const btnBuat = buatElemen('button', {
      type: 'button',
      className: 'tombol tombol-utama',
      onClick: async () => {
        bersihkan(wadahPesan);
        btnBuat.disabled = true;
        try {
          const res = await panggilApi('buatKelasCepat', {
            id_ta: idTaAktif,
            tingkat: selectTingkat.value,
            huruf_awal: selectAwal.value,
            huruf_akhir: selectAkhir.value
          }, ambilToken());
          daftarKelas = res.daftar || [];
          modal.tutup();
          tampilkanToast('Rombel berhasil dibuat.', 'sukses');
          gambar();
        } catch (err) {
          wadahPesan.appendChild(buatKotakPesan('bahaya', err.message || 'Gagal membuat rombel.'));
          segarkanIkon(wadahPesan);
          btnBuat.disabled = false;
        }
      }
    }, [buatElemen('span', { textContent: 'Buat Kelas' })]);

    const modal = tampilkanModal({
      judul: 'Pembuat Cepat Rombel',
      isi,
      kaki: [
        buatElemen('button', {
          type: 'button',
          className: 'tombol tombol-sekunder',
          onClick: () => modal.tutup()
        }, [buatElemen('span', { textContent: 'Batal' })]),
        btnBuat
      ]
    });
  }

  function bukaModalWali(kls) {
    const selectWali = buatElemen('select', { className: 'kontrol-input' }, [
      buatElemen('option', { value: '', textContent: '-- Kosongkan Wali Kelas --', selected: !kls.id_wali }),
      ...daftarGuru.map((g) =>
        buatElemen('option', {
          value: g.id_pengguna,
          textContent: `${g.nama_lengkap} (${g.username})${g.nip ? ` · ${g.nip}` : ''}`,
          selected: g.id_pengguna === kls.id_wali
        })
      )
    ]);

    const wadahPesan = buatElemen('div');
    const isi = buatElemen('div', { className: 'formulir-auth' }, [
      wadahPesan,
      buatElemen('p', {
        className: 'deskripsi-kartu',
        textContent: `Pilih wali kelas untuk ${kls.nama_kelas}. Wali kelas otomatis dapat melihat nilai kelas perwaliannya dan namanya tampil pada paraf laporan kelas.`
      }),
      buatElemen('div', { className: 'grup-input' }, [
        buatElemen('label', { className: 'label-input', textContent: 'Wali Kelas' }),
        selectWali
      ])
    ]);

    const btnSimpan = buatElemen('button', {
      type: 'button',
      className: 'tombol tombol-utama',
      onClick: async () => {
        bersihkan(wadahPesan);
        btnSimpan.disabled = true;
        try {
          const res = await panggilApi('simpanWaliKelas', {
            id_kelas: kls.id_kelas,
            id_wali: selectWali.value
          }, ambilToken());
          daftarKelas = res.daftar || [];
          modal.tutup();
          tampilkanToast(`Wali kelas ${kls.nama_kelas} berhasil diperbarui.`, 'sukses');
          gambar();
        } catch (err) {
          wadahPesan.appendChild(buatKotakPesan('bahaya', err.message || 'Gagal menyimpan wali kelas.'));
          segarkanIkon(wadahPesan);
          btnSimpan.disabled = false;
        }
      }
    }, [buatElemen('span', { textContent: 'Simpan Wali Kelas' })]);

    const modal = tampilkanModal({
      judul: `Atur Wali Kelas ${kls.nama_kelas}`,
      isi,
      kaki: [
        buatElemen('button', {
          type: 'button',
          className: 'tombol tombol-sekunder',
          onClick: () => modal.tutup()
        }, [buatElemen('span', { textContent: 'Batal' })]),
        btnSimpan
      ]
    });
  }

  function gambar() {
    bersihkan(wadah);

    if (!adalahAdmin) {
      wadah.appendChild(
        buatKotakPesan('info', 'Mode hanya-lihat (Standar Penilaian): Anda dapat melihat daftar rombel dan wali kelas tanpa mengubah data.')
      );
      wadah.appendChild(buatElemen('div', { style: 'height:14px;' }));
    }

    const selectTa = buatElemen('select', {
      className: 'kontrol-input',
      onChange: async (e) => {
        idTaAktif = e.target.value;
        await muatKelas();
      }
    }, daftarTa.map((t) =>
      buatElemen('option', {
        value: t.id_ta,
        textContent: `${t.nama}${t.aktif ? ' (Aktif)' : ''}`,
        selected: t.id_ta === idTaAktif
      })
    ));

    const selectTingkat = buatElemen('select', {
      className: 'kontrol-input',
      onChange: (e) => {
        filterTingkat = e.target.value;
        gambar();
      }
    }, [
      buatElemen('option', { value: '', textContent: 'Semua Tingkat', selected: filterTingkat === '' }),
      buatElemen('option', { value: '7', textContent: 'Tingkat 7', selected: filterTingkat === '7' }),
      buatElemen('option', { value: '8', textContent: 'Tingkat 8', selected: filterTingkat === '8' }),
      buatElemen('option', { value: '9', textContent: 'Tingkat 9', selected: filterTingkat === '9' })
    ]);

    const kelompokAksi = buatElemen('div', { className: 'kelompok-aksi' });
    if (adalahAdmin) {
      kelompokAksi.appendChild(
        buatElemen('button', {
          type: 'button',
          className: 'tombol tombol-utama',
          disabled: !idTaAktif,
          onClick: bukaModalBuatCepat
        }, [ikonLucide('plus'), buatElemen('span', { textContent: 'Buat Rombel Cepat' })])
      );
    }

    wadah.appendChild(
      buatElemen('div', { className: 'bilah-alat' }, [
        buatElemen('div', { className: 'kelompok-filter' }, [selectTa, selectTingkat]),
        kelompokAksi
      ])
    );

    const daftarTampil = daftarKelas.filter((k) => !filterTingkat || k.tingkat === filterTingkat);
    const tbody = buatElemen('tbody');

    if (daftarTampil.length === 0) {
      tbody.appendChild(
        buatElemen('tr', {}, [
          buatElemen('td', {
            colSpan: adalahAdmin ? 5 : 4,
            textContent: 'Belum ada rombel pada tahun ajaran dan tingkat yang dipilih.'
          })
        ])
      );
    } else {
      for (const k of daftarTampil) {
        const waliSel = buatElemen('td', {}, [
          k.nama_wali
            ? buatElemen('div', { textContent: k.nama_wali })
            : buatElemen('span', { className: 'keterangan-input', textContent: 'Belum ditetapkan' }),
          k.nip_wali ? buatElemen('div', { className: 'keterangan-input angka-tabular', textContent: `NIP ${k.nip_wali}` }) : null
        ]);

        const selBaris = [
          buatSel(k.nama_kelas),
          buatSel(`Tingkat ${k.tingkat}`),
          buatSel(k.rombel),
          waliSel
        ];

        if (adalahAdmin) {
          const aksi = buatElemen('div', { className: 'aksi-baris' }, [
            buatElemen('button', {
              type: 'button',
              className: 'tombol tombol-sekunder tombol-kecil',
              onClick: () => bukaModalWali(k)
            }, [ikonLucide('user-check'), buatElemen('span', { textContent: 'Atur Wali' })]),
            buatElemen('button', {
              type: 'button',
              className: 'tombol tombol-bahaya tombol-kecil',
              onClick: () => {
                tampilkanDialogKonfirmasi({
                  judul: 'Hapus Kelas',
                  pesan: `Hapus kelas ${k.nama_kelas}? Kelas yang sudah memiliki penugasan guru tidak dapat dihapus.`,
                  labelSetuju: 'Hapus',
                  bahaya: true,
                  onSetuju: async () => {
                    const res = await panggilApi('hapusKelas', { id_kelas: k.id_kelas }, ambilToken());
                    daftarKelas = res.daftar || [];
                    tampilkanToast(`Kelas ${k.nama_kelas} dihapus.`, 'sukses');
                    gambar();
                  }
                });
              }
            }, [ikonLucide('trash-2'), buatElemen('span', { textContent: 'Hapus' })])
          ]);
          selBaris.push(buatElemen('td', {}, [aksi]));
        }

        tbody.appendChild(buatElemen('tr', {}, selBaris));
      }
    }

    const kepalaKolom = [
      buatElemen('th', { textContent: 'Nama Kelas' }),
      buatElemen('th', { textContent: 'Tingkat' }),
      buatElemen('th', { textContent: 'Rombel' }),
      buatElemen('th', { textContent: 'Wali Kelas' })
    ];
    if (adalahAdmin) kepalaKolom.push(buatElemen('th', { textContent: 'Aksi' }));

    wadah.appendChild(
      buatElemen('div', { className: 'pembungkus-tabel' }, [
        buatElemen('table', { className: 'tabel-data' }, [
          buatElemen('thead', {}, [buatElemen('tr', {}, kepalaKolom)]),
          tbody
        ])
      ])
    );

    segarkanIkon(wadah);
  }

  try {
    await muatAwal();
  } catch (err) {
    bersihkan(wadah);
    wadah.appendChild(buatKotakPesan('bahaya', err.message || 'Gagal memuat data kelas.'));
    segarkanIkon(wadah);
  }
}

/* ==========================================================================
   5. TAB SLOT & VARIAN MAPEL
   ========================================================================== */

async function renderTabMapel(wadah, adalahAdmin) {
  renderStatusMemuat(wadah, 'Memuat slot dan varian mata pelajaran...');
  let daftarTa = [];
  let idTaAktif = '';
  let tingkatDipilih = '7';
  let semuaSlotTa = [];

  async function muatAwal() {
    const resTa = await panggilApi('ambilTahunAjaran', {}, ambilToken());
    daftarTa = resTa.daftar || [];
    const taAktif = daftarTa.find((t) => t.aktif) || daftarTa[0];
    idTaAktif = taAktif ? taAktif.id_ta : '';
    await muatMapel();
  }

  async function muatMapel() {
    if (!idTaAktif) {
      semuaSlotTa = [];
      gambar();
      return;
    }
    const res = await panggilApi('ambilMapel', { id_ta: idTaAktif }, ambilToken());
    semuaSlotTa = res.slots || [];
    gambar();
  }

  function bukaModalSlot(slotEdit = null) {
    const slotTingkat = semuaSlotTa.filter((s) => s.tingkat === tingkatDipilih);
    const inputKode = buatElemen('input', {
      type: 'text',
      className: 'kontrol-input',
      placeholder: 'Misal: MTK, SBK',
      value: slotEdit ? slotEdit.kode : ''
    });
    const inputUrutan = buatElemen('input', {
      type: 'number',
      min: '1',
      className: 'kontrol-input',
      value: slotEdit ? String(slotEdit.urutan) : String(slotTingkat.length + 1)
    });
    const inputNama = buatElemen('input', {
      type: 'text',
      className: 'kontrol-input',
      placeholder: 'Misal: Matematika atau Seni & Prakarya',
      value: slotEdit ? slotEdit.nama : ''
    });
    const inputSingkatan = buatElemen('input', {
      type: 'text',
      className: 'kontrol-input',
      placeholder: 'Misal: MTK atau Seni & Prakarya',
      value: slotEdit ? slotEdit.singkatan : ''
    });
    const cbAktif = buatElemen('input', {
      type: 'checkbox',
      checked: slotEdit ? Boolean(slotEdit.aktif) : true
    });

    const daftarVarianState = (slotEdit && slotEdit.varian && slotEdit.varian.length > 0)
      ? slotEdit.varian.map((v) => ({ id_varian: v.id_varian, nama: v.nama, singkatan: v.singkatan }))
      : [{ id_varian: '', nama: '', singkatan: '' }];

    const wadahVarian = buatElemen('div', { className: 'formulir-auth', style: 'gap:8px;' });

    function gambarBarisVarian() {
      bersihkan(wadahVarian);
      daftarVarianState.forEach((v, idx) => {
        const inNama = buatElemen('input', {
          type: 'text',
          className: 'kontrol-input',
          placeholder: idx === 0 ? 'Nama varian (kosong = ikuti nama slot)' : 'Nama varian tambahan',
          value: v.nama,
          onInput: (e) => {
            v.nama = e.target.value;
          }
        });
        const inSingkat = buatElemen('input', {
          type: 'text',
          className: 'kontrol-input',
          placeholder: 'Singkatan',
          value: v.singkatan,
          onInput: (e) => {
            v.singkatan = e.target.value;
          }
        });
        const btnHapus = buatElemen('button', {
          type: 'button',
          className: 'tombol tombol-halus tombol-ikon',
          disabled: daftarVarianState.length <= 1,
          'aria-label': 'Hapus varian',
          onClick: () => {
            if (daftarVarianState.length <= 1) return;
            daftarVarianState.splice(idx, 1);
            gambarBarisVarian();
          }
        }, [ikonLucide('trash-2')]);

        wadahVarian.appendChild(
          buatElemen('div', { className: 'grid-varian-baris' }, [inNama, inSingkat, btnHapus])
        );
      });
      segarkanIkon(wadahVarian);
    }
    gambarBarisVarian();

    const wadahPesan = buatElemen('div');
    const isi = buatElemen('div', { className: 'formulir-auth' }, [
      wadahPesan,
      buatElemen('div', { className: 'grid-dua-kolom' }, [
        buatElemen('div', { className: 'grup-input' }, [
          buatElemen('label', { className: 'label-input', textContent: 'Kode Slot' }),
          inputKode
        ]),
        buatElemen('div', { className: 'grup-input' }, [
          buatElemen('label', { className: 'label-input', textContent: 'Urutan Tampil' }),
          inputUrutan
        ])
      ]),
      buatElemen('div', { className: 'grid-dua-kolom' }, [
        buatElemen('div', { className: 'grup-input' }, [
          buatElemen('label', { className: 'label-input', textContent: 'Nama Slot Mapel' }),
          inputNama
        ]),
        buatElemen('div', { className: 'grup-input' }, [
          buatElemen('label', { className: 'label-input', textContent: 'Singkatan Slot' }),
          inputSingkatan
        ])
      ]),
      buatElemen('label', { className: 'item-centang' }, [
        cbAktif,
        buatElemen('span', { textContent: 'Slot aktif (dihitung dalam pembagi rata-rata nilai tingkat ini)' })
      ]),
      buatElemen('div', { className: 'grup-input' }, [
        buatElemen('div', { className: 'bilah-alat', style: 'margin-bottom:6px;' }, [
          buatElemen('label', { className: 'label-input', textContent: 'Daftar Varian pada Slot Ini' }),
          buatElemen('button', {
            type: 'button',
            className: 'tombol tombol-sekunder tombol-kecil',
            onClick: () => {
              daftarVarianState.push({ id_varian: '', nama: '', singkatan: '' });
              gambarBarisVarian();
            }
          }, [ikonLucide('plus'), buatElemen('span', { textContent: 'Tambah Varian' })])
        ]),
        wadahVarian,
        buatElemen('span', {
          className: 'keterangan-input',
          textContent: 'Slot biasa cukup memakai 1 varian bawaan. Slot seperti Seni & Prakarya dapat memiliki 2 varian (Seni Budaya dan Prakarya).'
        })
      ])
    ]);

    const btnSimpan = buatElemen('button', {
      type: 'button',
      className: 'tombol tombol-utama',
      onClick: async () => {
        bersihkan(wadahPesan);
        const kode = inputKode.value.trim().toUpperCase();
        const nama = inputNama.value.trim();
        const singkatan = inputSingkatan.value.trim() || nama;
        const urutan = parseInt(inputUrutan.value, 10) || 1;
        if (!kode || !nama) {
          wadahPesan.appendChild(buatKotakPesan('bahaya', 'Kode dan nama slot mapel wajib diisi.'));
          segarkanIkon(wadahPesan);
          return;
        }
        btnSimpan.disabled = true;
        try {
          const res = await panggilApi('simpanSlotMapel', {
            id_slot: slotEdit ? slotEdit.id_slot : '',
            id_ta: idTaAktif,
            tingkat: slotEdit ? slotEdit.tingkat : tingkatDipilih,
            kode,
            nama,
            singkatan,
            urutan,
            aktif: cbAktif.checked,
            varian: daftarVarianState
          }, ambilToken());
          semuaSlotTa = res.slots || [];
          modal.tutup();
          tampilkanToast('Slot mapel berhasil disimpan.', 'sukses');
          gambar();
        } catch (err) {
          wadahPesan.appendChild(buatKotakPesan('bahaya', err.message || 'Gagal menyimpan slot mapel.'));
          segarkanIkon(wadahPesan);
          btnSimpan.disabled = false;
        }
      }
    }, [buatElemen('span', { textContent: 'Simpan Slot' })]);

    const modal = tampilkanModal({
      judul: slotEdit ? `Ubah Slot: ${slotEdit.nama}` : `Tambah Slot Mapel (Tingkat ${tingkatDipilih})`,
      isi,
      kaki: [
        buatElemen('button', {
          type: 'button',
          className: 'tombol tombol-sekunder',
          onClick: () => modal.tutup()
        }, [buatElemen('span', { textContent: 'Batal' })]),
        btnSimpan
      ],
      lebar: true
    });
  }

  function bukaModalSalinTa() {
    const sumberTersedia = daftarTa.filter((t) => t.id_ta !== idTaAktif);
    if (sumberTersedia.length === 0) {
      tampilkanToast('Belum ada tahun ajaran lain sebagai sumber salinan.', 'info');
      return;
    }

    const selectSumber = buatElemen(
      'select',
      { className: 'kontrol-input' },
      sumberTersedia.map((t) => buatElemen('option', { value: t.id_ta, textContent: t.nama }))
    );
    const selectTargetTingkat = buatElemen('select', { className: 'kontrol-input' }, [
      buatElemen('option', { value: tingkatDipilih, textContent: `Hanya Tingkat ${tingkatDipilih}` }),
      buatElemen('option', { value: 'semua', textContent: 'Semua Tingkat yang Masih Kosong (7, 8, 9)' })
    ]);

    const wadahPesan = buatElemen('div');
    const isi = buatElemen('div', { className: 'formulir-auth' }, [
      wadahPesan,
      buatKotakPesan(
        'info',
        'Demi keamanan data, penyalinan hanya berlaku pada tingkat yang slot mapelnya masih kosong di tahun ajaran tujuan.'
      ),
      buatElemen('div', { className: 'grup-input' }, [
        buatElemen('label', { className: 'label-input', textContent: 'Salin Dari Tahun Ajaran' }),
        selectSumber
      ]),
      buatElemen('div', { className: 'grup-input' }, [
        buatElemen('label', { className: 'label-input', textContent: 'Cakupan Tingkat Tujuan' }),
        selectTargetTingkat
      ])
    ]);

    const btnSalin = buatElemen('button', {
      type: 'button',
      className: 'tombol tombol-utama',
      onClick: async () => {
        bersihkan(wadahPesan);
        btnSalin.disabled = true;
        try {
          const res = await panggilApi('salinMapelTahunSebelumnya', {
            id_ta_sumber: selectSumber.value,
            id_ta_tujuan: idTaAktif,
            tingkat: selectTargetTingkat.value
          }, ambilToken());
          semuaSlotTa = res.slots || [];
          modal.tutup();
          tampilkanToast('Slot mapel berhasil disalin ke tahun ajaran tujuan.', 'sukses');
          gambar();
        } catch (err) {
          wadahPesan.appendChild(buatKotakPesan('bahaya', err.message || 'Gagal menyalin slot mapel.'));
          segarkanIkon(wadahPesan);
          btnSalin.disabled = false;
        }
      }
    }, [buatElemen('span', { textContent: 'Salin Sekarang' })]);

    const modal = tampilkanModal({
      judul: 'Salin Slot Mapel dari Tahun Sebelumnya',
      isi,
      kaki: [
        buatElemen('button', {
          type: 'button',
          className: 'tombol tombol-sekunder',
          onClick: () => modal.tutup()
        }, [buatElemen('span', { textContent: 'Batal' })]),
        btnSalin
      ]
    });
  }

  function gambar() {
    bersihkan(wadah);

    if (!adalahAdmin) {
      wadah.appendChild(
        buatKotakPesan('info', 'Mode hanya-lihat (Standar Penilaian): Anda dapat meninjau slot dan varian mata pelajaran tanpa mengubah data.')
      );
      wadah.appendChild(buatElemen('div', { style: 'height:14px;' }));
    }

    const selectTa = buatElemen('select', {
      className: 'kontrol-input',
      onChange: async (e) => {
        idTaAktif = e.target.value;
        await muatMapel();
      }
    }, daftarTa.map((t) =>
      buatElemen('option', {
        value: t.id_ta,
        textContent: `${t.nama}${t.aktif ? ' (Aktif)' : ''}`,
        selected: t.id_ta === idTaAktif
      })
    ));

    const slotTingkatIni = semuaSlotTa.filter((s) => s.tingkat === tingkatDipilih);
    const tingkatMasihKosong = slotTingkatIni.length === 0;

    const tombolTingkat = buatElemen('div', { className: 'kelompok-aksi' }, [
      ...['7', '8', '9'].map((tg) =>
        buatElemen('button', {
          type: 'button',
          className: `tombol tombol-kecil ${tingkatDipilih === tg ? 'tombol-utama' : 'tombol-sekunder'}`,
          onClick: () => {
            tingkatDipilih = tg;
            gambar();
          }
        }, [buatElemen('span', { textContent: `Tingkat ${tg}` })])
      )
    ]);

    const kelompokAksi = buatElemen('div', { className: 'kelompok-aksi' });
    if (adalahAdmin) {
      kelompokAksi.appendChild(
        buatElemen('button', {
          type: 'button',
          className: 'tombol tombol-sekunder',
          disabled: !idTaAktif || !tingkatMasihKosong,
          title: tingkatMasihKosong
            ? 'Isi otomatis 11 slot standar SMP'
            : `Tingkat ${tingkatDipilih} sudah terisi. Hanya tersedia saat tingkat masih kosong.`,
          onClick: () => {
            tampilkanDialogKonfirmasi({
              judul: `Muat Contoh 11 Slot (Tingkat ${tingkatDipilih})`,
              pesan: `Muat 11 slot mapel standar SMP (PAIBP hingga Bahasa Jawa, termasuk Seni & Prakarya dengan 2 varian) untuk Tingkat ${tingkatDipilih}? Semua isi tetap dapat diedit setelah dimuat.`,
              labelSetuju: 'Muat 11 Slot',
              onSetuju: async () => {
                const res = await panggilApi('muatContoh11Slot', { id_ta: idTaAktif, tingkat: tingkatDipilih }, ambilToken());
                semuaSlotTa = res.slots || [];
                tampilkanToast(`11 slot contoh SMP berhasil dimuat untuk Tingkat ${tingkatDipilih}.`, 'sukses');
                gambar();
              }
            });
          }
        }, [ikonLucide('sparkles'), buatElemen('span', { textContent: 'Muat Contoh 11 Slot' })])
      );

      kelompokAksi.appendChild(
        buatElemen('button', {
          type: 'button',
          className: 'tombol tombol-sekunder',
          disabled: !idTaAktif || daftarTa.length < 2,
          onClick: bukaModalSalinTa
        }, [ikonLucide('copy'), buatElemen('span', { textContent: 'Salin dari Tahun Sebelumnya' })])
      );

      kelompokAksi.appendChild(
        buatElemen('button', {
          type: 'button',
          className: 'tombol tombol-utama',
          disabled: !idTaAktif,
          onClick: () => bukaModalSlot(null)
        }, [ikonLucide('plus'), buatElemen('span', { textContent: 'Tambah Slot' })])
      );
    }

    wadah.appendChild(
      buatElemen('div', { className: 'bilah-alat' }, [
        buatElemen('div', { className: 'kelompok-filter' }, [selectTa, tombolTingkat]),
        kelompokAksi
      ])
    );

    const tbody = buatElemen('tbody');
    if (slotTingkatIni.length === 0) {
      tbody.appendChild(
        buatElemen('tr', {}, [
          buatElemen('td', {
            colSpan: adalahAdmin ? 7 : 6,
            textContent: `Tingkat ${tingkatDipilih} belum memiliki slot mapel. Anda dapat menggunakan "Muat Contoh 11 Slot", menyalin dari tahun sebelumnya, atau menambah slot satu per satu.`
          })
        ])
      );
    } else {
      for (const s of slotTingkatIni) {
        const daftarVarianTeks = (s.varian || [])
          .map((v) => (v.singkatan && v.singkatan !== v.nama ? `${v.nama} (${v.singkatan})` : v.nama))
          .join(', ');

        const sel = [
          buatSel(String(s.urutan), 'kolom-angka'),
          buatSel(s.kode, 'angka-tabular'),
          buatSel(s.nama),
          buatSel(s.singkatan),
          buatSel(daftarVarianTeks || s.nama),
          buatElemen('td', {}, [
            buatElemen('span', {
              className: s.aktif ? 'teks-status-sukses' : 'keterangan-input',
              textContent: s.aktif ? 'Aktif' : 'Nonaktif'
            })
          ])
        ];

        if (adalahAdmin) {
          sel.push(
            buatElemen('td', {}, [
              buatElemen('div', { className: 'aksi-baris' }, [
                buatElemen('button', {
                  type: 'button',
                  className: 'tombol tombol-sekunder tombol-kecil',
                  onClick: () => bukaModalSlot(s)
                }, [ikonLucide('pencil'), buatElemen('span', { textContent: 'Ubah' })]),
                buatElemen('button', {
                  type: 'button',
                  className: 'tombol tombol-bahaya tombol-kecil',
                  onClick: () => {
                    tampilkanDialogKonfirmasi({
                      judul: 'Hapus Slot Mapel',
                      pesan: `Hapus slot "${s.nama}"? Slot yang variannya sudah dipakai dalam penugasan guru tidak dapat dihapus.`,
                      labelSetuju: 'Hapus',
                      bahaya: true,
                      onSetuju: async () => {
                        const res = await panggilApi('hapusSlotMapel', { id_slot: s.id_slot }, ambilToken());
                        semuaSlotTa = res.slots || [];
                        tampilkanToast(`Slot "${s.nama}" dihapus.`, 'sukses');
                        gambar();
                      }
                    });
                  }
                }, [ikonLucide('trash-2'), buatElemen('span', { textContent: 'Hapus' })])
              ])
            ])
          );
        }

        tbody.appendChild(buatElemen('tr', {}, sel));
      }
    }

    const kolomHead = [
      buatElemen('th', { textContent: 'Urut', className: 'kolom-angka' }),
      buatElemen('th', { textContent: 'Kode' }),
      buatElemen('th', { textContent: 'Nama Slot' }),
      buatElemen('th', { textContent: 'Singkatan' }),
      buatElemen('th', { textContent: 'Varian Mapel' }),
      buatElemen('th', { textContent: 'Status' })
    ];
    if (adalahAdmin) kolomHead.push(buatElemen('th', { textContent: 'Aksi' }));

    wadah.appendChild(
      buatElemen('div', { className: 'pembungkus-tabel' }, [
        buatElemen('table', { className: 'tabel-data' }, [
          buatElemen('thead', {}, [buatElemen('tr', {}, kolomHead)]),
          tbody
        ])
      ])
    );

    segarkanIkon(wadah);
  }

  try {
    await muatAwal();
  } catch (err) {
    bersihkan(wadah);
    wadah.appendChild(buatKotakPesan('bahaya', err.message || 'Gagal memuat data mapel.'));
    segarkanIkon(wadah);
  }
}

/* ==========================================================================
   6. TAB PENUGASAN GURU (PEMILIH CEPAT, MATRIKS & BEBAN, IMPOR EXCEL)
   ========================================================================== */

async function renderTabPenugasan(wadah, adalahAdmin) {
  renderStatusMemuat(wadah, 'Memuat data penugasan guru...');

  let daftarTa = [];
  let idTaAktif = '';
  let daftarGuru = [];
  let daftarKelas = [];
  let daftarSlot = [];
  let dataPenugasan = {
    penugasan: [],
    total_kombinasi_wajib: 0,
    total_terisi: 0,
    total_belum_lengkap: 0,
    belum_lengkap: [],
    beban_guru: []
  };

  let subTab = adalahAdmin ? 'pemilih' : 'ringkasan';
  let idGuruDipilih = '';
  let idVarianDipilih = '';
  let filterTingkatMatriks = '7';
  let filterTingkatKurang = '';

  function kumpulkanDaftarVarian() {
    const hasil = [];
    for (const sl of daftarSlot) {
      if (!sl.aktif) continue;
      for (const vr of sl.varian || []) {
        hasil.push({
          id_varian: vr.id_varian,
          id_slot: sl.id_slot,
          tingkat: sl.tingkat,
          kode_slot: sl.kode,
          nama_slot: sl.nama,
          nama: vr.nama,
          singkatan: vr.singkatan || vr.nama
        });
      }
    }
    return hasil;
  }

  async function muatAwal() {
    const [resTa, resGuru] = await Promise.all([
      panggilApi('ambilTahunAjaran', {}, ambilToken()),
      panggilApi('ambilDaftarGuruRingkas', {}, ambilToken())
    ]);
    daftarTa = resTa.daftar || [];
    daftarGuru = (resGuru.daftar || []).filter((g) => (g.peran_efektif || []).includes('guru'));
    const taAktif = daftarTa.find((t) => t.aktif) || daftarTa[0];
    idTaAktif = taAktif ? taAktif.id_ta : '';
    if (!idGuruDipilih && daftarGuru.length > 0) idGuruDipilih = daftarGuru[0].id_pengguna;
    await muatDataTa();
  }

  async function muatDataTa() {
    if (!idTaAktif) {
      gambar();
      return;
    }
    const [resKls, resMpl, resPgs] = await Promise.all([
      panggilApi('ambilKelas', { id_ta: idTaAktif }, ambilToken()),
      panggilApi('ambilMapel', { id_ta: idTaAktif }, ambilToken()),
      panggilApi('ambilPenugasan', { id_ta: idTaAktif }, ambilToken())
    ]);
    daftarKelas = resKls.daftar || [];
    daftarSlot = resMpl.slots || [];
    dataPenugasan = resPgs || dataPenugasan;

    const semuaVarian = kumpulkanDaftarVarian();
    if (!semuaVarian.some((v) => v.id_varian === idVarianDipilih)) {
      idVarianDipilih = semuaVarian.length > 0 ? semuaVarian[0].id_varian : '';
    }
    gambar();
  }

  function gambarSubPemilihCepat(area) {
    const semuaVarian = kumpulkanDaftarVarian();
    if (daftarGuru.length === 0 || semuaVarian.length === 0 || daftarKelas.length === 0) {
      area.appendChild(
        buatKotakPesan(
          'peringatan',
          'Pastikan Tahun Ajaran aktif sudah memiliki minimal satu akun guru aktif, kelas, dan slot mapel aktif sebelum mengatur penugasan.'
        )
      );
      return;
    }

    const petaNamaGuru = Object.fromEntries(daftarGuru.map((g) => [g.id_pengguna, g.nama_lengkap]));
    const belumSetVarian = new Set((dataPenugasan.belum_lengkap || []).map((b) => b.id_varian));

    const selectGuru = buatElemen(
      'select',
      {
        className: 'kontrol-input',
        onChange: (e) => {
          idGuruDipilih = e.target.value;
          gambarSubKonten();
        }
      },
      daftarGuru.map((g) =>
        buatElemen('option', {
          value: g.id_pengguna,
          textContent: `${g.nama_lengkap} (${g.username})`,
          selected: g.id_pengguna === idGuruDipilih
        })
      )
    );

    const selectVarian = buatElemen('select', {
      className: 'kontrol-input',
      onChange: (e) => {
        idVarianDipilih = e.target.value;
        gambarSubKonten();
      }
    });

    for (const tg of ['7', '8', '9']) {
      const grupVar = semuaVarian.filter((v) => v.tingkat === tg);
      if (grupVar.length === 0) continue;
      const optgroup = buatElemen('optgroup', { label: `Tingkat ${tg}` });
      for (const v of grupVar) {
        const labelSlot = v.nama !== v.nama_slot ? `${v.nama_slot} — ${v.nama}` : v.nama;
        const tandaKurang = belumSetVarian.has(v.id_varian) ? ' [ada kelas kosong]' : '';
        optgroup.appendChild(
          buatElemen('option', {
            value: v.id_varian,
            textContent: `Kelas ${tg} · ${labelSlot}${tandaKurang}`,
            selected: v.id_varian === idVarianDipilih
          })
        );
      }
      selectVarian.appendChild(optgroup);
    }

    const varianObj = semuaVarian.find((v) => v.id_varian === idVarianDipilih) || semuaVarian[0];
    const kelasTingkatIni = daftarKelas.filter((k) => k.tingkat === varianObj.tingkat);

    const kelasTercentangAwal = new Set(
      (dataPenugasan.penugasan || [])
        .filter((p) => p.id_pengguna === idGuruDipilih && p.id_varian === varianObj.id_varian)
        .map((p) => p.id_kelas)
    );

    const checkboxMap = [];
    const gridKelas = buatElemen('div', { className: 'daftar-centang-kelas' });
    const catatanPengampuLain = [];

    for (const k of kelasTingkatIni) {
      const pengampuLain = (dataPenugasan.penugasan || []).filter(
        (p) => p.id_varian === varianObj.id_varian && p.id_kelas === k.id_kelas && p.id_pengguna !== idGuruDipilih
      );
      if (pengampuLain.length > 0) {
        const namaLain = pengampuLain.map((p) => petaNamaGuru[p.id_pengguna] || p.id_pengguna).join(', ');
        catatanPengampuLain.push(`${k.nama_kelas}: ${namaLain}`);
      }

      const cb = buatElemen('input', {
        type: 'checkbox',
        value: k.id_kelas,
        checked: kelasTercentangAwal.has(k.id_kelas)
      });
      checkboxMap.push(cb);
      gridKelas.appendChild(
        buatElemen('label', { className: 'item-centang' }, [
          cb,
          buatElemen('span', { textContent: k.nama_kelas })
        ])
      );
    }

    const tombolPintasan = buatElemen('div', { className: 'kelompok-aksi' }, [
      buatElemen('button', {
        type: 'button',
        className: 'tombol tombol-sekunder tombol-kecil',
        onClick: () => {
          checkboxMap.forEach((cb) => {
            cb.checked = true;
          });
        }
      }, [buatElemen('span', { textContent: `Semua Kelas Tingkat ${varianObj.tingkat}` })]),
      buatElemen('button', {
        type: 'button',
        className: 'tombol tombol-halus tombol-kecil',
        onClick: () => {
          checkboxMap.forEach((cb) => {
            cb.checked = false;
          });
        }
      }, [buatElemen('span', { textContent: 'Kosongkan' })])
    ]);

    const btnSimpan = buatElemen('button', {
      type: 'button',
      className: 'tombol tombol-utama',
      onClick: async () => {
        btnSimpan.disabled = true;
        try {
          const daftar_id_kelas = checkboxMap.filter((cb) => cb.checked).map((cb) => cb.value);
          const res = await panggilApi('simpanPenugasanGuruMapel', {
            id_ta: idTaAktif,
            id_pengguna: idGuruDipilih,
            id_varian: varianObj.id_varian,
            daftar_id_kelas
          }, ambilToken());
          dataPenugasan = res || dataPenugasan;
          tampilkanToast('Penugasan guru berhasil disimpan.', 'sukses');
          gambar();
        } catch (err) {
          tampilkanToast(err.message || 'Gagal menyimpan penugasan.', 'bahaya');
          btnSimpan.disabled = false;
        }
      }
    }, [ikonLucide('save'), buatElemen('span', { textContent: 'Simpan Penugasan' })]);

    area.appendChild(
      buatElemen('article', { className: 'kartu' }, [
        buatElemen('div', { className: 'kepala-kartu' }, [
          buatElemen('div', {}, [
            buatElemen('p', { className: 'kicker-kartu', textContent: 'Langkah Cepat 1–2–3' }),
            buatElemen('h2', { className: 'judul-kartu', textContent: 'Pemilih Cepat Penugasan Guru' })
          ])
        ]),
        buatElemen('div', { className: 'grid-dua-kolom' }, [
          buatElemen('div', { className: 'grup-input' }, [
            buatElemen('label', { className: 'label-input', textContent: '1. Pilih Guru' }),
            selectGuru
          ]),
          buatElemen('div', { className: 'grup-input' }, [
            buatElemen('label', { className: 'label-input', textContent: '2. Pilih Varian Mapel' }),
            selectVarian
          ])
        ]),
        buatElemen('div', { className: 'grup-input' }, [
          buatElemen('div', { className: 'bilah-alat', style: 'margin-bottom:6px;' }, [
            buatElemen('label', {
              className: 'label-input',
              textContent: `3. Centang Kelas Tingkat ${varianObj.tingkat} yang Diampu`
            }),
            tombolPintasan
          ]),
          kelasTingkatIni.length > 0
            ? gridKelas
            : buatKotakPesan('peringatan', `Belum ada kelas pada Tingkat ${varianObj.tingkat}. Buat rombel di tab Kelas terlebih dahulu.`),
          catatanPengampuLain.length > 0
            ? buatElemen('span', {
                className: 'keterangan-input',
                textContent: `Pengampu lain di varian ini: ${catatanPengampuLain.join(' · ')}`
              })
            : null
        ]),
        buatElemen('div', { className: 'daftar-tautan-kartu' }, [btnSimpan])
      ])
    );
  }

  function gambarSubRingkasan(area) {
    const semuaVarian = kumpulkanDaftarVarian();
    const petaGuru = Object.fromEntries(daftarGuru.map((g) => [g.id_pengguna, g]));

    // 1. Kartu Kombinasi Belum Lengkap
    const daftarKurang = (dataPenugasan.belum_lengkap || []).filter(
      (b) => !filterTingkatKurang || b.tingkat === filterTingkatKurang
    );

    const tbodyKurang = buatElemen('tbody');
    if (daftarKurang.length === 0) {
      tbodyKurang.appendChild(
        buatElemen('tr', {}, [
          buatElemen('td', {
            colSpan: adalahAdmin ? 4 : 3,
            textContent: (dataPenugasan.total_kombinasi_wajib || 0) === 0
              ? 'Belum ada kombinasi kelas dan mapel aktif.'
              : 'Semua kombinasi varian mapel dan kelas sudah memiliki guru pengampu.'
          })
        ])
      );
    } else {
      for (const item of daftarKurang.slice(0, 60)) {
        const labelMapel = item.nama_varian !== item.nama_slot ? `${item.nama_slot} — ${item.nama_varian}` : item.nama_varian;
        const rowSel = [
          buatSel(`Tingkat ${item.tingkat}`),
          buatSel(item.nama_kelas),
          buatSel(labelMapel)
        ];
        if (adalahAdmin) {
          rowSel.push(
            buatElemen('td', {}, [
              buatElemen('button', {
                type: 'button',
                className: 'tombol tombol-sekunder tombol-kecil',
                onClick: () => {
                  idVarianDipilih = item.id_varian;
                  subTab = 'pemilih';
                  gambar();
                }
              }, [ikonLucide('arrow-right'), buatElemen('span', { textContent: 'Tetapkan' })])
            ])
          );
        }
        tbodyKurang.appendChild(buatElemen('tr', {}, rowSel));
      }
    }

    const headKurang = [
      buatElemen('th', { textContent: 'Tingkat' }),
      buatElemen('th', { textContent: 'Kelas' }),
      buatElemen('th', { textContent: 'Mapel / Varian Kosong' })
    ];
    if (adalahAdmin) headKurang.push(buatElemen('th', { textContent: 'Tindakan' }));

    const selectFilterTingkatKurang = buatElemen('select', {
      className: 'kontrol-input',
      onChange: (e) => {
        filterTingkatKurang = e.target.value;
        gambarSubKonten();
      }
    }, [
      buatElemen('option', { value: '', textContent: 'Semua Tingkat', selected: filterTingkatKurang === '' }),
      buatElemen('option', { value: '7', textContent: 'Tingkat 7', selected: filterTingkatKurang === '7' }),
      buatElemen('option', { value: '8', textContent: 'Tingkat 8', selected: filterTingkatKurang === '8' }),
      buatElemen('option', { value: '9', textContent: 'Tingkat 9', selected: filterTingkatKurang === '9' })
    ]);

    area.appendChild(
      buatElemen('div', { className: 'formulir-auth', style: 'gap:22px;' }, [
        // Bagian A: Matriks per Tingkat
        buatElemen('article', { className: 'kartu' }, [
          buatElemen('div', { className: 'bilah-alat', style: 'margin-bottom:4px;' }, [
            buatElemen('div', {}, [
              buatElemen('p', { className: 'kicker-kartu', textContent: 'Matriks Mapel × Kelas' }),
              buatElemen('h2', { className: 'judul-kartu', textContent: `Ringkasan Matriks Tingkat ${filterTingkatMatriks}` })
            ]),
            buatElemen('div', { className: 'kelompok-aksi' }, [
              ...['7', '8', '9'].map((tg) =>
                buatElemen('button', {
                  type: 'button',
                  className: `tombol tombol-kecil ${filterTingkatMatriks === tg ? 'tombol-utama' : 'tombol-sekunder'}`,
                  onClick: () => {
                    filterTingkatMatriks = tg;
                    gambarSubKonten();
                  }
                }, [buatElemen('span', { textContent: `Tingkat ${tg}` })])
              )
            ])
          ]),
          (() => {
            const klsTg = daftarKelas.filter((k) => k.tingkat === filterTingkatMatriks);
            const varTg = semuaVarian.filter((v) => v.tingkat === filterTingkatMatriks);
            if (klsTg.length === 0 || varTg.length === 0) {
              return buatElemen('p', {
                className: 'deskripsi-kartu',
                textContent: `Belum ada kelas atau slot mapel aktif pada Tingkat ${filterTingkatMatriks}.`
              });
            }
            const tbodyM = buatElemen('tbody');
            for (const v of varTg) {
              const cells = [buatSel(v.nama !== v.nama_slot ? `${v.nama_slot} — ${v.nama}` : v.nama)];
              for (const k of klsTg) {
                const match = (dataPenugasan.penugasan || []).filter((p) => p.id_varian === v.id_varian && p.id_kelas === k.id_kelas);
                if (match.length === 0) {
                  cells.push(
                    buatElemen('td', {}, [
                      buatElemen('span', { className: 'teks-status-peringatan', textContent: 'Kosong' })
                    ])
                  );
                } else {
                  const namaG = match.map((m) => (petaGuru[m.id_pengguna] ? petaGuru[m.id_pengguna].nama_lengkap : m.id_pengguna)).join(', ');
                  cells.push(buatSel(namaG));
                }
              }
              tbodyM.appendChild(buatElemen('tr', {}, cells));
            }
            return buatElemen('div', { className: 'pembungkus-tabel' }, [
              buatElemen('table', { className: 'tabel-data' }, [
                buatElemen('thead', {}, [
                  buatElemen('tr', {}, [
                    buatElemen('th', { textContent: 'Varian Mapel' }),
                    ...klsTg.map((k) => buatElemen('th', { textContent: k.nama_kelas }))
                  ])
                ]),
                tbodyM
              ])
            ]);
          })()
        ]),

        // Bagian B: Penugasan Belum Lengkap
        buatElemen('article', { className: 'kartu' }, [
          buatElemen('div', { className: 'bilah-alat', style: 'margin-bottom:4px;' }, [
            buatElemen('div', {}, [
              buatElemen('p', { className: 'kicker-kartu', textContent: 'Pemeriksaan Kelengkapan' }),
              buatElemen('h2', {
                className: 'judul-kartu',
                textContent: `Kombinasi Belum Memiliki Guru (${dataPenugasan.total_belum_lengkap || 0})`
              })
            ]),
            buatElemen('div', { className: 'kelompok-filter', style: 'flex:0;' }, [selectFilterTingkatKurang])
          ]),
          buatElemen('div', { className: 'pembungkus-tabel' }, [
            buatElemen('table', { className: 'tabel-data' }, [
              buatElemen('thead', {}, [buatElemen('tr', {}, headKurang)]),
              tbodyKurang
            ])
          ]),
          daftarKurang.length > 60
            ? buatElemen('span', {
                className: 'keterangan-input',
                textContent: `Menampilkan 60 dari ${daftarKurang.length} kombinasi belum lengkap. Gunakan filter tingkat di atas untuk menyaring.`
              })
            : null
        ]),

        // Bagian C: Beban Mengajar Guru
        buatElemen('article', { className: 'kartu' }, [
          buatElemen('div', { className: 'kepala-kartu' }, [
            buatElemen('div', {}, [
              buatElemen('p', { className: 'kicker-kartu', textContent: 'Distribusi Tugas' }),
              buatElemen('h2', { className: 'judul-kartu', textContent: 'Beban Mengajar Guru' })
            ])
          ]),
          (() => {
            const beban = dataPenugasan.beban_guru || [];
            const tbodyB = buatElemen('tbody');
            if (beban.length === 0) {
              tbodyB.appendChild(
                buatElemen('tr', {}, [buatElemen('td', { colSpan: 4, textContent: 'Belum ada penugasan guru pada tahun ajaran ini.' })])
              );
            } else {
              for (const b of beban) {
                const rincianTeks = (b.rincian || [])
                  .map((r) => `${r.nama_varian}: ${(r.daftar_kelas || []).join(', ')}`)
                  .join(' · ');
                tbodyB.appendChild(
                  buatElemen('tr', {}, [
                    buatElemen('td', {}, [
                      buatElemen('div', { textContent: b.nama_lengkap }),
                      b.username ? buatElemen('div', { className: 'keterangan-input angka-tabular', textContent: b.username }) : null
                    ]),
                    buatSel(String(b.jumlah_varian), 'kolom-angka'),
                    buatSel(String(b.jumlah_kelas), 'kolom-angka'),
                    buatSel(rincianTeks)
                  ])
                );
              }
            }
            return buatElemen('div', { className: 'pembungkus-tabel' }, [
              buatElemen('table', { className: 'tabel-data' }, [
                buatElemen('thead', {}, [
                  buatElemen('tr', {}, [
                    buatElemen('th', { textContent: 'Nama Guru' }),
                    buatElemen('th', { textContent: 'Mapel', className: 'kolom-angka' }),
                    buatElemen('th', { textContent: 'Kelas', className: 'kolom-angka' }),
                    buatElemen('th', { textContent: 'Rincian Kelas yang Diampu' })
                  ])
                ]),
                tbodyB
              ])
            ]);
          })()
        ])
      ])
    );
  }

  function gambarSubImpor(area) {
    let barisValidasi = [];
    let jumlahGalat = 0;

    const wadahPratinjau = buatElemen('div', { className: 'formulir-auth' });
    const btnSimpanImpor = buatElemen('button', {
      type: 'button',
      className: 'tombol tombol-utama',
      disabled: true,
      onClick: async () => {
        if (barisValidasi.length === 0 || jumlahGalat > 0) return;
        btnSimpanImpor.disabled = true;
        try {
          const payload = barisValidasi.map((b) => ({
            nomor_baris: b.nomor_baris,
            identitas_guru: b.identitas_guru,
            mapel_atau_varian: b.mapel_atau_varian,
            daftar_kelas: b.daftar_kelas
          }));
          const res = await panggilApi('imporPenugasanMassal', { id_ta: idTaAktif, baris: payload }, ambilToken());
          dataPenugasan = res || dataPenugasan;
          tampilkanToast(`${res.jumlah_ditambahkan || 0} entri penugasan baru berhasil diimpor.`, 'sukses');
          subTab = 'ringkasan';
          gambar();
        } catch (err) {
          bersihkan(wadahPratinjau);
          wadahPratinjau.appendChild(buatKotakPesan('bahaya', err.message || 'Gagal mengimpor penugasan.'));
          segarkanIkon(wadahPratinjau);
          btnSimpanImpor.disabled = false;
        }
      }
    }, [ikonLucide('upload'), buatElemen('span', { textContent: 'Impor Penugasan' })]);

    const petaUname = Object.fromEntries(daftarGuru.map((g) => [g.username.toLowerCase(), g]));
    const petaNip = Object.fromEntries(daftarGuru.filter((g) => g.nip).map((g) => [g.nip.replace(/\s+/g, ''), g]));
    const petaKelasNama = Object.fromEntries(daftarKelas.map((k) => [k.nama_kelas.toUpperCase(), k]));
    const petaVarianTg = { '7': {}, '8': {}, '9': {} };
    for (const s of daftarSlot) {
      const vList = s.varian || [];
      for (const v of vList) {
        petaVarianTg[s.tingkat][v.nama.toLowerCase()] = v;
        if (v.singkatan) petaVarianTg[s.tingkat][v.singkatan.toLowerCase()] = v;
      }
      if (vList.length === 1) {
        petaVarianTg[s.tingkat][s.nama.toLowerCase()] = vList[0];
        petaVarianTg[s.tingkat][s.kode.toLowerCase()] = vList[0];
      }
    }

    const inputFile = buatElemen('input', {
      type: 'file',
      className: 'kontrol-input',
      accept: '.xlsx,.xls,.csv',
      onChange: async (e) => {
        const file = e.target.files && e.target.files[0];
        if (!file) return;
        bersihkan(wadahPratinjau);
        barisValidasi = [];
        jumlahGalat = 0;
        btnSimpanImpor.disabled = true;

        try {
          const mentah = await bacaFileExcelKeJson(file);
          if (!mentah || mentah.length === 0) {
            wadahPratinjau.appendChild(buatKotakPesan('peringatan', 'Berkas Excel kosong.'));
            segarkanIkon(wadahPratinjau);
            return;
          }

          barisValidasi = mentah.map((row, idx) => {
            const nomor_baris = idx + 2;
            const identitas_guru = String(
              row.username_atau_nip ?? row.identitas_guru ?? row['Username / NIP'] ?? row.username ?? ''
            ).trim();
            const mapel_atau_varian = String(
              row.mapel_atau_varian ?? row['Mapel / Varian'] ?? row.mapel ?? ''
            ).trim();
            const daftar_kelas = String(
              row.daftar_kelas ?? row['Daftar Kelas'] ?? row.kelas ?? ''
            ).trim();

            const galat = [];
            const guru = petaUname[identitas_guru.toLowerCase()] || petaNip[identitas_guru.replace(/\s+/g, '')];
            if (!guru) galat.push(`Guru "${identitas_guru}" tidak ditemukan`);

            const listKelas = daftar_kelas.split(/[,;]+/).map((x) => x.trim().toUpperCase()).filter(Boolean);
            if (listKelas.length === 0) galat.push('Daftar kelas kosong');

            const tgSet = new Set();
            for (const kn of listKelas) {
              const k = petaKelasNama[kn];
              if (!k) galat.push(`Kelas "${kn}" tidak ditemukan`);
              else tgSet.add(k.tingkat);
            }
            if (tgSet.size > 1) galat.push('Satu baris tidak boleh mencampur beda tingkat');
            if (tgSet.size === 1) {
              const tg = [...tgSet][0];
              if (!(petaVarianTg[tg] || {})[mapel_atau_varian.toLowerCase()]) {
                galat.push(`Mapel/varian "${mapel_atau_varian}" tidak ada di tingkat ${tg}`);
              }
            }

            return { nomor_baris, identitas_guru, mapel_atau_varian, daftar_kelas, galat };
          });

          jumlahGalat = barisValidasi.filter((b) => b.galat.length > 0).length;
          wadahPratinjau.appendChild(
            buatKotakPesan(
              jumlahGalat > 0 ? 'bahaya' : 'sukses',
              jumlahGalat > 0
                ? `Ada ${jumlahGalat} baris bermasalah. Perbaiki berkas terlebih dahulu.`
                : `Seluruh ${barisValidasi.length} baris valid dan siap diimpor.`
            )
          );

          const tbody = buatElemen('tbody');
          for (const b of barisValidasi) {
            const adaGalat = b.galat.length > 0;
            tbody.appendChild(
              buatElemen('tr', { className: adaGalat ? 'baris-bermasalah' : '' }, [
                buatSel(String(b.nomor_baris), 'angka-tabular'),
                buatSel(b.identitas_guru || '—'),
                buatSel(b.mapel_atau_varian || '—'),
                buatSel(b.daftar_kelas || '—'),
                buatElemen('td', {}, [
                  buatElemen('span', {
                    className: adaGalat ? 'teks-status-bahaya' : 'teks-status-sukses',
                    textContent: adaGalat ? b.galat.join('; ') : 'Valid'
                  })
                ])
              ])
            );
          }

          wadahPratinjau.appendChild(
            buatElemen('div', { className: 'pembungkus-tabel' }, [
              buatElemen('table', { className: 'tabel-data' }, [
                buatElemen('thead', {}, [
                  buatElemen('tr', {}, [
                    buatElemen('th', { textContent: 'Baris' }),
                    buatElemen('th', { textContent: 'Username / NIP Guru' }),
                    buatElemen('th', { textContent: 'Mapel / Varian' }),
                    buatElemen('th', { textContent: 'Daftar Kelas' }),
                    buatElemen('th', { textContent: 'Pemeriksaan' })
                  ])
                ]),
                tbody
              ])
            ])
          );

          btnSimpanImpor.disabled = jumlahGalat > 0 || barisValidasi.length === 0;
          segarkanIkon(wadahPratinjau);
        } catch (err) {
          wadahPratinjau.appendChild(buatKotakPesan('bahaya', err.message || 'Gagal membaca berkas Excel.'));
          segarkanIkon(wadahPratinjau);
        }
      }
    });

    area.appendChild(
      buatElemen('article', { className: 'kartu' }, [
        buatElemen('div', { className: 'kepala-kartu' }, [
          buatElemen('div', {}, [
            buatElemen('p', { className: 'kicker-kartu', textContent: 'Impor Massal' }),
            buatElemen('h2', { className: 'judul-kartu', textContent: 'Impor Penugasan Guru dari Excel' })
          ])
        ]),
        buatKotakPesan(
          'info',
          'Setiap baris Excel berisi: username_atau_nip, mapel_atau_varian (nama/singkatan varian atau kode slot), dan daftar_kelas (misalnya "7A, 7B, 7C"). Kelas dalam satu baris harus berada di tingkat yang sama.'
        ),
        buatElemen('div', { className: 'kelompok-aksi' }, [
          buatElemen('button', {
            type: 'button',
            className: 'tombol tombol-sekunder',
            onClick: () => {
              try {
                unduhExcelDariObjek('template_impor_penugasan_enilai.xlsx', 'Penugasan', [
                  { username_atau_nip: 'guru', mapel_atau_varian: 'Bahasa Indonesia', daftar_kelas: '7A, 7B, 7C' },
                  { username_atau_nip: 'guru', mapel_atau_varian: 'Seni Budaya', daftar_kelas: '7A' }
                ]);
              } catch (err) {
                tampilkanToast(err.message || 'Gagal membuat template Excel.', 'bahaya');
              }
            }
          }, [ikonLucide('download'), buatElemen('span', { textContent: 'Unduh Template Excel' })])
        ]),
        buatElemen('div', { className: 'grup-input' }, [
          buatElemen('label', { className: 'label-input', textContent: 'Pilih Berkas Excel / CSV' }),
          inputFile
        ]),
        wadahPratinjau,
        buatElemen('div', { className: 'daftar-tautan-kartu' }, [btnSimpanImpor])
      ])
    );
  }

  let areaSubKonten = null;

  function gambarSubKonten() {
    if (!areaSubKonten) return;
    bersihkan(areaSubKonten);
    if (subTab === 'pemilih' && adalahAdmin) {
      gambarSubPemilihCepat(areaSubKonten);
    } else if (subTab === 'impor' && adalahAdmin) {
      gambarSubImpor(areaSubKonten);
    } else {
      gambarSubRingkasan(areaSubKonten);
    }
    segarkanIkon(areaSubKonten);
  }

  function gambar() {
    bersihkan(wadah);

    if (!adalahAdmin) {
      wadah.appendChild(
        buatKotakPesan('info', 'Mode hanya-lihat (Standar Penilaian): Anda dapat memantau matriks kelengkapan penugasan dan beban mengajar guru.')
      );
      wadah.appendChild(buatElemen('div', { style: 'height:14px;' }));
    }

    const selectTa = buatElemen('select', {
      className: 'kontrol-input',
      onChange: async (e) => {
        idTaAktif = e.target.value;
        await muatDataTa();
      }
    }, daftarTa.map((t) =>
      buatElemen('option', {
        value: t.id_ta,
        textContent: `${t.nama}${t.aktif ? ' (Aktif)' : ''}`,
        selected: t.id_ta === idTaAktif
      })
    ));

    const totalWajib = Number(dataPenugasan.total_kombinasi_wajib) || 0;
    const totalTerisi = Number(dataPenugasan.total_terisi) || 0;
    const totalKurang = Number(dataPenugasan.total_belum_lengkap) || 0;

    const bilahAtas = buatElemen('div', { className: 'bilah-alat' }, [
      buatElemen('div', { className: 'kelompok-filter' }, [
        selectTa,
        buatElemen('span', {
          className: 'keterangan-input angka-tabular',
          textContent: `Terisi: ${totalTerisi} / ${totalWajib} kombinasi · Belum lengkap: ${totalKurang}`
        })
      ])
    ]);

    const daftarSubTab = [];
    if (adalahAdmin) daftarSubTab.push({ id: 'pemilih', label: 'Pemilih Cepat', ikon: 'check-square' });
    daftarSubTab.push({ id: 'ringkasan', label: 'Ringkasan Matriks & Beban Guru', ikon: 'grid' });
    if (adalahAdmin) daftarSubTab.push({ id: 'impor', label: 'Impor Excel', ikon: 'file-spreadsheet' });

    const barSubTab = buatElemen(
      'div',
      { className: 'bar-tab', role: 'tablist' },
      daftarSubTab.map((st) =>
        buatElemen('button', {
          type: 'button',
          role: 'tab',
          className: `tombol-tab${subTab === st.id ? ' aktif' : ''}`,
          onClick: () => {
            subTab = st.id;
            gambar();
          }
        }, [ikonLucide(st.ikon), buatElemen('span', { textContent: st.label })])
      )
    );

    areaSubKonten = buatElemen('div');
    wadah.appendChild(bilahAtas);
    wadah.appendChild(barSubTab);
    wadah.appendChild(areaSubKonten);

    gambarSubKonten();
    segarkanIkon(wadah);
  }

  try {
    await muatAwal();
  } catch (err) {
    bersihkan(wadah);
    wadah.appendChild(buatKotakPesan('bahaya', err.message || 'Gagal memuat data penugasan.'));
    segarkanIkon(wadah);
  }
}

/* ==========================================================================
   TITIK MASUK HALAMAN MASTER
   ========================================================================== */

export function renderHalamanMaster(wadah, subRute) {
  bersihkan(wadah);

  const adalahAdmin = punyaPeran('admin');
  const bolehMasuk = punyaPeran('standar_penilaian');

  if (!bolehMasuk) {
    wadah.appendChild(
      buatElemen('section', { className: 'keadaan-kosong' }, [
        buatElemen('div', { className: 'ikon-keadaan-kosong' }, [ikonLucide('shield-alert', 'ikon-besar')]),
        buatElemen('h2', { textContent: 'Akses Terbatas' }),
        buatElemen('p', {
          textContent: 'Halaman Data Master hanya dapat diakses oleh Admin atau Tim Standar Penilaian (hanya-lihat).'
        }),
        buatElemen('button', {
          type: 'button',
          className: 'tombol tombol-utama',
          onClick: () => navigasiKe('#beranda')
        }, [ikonLucide('arrow-left'), buatElemen('span', { textContent: 'Kembali ke Beranda' })])
      ])
    );
    segarkanIkon(wadah);
    return;
  }

  const tabTersedia = TAB_MASTER.filter((t) => adalahAdmin || !t.khususAdmin);
  const subBersih = String(subRute || '').trim().toLowerCase();
  const tabAktifObj = tabTersedia.find((t) => t.id === subBersih) || tabTersedia[0];
  const tabAktif = tabAktifObj.id;

  const kepala = buatElemen('header', { className: 'kepala-halaman' }, [
    buatElemen('div', {}, [
      buatElemen('h1', { className: 'judul-halaman', textContent: 'Data Master Dasar' }),
      buatElemen('p', {
        className: 'subjudul-halaman',
        textContent: adalahAdmin
          ? 'Kelola tahun ajaran, akun guru & pengguna, kelas dan wali kelas, slot & varian mata pelajaran, serta penugasan mengajar.'
          : 'Tinjau data kelas dan wali kelas, slot mata pelajaran, serta kelengkapan penugasan guru (mode hanya-lihat).'
      })
    ])
  ]);

  const barTab = buatElemen(
    'nav',
    { className: 'bar-tab', 'aria-label': 'Navigasi Data Master' },
    tabTersedia.map((t) =>
      buatElemen('button', {
        type: 'button',
        className: `tombol-tab${tabAktif === t.id ? ' aktif' : ''}`,
        onClick: () => navigasiKe(`#master/${t.id}`)
      }, [ikonLucide(t.ikon), buatElemen('span', { textContent: t.label })])
    )
  );

  const areaKontenTab = buatElemen('section');
  wadah.appendChild(kepala);
  wadah.appendChild(barTab);
  wadah.appendChild(areaKontenTab);
  segarkanIkon(wadah);

  if (tabAktif === 'dasbor') {
    renderTabDasbor(areaKontenTab);
  } else if (tabAktif === 'tahun-ajaran') {
    renderTabTahunAjaran(areaKontenTab);
  } else if (tabAktif === 'pengguna') {
    renderTabPengguna(areaKontenTab);
  } else if (tabAktif === 'kelas') {
    renderTabKelas(areaKontenTab, adalahAdmin);
  } else if (tabAktif === 'mapel') {
    renderTabMapel(areaKontenTab, adalahAdmin);
  } else {
    renderTabPenugasan(areaKontenTab, adalahAdmin);
  }
}
