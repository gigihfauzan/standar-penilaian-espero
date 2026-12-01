/**
 * js/pages/siswa.js
 * Modul Data Siswa, Riwayat Rombel, Varian Seni/Prakarya, Mutasi, & Wizard Naik Kelas (Tahap 2B).
 *
 * Hak akses:
 * - Admin: akses penuh (daftar, tambah/edit, impor Excel, varian massal, mutasi, hapus aman, wizard naik kelas, batal batch).
 * - Standar Penilaian: hanya melihat daftar siswa, melihat riwayat kelas, dan mengekspor Excel.
 * Catatan: penyembunyian tombol di frontend hanya kosmetik; seluruh otorisasi ditegakkan di server.
 */

import { ambilPengaturanSekolah, ambilToken, punyaPeran } from '../auth.js';
import { panggilApi } from '../api.js';
import { navigasiKe } from '../router.js';
import {
  bacaFileExcelKeJson,
  bersihkan,
  buatElemen,
  buatKotakPesan,
  ikonLucide,
  segarkanIkon,
  tampilkanModal,
  tampilkanToast,
  unduhExcelDariObjek
} from '../ui.js';

const TAB_SISWA = [
  { id: 'daftar', label: 'Daftar Siswa & Rombel', ikon: 'graduation-cap', khususAdmin: false },
  { id: 'impor', label: 'Impor Excel Siswa', ikon: 'file-spreadsheet', khususAdmin: true },
  { id: 'naik-kelas', label: 'Wizard Naik Kelas', ikon: 'arrow-up-right', khususAdmin: true },
  { id: 'pin', label: 'PIN Siswa', ikon: 'key-round', khususAdmin: true }
];

const LABEL_MODE_NAIK = {
  '7_ke_8': 'Kelas 7 → 8 (Acak via Impor)',
  '8_ke_9': 'Kelas 8 → 9 (Kembali ke Rombel Kelas 7)',
  '9_ke_lulus': 'Kelas 9 → Lulus',
  manual: 'Penempatan Manual'
};

/* ==========================================================================
   PEMBANTU FORMAT TANGGAL, TABEL, & DIALOG KONFIRMASI
   ========================================================================== */

function buatSel(teks, kelas = '') {
  return buatElemen('td', {
    className: kelas,
    textContent: teks === undefined || teks === null ? '' : String(teks)
  });
}

function formatTanggalTampil(iso) {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(String(iso || '').trim());
  if (!m) return String(iso || '-');
  return `${m[3]}/${m[2]}/${m[1]}`;
}

function validasiTanggalKalender(thn, bln, hri) {
  if (Number.isNaN(thn) || Number.isNaN(bln) || Number.isNaN(hri)) return null;
  if (thn < 1950 || thn > 2100 || bln < 1 || bln > 12 || hri < 1 || hri > 31) return null;
  const uji = new Date(Date.UTC(thn, bln - 1, hri));
  if (
    uji.getUTCFullYear() !== thn ||
    uji.getUTCMonth() !== bln - 1 ||
    uji.getUTCDate() !== hri
  ) {
    return null;
  }
  return `${String(thn).padStart(4, '0')}-${String(bln).padStart(2, '0')}-${String(hri).padStart(2, '0')}`;
}

/**
 * Mengonversi teks dd/mm/yyyy, dd-mm-yyyy, yyyy-mm-dd, atau serial tanggal Excel ke YYYY-MM-DD.
 * Mengembalikan '' bila kosong, atau null bila format tidak sah.
 */
function normalisasiTanggalLokal(nilai) {
  if (nilai === null || nilai === undefined || nilai === '') return '';

  if (nilai instanceof Date) {
    if (Number.isNaN(nilai.getTime())) return null;
    return validasiTanggalKalender(nilai.getFullYear(), nilai.getMonth() + 1, nilai.getDate());
  }

  if (typeof nilai === 'number' && !Number.isNaN(nilai)) {
    if (nilai >= 1000 && nilai <= 90000) {
      const ms = Math.round((nilai - 25569) * 86400000);
      const d = new Date(ms);
      return validasiTanggalKalender(d.getUTCFullYear(), d.getUTCMonth() + 1, d.getUTCDate());
    }
    return null;
  }

  const teks = String(nilai).trim();
  if (!teks) return '';

  if (/^\d{5}(\.\d+)?$/.test(teks)) {
    const num = parseFloat(teks);
    if (num >= 1000 && num <= 90000) {
      const ms = Math.round((num - 25569) * 86400000);
      const d = new Date(ms);
      return validasiTanggalKalender(d.getUTCFullYear(), d.getUTCMonth() + 1, d.getUTCDate());
    }
  }

  const mIso = /^(\d{4})[-/](\d{1,2})[-/](\d{1,2})(?:[T\s].*)?$/.exec(teks);
  if (mIso) {
    return validasiTanggalKalender(parseInt(mIso[1], 10), parseInt(mIso[2], 10), parseInt(mIso[3], 10));
  }

  const mId = /^(\d{1,2})[-/](\d{1,2})[-/](\d{4})$/.exec(teks);
  if (mId) {
    return validasiTanggalKalender(parseInt(mId[3], 10), parseInt(mId[2], 10), parseInt(mId[1], 10));
  }

  return null;
}

function normalisasiJkLokal(nilai) {
  const t = String(nilai || '').trim().toUpperCase();
  if (['L', 'LK', 'LAKI-LAKI', 'LAKI LAKI', 'PRIA'].includes(t)) return 'L';
  if (['P', 'PR', 'PEREMPUAN', 'WANITA'].includes(t)) return 'P';
  return '';
}

function normalisasiStatusLokal(nilai) {
  const t = String(nilai || '').trim().toLowerCase();
  if (t === 'keluar' || t === 'pindah') return 'keluar';
  if (t === 'lulus' || t === 'alumni') return 'lulus';
  if (t === '' || t === 'aktif') return 'aktif';
  return '';
}

function labelStatusSiswa(status) {
  if (status === 'keluar') return 'Keluar';
  if (status === 'lulus') return 'Lulus';
  return 'Aktif';
}

function kelasStatusSiswa(status) {
  if (status === 'keluar') return 'teks-status-bahaya';
  if (status === 'lulus') return 'teks-status-peringatan';
  return 'teks-status-sukses';
}

function renderStatusMemuat(wadah, teks = 'Memuat data siswa...') {
  bersihkan(wadah);
  wadah.appendChild(
    buatElemen('div', { className: 'keadaan-kosong' }, [
      buatElemen('div', { className: 'pemutar' }),
      buatElemen('p', { textContent: teks })
    ])
  );
}

function tampilkanDialogKonfirmasi({ judul, pesan, labelSetuju = 'Ya, Lanjutkan', bahaya = false, onSetuju }) {
  let sedangProses = false;
  const kotak = buatElemen('div', { className: 'formulir-auth' }, [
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

  const modal = tampilkanModal({ judul, isi: kotak, kaki: [tombolBatal, tombolOk] });
}

/**
 * Mengecek apakah tingkat kelas memiliki slot mapel dengan lebih dari 1 varian (mis. Seni Budaya / Prakarya).
 */
function apakahTingkatWajibVarian(dataMaster, tingkat) {
  if (!tingkat || !dataMaster || !dataMaster.slot_multivarian) return false;
  const daftar = dataMaster.slot_multivarian[String(tingkat)] || [];
  return daftar.length > 0;
}

function ambilOpsiVarianUntukTingkat(dataMaster, tingkat) {
  const hasil = [];
  const sudah = new Set();
  const daftarSlot = (tingkat && dataMaster && dataMaster.slot_multivarian && dataMaster.slot_multivarian[String(tingkat)])
    ? dataMaster.slot_multivarian[String(tingkat)]
    : [];

  for (const sl of daftarSlot) {
    for (const v of sl.varian || []) {
      if (!sudah.has(v.nama)) {
        sudah.add(v.nama);
        hasil.push(v);
      }
    }
  }
  if (hasil.length > 0) return hasil;

  const fallback = (dataMaster && dataMaster.daftar_varian_pilihan) || ['Seni Budaya', 'Prakarya'];
  return fallback.map((nama) => ({
    nama,
    singkatan: nama === 'Seni Budaya' ? 'SB' : nama
  }));
}

function selesaikanVarianLokal(inputVarian, dataMaster, tingkat) {
  const mentah = String(inputVarian || '').trim();
  const wajib = apakahTingkatWajibVarian(dataMaster, tingkat);
  const opsi = ambilOpsiVarianUntukTingkat(dataMaster, tingkat);

  if (!mentah) {
    if (wajib) {
      return {
        valid: false,
        nilai: '',
        pesan: `Varian wajib dipilih untuk tingkat ${tingkat} (${opsi.map((o) => o.nama).join(' / ')})`
      };
    }
    return { valid: true, nilai: '', pesan: '' };
  }

  const cari = mentah.toLowerCase();
  for (const o of opsi) {
    if (
      o.nama.toLowerCase() === cari ||
      (o.singkatan && o.singkatan.toLowerCase() === cari) ||
      (cari === 'seni' && o.nama.toLowerCase().includes('seni')) ||
      (cari === 'sbk' && o.nama.toLowerCase().includes('seni'))
    ) {
      return { valid: true, nilai: o.nama, pesan: '' };
    }
  }

  if (wajib) {
    return {
      valid: false,
      nilai: '',
      pesan: `Varian "${mentah}" tidak dikenal di tingkat ${tingkat}`
    };
  }
  return { valid: true, nilai: mentah, pesan: '' };
}

/* ==========================================================================
   MODAL TAMBAH / EDIT / SISWA PINDAHAN & RIWAYAT & MUTASI
   ========================================================================== */

function bukaModalFormSiswa({ dataMaster, siswa = null, modeMutasi = false, onSelesai }) {
  const isEdit = Boolean(siswa);
  let idKelasPilihan = siswa ? siswa.id_kelas : '';
  let varianPilihan = siswa ? siswa.id_varian_pilihan : '';
  let statusPilihan = siswa ? siswa.status : 'aktif';
  let sedangSimpan = false;

  const form = buatElemen('form', { className: 'formulir-auth' });

  const inputNama = buatElemen('input', {
    type: 'text',
    className: 'kontrol-input',
    required: true,
    value: siswa ? siswa.nama : '',
    placeholder: 'Contoh: Ahmad Rizky Pratama'
  });

  const inputNisn = buatElemen('input', {
    type: 'text',
    className: 'kontrol-input angka-tabular',
    value: siswa ? siswa.nisn : '',
    placeholder: '10 digit NISN (mis. 0123456789)'
  });

  const inputNis = buatElemen('input', {
    type: 'text',
    className: 'kontrol-input angka-tabular',
    value: siswa ? siswa.nis : '',
    placeholder: 'Nomor Induk Sekolah'
  });

  const selectJk = buatElemen('select', { className: 'kontrol-input', required: true }, [
    buatElemen('option', { value: 'L', textContent: 'Laki-laki (L)', selected: !siswa || siswa.jenis_kelamin === 'L' }),
    buatElemen('option', { value: 'P', textContent: 'Perempuan (P)', selected: siswa && siswa.jenis_kelamin === 'P' })
  ]);

  const inputTglLahir = buatElemen('input', {
    type: 'date',
    className: 'kontrol-input angka-tabular',
    required: true,
    value: siswa ? siswa.tanggal_lahir : ''
  });

  const selectKelas = buatElemen('select', { className: 'kontrol-input' }, [
    buatElemen('option', { value: '', textContent: '-- Belum ditempatkan --' }),
    ...(dataMaster.kelas || []).map((k) =>
      buatElemen('option', {
        value: k.id_kelas,
        textContent: `Kelas ${k.nama_kelas} (Tingkat ${k.tingkat})`,
        selected: idKelasPilihan === k.id_kelas
      })
    )
  ]);

  const selectVarian = buatElemen('select', { className: 'kontrol-input' });
  const labelVarian = buatElemen('label', { className: 'label-input', textContent: 'Pilihan Varian (Seni / Prakarya)' });
  const ketVarian = buatElemen('span', { className: 'keterangan-input' });

  function segarkanDropdownVarian() {
    const kObj = (dataMaster.kelas || []).find((k) => k.id_kelas === selectKelas.value);
    const tingkat = kObj ? kObj.tingkat : '';
    const wajib = apakahTingkatWajibVarian(dataMaster, tingkat);
    const opsi = ambilOpsiVarianUntukTingkat(dataMaster, tingkat);

    bersihkan(selectVarian);
    selectVarian.appendChild(
      buatElemen('option', {
        value: '',
        textContent: wajib ? '-- Pilih varian (Wajib) --' : '-- Tidak wajib / belum dipilih --'
      })
    );
    for (const o of opsi) {
      selectVarian.appendChild(
        buatElemen('option', {
          value: o.nama,
          textContent: o.nama,
          selected: varianPilihan === o.nama
        })
      );
    }
    labelVarian.textContent = wajib
      ? 'Pilihan Varian (Seni / Prakarya) *'
      : 'Pilihan Varian (Seni / Prakarya)';
    ketVarian.textContent = wajib
      ? `Tingkat ${tingkat} memiliki slot mapel multi-varian, pilihan ini wajib diisi dan melekat hingga kelas 9.`
      : 'Pilihan varian melekat pada siswa dan ikut terbawa saat naik kelas 7 → 8 → 9.';
  }

  selectKelas.addEventListener('change', () => {
    idKelasPilihan = selectKelas.value;
    segarkanDropdownVarian();
  });
  selectVarian.addEventListener('change', () => {
    varianPilihan = selectVarian.value;
  });
  segarkanDropdownVarian();

  const hariIniIso = new Date().toISOString().slice(0, 10);
  const inputTglMasuk = buatElemen('input', {
    type: 'date',
    className: 'kontrol-input angka-tabular',
    value: siswa ? siswa.tanggal_masuk : (modeMutasi ? hariIniIso : '')
  });

  const inputSekolahAsal = buatElemen('input', {
    type: 'text',
    className: 'kontrol-input',
    placeholder: 'Contoh: SMP Negeri 2 Harapan'
  });

  const inputCatatan = buatElemen('textarea', {
    className: 'kontrol-input',
    value: siswa ? siswa.catatan : '',
    placeholder: 'Catatan tambahan (opsional)'
  });

  if (isEdit) {
    form.appendChild(
      buatKotakPesan('info', `ID Internal Siswa: ${siswa.id_siswa} · Status saat ini: ${labelStatusSiswa(statusPilihan)}`)
    );
  } else if (modeMutasi) {
    form.appendChild(
      buatKotakPesan('info', 'Mode Siswa Baru / Pindahan: asal sekolah akan otomatis dicatat pada kolom catatan dan riwayat kelas.')
    );
  }

  form.appendChild(
    buatElemen('div', { className: 'grup-input' }, [
      buatElemen('label', { className: 'label-input', textContent: 'Nama Lengkap Siswa *' }),
      inputNama
    ])
  );

  form.appendChild(
    buatElemen('div', { className: 'grid-dua-kolom' }, [
      buatElemen('div', { className: 'grup-input' }, [
        buatElemen('label', { className: 'label-input', textContent: 'NISN' }),
        inputNisn,
        buatElemen('span', { className: 'keterangan-input', textContent: 'Isi NISN atau NIS (minimal salah satu).' })
      ]),
      buatElemen('div', { className: 'grup-input' }, [
        buatElemen('label', { className: 'label-input', textContent: 'NIS' }),
        inputNis
      ])
    ])
  );

  form.appendChild(
    buatElemen('div', { className: 'grid-dua-kolom' }, [
      buatElemen('div', { className: 'grup-input' }, [
        buatElemen('label', { className: 'label-input', textContent: 'Jenis Kelamin *' }),
        selectJk
      ]),
      buatElemen('div', { className: 'grup-input' }, [
        buatElemen('label', { className: 'label-input', textContent: 'Tanggal Lahir *' }),
        inputTglLahir
      ])
    ])
  );

  form.appendChild(
    buatElemen('div', { className: 'grid-dua-kolom' }, [
      buatElemen('div', { className: 'grup-input' }, [
        buatElemen('label', { className: 'label-input', textContent: 'Penempatan Kelas (TA Terpilih)' }),
        selectKelas
      ]),
      buatElemen('div', { className: 'grup-input' }, [
        labelVarian,
        selectVarian,
        ketVarian
      ])
    ])
  );

  if (modeMutasi || isEdit) {
    const blokMutasi = [
      buatElemen('div', { className: 'grup-input' }, [
        buatElemen('label', { className: 'label-input', textContent: 'Tanggal Masuk' }),
        inputTglMasuk
      ])
    ];
    if (modeMutasi) {
      blokMutasi.push(
        buatElemen('div', { className: 'grup-input' }, [
          buatElemen('label', { className: 'label-input', textContent: 'Sekolah Asal (Pindahan)' }),
          inputSekolahAsal
        ])
      );
    }
    form.appendChild(buatElemen('div', { className: 'grid-dua-kolom' }, blokMutasi));
  }

  form.appendChild(
    buatElemen('div', { className: 'grup-input' }, [
      buatElemen('label', { className: 'label-input', textContent: 'Catatan' }),
      inputCatatan
    ])
  );

  const areaGalat = buatElemen('div');
  form.appendChild(areaGalat);

  const tombolBatal = buatElemen('button', {
    type: 'button',
    className: 'tombol tombol-sekunder',
    onClick: () => modal.tutup()
  }, [buatElemen('span', { textContent: 'Batal' })]);

  const tombolSimpan = buatElemen('button', {
    type: 'button',
    className: 'tombol tombol-utama',
    onClick: async () => {
      if (sedangSimpan) return;
      bersihkan(areaGalat);
      if (!inputNama.value.trim()) {
        areaGalat.appendChild(buatKotakPesan('bahaya', 'Nama lengkap siswa wajib diisi.'));
        return;
      }
      if (!inputNisn.value.trim() && !inputNis.value.trim()) {
        areaGalat.appendChild(buatKotakPesan('bahaya', 'Minimal salah satu dari NISN atau NIS harus diisi.'));
        return;
      }
      if (!inputTglLahir.value) {
        areaGalat.appendChild(buatKotakPesan('bahaya', 'Tanggal lahir wajib diisi.'));
        return;
      }

      sedangSimpan = true;
      tombolSimpan.disabled = true;
      try {
        const respon = await panggilApi(
          'simpanSiswa',
          {
            id_siswa: siswa ? siswa.id_siswa : '',
            id_ta: dataMaster.id_ta,
            nisn: inputNisn.value.trim(),
            nis: inputNis.value.trim(),
            nama: inputNama.value.trim(),
            jenis_kelamin: selectJk.value,
            tanggal_lahir: inputTglLahir.value,
            id_kelas: selectKelas.value,
            id_varian_pilihan: selectVarian.value,
            status: statusPilihan,
            tanggal_masuk: inputTglMasuk.value || '',
            sekolah_asal: modeMutasi ? inputSekolahAsal.value.trim() : '',
            catatan: inputCatatan.value.trim(),
            mode_mutasi: modeMutasi
          },
          ambilToken()
        );
        tampilkanToast(isEdit ? 'Data siswa berhasil diperbarui.' : 'Data siswa berhasil disimpan.', 'sukses');
        modal.tutup();
        onSelesai(respon);
      } catch (err) {
        areaGalat.appendChild(buatKotakPesan('bahaya', err.message || 'Gagal menyimpan data siswa.'));
        sedangSimpan = false;
        tombolSimpan.disabled = false;
      }
    }
  }, [
    ikonLucide('save'),
    buatElemen('span', { textContent: isEdit ? 'Simpan Perubahan' : 'Simpan Siswa' })
  ]);

  const modal = tampilkanModal({
    judul: isEdit
      ? `Edit Data Siswa — ${siswa.nama}`
      : (modeMutasi ? 'Tambah Siswa Baru / Pindahan' : 'Tambah Siswa'),
    isi: form,
    kaki: [tombolBatal, tombolSimpan],
    lebar: true
  });
}

async function bukaModalRiwayatSiswa(siswa) {
  const isi = buatElemen('div', { className: 'formulir-auth' });
  renderStatusMemuat(isi, 'Mengambil riwayat rombel siswa...');

  const modal = tampilkanModal({
    judul: `Riwayat Kelas — ${siswa.nama}`,
    isi,
    kaki: [
      buatElemen('button', {
        type: 'button',
        className: 'tombol tombol-sekunder',
        onClick: () => modal.tutup()
      }, [buatElemen('span', { textContent: 'Tutup' })])
    ],
    lebar: true
  });

  try {
    const res = await panggilApi('ambilDetailRiwayatSiswa', { id_siswa: siswa.id_siswa }, ambilToken());
    bersihkan(isi);

    const s = res.siswa;
    isi.appendChild(
      buatKotakPesan(
        'info',
        `NISN: ${s.nisn || '-'} · NIS: ${s.nis || '-'} · L/P: ${s.jenis_kelamin} · Tgl Lahir: ${formatTanggalTampil(s.tanggal_lahir)} · Varian: ${s.id_varian_pilihan || 'Belum dipilih'} · Status: ${labelStatusSiswa(s.status)}`
      )
    );

    if (!res.riwayat || res.riwayat.length === 0) {
      isi.appendChild(buatKotakPesan('peringatan', 'Siswa ini belum memiliki catatan riwayat kelas.'));
      return;
    }

    const tbody = buatElemen('tbody');
    for (const r of res.riwayat) {
      tbody.appendChild(
        buatElemen('tr', {}, [
          buatSel(r.nama_ta, 'angka-tabular'),
          buatSel(`Tingkat ${r.tingkat || '-'}`),
          buatSel(r.nama_kelas),
          buatSel(r.tanggal_mulai ? formatTanggalTampil(r.tanggal_mulai) : '-', 'angka-tabular'),
          buatSel(r.tanggal_selesai ? formatTanggalTampil(r.tanggal_selesai) : 'Aktif saat ini', 'angka-tabular'),
          buatSel(r.id_batch || '-', 'angka-tabular'),
          buatSel(r.catatan || '-')
        ])
      );
    }

    isi.appendChild(
      buatElemen('div', { className: 'pembungkus-tabel' }, [
        buatElemen('table', { className: 'tabel-data' }, [
          buatElemen('thead', {}, [
            buatElemen('tr', {}, [
              buatElemen('th', { textContent: 'Tahun Ajaran' }),
              buatElemen('th', { textContent: 'Tingkat' }),
              buatElemen('th', { textContent: 'Kelas' }),
              buatElemen('th', { textContent: 'Tgl Mulai' }),
              buatElemen('th', { textContent: 'Tgl Selesai' }),
              buatElemen('th', { textContent: 'ID Batch' }),
              buatElemen('th', { textContent: 'Catatan' })
            ])
          ]),
          tbody
        ])
      ])
    );
  } catch (err) {
    bersihkan(isi);
    isi.appendChild(buatKotakPesan('bahaya', err.message || 'Gagal memuat riwayat siswa.'));
  }
}

function bukaModalMutasiStatus({ dataMaster, siswa, onSelesai }) {
  let sedangSimpan = false;
  const form = buatElemen('div', { className: 'formulir-auth' });

  form.appendChild(
    buatKotakPesan(
      'peringatan',
      'Perubahan status ke Keluar atau Lulus TIDAK menghapus riwayat kelas maupun histori nilai siswa. Riwayat nilai tetap aman untuk arsip.'
    )
  );

  const selectStatus = buatElemen('select', { className: 'kontrol-input' }, [
    buatElemen('option', { value: 'keluar', textContent: 'Mutasi Keluar / Pindah Sekolah', selected: siswa.status === 'aktif' || siswa.status === 'keluar' }),
    buatElemen('option', { value: 'lulus', textContent: 'Lulus', selected: siswa.status === 'lulus' }),
    buatElemen('option', { value: 'aktif', textContent: 'Aktifkan Kembali' })
  ]);

  const inputTgl = buatElemen('input', {
    type: 'date',
    className: 'kontrol-input angka-tabular',
    value: siswa.tanggal_keluar || new Date().toISOString().slice(0, 10)
  });

  const inputAlasan = buatElemen('textarea', {
    className: 'kontrol-input',
    placeholder: 'Contoh: Pindah domisili mengikuti orang tua ke luar kota'
  });

  form.appendChild(
    buatElemen('div', { className: 'grid-dua-kolom' }, [
      buatElemen('div', { className: 'grup-input' }, [
        buatElemen('label', { className: 'label-input', textContent: 'Status Baru' }),
        selectStatus
      ]),
      buatElemen('div', { className: 'grup-input' }, [
        buatElemen('label', { className: 'label-input', textContent: 'Tanggal Keluar / Lulus' }),
        inputTgl
      ])
    ])
  );

  form.appendChild(
    buatElemen('div', { className: 'grup-input' }, [
      buatElemen('label', { className: 'label-input', textContent: 'Alasan / Keterangan Mutasi *' }),
      inputAlasan
    ])
  );

  const areaGalat = buatElemen('div');
  form.appendChild(areaGalat);

  const tombolBatal = buatElemen('button', {
    type: 'button',
    className: 'tombol tombol-sekunder',
    onClick: () => modal.tutup()
  }, [buatElemen('span', { textContent: 'Batal' })]);

  const tombolSimpan = buatElemen('button', {
    type: 'button',
    className: 'tombol tombol-utama',
    onClick: async () => {
      if (sedangSimpan) return;
      bersihkan(areaGalat);
      if (selectStatus.value === 'keluar' && !inputAlasan.value.trim()) {
        areaGalat.appendChild(buatKotakPesan('bahaya', 'Alasan mutasi keluar wajib diisi.'));
        return;
      }
      sedangSimpan = true;
      tombolSimpan.disabled = true;
      try {
        const res = await panggilApi(
          'ubahStatusSiswa',
          {
            id_siswa: siswa.id_siswa,
            id_ta: dataMaster.id_ta,
            status: selectStatus.value,
            tanggal_keluar: inputTgl.value,
            alasan: inputAlasan.value.trim()
          },
          ambilToken()
        );
        tampilkanToast(`Status "${siswa.nama}" diperbarui menjadi ${labelStatusSiswa(selectStatus.value)}.`, 'sukses');
        modal.tutup();
        onSelesai(res);
      } catch (err) {
        areaGalat.appendChild(buatKotakPesan('bahaya', err.message || 'Gagal mengubah status siswa.'));
        sedangSimpan = false;
        tombolSimpan.disabled = false;
      }
    }
  }, [buatElemen('span', { textContent: 'Simpan Status Mutasi' })]);

  const modal = tampilkanModal({
    judul: `Mutasi Status — ${siswa.nama}`,
    isi: form,
    kaki: [tombolBatal, tombolSimpan]
  });
}

function bukaModalTerapkanVarianMassal({ dataMaster, onSelesai }) {
  const kelasTerpilih = new Set();
  let sedangSimpan = false;
  const opsiVarian = ambilOpsiVarianUntukTingkat(dataMaster, '');

  const form = buatElemen('div', { className: 'formulir-auth' });
  form.appendChild(
    buatKotakPesan(
      'info',
      'Terapkan pilihan varian Seni Budaya atau Prakarya ke seluruh siswa aktif di kelas yang dicentang (misal 7A–7D Seni Budaya, 7E–7G Prakarya). Pilihan ini tetap melekat saat naik ke kelas 8 dan 9.'
    )
  );

  const selectVarian = buatElemen('select', { className: 'kontrol-input' },
    opsiVarian.map((o) => buatElemen('option', { value: o.nama, textContent: o.nama }))
  );

  form.appendChild(
    buatElemen('div', { className: 'grup-input' }, [
      buatElemen('label', { className: 'label-input', textContent: 'Pilih Varian Seni / Prakarya' }),
      selectVarian
    ])
  );

  const ringkasanInfo = buatElemen('div');
  const daftarCheckbox = [];

  function segarkanRingkasan() {
    bersihkan(ringkasanInfo);
    const siswaTerdampak = (dataMaster.daftar || []).filter(
      (s) => s.status === 'aktif' && kelasTerpilih.has(s.id_kelas)
    );
    const sudahBerbeda = siswaTerdampak.filter(
      (s) => s.id_varian_pilihan && s.id_varian_pilihan !== selectVarian.value
    ).length;

    if (kelasTerpilih.size === 0) {
      ringkasanInfo.appendChild(buatKotakPesan('info', 'Centang satu atau beberapa kelas di bawah ini.'));
    } else {
      const pesan = `${siswaTerdampak.length} siswa aktif pada ${kelasTerpilih.size} kelas terpilih akan disetel ke "${selectVarian.value}".` +
        (sudahBerbeda > 0 ? ` (${sudahBerbeda} siswa sebelumnya memilih varian lain dan akan diperbarui.)` : '');
      ringkasanInfo.appendChild(buatKotakPesan(sudahBerbeda > 0 ? 'peringatan' : 'sukses', pesan));
    }
  }

  selectVarian.addEventListener('change', segarkanRingkasan);

  const grupPintasan = buatElemen('div', { className: 'kelompok-aksi' });
  for (const tg of ['7', '8', '9']) {
    const kelasTg = (dataMaster.kelas || []).filter((k) => k.tingkat === tg);
    if (kelasTg.length === 0) continue;
    grupPintasan.appendChild(
      buatElemen('button', {
        type: 'button',
        className: 'tombol tombol-sekunder tombol-kecil',
        onClick: () => {
          for (const k of kelasTg) kelasTerpilih.add(k.id_kelas);
          for (const item of daftarCheckbox) {
            item.cb.checked = kelasTerpilih.has(item.id_kelas);
          }
          segarkanRingkasan();
        }
      }, [buatElemen('span', { textContent: `Pilih Semua Tingkat ${tg}` })])
    );
  }
  grupPintasan.appendChild(
    buatElemen('button', {
      type: 'button',
      className: 'tombol tombol-halus tombol-kecil',
      onClick: () => {
        kelasTerpilih.clear();
        for (const item of daftarCheckbox) item.cb.checked = false;
        segarkanRingkasan();
      }
    }, [buatElemen('span', { textContent: 'Kosongkan' })])
  );

  const gridKelas = buatElemen('div', { className: 'daftar-centang-kelas' });
  for (const k of dataMaster.kelas || []) {
    const cb = buatElemen('input', {
      type: 'checkbox',
      onChange: () => {
        if (cb.checked) kelasTerpilih.add(k.id_kelas);
        else kelasTerpilih.delete(k.id_kelas);
        segarkanRingkasan();
      }
    });
    daftarCheckbox.push({ id_kelas: k.id_kelas, cb });
    gridKelas.appendChild(
      buatElemen('label', { className: 'item-centang' }, [
        cb,
        buatElemen('span', { textContent: k.nama_kelas })
      ])
    );
  }

  form.appendChild(
    buatElemen('div', { className: 'grup-input' }, [
      buatElemen('label', { className: 'label-input', textContent: 'Pilih Kelas Target' }),
      grupPintasan,
      gridKelas
    ])
  );
  form.appendChild(ringkasanInfo);
  segarkanRingkasan();

  const tombolBatal = buatElemen('button', {
    type: 'button',
    className: 'tombol tombol-sekunder',
    onClick: () => modal.tutup()
  }, [buatElemen('span', { textContent: 'Batal' })]);

  const tombolSimpan = buatElemen('button', {
    type: 'button',
    className: 'tombol tombol-utama',
    onClick: async () => {
      if (sedangSimpan) return;
      if (kelasTerpilih.size === 0) {
        tampilkanToast('Pilih minimal satu kelas terlebih dahulu.', 'bahaya');
        return;
      }
      sedangSimpan = true;
      tombolSimpan.disabled = true;
      try {
        const res = await panggilApi(
          'terapkanVarianMassal',
          {
            id_ta: dataMaster.id_ta,
            daftar_id_kelas: [...kelasTerpilih],
            varian: selectVarian.value
          },
          ambilToken()
        );
        const info = res.hasil_varian || {};
        tampilkanToast(
          `Varian "${info.varian || selectVarian.value}" diterapkan ke ${info.jumlah_diperbarui || 0} siswa.`,
          'sukses'
        );
        modal.tutup();
        onSelesai(res);
      } catch (err) {
        tampilkanToast(err.message || 'Gagal menerapkan varian massal.', 'bahaya');
        sedangSimpan = false;
        tombolSimpan.disabled = false;
      }
    }
  }, [
    ikonLucide('check'),
    buatElemen('span', { textContent: 'Terapkan ke Kelas Terpilih' })
  ]);

  const modal = tampilkanModal({
    judul: 'Terapkan Varian Seni / Prakarya Massal',
    isi: form,
    kaki: [tombolBatal, tombolSimpan],
    lebar: true
  });
}

function eksporDaftarSiswaExcel(daftarBaris, namaFile) {
  if (!daftarBaris || daftarBaris.length === 0) {
    tampilkanToast('Tidak ada data siswa untuk diekspor.', 'info');
    return;
  }
  const barisExcel = daftarBaris.map((s) => ({
    NISN: s.nisn || '',
    NIS: s.nis || '',
    Nama_Lengkap: s.nama,
    Jenis_Kelamin: s.jenis_kelamin,
    Tanggal_Lahir: s.tanggal_lahir || '',
    Kelas: s.nama_kelas || '',
    Tingkat: s.tingkat || '',
    Varian_Seni_Prakarya: s.id_varian_pilihan || '',
    Status: labelStatusSiswa(s.status),
    Tanggal_Masuk: s.tanggal_masuk || '',
    Tanggal_Keluar: s.tanggal_keluar || '',
    Catatan: s.catatan || ''
  }));
  try {
    unduhExcelDariObjek(namaFile, 'Data Siswa', barisExcel);
    tampilkanToast(`Berhasil mengekspor ${barisExcel.length} data siswa ke Excel.`, 'sukses');
  } catch (err) {
    tampilkanToast(err.message || 'Gagal membuat berkas Excel.', 'bahaya');
  }
}

/* ==========================================================================
   1. TAB DAFTAR SISWA & ROMBEL
   ========================================================================== */

function renderTabDaftarSiswa({ wadah, state, bisaKelola, muatDataSiswa, pindahTab }) {
  const dataMaster = state.dataMaster;
  if (!dataMaster) return;

  const semuaSiswa = dataMaster.daftar || [];
  const ring = dataMaster.ringkasan || {};
  const perTingkat = ring.per_tingkat || { '7': 0, '8': 0, '9': 0 };
  const varianCount = ring.per_varian || {};
  const varianRingkasTeks = Object.entries(varianCount)
    .map(([k, v]) => `${k}: ${v}`)
    .join(' · ') || 'Belum ada siswa aktif';

  bersihkan(wadah);

  // KPI Ringkasan
  const gridKpi = buatElemen('div', { className: 'grid-kpi' }, [
    buatElemen('article', { className: 'kartu-kpi' }, [
      buatElemen('span', { className: 'label-kpi', textContent: 'Siswa Aktif' }),
      buatElemen('span', { className: 'nilai-kpi angka-tabular', textContent: String(ring.total_aktif || 0) }),
      buatElemen('span', {
        className: 'keterangan-kpi angka-tabular',
        textContent: `Kls 7: ${perTingkat['7'] || 0} · Kls 8: ${perTingkat['8'] || 0} · Kls 9: ${perTingkat['9'] || 0}`
      })
    ]),
    buatElemen('article', { className: 'kartu-kpi' }, [
      buatElemen('span', { className: 'label-kpi', textContent: 'Sebaran Varian Seni / Prakarya' }),
      buatElemen('span', {
        className: 'nilai-kpi angka-tabular',
        textContent: String((varianCount['Seni Budaya'] || 0) + (varianCount['Prakarya'] || 0))
      }),
      buatElemen('span', { className: 'keterangan-kpi', textContent: varianRingkasTeks })
    ]),
    buatElemen('article', { className: 'kartu-kpi' }, [
      buatElemen('span', { className: 'label-kpi', textContent: 'Belum Ditempatkan / Mutasi' }),
      buatElemen('span', {
        className: `nilai-kpi angka-tabular ${(ring.belum_punya_kelas_di_ta || 0) > 0 ? 'teks-status-peringatan' : ''}`,
        textContent: String(ring.belum_punya_kelas_di_ta || 0)
      }),
      buatElemen('span', {
        className: 'keterangan-kpi angka-tabular',
        textContent: `Keluar: ${ring.total_keluar || 0} · Lulus: ${ring.total_lulus || 0}`
      })
    ]),
    buatElemen('article', { className: 'kartu-kpi' }, [
      buatElemen('span', { className: 'label-kpi', textContent: 'Hak Akses Anda' }),
      buatElemen('span', {
        className: 'nilai-kpi',
        style: 'font-size:18px; padding-top:4px;',
        textContent: bisaKelola ? 'Admin (Penuh)' : 'Standar Penilaian'
      }),
      buatElemen('span', {
        className: 'keterangan-kpi',
        textContent: bisaKelola ? 'Kelola siswa, varian, impor & naik kelas' : 'Hanya-lihat & ekspor daftar siswa'
      })
    ])
  ]);
  wadah.appendChild(gridKpi);

  // Bilah Alat & Filter
  const selectTa = buatElemen('select', {
    className: 'kontrol-input',
    'aria-label': 'Pilih Tahun Ajaran',
    onChange: async () => {
      state.idTaDipilih = selectTa.value;
      state.filterKelas = '';
      state.halaman = 1;
      await muatDataSiswa(selectTa.value);
    }
  }, (dataMaster.tahun_ajaran || []).map((ta) =>
    buatElemen('option', {
      value: ta.id_ta,
      textContent: `TA ${ta.nama}${ta.aktif ? ' (Aktif)' : ''}`,
      selected: ta.id_ta === dataMaster.id_ta
    })
  ));

  const inputCari = buatElemen('input', {
    type: 'search',
    className: 'kontrol-input input-cari',
    placeholder: 'Cari nama, NISN, atau NIS...',
    value: state.cari
  });

  const selectTingkat = buatElemen('select', { className: 'kontrol-input', 'aria-label': 'Filter Tingkat' }, [
    buatElemen('option', { value: '', textContent: 'Semua Tingkat', selected: state.filterTingkat === '' }),
    buatElemen('option', { value: '7', textContent: 'Tingkat 7', selected: state.filterTingkat === '7' }),
    buatElemen('option', { value: '8', textContent: 'Tingkat 8', selected: state.filterTingkat === '8' }),
    buatElemen('option', { value: '9', textContent: 'Tingkat 9', selected: state.filterTingkat === '9' })
  ]);

  const selectKelas = buatElemen('select', { className: 'kontrol-input', 'aria-label': 'Filter Kelas' });
  function isiSelectKelas() {
    bersihkan(selectKelas);
    selectKelas.appendChild(buatElemen('option', { value: '', textContent: 'Semua Kelas' }));
    const kelasList = (dataMaster.kelas || []).filter(
      (k) => !state.filterTingkat || k.tingkat === state.filterTingkat
    );
    for (const k of kelasList) {
      selectKelas.appendChild(
        buatElemen('option', {
          value: k.id_kelas,
          textContent: `Kelas ${k.nama_kelas}`,
          selected: state.filterKelas === k.id_kelas
        })
      );
    }
    selectKelas.appendChild(
      buatElemen('option', {
        value: '__BELUM__',
        textContent: 'Belum Punya Kelas',
        selected: state.filterKelas === '__BELUM__'
      })
    );
  }
  isiSelectKelas();

  const selectStatus = buatElemen('select', { className: 'kontrol-input', 'aria-label': 'Filter Status Siswa' }, [
    buatElemen('option', { value: 'aktif', textContent: 'Status: Aktif', selected: state.filterStatus === 'aktif' }),
    buatElemen('option', { value: 'keluar', textContent: 'Status: Keluar', selected: state.filterStatus === 'keluar' }),
    buatElemen('option', { value: 'lulus', textContent: 'Status: Lulus', selected: state.filterStatus === 'lulus' }),
    buatElemen('option', { value: 'semua', textContent: 'Semua Status', selected: state.filterStatus === 'semua' })
  ]);

  const daftarOpsiVarianFilter = dataMaster.daftar_varian_pilihan || ['Seni Budaya', 'Prakarya'];
  const selectVarian = buatElemen('select', { className: 'kontrol-input', 'aria-label': 'Filter Varian' }, [
    buatElemen('option', { value: '', textContent: 'Semua Varian', selected: state.filterVarian === '' }),
    ...daftarOpsiVarianFilter.map((v) =>
      buatElemen('option', { value: v, textContent: v, selected: state.filterVarian === v })
    ),
    buatElemen('option', { value: '__KOSONG__', textContent: 'Varian Belum Dipilih', selected: state.filterVarian === '__KOSONG__' })
  ]);

  const kelompokFilter = buatElemen('div', { className: 'kelompok-filter' }, [
    selectTa,
    inputCari,
    selectTingkat,
    selectKelas,
    selectStatus,
    selectVarian
  ]);

  const kelompokAksi = buatElemen('div', { className: 'kelompok-aksi' });
  if (bisaKelola) {
    kelompokAksi.appendChild(
      buatElemen('button', {
        type: 'button',
        className: 'tombol tombol-utama',
        onClick: () =>
          bukaModalFormSiswa({
            dataMaster,
            modeMutasi: false,
            onSelesai: (res) => {
              state.dataMaster = res;
              renderTabDaftarSiswa({ wadah, state, bisaKelola, muatDataSiswa, pindahTab });
            }
          })
      }, [ikonLucide('user-plus'), buatElemen('span', { textContent: 'Tambah Siswa' })])
    );

    kelompokAksi.appendChild(
      buatElemen('button', {
        type: 'button',
        className: 'tombol tombol-sekunder',
        onClick: () =>
          bukaModalFormSiswa({
            dataMaster,
            modeMutasi: true,
            onSelesai: (res) => {
              state.dataMaster = res;
              renderTabDaftarSiswa({ wadah, state, bisaKelola, muatDataSiswa, pindahTab });
            }
          })
      }, [ikonLucide('arrow-right-left'), buatElemen('span', { textContent: 'Siswa Pindahan' })])
    );

    kelompokAksi.appendChild(
      buatElemen('button', {
        type: 'button',
        className: 'tombol tombol-sekunder',
        onClick: () =>
          bukaModalTerapkanVarianMassal({
            dataMaster,
            onSelesai: (res) => {
              state.dataMaster = res;
              renderTabDaftarSiswa({ wadah, state, bisaKelola, muatDataSiswa, pindahTab });
            }
          })
      }, [ikonLucide('sparkles'), buatElemen('span', { textContent: 'Varian per Kelas' })])
    );

    kelompokAksi.appendChild(
      buatElemen('button', {
        type: 'button',
        className: 'tombol tombol-sekunder',
        onClick: () => pindahTab('impor')
      }, [ikonLucide('upload'), buatElemen('span', { textContent: 'Impor Excel' })])
    );
  }

  const wadahTabel = buatElemen('div');

  function ambilDataTerfilter() {
    const q = state.cari.trim().toLowerCase();
    return semuaSiswa.filter((s) => {
      if (state.filterStatus !== 'semua' && s.status !== state.filterStatus) return false;
      if (state.filterTingkat && s.tingkat !== state.filterTingkat) return false;
      if (state.filterKelas === '__BELUM__' && s.id_kelas) return false;
      if (state.filterKelas && state.filterKelas !== '__BELUM__' && s.id_kelas !== state.filterKelas) return false;
      if (state.filterVarian === '__KOSONG__' && s.id_varian_pilihan) return false;
      if (state.filterVarian && state.filterVarian !== '__KOSONG__' && s.id_varian_pilihan !== state.filterVarian) return false;
      if (q) {
        const cocok = s.nama.toLowerCase().includes(q) ||
          s.nisn.toLowerCase().includes(q) ||
          s.nis.toLowerCase().includes(q);
        if (!cocok) return false;
      }
      return true;
    });
  }

  kelompokAksi.appendChild(
    buatElemen('button', {
      type: 'button',
      className: 'tombol tombol-sekunder',
      onClick: () => {
        const terfilter = ambilDataTerfilter();
        const taObj = (dataMaster.tahun_ajaran || []).find((t) => t.id_ta === dataMaster.id_ta);
        const labelTa = taObj ? taObj.nama.replace('/', '-') : 'TA';
        const isiEkspor = buatElemen('div', { className: 'formulir-auth' }, [
          buatElemen('p', {
            className: 'deskripsi-kartu',
            textContent: 'Pilih cakupan data siswa yang ingin diunduh sebagai berkas Excel (.xlsx).'
          })
        ]);
        const m = tampilkanModal({
          judul: 'Ekspor Data Siswa ke Excel',
          isi: isiEkspor,
          kaki: [
            buatElemen('button', {
              type: 'button',
              className: 'tombol tombol-sekunder',
              onClick: () => {
                eksporDaftarSiswaExcel(semuaSiswa, `data_siswa_${labelTa}_semua.xlsx`);
                m.tutup();
              }
            }, [buatElemen('span', { textContent: `Semua (${semuaSiswa.length})` })]),
            buatElemen('button', {
              type: 'button',
              className: 'tombol tombol-utama',
              onClick: () => {
                eksporDaftarSiswaExcel(terfilter, `data_siswa_${labelTa}_terfilter.xlsx`);
                m.tutup();
              }
            }, [
              ikonLucide('download'),
              buatElemen('span', { textContent: `Sesuai Filter (${terfilter.length})` })
            ])
          ]
        });
      }
    }, [ikonLucide('download'), buatElemen('span', { textContent: 'Ekspor Excel' })])
  );

  wadah.appendChild(buatElemen('div', { className: 'bilah-alat' }, [kelompokFilter, kelompokAksi]));
  wadah.appendChild(wadahTabel);

  function renderTabel() {
    bersihkan(wadahTabel);
    const terfilter = ambilDataTerfilter();
    const perHalaman = state.perHalaman || 25;
    const totalHalaman = Math.max(1, Math.ceil(terfilter.length / perHalaman));
    if (state.halaman > totalHalaman) state.halaman = totalHalaman;
    const indeksAwal = (state.halaman - 1) * perHalaman;
    const potongan = terfilter.slice(indeksAwal, indeksAwal + perHalaman);

    if (terfilter.length === 0) {
      wadahTabel.appendChild(
        buatKotakPesan('info', 'Tidak ada data siswa yang cocok dengan filter atau kata kunci saat ini.')
      );
      segarkanIkon(wadahTabel);
      return;
    }

    const tbody = buatElemen('tbody');
    potongan.forEach((s, idx) => {
      const selNama = buatElemen('td', {}, [
        buatElemen('div', { style: 'font-weight:600;', textContent: s.nama }),
        s.catatan
          ? buatElemen('div', { className: 'teks-sekunder-kecil', textContent: s.catatan })
          : null
      ]);

      const selIdentitas = buatElemen('td', { className: 'angka-tabular' }, [
        buatElemen('div', { textContent: s.nisn ? `NISN: ${s.nisn}` : 'NISN: -' }),
        buatElemen('div', { className: 'teks-sekunder-kecil', textContent: `NIS: ${s.nis || '-'}` })
      ]);

      const tombolAksi = [
        buatElemen('button', {
          type: 'button',
          className: 'tombol tombol-sekunder tombol-kecil',
          onClick: () => bukaModalRiwayatSiswa(s)
        }, [buatElemen('span', { textContent: 'Riwayat' })])
      ];

      if (bisaKelola) {
        tombolAksi.push(
          buatElemen('button', {
            type: 'button',
            className: 'tombol tombol-sekunder tombol-kecil',
            onClick: () =>
              bukaModalFormSiswa({
                dataMaster,
                siswa: s,
                modeMutasi: false,
                onSelesai: (res) => {
                  state.dataMaster = res;
                  renderTabDaftarSiswa({ wadah, state, bisaKelola, muatDataSiswa, pindahTab });
                }
              })
          }, [buatElemen('span', { textContent: 'Edit' })]),
          buatElemen('button', {
            type: 'button',
            className: 'tombol tombol-sekunder tombol-kecil',
            onClick: () =>
              bukaModalMutasiStatus({
                dataMaster,
                siswa: s,
                onSelesai: (res) => {
                  state.dataMaster = res;
                  renderTabDaftarSiswa({ wadah, state, bisaKelola, muatDataSiswa, pindahTab });
                }
              })
          }, [buatElemen('span', { textContent: 'Mutasi' })])
        );

        if ((s.jumlah_riwayat || 0) === 0) {
          tombolAksi.push(
            buatElemen('button', {
              type: 'button',
              className: 'tombol tombol-bahaya tombol-kecil',
              onClick: () =>
                tampilkanDialogKonfirmasi({
                  judul: 'Hapus Siswa Permanen',
                  pesan: `Hapus permanen siswa "${s.nama}"? Siswa yang sudah punya riwayat kelas atau nilai tidak akan diizinkan dihapus permanen oleh server.`,
                  labelSetuju: 'Hapus Permanen',
                  bahaya: true,
                  onSetuju: async () => {
                    const res = await panggilApi(
                      'hapusSiswaPermanen',
                      { id_siswa: s.id_siswa, id_ta: dataMaster.id_ta },
                      ambilToken()
                    );
                    state.dataMaster = res;
                    tampilkanToast(`Siswa "${s.nama}" berhasil dihapus.`, 'sukses');
                    renderTabDaftarSiswa({ wadah, state, bisaKelola, muatDataSiswa, pindahTab });
                  }
                })
            }, [buatElemen('span', { textContent: 'Hapus' })])
          );
        }
      }

      tbody.appendChild(
        buatElemen('tr', {}, [
          buatSel(indeksAwal + idx + 1, 'kolom-angka'),
          selIdentitas,
          selNama,
          buatSel(s.jenis_kelamin),
          buatSel(formatTanggalTampil(s.tanggal_lahir), 'angka-tabular'),
          buatSel(s.nama_kelas || 'Belum ada kelas'),
          buatSel(s.id_varian_pilihan || 'Belum dipilih'),
          buatSel(labelStatusSiswa(s.status), kelasStatusSiswa(s.status)),
          buatElemen('td', {}, [
            buatElemen('span', {
              className: s.ada_pin ? 'badge-status aktif' : 'badge-status nonaktif',
              textContent: s.ada_pin ? 'Ada PIN' : 'Belum'
            })
          ]),
          buatElemen('td', {}, [buatElemen('div', { className: 'aksi-baris' }, tombolAksi)])
        ])
      );
    });

    wadahTabel.appendChild(
      buatElemen('div', { className: 'pembungkus-tabel' }, [
        buatElemen('table', { className: 'tabel-data' }, [
          buatElemen('thead', {}, [
            buatElemen('tr', {}, [
              buatElemen('th', { textContent: 'No' }),
              buatElemen('th', { textContent: 'NISN / NIS' }),
              buatElemen('th', { textContent: 'Nama Siswa' }),
              buatElemen('th', { textContent: 'L/P' }),
              buatElemen('th', { textContent: 'Tgl Lahir' }),
              buatElemen('th', { textContent: 'Kelas' }),
              buatElemen('th', { textContent: 'Varian Seni/Prakarya' }),
              buatElemen('th', { textContent: 'Status' }),
              buatElemen('th', { textContent: 'PIN' }),
              buatElemen('th', { textContent: 'Aksi' })
            ])
          ]),
          tbody
        ])
      ])
    );

    // Bilah Paginasi Klien
    const selectPerHalaman = buatElemen('select', {
      className: 'kontrol-input',
      style: 'min-height:32px; padding:4px 8px; width:auto;',
      'aria-label': 'Jumlah baris per halaman',
      onChange: () => {
        state.perHalaman = parseInt(selectPerHalaman.value, 10) || 25;
        state.halaman = 1;
        renderTabel();
      }
    }, [25, 50, 100].map((jml) =>
      buatElemen('option', {
        value: String(jml),
        textContent: `${jml} / halaman`,
        selected: perHalaman === jml
      })
    ));

    const bilahPaginasi = buatElemen('div', { className: 'bilah-paginasi' }, [
      buatElemen('span', {
        className: 'angka-tabular',
        textContent: `Menampilkan ${indeksAwal + 1}–${Math.min(indeksAwal + perHalaman, terfilter.length)} dari ${terfilter.length} siswa`
      }),
      buatElemen('div', { className: 'kontrol-paginasi' }, [
        selectPerHalaman,
        buatElemen('button', {
          type: 'button',
          className: 'tombol tombol-sekunder tombol-kecil',
          disabled: state.halaman <= 1,
          onClick: () => {
            state.halaman = Math.max(1, state.halaman - 1);
            renderTabel();
          }
        }, [ikonLucide('chevron-left'), buatElemen('span', { textContent: 'Sebelumnya' })]),
        buatElemen('span', {
          className: 'angka-tabular',
          textContent: `Halaman ${state.halaman} / ${totalHalaman}`
        }),
        buatElemen('button', {
          type: 'button',
          className: 'tombol tombol-sekunder tombol-kecil',
          disabled: state.halaman >= totalHalaman,
          onClick: () => {
            state.halaman = Math.min(totalHalaman, state.halaman + 1);
            renderTabel();
          }
        }, [buatElemen('span', { textContent: 'Berikutnya' }), ikonLucide('chevron-right')])
      ])
    ]);

    wadahTabel.appendChild(bilahPaginasi);
    segarkanIkon(wadahTabel);
  }

  inputCari.addEventListener('input', () => {
    state.cari = inputCari.value;
    state.halaman = 1;
    renderTabel();
  });
  selectTingkat.addEventListener('change', () => {
    state.filterTingkat = selectTingkat.value;
    state.filterKelas = '';
    state.halaman = 1;
    isiSelectKelas();
    renderTabel();
  });
  selectKelas.addEventListener('change', () => {
    state.filterKelas = selectKelas.value;
    state.halaman = 1;
    renderTabel();
  });
  selectStatus.addEventListener('change', () => {
    state.filterStatus = selectStatus.value;
    state.halaman = 1;
    renderTabel();
  });
  selectVarian.addEventListener('change', () => {
    state.filterVarian = selectVarian.value;
    state.halaman = 1;
    renderTabel();
  });

  renderTabel();
}

/* ==========================================================================
   2. TAB IMPOR EXCEL SISWA (PEMETAAN KOLOM + PERBAIKI / LEWATI BARIS)
   ========================================================================== */

const DEFINISI_KOLOM_IMPOR = [
  { kunci: 'nisn', label: 'NISN', kandidat: ['nisn'] },
  { kunci: 'nis', label: 'NIS', kandidat: ['nis'] },
  { kunci: 'nama', label: 'Nama Lengkap *', kandidat: ['namalengkap', 'nama', 'namasiswa'] },
  { kunci: 'jenis_kelamin', label: 'Jenis Kelamin (L/P) *', kandidat: ['jeniskelamin', 'jk', 'kelamin', 'lp'] },
  { kunci: 'tanggal_lahir', label: 'Tanggal Lahir *', kandidat: ['tanggallahir', 'tgllahir', 'lahir'] },
  { kunci: 'nama_kelas', label: 'Kelas (mis. 7A)', kandidat: ['kelas', 'namakelas', 'rombel'] },
  { kunci: 'varian', label: 'Varian Seni/Prakarya', kandidat: ['varian', 'varianseniprakarya', 'seniprakarya', 'pilihanvarian'] },
  { kunci: 'tanggal_masuk', label: 'Tanggal Masuk', kandidat: ['tanggalmasuk', 'tglmasuk', 'masuk'] },
  { kunci: 'catatan', label: 'Catatan / Asal Sekolah', kandidat: ['catatan', 'keterangan', 'sekolahasal'] }
];

function tebakPemetaanKolom(daftarHeader) {
  const hasil = {};
  const normal = daftarHeader.map((h) => ({
    asli: h,
    bersih: String(h).toLowerCase().replace(/[^a-z0-9]/g, '')
  }));
  for (const def of DEFINISI_KOLOM_IMPOR) {
    const cocok = normal.find((n) => def.kandidat.includes(n.bersih)) ||
      normal.find((n) => def.kandidat.some((k) => n.bersih.includes(k)));
    hasil[def.kunci] = cocok ? cocok.asli : '';
  }
  return hasil;
}

function renderTabImporSiswa({ wadah, state, muatDataSiswa, pindahTab }) {
  const dataMaster = state.dataMaster;
  if (!dataMaster) return;

  bersihkan(wadah);

  let barisMentah = [];
  let daftarHeader = [];
  let pemetaan = {};
  let barisPratinjau = [];
  let sedangSimpan = false;

  const kartuPanduan = buatElemen('section', { className: 'kartu', style: 'margin-bottom:20px;' }, [
    buatElemen('div', { className: 'kepala-kartu' }, [
      buatElemen('div', {}, [
        buatElemen('p', { className: 'kicker-kartu', textContent: 'Langkah 1 & 2' }),
        buatElemen('h2', { className: 'judul-kartu', textContent: 'Impor Data Siswa dari Excel / CSV' })
      ]),
      buatElemen('button', {
        type: 'button',
        className: 'tombol tombol-sekunder',
        onClick: () => {
          const contohKelas = (dataMaster.kelas && dataMaster.kelas[0]) ? dataMaster.kelas[0].nama_kelas : '7A';
          unduhExcelDariObjek('template_impor_siswa_enilai.xlsx', 'Template Siswa', [
            {
              NISN: '0135001001',
              NIS: '26001',
              Nama_Lengkap: 'Nadia Putri Maharani',
              Jenis_Kelamin: 'P',
              Tanggal_Lahir: '14/05/2013',
              Kelas: contohKelas,
              Varian_Seni_Prakarya: 'Seni Budaya',
              Tanggal_Masuk: '14/07/2026',
              Catatan: ''
            },
            {
              NISN: '0135001002',
              NIS: '26002',
              Nama_Lengkap: 'Raka Pratama Wijaya',
              Jenis_Kelamin: 'L',
              Tanggal_Lahir: '2013-08-21',
              Kelas: contohKelas,
              Varian_Seni_Prakarya: 'Prakarya',
              Tanggal_Masuk: '2026-07-14',
              Catatan: 'Contoh format ISO'
            }
          ]);
          tampilkanToast('Templat Excel siswa berhasil diunduh.', 'sukses');
        }
      }, [ikonLucide('download'), buatElemen('span', { textContent: 'Unduh Templat Excel' })])
    ]),
    buatElemen('p', {
      className: 'deskripsi-kartu',
      textContent: 'Jika NISN atau NIS cocok dengan siswa yang sudah ada, data akan diperbarui tanpa menghapus riwayat lama. Format tanggal mendukung DD/MM/YYYY, YYYY-MM-DD, maupun format tanggal bawaan Excel. Baris bermasalah dapat langsung Anda perbaiki di tabel pratinjau atau dilewati.'
    })
  ]);

  const inputFile = buatElemen('input', {
    type: 'file',
    accept: '.xlsx,.xls,.csv',
    className: 'kontrol-input'
  });

  const selectTaImpor = buatElemen('select', {
    className: 'kontrol-input',
    onChange: async () => {
      state.idTaDipilih = selectTaImpor.value;
      await muatDataSiswa(selectTaImpor.value);
    }
  }, (dataMaster.tahun_ajaran || []).map((ta) =>
    buatElemen('option', {
      value: ta.id_ta,
      textContent: `TA ${ta.nama}${ta.aktif ? ' (Aktif)' : ''}`,
      selected: ta.id_ta === dataMaster.id_ta
    })
  ));

  kartuPanduan.appendChild(
    buatElemen('div', { className: 'grid-dua-kolom' }, [
      buatElemen('div', { className: 'grup-input' }, [
        buatElemen('label', { className: 'label-input', textContent: 'Tahun Ajaran Tujuan Penempatan' }),
        selectTaImpor
      ]),
      buatElemen('div', { className: 'grup-input' }, [
        buatElemen('label', { className: 'label-input', textContent: 'Pilih Berkas Excel / CSV (.xlsx, .xls, .csv)' }),
        inputFile
      ])
    ])
  );

  const areaPemetaan = buatElemen('div');
  const areaPratinjau = buatElemen('div');

  wadah.appendChild(kartuPanduan);
  wadah.appendChild(areaPemetaan);
  wadah.appendChild(areaPratinjau);

  function bangunBarisDariPemetaan() {
    barisPratinjau = barisMentah.map((row, idx) => {
      const ambil = (k) => (pemetaan[k] && row[pemetaan[k]] !== undefined ? row[pemetaan[k]] : '');
      const tglLahirMentah = ambil('tanggal_lahir');
      const tglMasukMentah = ambil('tanggal_masuk');
      const tglLahirIso = normalisasiTanggalLokal(tglLahirMentah);
      const tglMasukIso = normalisasiTanggalLokal(tglMasukMentah);

      return {
        nomor_baris: idx + 2,
        dipilih: true,
        sedangEdit: false,
        nisn: String(ambil('nisn') || '').trim(),
        nis: String(ambil('nis') || '').trim(),
        nama: String(ambil('nama') || '').trim(),
        jenis_kelamin: normalisasiJkLokal(ambil('jenis_kelamin')) || String(ambil('jenis_kelamin') || '').trim(),
        tanggal_lahir: tglLahirIso !== null ? tglLahirIso : String(tglLahirMentah || '').trim(),
        nama_kelas: String(ambil('nama_kelas') || '').trim().toUpperCase(),
        varian: String(ambil('varian') || '').trim(),
        tanggal_masuk: tglMasukIso !== null ? tglMasukIso : String(tglMasukMentah || '').trim(),
        catatan: String(ambil('catatan') || '').trim(),
        galat: [],
        aksiPrediksi: 'baru'
      };
    });
    validasiSemuaBarisPratinjau();
  }

  function validasiSemuaBarisPratinjau() {
    const kelasMap = new Map((dataMaster.kelas || []).map((k) => [k.nama_kelas.toUpperCase(), k]));
    const siswaByNisn = new Map();
    const siswaByNis = new Map();
    for (const s of dataMaster.daftar || []) {
      if (s.nisn) siswaByNisn.set(s.nisn, s);
      if (s.nis) siswaByNis.set(s.nis, s);
    }

    const seenNisn = new Map();
    const seenNis = new Map();

    // Hitung kemunculan NISN/NIS pada baris yang dicentang dipilih
    for (const b of barisPratinjau) {
      if (!b.dipilih) continue;
      if (b.nisn) seenNisn.set(b.nisn, (seenNisn.get(b.nisn) || 0) + 1);
      if (b.nis) seenNis.set(b.nis, (seenNis.get(b.nis) || 0) + 1);
    }

    for (const b of barisPratinjau) {
      const err = [];
      const jk = normalisasiJkLokal(b.jenis_kelamin);
      const tglLahir = normalisasiTanggalLokal(b.tanggal_lahir);
      const tglMasuk = normalisasiTanggalLokal(b.tanggal_masuk);

      if (!b.nama) err.push('Nama lengkap wajib diisi');
      if (!b.nisn && !b.nis) err.push('Minimal salah satu NISN atau NIS wajib diisi');
      if (!jk) err.push('Jenis kelamin harus L atau P');
      if (tglLahir === null || tglLahir === '') err.push('Format tanggal lahir tidak valid');
      if (tglMasuk === null) err.push('Format tanggal masuk tidak valid');

      if (b.dipilih && b.nisn && (seenNisn.get(b.nisn) || 0) > 1) {
        err.push(`Duplikat NISN ${b.nisn} di berkas impor`);
      }
      if (b.dipilih && b.nis && (seenNis.get(b.nis) || 0) > 1) {
        err.push(`Duplikat NIS ${b.nis} di berkas impor`);
      }

      const exNisn = b.nisn ? siswaByNisn.get(b.nisn) : null;
      const exNis = b.nis ? siswaByNis.get(b.nis) : null;
      if (exNisn && exNis && exNisn.id_siswa !== exNis.id_siswa) {
        err.push('NISN dan NIS merujuk ke dua siswa berbeda');
      }
      const eksisting = exNisn || exNis || null;
      b.aksiPrediksi = eksisting ? 'perbarui' : 'baru';

      let kelasObj = null;
      if (b.nama_kelas) {
        kelasObj = kelasMap.get(b.nama_kelas.toUpperCase()) || null;
        if (!kelasObj) err.push(`Kelas "${b.nama_kelas}" tidak dikenal di TA ini`);
      } else if (!eksisting) {
        err.push('Kelas wajib diisi untuk siswa baru');
      }

      const tingkatTarget = kelasObj ? kelasObj.tingkat : '';
      const resVarian = selesaikanVarianLokal(b.varian, dataMaster, tingkatTarget);
      if (!resVarian.valid) {
        err.push(resVarian.pesan);
      }

      b.galat = err;
    }
  }

  function renderPemetaanKolom() {
    bersihkan(areaPemetaan);
    if (daftarHeader.length === 0) return;

    const gridMap = buatElemen('div', { className: 'grid-pemetaan-kolom' });
    for (const def of DEFINISI_KOLOM_IMPOR) {
      const sel = buatElemen('select', {
        className: 'kontrol-input',
        onChange: () => {
          pemetaan[def.kunci] = sel.value;
          bangunBarisDariPemetaan();
          renderPratinjau();
        }
      }, [
        buatElemen('option', { value: '', textContent: '-- Abaikan / Tidak Ada --' }),
        ...daftarHeader.map((h) =>
          buatElemen('option', { value: h, textContent: h, selected: pemetaan[def.kunci] === h })
        )
      ]);
      gridMap.appendChild(
        buatElemen('div', { className: 'grup-input' }, [
          buatElemen('label', { className: 'label-input', textContent: def.label }),
          sel
        ])
      );
    }

    areaPemetaan.appendChild(
      buatElemen('section', { className: 'kartu', style: 'margin-bottom:20px;' }, [
        buatElemen('div', { className: 'kepala-kartu' }, [
          buatElemen('div', {}, [
            buatElemen('p', { className: 'kicker-kartu', textContent: 'Langkah 3' }),
            buatElemen('h2', { className: 'judul-kartu', textContent: 'Pemetaan Kolom Excel' })
          ])
        ]),
        gridMap
      ])
    );
  }

  function renderPratinjau() {
    bersihkan(areaPratinjau);
    if (barisPratinjau.length === 0) return;

    validasiSemuaBarisPratinjau();
    const total = barisPratinjau.length;
    const jumlahValid = barisPratinjau.filter((b) => b.galat.length === 0).length;
    const jumlahBermasalah = total - jumlahValid;
    const terpilih = barisPratinjau.filter((b) => b.dipilih);
    const terpilihBermasalah = terpilih.filter((b) => b.galat.length > 0).length;
    const siapSimpan = terpilih.length > 0 && terpilihBermasalah === 0;

    const opsiKelas = (dataMaster.kelas || []).map((k) => k.nama_kelas);
    const opsiVarian = ambilOpsiVarianUntukTingkat(dataMaster, '').map((v) => v.nama);

    const tbody = buatElemen('tbody');
    for (const b of barisPratinjau) {
      const adaGalat = b.galat.length > 0;
      const modeEditor = adaGalat || b.sedangEdit;

      const cbIkut = buatElemen('input', {
        type: 'checkbox',
        checked: b.dipilih,
        onChange: () => {
          b.dipilih = cbIkut.checked;
          renderPratinjau();
        }
      });

      const buatInputTeks = (field, ekstra = {}) => {
        const inp = buatElemen('input', {
          type: 'text',
          className: 'input-sel-impor',
          value: b[field] || '',
          ...ekstra,
          onChange: () => {
            b[field] = inp.value.trim();
            renderPratinjau();
          }
        });
        return inp;
      };

      let selNisn;
      let selNis;
      let selNama;
      let selJk;
      let selTgl;
      let selKelas;
      let selVarian;

      if (modeEditor) {
        selNisn = buatElemen('td', {}, [buatInputTeks('nisn', { placeholder: 'NISN' })]);
        selNis = buatElemen('td', {}, [buatInputTeks('nis', { placeholder: 'NIS' })]);
        selNama = buatElemen('td', {}, [buatInputTeks('nama', { placeholder: 'Nama wajib' })]);

        const slJk = buatElemen('select', {
          className: 'input-sel-impor',
          onChange: () => {
            b.jenis_kelamin = slJk.value;
            renderPratinjau();
          }
        }, [
          buatElemen('option', { value: '', textContent: 'Pilih', selected: !normalisasiJkLokal(b.jenis_kelamin) }),
          buatElemen('option', { value: 'L', textContent: 'L', selected: normalisasiJkLokal(b.jenis_kelamin) === 'L' }),
          buatElemen('option', { value: 'P', textContent: 'P', selected: normalisasiJkLokal(b.jenis_kelamin) === 'P' })
        ]);
        selJk = buatElemen('td', {}, [slJk]);

        selTgl = buatElemen('td', {}, [
          buatInputTeks('tanggal_lahir', { placeholder: 'YYYY-MM-DD / DD/MM/YYYY' })
        ]);

        const slKelas = buatElemen('select', {
          className: 'input-sel-impor',
          onChange: () => {
            b.nama_kelas = slKelas.value;
            renderPratinjau();
          }
        }, [
          buatElemen('option', { value: '', textContent: '-- Pilih --', selected: !opsiKelas.includes(b.nama_kelas) }),
          ...opsiKelas.map((nm) => buatElemen('option', { value: nm, textContent: nm, selected: b.nama_kelas === nm }))
        ]);
        selKelas = buatElemen('td', {}, [slKelas]);

        const slVar = buatElemen('select', {
          className: 'input-sel-impor',
          onChange: () => {
            b.varian = slVar.value;
            renderPratinjau();
          }
        }, [
          buatElemen('option', { value: '', textContent: '-- Pilih --', selected: !b.varian }),
          ...opsiVarian.map((nv) =>
            buatElemen('option', {
              value: nv,
              textContent: nv,
              selected: b.varian.toLowerCase() === nv.toLowerCase()
            })
          )
        ]);
        selVarian = buatElemen('td', {}, [slVar]);
      } else {
        selNisn = buatSel(b.nisn || '-', 'angka-tabular');
        selNis = buatSel(b.nis || '-', 'angka-tabular');
        selNama = buatSel(b.nama);
        selJk = buatSel(normalisasiJkLokal(b.jenis_kelamin) || b.jenis_kelamin);
        selTgl = buatSel(normalisasiTanggalLokal(b.tanggal_lahir) || b.tanggal_lahir, 'angka-tabular');
        selKelas = buatSel(b.nama_kelas || '-');
        selVarian = buatSel(b.varian || '-');
      }

      const selStatus = buatElemen('td', {}, [
        adaGalat
          ? buatElemen('ul', { className: 'daftar-galat-baris' },
              b.galat.map((g) => buatElemen('li', { textContent: g }))
            )
          : buatElemen('span', {
              className: b.dipilih ? 'teks-status-sukses' : 'teks-sekunder-kecil',
              textContent: b.dipilih
                ? (b.aksiPrediksi === 'perbarui' ? 'Valid (Perbarui)' : 'Valid (Baru)')
                : 'Dilewati'
            })
      ]);

      const selAksiBaris = buatElemen('td', {}, [
        buatElemen('button', {
          type: 'button',
          className: 'tombol tombol-sekunder tombol-kecil',
          onClick: () => {
            b.sedangEdit = !modeEditor;
            renderPratinjau();
          }
        }, [buatElemen('span', { textContent: modeEditor ? 'Selesai' : 'Sunting' })])
      ]);

      tbody.appendChild(
        buatElemen('tr', { className: adaGalat && b.dipilih ? 'baris-bermasalah' : '' }, [
          buatElemen('td', {}, [cbIkut]),
          buatSel(b.nomor_baris, 'kolom-angka'),
          selNisn,
          selNis,
          selNama,
          selJk,
          selTgl,
          selKelas,
          selVarian,
          selStatus,
          selAksiBaris
        ])
      );
    }

    const bilahRingkas = buatElemen('div', { className: 'bilah-alat' }, [
      buatElemen('div', { className: 'baris-metadata', style: 'margin-top:0;' }, [
        buatElemen('span', { className: 'angka-tabular', textContent: `Total: ${total} baris` }),
        buatElemen('span', { textContent: '·' }),
        buatElemen('span', { className: 'teks-status-sukses angka-tabular', textContent: `Valid: ${jumlahValid}` }),
        buatElemen('span', { textContent: '·' }),
        buatElemen('span', {
          className: `${jumlahBermasalah > 0 ? 'teks-status-bahaya' : 'teks-sekunder-kecil'} angka-tabular`,
          textContent: `Bermasalah: ${jumlahBermasalah}`
        }),
        buatElemen('span', { textContent: '·' }),
        buatElemen('span', { className: 'angka-tabular', textContent: `Dipilih untuk simpan: ${terpilih.length}` })
      ]),
      buatElemen('div', { className: 'kelompok-aksi' }, [
        buatElemen('button', {
          type: 'button',
          className: 'tombol tombol-sekunder tombol-kecil',
          onClick: () => {
            for (const b of barisPratinjau) b.dipilih = b.galat.length === 0;
            renderPratinjau();
          }
        }, [buatElemen('span', { textContent: 'Lewati Semua Baris Bermasalah' })]),
        buatElemen('button', {
          type: 'button',
          className: 'tombol tombol-sekunder tombol-kecil',
          onClick: () => {
            for (const b of barisPratinjau) b.dipilih = true;
            renderPratinjau();
          }
        }, [buatElemen('span', { textContent: 'Centang Semua' })]),
        buatElemen('button', {
          type: 'button',
          className: 'tombol tombol-utama',
          disabled: !siapSimpan || sedangSimpan,
          onClick: async () => {
            if (!siapSimpan || sedangSimpan) return;
            sedangSimpan = true;
            renderPratinjau();
            try {
              const payloadBaris = terpilih.map((b) => ({
                nomor_baris: b.nomor_baris,
                nisn: b.nisn,
                nis: b.nis,
                nama: b.nama,
                jenis_kelamin: normalisasiJkLokal(b.jenis_kelamin),
                tanggal_lahir: normalisasiTanggalLokal(b.tanggal_lahir),
                nama_kelas: b.nama_kelas,
                varian: b.varian,
                tanggal_masuk: normalisasiTanggalLokal(b.tanggal_masuk) || '',
                catatan: b.catatan
              }));
              const res = await panggilApi(
                'imporSiswaMassal',
                { id_ta: dataMaster.id_ta, baris: payloadBaris },
                ambilToken()
              );
              const hi = res.hasil_impor || {};
              tampilkanToast(
                `Impor berhasil: ${hi.jumlah_ditambah || 0} siswa baru, ${hi.jumlah_diperbarui || 0} diperbarui.`,
                'sukses'
              );
              state.dataMaster = res;
              pindahTab('daftar');
            } catch (err) {
              tampilkanToast(err.message || 'Gagal mengimpor data siswa.', 'bahaya');
              sedangSimpan = false;
              renderPratinjau();
            }
          }
        }, [
          ikonLucide('save'),
          buatElemen('span', { textContent: `Simpan ${terpilih.length} Baris Terpilih` })
        ])
      ])
    ]);

    const kartuPratinjau = buatElemen('section', { className: 'kartu' }, [
      buatElemen('div', { className: 'kepala-kartu' }, [
        buatElemen('div', {}, [
          buatElemen('p', { className: 'kicker-kartu', textContent: 'Langkah 4' }),
          buatElemen('h2', { className: 'judul-kartu', textContent: 'Pratinjau & Perbaikan Data Impor' })
        ])
      ]),
      terpilihBermasalah > 0
        ? buatKotakPesan(
            'peringatan',
            `Masih ada ${terpilihBermasalah} baris terpilih yang bermasalah. Perbaiki langsung kolom berwarna merah atau klik "Lewati Semua Baris Bermasalah" agar baris valid dapat disimpan.`
          )
        : buatKotakPesan('sukses', `Semua ${terpilih.length} baris terpilih valid dan siap disimpan sekaligus (all-or-nothing).`),
      bilahRingkas,
      buatElemen('div', { className: 'pembungkus-tabel' }, [
        buatElemen('table', { className: 'tabel-data' }, [
          buatElemen('thead', {}, [
            buatElemen('tr', {}, [
              buatElemen('th', { textContent: 'Ikut' }),
              buatElemen('th', { textContent: 'Baris' }),
              buatElemen('th', { textContent: 'NISN' }),
              buatElemen('th', { textContent: 'NIS' }),
              buatElemen('th', { textContent: 'Nama Lengkap' }),
              buatElemen('th', { textContent: 'L/P' }),
              buatElemen('th', { textContent: 'Tgl Lahir' }),
              buatElemen('th', { textContent: 'Kelas' }),
              buatElemen('th', { textContent: 'Varian' }),
              buatElemen('th', { textContent: 'Validasi' }),
              buatElemen('th', { textContent: 'Edit' })
            ])
          ]),
          tbody
        ])
      ])
    ]);

    areaPratinjau.appendChild(kartuPratinjau);
    segarkanIkon(areaPratinjau);
  }

  inputFile.addEventListener('change', async () => {
    const file = inputFile.files && inputFile.files[0];
    if (!file) return;
    try {
      const rows = await bacaFileExcelKeJson(file);
      if (!rows || rows.length === 0) {
        tampilkanToast('Berkas Excel kosong atau tidak memiliki baris data.', 'bahaya');
        return;
      }
      barisMentah = rows;
      daftarHeader = Object.keys(rows[0]);
      pemetaan = tebakPemetaanKolom(daftarHeader);
      bangunBarisDariPemetaan();
      renderPemetaanKolom();
      renderPratinjau();
    } catch (err) {
      tampilkanToast(err.message || 'Gagal membaca berkas Excel.', 'bahaya');
    }
  });
}

/* ==========================================================================
   3. TAB WIZARD NAIK KELAS & BATAL BATCH
   ========================================================================== */

function renderTabNaikKelas({ wadah, state, muatDataSiswa }) {
  const dataMaster = state.dataMaster;
  if (!dataMaster) return;

  bersihkan(wadah);

  const daftarTa = dataMaster.tahun_ajaran || [];
  let idTaSumber = state.wizardTaSumber || dataMaster.id_ta;
  let idTaTujuan = state.wizardTaTujuan || ((daftarTa.find((t) => t.id_ta !== idTaSumber) || {}).id_ta || '');
  let mode = state.wizardMode || '8_ke_9';
  let tingkatManual = '7';
  let pemetaanImpor = [];
  let penempatanManual = new Map();
  let hasilPratinjau = null;
  let riwayatBatch = [];
  let sedangMuatBatch = true;

  const kartuWizard = buatElemen('section', { className: 'kartu', style: 'margin-bottom:20px;' });
  const areaBatch = buatElemen('section', { className: 'kartu' });

  wadah.appendChild(kartuWizard);
  wadah.appendChild(areaBatch);

  async function muatRiwayatBatch() {
    sedangMuatBatch = true;
    renderAreaBatch();
    try {
      const res = await panggilApi('ambilRiwayatBatchNaikKelas', {}, ambilToken());
      riwayatBatch = res.daftar || [];
    } catch {
      riwayatBatch = [];
    }
    sedangMuatBatch = false;
    renderAreaBatch();
  }

  function renderAreaBatch() {
    bersihkan(areaBatch);
    areaBatch.appendChild(
      buatElemen('div', { className: 'kepala-kartu' }, [
        buatElemen('div', {}, [
          buatElemen('p', { className: 'kicker-kartu', textContent: 'Riwayat & Keamanan' }),
          buatElemen('h2', { className: 'judul-kartu', textContent: 'Riwayat Batch Naik Kelas & Pembatalan' })
        ])
      ])
    );

    if (sedangMuatBatch) {
      areaBatch.appendChild(buatElemen('p', { className: 'deskripsi-kartu', textContent: 'Memuat riwayat batch...' }));
      return;
    }

    if (riwayatBatch.length === 0) {
      areaBatch.appendChild(buatKotakPesan('info', 'Belum ada proses naik kelas yang dijalankan.'));
      return;
    }

    const tbody = buatElemen('tbody');
    for (const b of riwayatBatch) {
      const tombolAksi = [];
      if (b.bisa_dibatalkan) {
        tombolAksi.push(
          buatElemen('button', {
            type: 'button',
            className: 'tombol tombol-bahaya tombol-kecil',
            onClick: () =>
              tampilkanDialogKonfirmasi({
                judul: 'Batalkan Batch Naik Kelas',
                pesan: `Batalkan batch ${b.id_batch} (${LABEL_MODE_NAIK[b.mode] || b.mode}, ${b.jumlah_siswa} siswa)? Seluruh penempatan pada batch ini akan dikembalikan seperti semula.`,
                labelSetuju: 'Ya, Batalkan Batch',
                bahaya: true,
                onSetuju: async () => {
                  const res = await panggilApi('batalBatchNaikKelas', { id_batch: b.id_batch }, ambilToken());
                  riwayatBatch = res.riwayat_batch || [];
                  tampilkanToast(`Batch ${b.id_batch} berhasil dibatalkan.`, 'sukses');
                  await muatDataSiswa(state.idTaDipilih || dataMaster.id_ta);
                  renderAreaBatch();
                }
              })
          }, [ikonLucide('rotate-ccw'), buatElemen('span', { textContent: 'Batal Batch' })])
        );
      } else {
        tombolAksi.push(
          buatElemen('span', { className: 'teks-sekunder-kecil', textContent: b.alasan_tidak_bisa || 'Tidak dapat dibatalkan' })
        );
      }

      tbody.appendChild(
        buatElemen('tr', {}, [
          buatSel(b.id_batch, 'angka-tabular'),
          buatSel(b.waktu, 'angka-tabular'),
          buatSel(LABEL_MODE_NAIK[b.mode] || b.mode),
          buatSel(`${b.nama_ta_sumber} → ${b.nama_ta_tujuan}`, 'angka-tabular'),
          buatSel(b.jumlah_siswa, 'kolom-angka'),
          buatSel(b.status === 'dibatalkan' ? 'Dibatalkan' : 'Aktif', b.status === 'dibatalkan' ? 'teks-status-bahaya' : 'teks-status-sukses'),
          buatElemen('td', {}, [buatElemen('div', { className: 'aksi-baris' }, tombolAksi)])
        ])
      );
    }

    areaBatch.appendChild(
      buatElemen('div', { className: 'pembungkus-tabel' }, [
        buatElemen('table', { className: 'tabel-data' }, [
          buatElemen('thead', {}, [
            buatElemen('tr', {}, [
              buatElemen('th', { textContent: 'ID Batch' }),
              buatElemen('th', { textContent: 'Waktu' }),
              buatElemen('th', { textContent: 'Mode' }),
              buatElemen('th', { textContent: 'Asal → Tujuan' }),
              buatElemen('th', { textContent: 'Jumlah' }),
              buatElemen('th', { textContent: 'Status' }),
              buatElemen('th', { textContent: 'Tindakan' })
            ])
          ]),
          tbody
        ])
      ])
    );
    segarkanIkon(areaBatch);
  }

  function renderWizard() {
    bersihkan(kartuWizard);

    kartuWizard.appendChild(
      buatElemen('div', { className: 'kepala-kartu' }, [
        buatElemen('div', {}, [
          buatElemen('p', { className: 'kicker-kartu', textContent: 'Perpindahan Rombel Lintas Tahun' }),
          buatElemen('h2', { className: 'judul-kartu', textContent: 'Wizard Naik Kelas' })
        ])
      ])
    );

    if (daftarTa.length < 2 && mode !== '9_ke_lulus') {
      kartuWizard.appendChild(
        buatKotakPesan('peringatan', 'Buat Tahun Ajaran baru terlebih dahulu di menu Tahun Ajaran dan siapkan kelas tujuan di menu Kelas & Wali sebelum memproses naik kelas.')
      );
    }

    const selectSumber = buatElemen('select', {
      className: 'kontrol-input',
      onChange: () => {
        idTaSumber = selectSumber.value;
        state.wizardTaSumber = idTaSumber;
        hasilPratinjau = null;
        penempatanManual.clear();
        renderWizard();
      }
    }, daftarTa.map((t) =>
      buatElemen('option', {
        value: t.id_ta,
        textContent: `TA ${t.nama}${t.aktif ? ' (Aktif)' : ''}`,
        selected: t.id_ta === idTaSumber
      })
    ));

    const selectTujuan = buatElemen('select', {
      className: 'kontrol-input',
      disabled: mode === '9_ke_lulus',
      onChange: () => {
        idTaTujuan = selectTujuan.value;
        state.wizardTaTujuan = idTaTujuan;
        hasilPratinjau = null;
        penempatanManual.clear();
        renderWizard();
      }
    }, [
      buatElemen('option', { value: '', textContent: '-- Pilih TA Tujuan --', selected: !idTaTujuan }),
      ...daftarTa.map((t) =>
        buatElemen('option', {
          value: t.id_ta,
          textContent: `TA ${t.nama}${t.aktif ? ' (Aktif)' : ''}`,
          selected: t.id_ta === idTaTujuan
        })
      )
    ]);

    kartuWizard.appendChild(
      buatElemen('div', { className: 'grid-dua-kolom' }, [
        buatElemen('div', { className: 'grup-input' }, [
          buatElemen('label', { className: 'label-input', textContent: 'Tahun Ajaran Asal' }),
          selectSumber
        ]),
        buatElemen('div', { className: 'grup-input' }, [
          buatElemen('label', { className: 'label-input', textContent: mode === '9_ke_lulus' ? 'Tujuan (Status Kelulusan)' : 'Tahun Ajaran Tujuan' }),
          selectTujuan
        ])
      ])
    );

    // 4 Kartu Mode Naik Kelas
    const definisiMode = [
      {
        id: '7_ke_8',
        judul: 'Kelas 7 → Kelas 8 (Impor Acak Kelas)',
        ket: 'Unduh siswa kelas 7 aktif, acak penempatan kelas 8A–8G di Excel sesuai kelompok Seni Budaya/Prakarya, lalu impor kembali. Pilihan varian tetap melekat.'
      },
      {
        id: '8_ke_9',
        judul: 'Kelas 8 → Kelas 9 (Kembali ke Rombel Kelas 7)',
        ket: 'Mengembalikan susunan rombel persis seperti kelas 7 (7A → 9A) dari riwayat kelas. Siswa pindahan tanpa riwayat kelas 7 masuk daftar penempatan manual.'
      },
      {
        id: '9_ke_lulus',
        judul: 'Kelas 9 → Lulus',
        ket: 'Mengubah status seluruh siswa aktif kelas 9 di tahun ajaran asal menjadi Lulus secara massal.'
      },
      {
        id: 'manual',
        judul: 'Penempatan Manual',
        ket: 'Pilih siswa dari tahun ajaran asal yang belum masuk kelas di tahun tujuan dan tempatkan secara manual.'
      }
    ];

    const gridMode = buatElemen('div', { className: 'grid-mode-wizard' },
      definisiMode.map((dm) =>
        buatElemen('button', {
          type: 'button',
          className: `kartu-mode-wizard${mode === dm.id ? ' aktif' : ''}`,
          onClick: () => {
            mode = dm.id;
            state.wizardMode = mode;
            hasilPratinjau = null;
            pemetaanImpor = [];
            penempatanManual.clear();
            renderWizard();
          }
        }, [
          buatElemen('strong', { textContent: dm.judul }),
          buatElemen('span', { textContent: dm.ket })
        ])
      )
    );
    kartuWizard.appendChild(
      buatElemen('div', { className: 'grup-input' }, [
        buatElemen('label', { className: 'label-input', textContent: 'Pilih Mode Naik Kelas' }),
        gridMode
      ])
    );

    // Konten khusus sesuai mode
    if (mode === '7_ke_8') {
      const inputImpor78 = buatElemen('input', {
        type: 'file',
        accept: '.xlsx,.xls,.csv',
        className: 'kontrol-input'
      });
      inputImpor78.addEventListener('change', async () => {
        const file = inputImpor78.files && inputImpor78.files[0];
        if (!file) return;
        try {
          const rows = await bacaFileExcelKeJson(file);
          pemetaanImpor = rows.map((r, idx) => {
            const cariKol = (kandidat) => {
              const key = Object.keys(r).find((k) =>
                kandidat.some((kd) => k.toLowerCase().replace(/[^a-z0-9]/g, '').includes(kd))
              );
              return key ? String(r[key] || '').trim() : '';
            };
            return {
              nomor_baris: idx + 2,
              nisn: cariKol(['nisn']),
              nis: cariKol(['nis']),
              nama_kelas_tujuan: cariKol(['kelastujuan', 'kelas8', 'tujuan', 'kelas'])
            };
          });
          tampilkanToast(`Berkas penempatan dibaca (${pemetaanImpor.length} baris). Klik "Buat Pratinjau" untuk memvalidasi.`, 'info');
        } catch (err) {
          tampilkanToast(err.message || 'Gagal membaca berkas penempatan kelas 8.', 'bahaya');
        }
      });

      kartuWizard.appendChild(
        buatElemen('div', { className: 'bilah-alat', style: 'margin-bottom:0;' }, [
          buatElemen('div', { className: 'kelompok-aksi' }, [
            buatElemen('button', {
              type: 'button',
              className: 'tombol tombol-sekunder',
              onClick: async () => {
                try {
                  const resSumber = await panggilApi('ambilDaftarSiswa', { id_ta: idTaSumber }, ambilToken());
                  const siswa7 = (resSumber.daftar || []).filter((s) => s.status === 'aktif' && s.tingkat === '7');
                  if (siswa7.length === 0) {
                    tampilkanToast('Tidak ada siswa aktif kelas 7 pada tahun ajaran asal.', 'info');
                    return;
                  }
                  const barisExport = siswa7.map((s) => ({
                    NISN: s.nisn || '',
                    NIS: s.nis || '',
                    Nama_Siswa: s.nama,
                    Kelas_7_Asal: s.nama_kelas,
                    Varian_Seni_Prakarya: s.id_varian_pilihan || '',
                    Kelas_8_Tujuan: ''
                  }));
                  unduhExcelDariObjek('templat_penempatan_kelas_8.xlsx', 'Penempatan Kelas 8', barisExport);
                  tampilkanToast(`Daftar ${siswa7.length} siswa kelas 7 berhasil diunduh.`, 'sukses');
                } catch (err) {
                  tampilkanToast(err.message || 'Gagal mengunduh daftar kelas 7.', 'bahaya');
                }
              }
            }, [ikonLucide('download'), buatElemen('span', { textContent: 'Unduh Daftar Siswa Kelas 7 (.xlsx)' })])
          ]),
          buatElemen('div', { className: 'grup-input', style: 'flex:1; min-width:240px;' }, [
            buatElemen('label', { className: 'label-input', textContent: 'Unggah Berkas Penempatan Kelas 8 (.xlsx/.csv)' }),
            inputImpor78
          ])
        ])
      );
    } else if (mode === 'manual') {
      const selTg = buatElemen('select', {
        className: 'kontrol-input',
        style: 'max-width:220px;',
        onChange: () => {
          tingkatManual = selTg.value;
          hasilPratinjau = null;
        }
      }, [
        buatElemen('option', { value: '7', textContent: 'Siswa Kelas 7 Asal', selected: tingkatManual === '7' }),
        buatElemen('option', { value: '8', textContent: 'Siswa Kelas 8 Asal', selected: tingkatManual === '8' }),
        buatElemen('option', { value: '9', textContent: 'Siswa Kelas 9 Asal', selected: tingkatManual === '9' }),
        buatElemen('option', { value: 'semua', textContent: 'Semua Tingkat Asal', selected: tingkatManual === 'semua' })
      ]);
      kartuWizard.appendChild(
        buatElemen('div', { className: 'grup-input' }, [
          buatElemen('label', { className: 'label-input', textContent: 'Filter Tingkat di Tahun Ajaran Asal' }),
          selTg
        ])
      );
    }

    const tombolPratinjau = buatElemen('button', {
      type: 'button',
      className: 'tombol tombol-utama',
      onClick: async () => {
        try {
          const daftarManualPayload = [...penempatanManual.entries()]
            .filter(([, idK]) => Boolean(idK))
            .map(([idSiswa, idKelasTujuan]) => ({ id_siswa: idSiswa, id_kelas_tujuan: idKelasTujuan }));

          hasilPratinjau = await panggilApi(
            'pratinjauNaikKelas',
            {
              id_ta_sumber: idTaSumber,
              id_ta_tujuan: idTaTujuan,
              mode,
              tingkat_manual: tingkatManual,
              pemetaan_impor: pemetaanImpor,
              penempatan_manual: daftarManualPayload
            },
            ambilToken()
          );
          renderWizard();
        } catch (err) {
          tampilkanToast(err.message || 'Gagal menyusun pratinjau naik kelas.', 'bahaya');
        }
      }
    }, [ikonLucide('eye'), buatElemen('span', { textContent: 'Buat Pratinjau Naik Kelas' })]);

    kartuWizard.appendChild(buatElemen('div', { className: 'kelompok-aksi' }, [tombolPratinjau]));

    // Area Hasil Pratinjau Wajib
    if (hasilPratinjau) {
      const p = hasilPratinjau;
      const siap = p.siap_diproses || [];
      const manualList = p.perlu_penempatan_manual || [];
      const galatList = p.galat_impor || [];
      const warnVarian = p.peringatan_varian || [];

      kartuWizard.appendChild(
        buatElemen('div', { className: 'bagian-formulir' }, [
          buatElemen('h3', { className: 'judul-bagian-formulir', textContent: 'Hasil Pratinjau Naik Kelas' }),
          buatElemen('div', { className: 'grid-kpi', style: 'margin-bottom:8px;' }, [
            buatElemen('article', { className: 'kartu-kpi' }, [
              buatElemen('span', { className: 'label-kpi', textContent: 'Siap Diproses' }),
              buatElemen('span', { className: 'nilai-kpi angka-tabular teks-status-sukses', textContent: String(siap.length) })
            ]),
            buatElemen('article', { className: 'kartu-kpi' }, [
              buatElemen('span', { className: 'label-kpi', textContent: 'Perlu Ditempatkan Manual' }),
              buatElemen('span', {
                className: `nilai-kpi angka-tabular ${manualList.length > 0 ? 'teks-status-peringatan' : ''}`,
                textContent: String(manualList.length)
              })
            ]),
            buatElemen('article', { className: 'kartu-kpi' }, [
              buatElemen('span', { className: 'label-kpi', textContent: 'Galat Impor' }),
              buatElemen('span', {
                className: `nilai-kpi angka-tabular ${galatList.length > 0 ? 'teks-status-bahaya' : ''}`,
                textContent: String(galatList.length)
              })
            ]),
            buatElemen('article', { className: 'kartu-kpi' }, [
              buatElemen('span', { className: 'label-kpi', textContent: 'Catatan Campuran Varian' }),
              buatElemen('span', { className: 'nilai-kpi angka-tabular', textContent: String(warnVarian.length) })
            ])
          ])
        ])
      );

      if (galatList.length > 0) {
        kartuWizard.appendChild(
          buatElemen('div', { className: 'peringatan-kotak peringatan-bahaya' }, [
            ikonLucide('alert-circle'),
            buatElemen('div', {}, [
              buatElemen('strong', { textContent: `Ditemukan ${galatList.length} galat pada berkas impor:` }),
              buatElemen('ul', { className: 'daftar-pesan-ringkas' },
                galatList.slice(0, 12).map((g) => buatElemen('li', { textContent: g }))
              )
            ])
          ])
        );
      }

      if (warnVarian.length > 0) {
        kartuWizard.appendChild(
          buatElemen('div', { className: 'peringatan-kotak peringatan-peringatan' }, [
            ikonLucide('alert-triangle'),
            buatElemen('div', {}, [
              buatElemen('strong', { textContent: 'Perhatian sebaran varian Seni / Prakarya:' }),
              buatElemen('ul', { className: 'daftar-pesan-ringkas' },
                warnVarian.map((w) => buatElemen('li', { textContent: w }))
              )
            ])
          ])
        );
      }

      // Ringkasan per kelas tujuan
      if (p.ringkasan_kelas && p.ringkasan_kelas.length > 0) {
        const tbodyRing = buatElemen('tbody', {}, p.ringkasan_kelas.map((rk) =>
          buatElemen('tr', {}, [
            buatSel(rk.nama_kelas_tujuan),
            buatSel(rk.jumlah, 'kolom-angka'),
            buatSel(rk.rincian_varian || '-'),
            buatSel(rk.daftar_asal || '-')
          ])
        ));
        kartuWizard.appendChild(
          buatElemen('div', { className: 'grup-input' }, [
            buatElemen('label', { className: 'label-input', textContent: 'Ringkasan Jumlah per Kelas Tujuan' }),
            buatElemen('div', { className: 'pembungkus-tabel' }, [
              buatElemen('table', { className: 'tabel-data' }, [
                buatElemen('thead', {}, [
                  buatElemen('tr', {}, [
                    buatElemen('th', { textContent: 'Kelas Tujuan' }),
                    buatElemen('th', { textContent: 'Jumlah Siswa' }),
                    buatElemen('th', { textContent: 'Sebaran Varian Seni/Prakarya' }),
                    buatElemen('th', { textContent: 'Asal Rombel' })
                  ])
                ]),
                tbodyRing
              ])
            ])
          ])
        );
      }

      // Daftar "Perlu Ditempatkan Manual" (misal siswa pindahan kelas 8 tanpa riwayat kelas 7)
      if (manualList.length > 0) {
        const kelasTujuanList = p.daftar_kelas_tujuan || [];
        const tbodyMan = buatElemen('tbody');
        for (const mItem of manualList) {
          const selKlsMan = buatElemen('select', {
            className: 'input-sel-impor',
            onChange: () => {
              if (selKlsMan.value) penempatanManual.set(mItem.id_siswa, selKlsMan.value);
              else penempatanManual.delete(mItem.id_siswa);
            }
          }, [
            buatElemen('option', { value: '', textContent: '-- Lewati / Pilih Kelas --' }),
            ...kelasTujuanList.map((kt) =>
              buatElemen('option', {
                value: kt.id_kelas,
                textContent: `Kelas ${kt.nama_kelas}`,
                selected: penempatanManual.get(mItem.id_siswa) === kt.id_kelas
              })
            )
          ]);

          tbodyMan.appendChild(
            buatElemen('tr', {}, [
              buatSel(mItem.nisn || mItem.nis || '-', 'angka-tabular'),
              buatSel(mItem.nama),
              buatSel(mItem.kelas_asal),
              buatSel(mItem.varian || '-'),
              buatSel(mItem.alasan),
              buatElemen('td', {}, [selKlsMan])
            ])
          );
        }

        kartuWizard.appendChild(
          buatElemen('div', { className: 'grup-input' }, [
            buatElemen('label', {
              className: 'label-input',
              textContent: `Daftar Perlu Ditempatkan Manual (${manualList.length} siswa)`
            }),
            buatElemen('div', { className: 'pembungkus-tabel' }, [
              buatElemen('table', { className: 'tabel-data' }, [
                buatElemen('thead', {}, [
                  buatElemen('tr', {}, [
                    buatElemen('th', { textContent: 'NISN/NIS' }),
                    buatElemen('th', { textContent: 'Nama Siswa' }),
                    buatElemen('th', { textContent: 'Kelas Asal' }),
                    buatElemen('th', { textContent: 'Varian' }),
                    buatElemen('th', { textContent: 'Alasan Pengecualian' }),
                    buatElemen('th', { textContent: 'Pilih Kelas Tujuan' })
                  ])
                ]),
                tbodyMan
              ])
            ]),
            kelasTujuanList.length === 0
              ? buatKotakPesan('peringatan', 'Belum ada kelas tujuan di Tahun Ajaran tujuan. Buat kelas terlebih dahulu di menu Kelas & Wali.')
              : buatElemen('div', { className: 'kelompok-aksi' }, [
                  buatElemen('button', {
                    type: 'button',
                    className: 'tombol tombol-sekunder',
                    onClick: () => tombolPratinjau.click()
                  }, [ikonLucide('refresh-cw'), buatElemen('span', { textContent: 'Terapkan Penempatan Manual ke Pratinjau' })])
                ])
          ])
        );
      }

      // Tombol Konfirmasi & Jalankan
      const inputCatatanBatch = buatElemen('input', {
        type: 'text',
        className: 'kontrol-input',
        placeholder: 'Catatan batch opsional (mis. Kenaikan kelas TP 2027/2028)'
      });

      kartuWizard.appendChild(
        buatElemen('div', { className: 'bilah-alat', style: 'margin-bottom:0;' }, [
          buatElemen('div', { className: 'grup-input', style: 'flex:1; min-width:240px;' }, [
            buatElemen('label', { className: 'label-input', textContent: 'Catatan Batch (Opsional)' }),
            inputCatatanBatch
          ]),
          buatElemen('button', {
            type: 'button',
            className: 'tombol tombol-utama',
            disabled: siap.length === 0 || galatList.length > 0,
            onClick: () =>
              tampilkanDialogKonfirmasi({
                judul: 'Konfirmasi Jalankan Naik Kelas',
                pesan: `Anda akan memproses ${siap.length} siswa pada mode "${LABEL_MODE_NAIK[mode] || mode}". Tindakan ini dicatat dengan ID batch dan dapat dibatalkan selama belum ada nilai di tahun ajaran tujuan.`,
                labelSetuju: `Jalankan (${siap.length} Siswa)`,
                onSetuju: async () => {
                  const payload = siap.map((s) => ({
                    id_siswa: s.id_siswa,
                    id_kelas_tujuan: s.id_kelas_tujuan
                  }));
                  const res = await panggilApi(
                    'eksekusiNaikKelas',
                    {
                      id_ta_sumber: p.id_ta_sumber,
                      id_ta_tujuan: p.id_ta_tujuan,
                      mode: p.mode,
                      daftar_penempatan: payload,
                      catatan: inputCatatanBatch.value.trim()
                    },
                    ambilToken()
                  );
                  tampilkanToast(`Berhasil memproses ${res.jumlah_diproses} siswa (Batch ${res.id_batch}).`, 'sukses');
                  hasilPratinjau = null;
                  penempatanManual.clear();
                  riwayatBatch = res.riwayat_batch || [];
                  await muatDataSiswa(state.idTaDipilih || dataMaster.id_ta);
                  renderAreaBatch();
                }
              })
          }, [ikonLucide('check-circle-2'), buatElemen('span', { textContent: `Jalankan Naik Kelas (${siap.length} Siswa)` })])
        ])
      );
    }

    segarkanIkon(kartuWizard);
  }

  renderWizard();
  muatRiwayatBatch();
}

/* ==========================================================================
   4. TAB PIN CEK NILAI SISWA (KHUSUS ADMIN - TAHAP 5C)
   ========================================================================== */

function tampilkanModalHasilPin(hasilPin) {
  const daftar = (hasilPin && hasilPin.daftar_pin_sekali_lihat) || [];
  if (daftar.length === 0) {
    tampilkanToast(
      hasilPin && hasilPin.jumlah_dilewati > 0
        ? `Tidak ada PIN baru dibuat (${hasilPin.jumlah_dilewati} siswa sudah memiliki PIN).`
        : 'Tidak ada siswa yang memenuhi target pembuatan PIN.',
      'info'
    );
    return;
  }

  const infoTambahan = hasilPin.jumlah_dilewati > 0
    ? ` (${hasilPin.jumlah_dilewati} siswa dilewati karena sudah memiliki PIN)`
    : '';

  const isi = buatElemen('div', { style: 'display:flex; flex-direction:column; gap:14px;' }, [
    buatKotakPesan(
      'peringatan',
      `PIN 6 digit untuk ${daftar.length} siswa${infoTambahan} hanya ditampilkan SATU KALI ini saja. Server hanya menyimpan bentuk ter-hash. Unduh berkas Excel sekarang sebelum menutup jendela ini.`
    ),
    buatElemen('div', { className: 'pembungkus-tabel', style: 'max-height:380px; overflow:auto;' }, [
      buatElemen('table', { className: 'tabel-data' }, [
        buatElemen('thead', {}, [
          buatElemen('tr', {}, [
            buatElemen('th', { textContent: 'No' }),
            buatElemen('th', { textContent: 'Kelas' }),
            buatElemen('th', { textContent: 'NISN' }),
            buatElemen('th', { textContent: 'NIS' }),
            buatElemen('th', { textContent: 'Nama Siswa' }),
            buatElemen('th', { textContent: 'PIN 6 Digit' })
          ])
        ]),
        buatElemen(
          'tbody',
          {},
          daftar.map((item, idx) =>
            buatElemen('tr', {}, [
              buatSel(idx + 1, 'kolom-angka'),
              buatSel(item.nama_kelas || '-'),
              buatSel(item.nisn || '-', 'angka-tabular'),
              buatSel(item.nis || '-', 'angka-tabular'),
              buatSel(item.nama || '-'),
              buatElemen('td', {
                className: 'angka-tabular',
                style: 'font-weight:700; letter-spacing:1.5px; font-family:ui-monospace, monospace;',
                textContent: item.pin
              })
            ])
          )
        )
      ])
    ])
  ]);

  const modal = tampilkanModal({
    judul: `Daftar PIN Cek Nilai Baru (${daftar.length} Siswa)`,
    isi,
    lebar: true,
    kaki: [
      buatElemen('button', {
        type: 'button',
        className: 'tombol tombol-utama',
        onClick: () => {
          const tglStr = new Date().toISOString().slice(0, 10);
          const barisExcel = daftar.map((item, idx) => ({
            No: idx + 1,
            Kelas: item.nama_kelas || '-',
            NISN: item.nisn || '-',
            NIS: item.nis || '-',
            'Nama Siswa': item.nama || '-',
            'PIN Cek Nilai': String(item.pin || '')
          }));
          unduhExcelDariObjek(`daftar_pin_cek_nilai_${tglStr}.xlsx`, 'PIN Siswa', barisExcel);
          tampilkanToast('Daftar PIN berhasil diunduh ke berkas Excel.', 'sukses');
        }
      }, [ikonLucide('download'), buatElemen('span', { textContent: 'Unduh Daftar PIN (Excel)' })]),
      buatElemen('button', {
        type: 'button',
        className: 'tombol tombol-sekunder',
        onClick: () => modal.tutup()
      }, [buatElemen('span', { textContent: 'Saya Sudah Simpan, Tutup' })])
    ]
  });
}

function renderTabPinSiswa({ wadah, state, muatDataSiswa }) {
  bersihkan(wadah);
  const dataMaster = state.dataMaster;
  if (!dataMaster) return;

  const peng = ambilPengaturanSekolah();
  const wajibPin = String(peng.wajib_pin_siswa || 'tidak').trim() === 'ya';
  const semuaSiswa = dataMaster.daftar || [];
  const siswaAktif = semuaSiswa.filter((s) => s.status === 'aktif');
  const ring = dataMaster.ringkasan || {};
  const daftarKelas = dataMaster.kelas || [];
  const daftarTa = dataMaster.tahun_ajaran || [];
  const totalPunyaPin = typeof ring.total_punya_pin === 'number'
    ? ring.total_punya_pin
    : siswaAktif.filter((s) => s.ada_pin).length;
  const belumPunyaPin = Math.max(0, siswaAktif.length - totalPunyaPin);

  wadah.appendChild(
    buatKotakPesan(
      wajibPin ? 'sukses' : 'info',
      wajibPin
        ? 'Fitur PIN Portal Cek Nilai saat ini AKTIF. Siswa wajib memasukkan NISN/NIS, tanggal lahir, dan PIN 6 digit.'
        : 'Fitur PIN Portal Cek Nilai saat ini NONAKTIF di Pengaturan Sekolah. Anda tetap dapat menyiapkan PIN siswa terlebih dahulu, lalu mengaktifkannya di Pengaturan Sekolah.'
    )
  );

  wadah.appendChild(
    buatElemen('section', { className: 'grid-kpi', style: 'margin:14px 0 16px;' }, [
      buatElemen('article', { className: 'kartu-kpi' }, [
        buatElemen('span', { className: 'label-kpi', textContent: 'Siswa Aktif' }),
        buatElemen('span', { className: 'nilai-kpi angka-tabular', textContent: String(siswaAktif.length) }),
        buatElemen('span', { className: 'keterangan-kpi', textContent: 'Target penerima PIN portal' })
      ]),
      buatElemen('article', { className: 'kartu-kpi' }, [
        buatElemen('span', { className: 'label-kpi', textContent: 'Sudah Memiliki PIN' }),
        buatElemen('span', { className: 'nilai-kpi angka-tabular', textContent: String(totalPunyaPin) }),
        buatElemen('span', { className: 'keterangan-kpi', textContent: 'Tersimpan aman dalam bentuk hash' })
      ]),
      buatElemen('article', { className: 'kartu-kpi' }, [
        buatElemen('span', { className: 'label-kpi', textContent: 'Belum Punya PIN' }),
        buatElemen('span', { className: 'nilai-kpi angka-tabular', textContent: String(belumPunyaPin) }),
        buatElemen('span', { className: 'keterangan-kpi', textContent: 'Dapat dibuat sekaligus di bawah' })
      ]),
      buatElemen('article', { className: 'kartu-kpi' }, [
        buatElemen('span', { className: 'label-kpi', textContent: 'Tanpa Tanggal Lahir' }),
        buatElemen('span', { className: 'nilai-kpi angka-tabular', textContent: String(ring.total_tanpa_tgl_lahir || 0) }),
        buatElemen('span', { className: 'keterangan-kpi', textContent: 'Perlu dilengkapi untuk Cek Nilai' })
      ])
    ])
  );

  // Panel Pembuatan & Reset PIN Batch
  const selectKelasBatch = buatElemen(
    'select',
    { className: 'kontrol-input', style: 'min-width:170px;', 'aria-label': 'Pilih kelas target PIN' },
    daftarKelas.length > 0
      ? daftarKelas.map((k) =>
          buatElemen('option', { value: k.id_kelas, textContent: `Kelas ${k.nama_kelas}` })
        )
      : [buatElemen('option', { value: '', textContent: 'Belum ada kelas' })]
  );
  const cbTimpaPin = buatElemen('input', { type: 'checkbox' });

  async function jalankanBuatPinBatch(payload, labelKonfirmasi = '') {
    const eksekusi = async () => {
      const res = await panggilApi(
        'buatPinSiswaBatch',
        { id_ta: dataMaster.id_ta, ...payload },
        ambilToken()
      );
      state.dataMaster = res;
      renderTabPinSiswa({ wadah, state, muatDataSiswa });
      if (res.hasil_pin) {
        tampilkanModalHasilPin(res.hasil_pin);
      }
    };

    if (labelKonfirmasi) {
      tampilkanDialogKonfirmasi({
        judul: 'Konfirmasi Pembuatan PIN Siswa',
        pesan: labelKonfirmasi,
        labelSetuju: 'Buat PIN 6 Digit',
        onSetuju: eksekusi
      });
    } else {
      try {
        await eksekusi();
      } catch (err) {
        tampilkanToast(err.message || 'Gagal membuat PIN siswa.', 'bahaya');
      }
    }
  }

  async function jalankanResetPin(payload, pesanKonfirmasi) {
    tampilkanDialogKonfirmasi({
      judul: 'Konfirmasi Reset PIN Siswa',
      pesan: pesanKonfirmasi,
      labelSetuju: 'Reset PIN',
      bahaya: true,
      onSetuju: async () => {
        const res = await panggilApi(
          'resetPinSiswa',
          { id_ta: dataMaster.id_ta, ...payload },
          ambilToken()
        );
        state.dataMaster = res;
        tampilkanToast(`Berhasil mereset PIN untuk ${res.jumlah_direset || 0} siswa.`, 'sukses');
        renderTabPinSiswa({ wadah, state, muatDataSiswa });
      }
    });
  }

  wadah.appendChild(
    buatElemen('section', { className: 'kartu', style: 'margin-bottom:16px; display:flex; flex-direction:column; gap:14px;' }, [
      buatElemen('div', { style: 'display:flex; justify-content:space-between; align-items:center; flex-wrap:wrap; gap:10px;' }, [
        buatElemen('div', {}, [
          buatElemen('h2', { className: 'judul-kartu', style: 'margin-bottom:4px;', textContent: 'Buat & Kelola PIN 6 Digit Massal' }),
          buatElemen('p', {
            className: 'teks-sekunder-kecil',
            textContent: 'PIN dibuat acak 6 digit angka. PIN lama tidak dapat dilihat kembali karena tersimpan ter-hash—buat ulang PIN bila siswa lupa.'
          })
        ]),
        buatElemen('button', {
          type: 'button',
          className: 'tombol tombol-sekunder tombol-kecil',
          onClick: () => navigasiKe('#pengaturan')
        }, [ikonLucide('settings'), buatElemen('span', { textContent: 'Buka Pengaturan Sekolah' })])
      ]),

      buatElemen('div', { style: 'display:flex; flex-wrap:wrap; gap:10px; align-items:center;' }, [
        buatElemen('button', {
          type: 'button',
          className: 'tombol tombol-utama',
          disabled: belumPunyaPin === 0,
          onClick: () =>
            jalankanBuatPinBatch(
              { mode: 'belum_punya_pin' },
              `Buat PIN acak 6 digit untuk ${belumPunyaPin} siswa aktif yang belum memiliki PIN?`
            )
        }, [ikonLucide('key-round'), buatElemen('span', { textContent: `Buat PIN untuk yang Belum Punya (${belumPunyaPin})` })]),

        buatElemen('button', {
          type: 'button',
          className: 'tombol tombol-sekunder',
          disabled: siswaAktif.length === 0,
          onClick: () =>
            jalankanBuatPinBatch(
              { mode: 'semua' },
              `Buat ulang PIN acak 6 digit untuk SELURUH ${siswaAktif.length} siswa aktif? PIN lama seluruh siswa akan diganti dan tidak berlaku lagi.`
            )
        }, [ikonLucide('refresh-cw'), buatElemen('span', { textContent: 'Buat Ulang Semua Siswa Aktif' })]),

        buatElemen('button', {
          type: 'button',
          className: 'tombol tombol-bahaya',
          disabled: totalPunyaPin === 0,
          onClick: () =>
            jalankanResetPin(
              { mode: 'semua' },
              `Hapus seluruh PIN (${totalPunyaPin} siswa)? Siswa tidak akan memiliki PIN sampai dibuat ulang.`
            )
        }, [ikonLucide('trash-2'), buatElemen('span', { textContent: 'Reset Semua PIN' })])
      ]),

      buatElemen('div', {
        style: 'display:flex; flex-wrap:wrap; gap:10px; align-items:center; padding-top:12px; border-top:1px solid var(--border-halus);'
      }, [
        buatElemen('span', { className: 'teks-sekunder-kecil', style: 'font-weight:600;', textContent: 'Aksi per Kelas:' }),
        selectKelasBatch,
        buatElemen('label', { className: 'item-centang' }, [
          cbTimpaPin,
          buatElemen('span', { textContent: 'Timpa PIN yang sudah ada' })
        ]),
        buatElemen('button', {
          type: 'button',
          className: 'tombol tombol-sekunder tombol-kecil',
          disabled: daftarKelas.length === 0,
          onClick: () => {
            const idKls = selectKelasBatch.value;
            if (!idKls) return;
            jalankanBuatPinBatch(
              { mode: 'per_kelas', id_kelas: idKls, timpa_yang_ada: cbTimpaPin.checked },
              `Buat PIN 6 digit untuk kelas terpilih${cbTimpaPin.checked ? ' (termasuk mengganti PIN lama)' : ' (hanya yang belum punya PIN)'}?`
            );
          }
        }, [ikonLucide('key-round'), buatElemen('span', { textContent: 'Buat PIN Kelas Ini' })]),
        buatElemen('button', {
          type: 'button',
          className: 'tombol tombol-bahaya tombol-kecil',
          disabled: daftarKelas.length === 0,
          onClick: () => {
            const idKls = selectKelasBatch.value;
            if (!idKls) return;
            jalankanResetPin(
              { mode: 'per_kelas', id_kelas: idKls },
              'Reset seluruh PIN siswa di kelas terpilih?'
            );
          }
        }, [ikonLucide('rotate-ccw'), buatElemen('span', { textContent: 'Reset PIN Kelas Ini' })])
      ])
    ])
  );

  // Filter & Tabel PIN per Siswa
  const selectTa = buatElemen(
    'select',
    {
      className: 'kontrol-input',
      'aria-label': 'Pilih Tahun Ajaran PIN',
      onChange: () => {
        state.idTaDipilih = selectTa.value;
        muatDataSiswa(selectTa.value);
      }
    },
    daftarTa.map((t) =>
      buatElemen('option', {
        value: t.id_ta,
        selected: t.id_ta === dataMaster.id_ta,
        textContent: `TA ${t.nama}${t.aktif ? ' (Aktif)' : ''}`
      })
    )
  );
  const inputCariPin = buatElemen('input', {
    type: 'search',
    className: 'kontrol-input input-cari',
    placeholder: 'Cari nama, NISN, atau NIS...',
    value: state.cariPin || ''
  });
  const selKelasFilterPin = buatElemen(
    'select',
    { className: 'kontrol-input', 'aria-label': 'Filter kelas daftar PIN' },
    [
      buatElemen('option', { value: '', textContent: 'Semua Kelas' }),
      ...daftarKelas.map((k) =>
        buatElemen('option', {
          value: k.id_kelas,
          selected: state.filterKelasPin === k.id_kelas,
          textContent: `Kelas ${k.nama_kelas}`
        })
      )
    ]
  );
  const selStatusPin = buatElemen(
    'select',
    { className: 'kontrol-input', 'aria-label': 'Filter status PIN' },
    [
      { value: '', label: 'Semua Status PIN' },
      { value: 'sudah', label: 'Sudah Punya PIN' },
      { value: 'belum', label: 'Belum Punya PIN' }
    ].map((o) => buatElemen('option', { value: o.value, selected: state.filterStatusPin === o.value, textContent: o.label }))
  );

  const wadahTabelPin = buatElemen('div');
  wadah.appendChild(
    buatElemen('div', { className: 'bilah-alat' }, [
      buatElemen('div', { className: 'kelompok-filter' }, [selectTa, inputCariPin, selKelasFilterPin, selStatusPin])
    ])
  );
  wadah.appendChild(wadahTabelPin);

  function renderTabelPin() {
    bersihkan(wadahTabelPin);
    const q = (state.cariPin || '').trim().toLowerCase();
    const list = siswaAktif.filter((s) => {
      if (state.filterKelasPin && s.id_kelas !== state.filterKelasPin) return false;
      if (state.filterStatusPin === 'sudah' && !s.ada_pin) return false;
      if (state.filterStatusPin === 'belum' && s.ada_pin) return false;
      if (q) {
        const teks = [s.nama, s.nisn, s.nis, s.nama_kelas].join(' ').toLowerCase();
        if (!teks.includes(q)) return false;
      }
      return true;
    });

    if (list.length === 0) {
      wadahTabelPin.appendChild(buatKotakPesan('info', 'Tidak ada siswa aktif yang cocok dengan filter saat ini.'));
      segarkanIkon(wadahTabelPin);
      return;
    }

    const batasTampil = list.slice(0, 150);
    wadahTabelPin.appendChild(
      buatElemen('div', { className: 'pembungkus-tabel' }, [
        buatElemen('table', { className: 'tabel-data' }, [
          buatElemen('thead', {}, [
            buatElemen('tr', {}, [
              buatElemen('th', { textContent: 'No' }),
              buatElemen('th', { textContent: 'Kelas' }),
              buatElemen('th', { textContent: 'NISN / NIS' }),
              buatElemen('th', { textContent: 'Nama Siswa' }),
              buatElemen('th', { textContent: 'Status PIN' }),
              buatElemen('th', { textContent: 'Aksi' })
            ])
          ]),
          buatElemen(
            'tbody',
            {},
            batasTampil.map((s, idx) =>
              buatElemen('tr', {}, [
                buatSel(idx + 1, 'kolom-angka'),
                buatSel(s.nama_kelas || '-'),
                buatSel(`${s.nisn || '-'} / ${s.nis || '-'}`, 'angka-tabular'),
                buatSel(s.nama || '-'),
                buatElemen('td', {}, [
                  buatElemen('span', {
                    className: s.ada_pin ? 'badge-status aktif' : 'badge-status nonaktif',
                    textContent: s.ada_pin ? 'Sudah Ada PIN' : 'Belum Ada PIN'
                  })
                ]),
                buatElemen('td', {}, [
                  buatElemen('div', { className: 'aksi-baris' }, [
                    buatElemen('button', {
                      type: 'button',
                      className: 'tombol tombol-sekunder tombol-kecil',
                      onClick: () =>
                        jalankanBuatPinBatch(
                          { mode: 'satu_siswa', id_siswa: s.id_siswa },
                          s.ada_pin
                            ? `Buat PIN 6 digit baru untuk "${s.nama}"? PIN lamanya tidak akan berlaku lagi.`
                            : ''
                        )
                    }, [
                      ikonLucide('key-round'),
                      buatElemen('span', { textContent: s.ada_pin ? 'Acak Ulang PIN' : 'Buat PIN' })
                    ]),
                    s.ada_pin
                      ? buatElemen('button', {
                          type: 'button',
                          className: 'tombol tombol-bahaya tombol-kecil',
                          onClick: () =>
                            jalankanResetPin(
                              { mode: 'satu_siswa', id_siswa: s.id_siswa },
                              `Hapus PIN milik "${s.nama}"?`
                            )
                        }, [buatElemen('span', { textContent: 'Reset' })])
                      : null
                  ])
                ])
              ])
            )
          )
        ])
      ])
    );

    if (list.length > 150) {
      wadahTabelPin.appendChild(
        buatElemen('p', {
          className: 'teks-sekunder-kecil',
          style: 'margin-top:8px;',
          textContent: `Menampilkan 150 baris pertama dari ${list.length} siswa. Gunakan filter kelas atau pencarian untuk menyaring.`
        })
      );
    }

    segarkanIkon(wadahTabelPin);
  }

  inputCariPin.addEventListener('input', () => {
    state.cariPin = inputCariPin.value;
    renderTabelPin();
  });
  selKelasFilterPin.addEventListener('change', () => {
    state.filterKelasPin = selKelasFilterPin.value;
    renderTabelPin();
  });
  selStatusPin.addEventListener('change', () => {
    state.filterStatusPin = selStatusPin.value;
    renderTabelPin();
  });

  renderTabelPin();
  segarkanIkon(wadah);
}

/* ==========================================================================
   TITIK MASUK HALAMAN SISWA
   ========================================================================== */

export function renderHalamanSiswa(wadah, subTabAwal = 'daftar') {
  const bisaKelola = punyaPeran('admin');
  const bisaLihat = punyaPeran('standar_penilaian') || bisaKelola;

  bersihkan(wadah);

  if (!bisaLihat) {
    wadah.appendChild(
      buatKotakPesan('bahaya', 'Anda tidak memiliki hak akses untuk membuka halaman Data Siswa.')
    );
    wadah.appendChild(
      buatElemen('div', { style: 'margin-top:16px;' }, [
        buatElemen('button', {
          type: 'button',
          className: 'tombol tombol-utama',
          onClick: () => navigasiKe('#beranda')
        }, [buatElemen('span', { textContent: 'Kembali ke Beranda' })])
      ])
    );
    return;
  }

  const tabDiizinkan = TAB_SISWA.filter((t) => !t.khususAdmin || bisaKelola);
  let tabAktif = String(subTabAwal || 'daftar').toLowerCase();
  if (!tabDiizinkan.some((t) => t.id === tabAktif)) {
    tabAktif = 'daftar';
  }

  const state = {
    idTaDipilih: '',
    dataMaster: null,
    cari: '',
    filterTingkat: '',
    filterKelas: '',
    filterStatus: 'aktif', // Bawaan menampilkan siswa aktif sesuai pilihan pengguna
    filterVarian: '',
    halaman: 1,
    perHalaman: 25,
    wizardTaSumber: '',
    wizardTaTujuan: '',
    wizardMode: '8_ke_9',
    cariPin: '',
    filterKelasPin: '',
    filterStatusPin: ''
  };

  const kepala = buatElemen('header', { className: 'kepala-halaman' }, [
    buatElemen('div', {}, [
      buatElemen('h1', { className: 'judul-halaman', textContent: 'Data Siswa, Rombel & Kenaikan Kelas' }),
      buatElemen('p', {
        className: 'subjudul-halaman',
        textContent: bisaKelola
          ? 'Kelola data siswa aktif, pilihan varian Seni/Prakarya, riwayat rombel kelas 7–9, mutasi masuk/keluar, impor Excel, dan wizard naik kelas.'
          : 'Lihat daftar siswa aktif beserta riwayat rombel dan ekspor ke berkas Excel.'
      })
    ])
  ]);

  const barTab = buatElemen('nav', { className: 'bar-tab', 'aria-label': 'Submenu Data Siswa' });
  const wadahIsi = buatElemen('div');

  function sinkronTampilanHashSiswa(idTab) {
    const hashTarget = `#siswa/${idTab}`;
    if (window.location.hash !== hashTarget && window.history && window.history.replaceState) {
      window.history.replaceState(null, '', hashTarget);
    }
    const tabMeta = TAB_SISWA.find((t) => t.id === idTab);
    const elJudulTopbar = document.querySelector('.judul-halaman-topbar');
    if (elJudulTopbar && tabMeta) {
      elJudulTopbar.textContent = tabMeta.label;
    }
    document.querySelectorAll('.navigasi-sidebar .item-menu').forEach((btn) => {
      const labelSpan = btn.querySelector('.isi-item-menu span');
      const teks = labelSpan ? labelSpan.textContent : '';
      const harusAktif =
        (idTab === 'naik-kelas' && teks === 'Wizard Naik Kelas') ||
        (idTab === 'pin' && teks === 'PIN Siswa') ||
        (idTab !== 'naik-kelas' && idTab !== 'pin' && (teks === 'Data Siswa' || teks === 'Data Siswa (Lihat)'));
      btn.classList.toggle('aktif', harusAktif);
    });
  }

  function renderBarTab() {
    bersihkan(barTab);
    for (const t of tabDiizinkan) {
      barTab.appendChild(
        buatElemen('button', {
          type: 'button',
          className: `tombol-tab${tabAktif === t.id ? ' aktif' : ''}`,
          onClick: () => {
            if (tabAktif !== t.id) {
              pindahTab(t.id);
            }
          }
        }, [ikonLucide(t.ikon), buatElemen('span', { textContent: t.label })])
      );
    }
    segarkanIkon(barTab);
  }

  function pindahTab(idTab) {
    tabAktif = idTab;
    sinkronTampilanHashSiswa(idTab);
    renderBarTab();
    renderKontenTab();
  }

  async function muatDataSiswa(idTaOpsional) {
    renderStatusMemuat(wadahIsi, 'Memuat data siswa dan riwayat rombel...');
    try {
      const res = await panggilApi(
        'ambilDaftarSiswa',
        { id_ta: idTaOpsional || state.idTaDipilih || '' },
        ambilToken()
      );
      if (!wadah.isConnected) return;
      state.dataMaster = res;
      state.idTaDipilih = res.id_ta;
      renderKontenTab();
    } catch (err) {
      if (!wadah.isConnected) return;
      bersihkan(wadahIsi);
      wadahIsi.appendChild(buatKotakPesan('bahaya', err.message || 'Gagal memuat data siswa.'));
    }
  }

  function renderKontenTab() {
    if (!state.dataMaster) return;
    if (tabAktif === 'impor' && bisaKelola) {
      renderTabImporSiswa({ wadah: wadahIsi, state, muatDataSiswa, pindahTab });
    } else if (tabAktif === 'naik-kelas' && bisaKelola) {
      renderTabNaikKelas({ wadah: wadahIsi, state, muatDataSiswa });
    } else if (tabAktif === 'pin' && bisaKelola) {
      renderTabPinSiswa({ wadah: wadahIsi, state, muatDataSiswa });
    } else {
      renderTabDaftarSiswa({ wadah: wadahIsi, state, bisaKelola, muatDataSiswa, pindahTab });
    }
    segarkanIkon(wadahIsi);
  }

  wadah.appendChild(kepala);
  wadah.appendChild(barTab);
  wadah.appendChild(wadahIsi);

  renderBarTab();
  muatDataSiswa('');
}
