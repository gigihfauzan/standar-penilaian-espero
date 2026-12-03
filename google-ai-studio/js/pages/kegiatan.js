/**
 * js/pages/kegiatan.js
 * Modul Kegiatan Penilaian, KKTP & Visibilitasnya, Peserta Kegiatan, dan Panel Standar Penilaian (Tahap 3A).
 *
 * Hak akses:
 * - Admin & Standar Penilaian: Panel Standar Penilaian, buat/ubah/duplikat kegiatan,
 *   transisi status (draft <-> dibuka -> dikunci -> dibuka beralasan), kelola peserta kegiatan.
 * - Guru & Kepala Sekolah: hanya melihat daftar kegiatan selain status Draft pada tahun ajaran.
 */

import { ambilPengaturanSekolah, ambilToken, punyaPeran } from '../auth.js';
import { panggilApi } from '../api.js';
import { renderPratinjauLaporanSiswa } from '../laporan/pratinjau-cetak.js';
import { renderGrafikPembandingSiswaDataUrl } from '../laporan/renderer-grafik-cetak.js';
import { navigasiKe } from '../router.js';
import {
  bersihkan,
  buatElemen,
  buatKotakPesan,
  formatTanggalIndonesia,
  ikonLucide,
  segarkanIkon,
  tampilkanModal,
  tampilkanToast
} from '../ui.js';

const TAB_KEGIATAN = [
  { id: 'panel', label: 'Panel Standar Penilaian', ikon: 'clipboard-check', khususPengelola: true },
  { id: 'daftar', label: 'Daftar Kegiatan', ikon: 'calendar-check', khususPengelola: false },
  { id: 'peserta', label: 'Peserta Kegiatan', ikon: 'users', khususPengelola: true },
  { id: 'publikasi', label: 'Publikasi Nilai', ikon: 'globe', khususPengelola: true },
  { id: 'riwayat-akses', label: 'Riwayat Cek Nilai', ikon: 'history', khususPengelola: true }
];

const LABEL_STATUS_KEGIATAN = {
  draft: 'Draft',
  dibuka: 'Dibuka',
  dikunci: 'Dikunci',
  diarsipkan: 'Diarsipkan'
};

const IKON_STATUS_KEGIATAN = {
  draft: 'file-edit',
  dibuka: 'unlock',
  dikunci: 'lock',
  diarsipkan: 'archive'
};

const LABEL_STATUS_PESERTA = {
  ikut: 'Ikut',
  susulan: 'Susulan',
  tidak_terdaftar: 'Tidak Terdaftar'
};

function hariIniIsoLokal() {
  try {
    return new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Jakarta' }).format(new Date());
  } catch {
    return new Date().toISOString().slice(0, 10);
  }
}

function formatTanggalRingkas(iso) {
  if (!iso) return '-';
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(String(iso).trim());
  if (!m) return String(iso);
  const tgl = new Date(Number(m[1]), Number(m[2]) - 1, Number(m[3]));
  const pengaturan = ambilPengaturanSekolah();
  return formatTanggalIndonesia(tgl, pengaturan.format_tanggal_default || 'DD MMMM YYYY');
}

function buatSel(teks, kelas = '') {
  return buatElemen('td', kelas ? { className: kelas, textContent: String(teks ?? '') } : { textContent: String(teks ?? '') });
}

function buatKpi(label, nilai, keterangan = '') {
  return buatElemen('article', { className: 'kartu-kpi' }, [
    buatElemen('span', { className: 'label-kpi', textContent: label }),
    buatElemen('span', { className: 'nilai-kpi angka-tabular', textContent: String(nilai) }),
    keterangan ? buatElemen('span', { className: 'keterangan-kpi', textContent: keterangan }) : null
  ]);
}

function renderStatusMemuat(wadah, pesan = 'Memuat data kegiatan penilaian...') {
  bersihkan(wadah);
  wadah.appendChild(
    buatElemen('div', { className: 'kartu', style: 'display:flex; align-items:center; gap:10px;' }, [
      buatElemen('span', { className: 'pemutar pemutar-kecil', 'aria-hidden': 'true' }),
      buatElemen('span', { textContent: pesan })
    ])
  );
}

function susunNamaKegiatanOtomatis(jenis, semester, daftarTa, idTa) {
  const ta = (daftarTa || []).find((t) => t.id_ta === idTa);
  const namaTa = ta ? ta.nama : '';
  const jenisBersih = String(jenis || '').trim() || 'Asesmen';
  const sem = String(semester || '1') === '2' ? '2' : '1';
  return `${jenisBersih} Semester ${sem}${namaTa ? ` ${namaTa}` : ''}`;
}

function tampilkanDialogKonfirmasi({ judul, pesan, labelSetuju = 'Lanjutkan', bahaya = false, onSetuju }) {
  const wadahPesan = buatElemen('div');
  let sedangProses = false;

  const isi = buatElemen('div', { className: 'grup-input' }, [
    wadahPesan,
    buatElemen('p', { style: 'margin:0; font-size:14px; color:var(--teks-sekunder);', textContent: pesan })
  ]);

  const tombolBatal = buatElemen('button', {
    type: 'button',
    className: 'tombol tombol-sekunder',
    onClick: () => modal.tutup()
  }, [buatElemen('span', { textContent: 'Batal' })]);

  const tombolYa = buatElemen('button', {
    type: 'button',
    className: `tombol ${bahaya ? 'tombol-bahaya' : 'tombol-utama'}`,
    onClick: async () => {
      if (sedangProses) return;
      sedangProses = true;
      tombolYa.disabled = true;
      bersihkan(wadahPesan);
      try {
        await onSetuju();
        modal.tutup();
      } catch (err) {
        wadahPesan.appendChild(buatKotakPesan('bahaya', err.message || 'Gagal memproses tindakan.'));
        segarkanIkon(wadahPesan);
        sedangProses = false;
        tombolYa.disabled = false;
      }
    }
  }, [buatElemen('span', { textContent: labelSetuju })]);

  const modal = tampilkanModal({
    judul,
    isi,
    kaki: [tombolBatal, tombolYa]
  });
}

/* ==========================================================================
   MODAL BUKA KUNCI BERALASAN
   ========================================================================== */

function bukaModalBukaKunci({ kegiatan, onSelesai }) {
  const wadahPesan = buatElemen('div');
  const inputAlasan = buatElemen('textarea', {
    className: 'kontrol-input',
    placeholder: 'Contoh: Guru Matematika kelas 8B perlu memperbaiki nilai susulan siswa atas izin waka kurikulum.',
    required: true
  });

  const isi = buatElemen('div', { style: 'display:flex; flex-direction:column; gap:14px;' }, [
    wadahPesan,
    buatKotakPesan(
      'peringatan',
      `Anda akan membuka kembali kunci kegiatan "${kegiatan.nama}". Perubahan status ini wajib disertai alasan dan akan dicatat di log aktivitas.`
    ),
    buatElemen('div', { className: 'grup-input' }, [
      buatElemen('label', { className: 'label-input', textContent: 'Alasan Membuka Kunci Kegiatan *' }),
      inputAlasan,
      buatElemen('span', { className: 'keterangan-input', textContent: 'Minimal 5 karakter. Setelah dibuka, jadwal buka–tutup tetap berlaku bagi guru.' })
    ])
  ]);

  let sedangSimpan = false;
  const tombolSimpan = buatElemen('button', {
    type: 'button',
    className: 'tombol tombol-utama',
    onClick: async () => {
      if (sedangSimpan) return;
      const alasan = inputAlasan.value.trim();
      bersihkan(wadahPesan);
      if (alasan.length < 5) {
        wadahPesan.appendChild(buatKotakPesan('bahaya', 'Tuliskan alasan membuka kunci minimal 5 karakter.'));
        segarkanIkon(wadahPesan);
        return;
      }
      sedangSimpan = true;
      tombolSimpan.disabled = true;
      try {
        const res = await panggilApi(
          'ubahStatusKegiatan',
          { id_kegiatan: kegiatan.id_kegiatan, status_baru: 'dibuka', alasan },
          ambilToken()
        );
        modal.tutup();
        tampilkanToast(`Kunci kegiatan "${kegiatan.nama}" berhasil dibuka kembali.`, 'sukses');
        onSelesai(res);
      } catch (err) {
        wadahPesan.appendChild(buatKotakPesan('bahaya', err.message || 'Gagal membuka kunci kegiatan.'));
        segarkanIkon(wadahPesan);
        sedangSimpan = false;
        tombolSimpan.disabled = false;
      }
    }
  }, [ikonLucide('unlock'), buatElemen('span', { textContent: 'Buka Kunci Sekarang' })]);

  const modal = tampilkanModal({
    judul: 'Buka Kunci Kegiatan',
    isi,
    kaki: [
      buatElemen('button', {
        type: 'button',
        className: 'tombol tombol-sekunder',
        onClick: () => modal.tutup()
      }, [buatElemen('span', { textContent: 'Batal' })]),
      tombolSimpan
    ]
  });
}

/* ==========================================================================
   MODAL DUPLIKAT KEGIATAN
   ========================================================================== */

function bukaModalDuplikatKegiatan({ kegiatan, daftarTa, onSelesai }) {
  const wadahPesan = buatElemen('div');
  const selectTa = buatElemen('select', { className: 'kontrol-input' },
    (daftarTa || []).map((t) =>
      buatElemen('option', {
        value: t.id_ta,
        textContent: `TA ${t.nama}${t.aktif ? ' (Aktif)' : ''}`,
        selected: t.id_ta === kegiatan.id_ta
      })
    )
  );
  const inputNama = buatElemen('input', {
    type: 'text',
    className: 'kontrol-input',
    value: `${kegiatan.nama} (Salinan)`,
    required: true
  });

  const isi = buatElemen('div', { style: 'display:flex; flex-direction:column; gap:14px;' }, [
    wadahPesan,
    buatKotakPesan(
      'info',
      'Duplikasi akan menyalin jenis, semester, tingkat peserta, jadwal, mode & nilai KKTP, serta opsi visibilitas sebagai kegiatan baru berstatus Draft tanpa menyalin data nilai.'
    ),
    buatElemen('div', { className: 'grup-input' }, [
      buatElemen('label', { className: 'label-input', textContent: 'Tahun Ajaran Tujuan' }),
      selectTa
    ]),
    buatElemen('div', { className: 'grup-input' }, [
      buatElemen('label', { className: 'label-input', textContent: 'Nama Kegiatan Baru *' }),
      inputNama
    ])
  ]);

  let sedangProses = false;
  const tombolDuplikat = buatElemen('button', {
    type: 'button',
    className: 'tombol tombol-utama',
    onClick: async () => {
      if (sedangProses) return;
      const namaBaru = inputNama.value.trim();
      bersihkan(wadahPesan);
      if (!namaBaru) {
        wadahPesan.appendChild(buatKotakPesan('bahaya', 'Nama kegiatan salinan wajib diisi.'));
        segarkanIkon(wadahPesan);
        return;
      }
      sedangProses = true;
      tombolDuplikat.disabled = true;
      try {
        const res = await panggilApi(
          'duplikatKegiatan',
          {
            id_kegiatan_sumber: kegiatan.id_kegiatan,
            id_ta_tujuan: selectTa.value,
            nama_baru: namaBaru
          },
          ambilToken()
        );
        modal.tutup();
        tampilkanToast(`Kegiatan "${namaBaru}" berhasil dibuat sebagai Draft.`, 'sukses');
        onSelesai(res);
      } catch (err) {
        wadahPesan.appendChild(buatKotakPesan('bahaya', err.message || 'Gagal menduplikasi kegiatan.'));
        segarkanIkon(wadahPesan);
        sedangProses = false;
        tombolDuplikat.disabled = false;
      }
    }
  }, [ikonLucide('copy'), buatElemen('span', { textContent: 'Duplikat Kegiatan' })]);

  const modal = tampilkanModal({
    judul: 'Duplikat Pengaturan Kegiatan',
    isi,
    kaki: [
      buatElemen('button', {
        type: 'button',
        className: 'tombol tombol-sekunder',
        onClick: () => modal.tutup()
      }, [buatElemen('span', { textContent: 'Batal' })]),
      tombolDuplikat
    ]
  });
}

/* ==========================================================================
   MODAL BUAT / UBAH KEGIATAN PENILAIAN
   ========================================================================== */

function bukaModalFormKegiatan({ dataKonteks, kegiatan = null, onSelesai }) {
  const modeEdit = Boolean(kegiatan);
  const daftarTa = dataKonteks.tahun_ajaran || [];
  const peng = dataKonteks.pengaturan_kegiatan || {};
  const daftarJenisAwal = peng.daftar_jenis && peng.daftar_jenis.length > 0
    ? peng.daftar_jenis
    : ['ASLM', 'ASAS', 'ASAT', 'Lainnya'];
  const kktpDefault = peng.kktp_sekolah_default || 75;
  const hariIni = hariIniIsoLokal();

  const wadahPesan = buatElemen('div');
  let idTaDipilih = kegiatan ? kegiatan.id_ta : (dataKonteks.id_ta || (daftarTa[0] ? daftarTa[0].id_ta : ''));
  let slotPerTingkat = dataKonteks.slot_per_tingkat || { '7': [], '8': [], '9': [] };
  let namaDieditManual = modeEdit;

  const jenisAwal = kegiatan ? kegiatan.jenis : daftarJenisAwal[0];
  const adaDiDaftarAwal = daftarJenisAwal.some((j) => j.toLowerCase() === String(jenisAwal).toLowerCase());

  const selectJenis = buatElemen('select', { className: 'kontrol-input' }, [
    ...daftarJenisAwal.map((j) =>
      buatElemen('option', {
        value: j,
        textContent: j,
        selected: adaDiDaftarAwal && j.toLowerCase() === String(jenisAwal).toLowerCase()
      })
    ),
    buatElemen('option', {
      value: '__BARU__',
      textContent: '+ Tambah jenis kegiatan baru...',
      selected: !adaDiDaftarAwal
    })
  ]);

  const inputJenisBaru = buatElemen('input', {
    type: 'text',
    className: 'kontrol-input',
    placeholder: 'Contoh: PTS / Sumatif Lingkup Materi',
    value: adaDiDaftarAwal ? '' : jenisAwal
  });

  const grupJenisBaru = buatElemen('div', {
    className: 'grup-input',
    style: adaDiDaftarAwal ? 'display:none;' : ''
  }, [
    buatElemen('label', { className: 'label-input', textContent: 'Nama Jenis Kegiatan Baru *' }),
    inputJenisBaru,
    buatElemen('span', { className: 'keterangan-input', textContent: 'Jenis baru ini otomatis disimpan ke daftar pilihan untuk kegiatan berikutnya.' })
  ]);

  const selectTa = buatElemen('select', { className: 'kontrol-input' },
    daftarTa.map((t) =>
      buatElemen('option', {
        value: t.id_ta,
        textContent: `TA ${t.nama}${t.aktif ? ' (Aktif)' : ''}`,
        selected: t.id_ta === idTaDipilih
      })
    )
  );

  const selectSemester = buatElemen('select', { className: 'kontrol-input' }, [
    buatElemen('option', { value: '1', textContent: 'Semester 1 (Ganjil)', selected: !kegiatan || kegiatan.semester === '1' }),
    buatElemen('option', { value: '2', textContent: 'Semester 2 (Genap)', selected: Boolean(kegiatan && kegiatan.semester === '2') })
  ]);

  const ambilJenisAktif = () => (selectJenis.value === '__BARU__' ? inputJenisBaru.value.trim() : selectJenis.value);

  const inputNama = buatElemen('input', {
    type: 'text',
    className: 'kontrol-input',
    value: kegiatan
      ? kegiatan.nama
      : susunNamaKegiatanOtomatis(ambilJenisAktif(), selectSemester.value, daftarTa, idTaDipilih),
    required: true
  });

  function perbaruiNamaOtomatisJikaBelumManual() {
    if (namaDieditManual) return;
    inputNama.value = susunNamaKegiatanOtomatis(ambilJenisAktif(), selectSemester.value, daftarTa, selectTa.value);
  }

  inputNama.addEventListener('input', () => {
    namaDieditManual = true;
  });

  selectJenis.addEventListener('change', () => {
    const baru = selectJenis.value === '__BARU__';
    grupJenisBaru.style.display = baru ? '' : 'none';
    if (baru) inputJenisBaru.focus();
    perbaruiNamaOtomatisJikaBelumManual();
  });
  inputJenisBaru.addEventListener('input', perbaruiNamaOtomatisJikaBelumManual);
  selectSemester.addEventListener('change', perbaruiNamaOtomatisJikaBelumManual);

  // Tingkat peserta (7, 8, 9)
  const tingkatTerpilih = new Set(kegiatan ? kegiatan.tingkat_peserta : ['7', '8', '9']);
  const cbTingkatMap = {};
  const daftarCbTingkat = ['7', '8', '9'].map((tk) => {
    const cb = buatElemen('input', {
      type: 'checkbox',
      checked: tingkatTerpilih.has(tk),
      onChange: () => {
        if (cb.checked) tingkatTerpilih.add(tk);
        else tingkatTerpilih.delete(tk);
        renderAreaKktpMapel();
      }
    });
    cbTingkatMap[tk] = cb;
    return buatElemen('label', { className: 'item-centang' }, [
      cb,
      buatElemen('span', { textContent: `Kelas ${tk}` })
    ]);
  });

  // Jadwal
  const inputTglBuka = buatElemen('input', {
    type: 'date',
    className: 'kontrol-input',
    value: kegiatan ? kegiatan.tanggal_buka : hariIni,
    required: true
  });
  const inputTglTutup = buatElemen('input', {
    type: 'date',
    className: 'kontrol-input',
    value: kegiatan ? kegiatan.tanggal_tutup : hariIni,
    required: true
  });
  const inputTglDokumen = buatElemen('input', {
    type: 'date',
    className: 'kontrol-input',
    value: kegiatan ? (kegiatan.tanggal_dokumen || kegiatan.tanggal_tutup) : hariIni
  });

  // KKTP & Opsi Tampil/Sembunyi
  const petaNilaiKktpMapel = new Map(
    Object.entries((kegiatan && kegiatan.peta_kktp_slot) || {}).map(([k, v]) => [k, Number(v)])
  );

  const selectModeKktp = buatElemen('select', { className: 'kontrol-input' }, [
    buatElemen('option', { value: 'sekolah', textContent: 'KKTP Sekolah (satu angka untuk semua mapel)', selected: !kegiatan || kegiatan.mode_kktp === 'sekolah' }),
    buatElemen('option', { value: 'per_mapel', textContent: 'KKTP Per Mapel (diatur per slot & tingkat)', selected: Boolean(kegiatan && kegiatan.mode_kktp === 'per_mapel') })
  ]);

  const inputKktpSekolah = buatElemen('input', {
    type: 'number',
    min: 0,
    max: 100,
    step: 1,
    className: 'kontrol-input angka-tabular',
    value: String(kegiatan ? kegiatan.kktp_sekolah : kktpDefault),
    required: true
  });

  const cbTampilKktp = buatElemen('input', {
    type: 'checkbox',
    checked: kegiatan ? Boolean(kegiatan.tampil_kktp) : true
  });

  const wadahKktpMapel = buatElemen('div');
  let sedangMuatSlotTa = false;

  function renderAreaKktpMapel() {
    bersihkan(wadahKktpMapel);
    if (selectModeKktp.value !== 'per_mapel') return;

    if (sedangMuatSlotTa) {
      wadahKktpMapel.appendChild(buatKotakPesan('info', 'Memuat daftar slot mata pelajaran untuk tahun ajaran terpilih...'));
      segarkanIkon(wadahKktpMapel);
      return;
    }

    const inputSamakan = buatElemen('input', {
      type: 'number',
      min: 0,
      max: 100,
      step: 1,
      className: 'kontrol-input angka-tabular',
      style: 'width:96px; min-height:36px; padding:4px 8px;',
      value: inputKktpSekolah.value || String(kktpDefault)
    });

    const tombolSamakan = buatElemen('button', {
      type: 'button',
      className: 'tombol tombol-sekunder tombol-kecil',
      onClick: () => {
        const val = parseInt(inputSamakan.value, 10);
        if (isNaN(val) || val < 0 || val > 100) {
          tampilkanToast('Nilai KKTP untuk disamakan harus 0–100.', 'bahaya');
          return;
        }
        for (const tk of ['7', '8', '9']) {
          if (!tingkatTerpilih.has(tk)) continue;
          for (const sl of slotPerTingkat[tk] || []) {
            petaNilaiKktpMapel.set(sl.id_slot, val);
          }
        }
        renderAreaKktpMapel();
        tampilkanToast(`Seluruh slot KKTP disamakan ke nilai ${val}.`, 'sukses');
      }
    }, [ikonLucide('copy-check'), buatElemen('span', { textContent: 'Samakan semua' })]);

    wadahKktpMapel.appendChild(
      buatElemen('div', { className: 'baris-samakan-kktp' }, [
        buatElemen('span', { style: 'font-size:13px; font-weight:600;', textContent: 'Isi cepat seluruh tingkat:' }),
        inputSamakan,
        tombolSamakan
      ])
    );

    const tingkatAktifUrut = ['7', '8', '9'].filter((t) => tingkatTerpilih.has(t));
    if (tingkatAktifUrut.length === 0) {
      wadahKktpMapel.appendChild(buatKotakPesan('peringatan', 'Pilih minimal satu tingkat peserta di atas agar daftar slot mapel tampil.'));
      segarkanIkon(wadahKktpMapel);
      return;
    }

    let adaSlot = false;
    for (const tk of tingkatAktifUrut) {
      const daftarSlot = slotPerTingkat[tk] || [];
      const grup = buatElemen('div', { className: 'grup-tingkat-kktp' }, [
        buatElemen('h4', { className: 'judul-tingkat-kktp', textContent: `Tingkat Kelas ${tk}` })
      ]);
      if (daftarSlot.length === 0) {
        grup.appendChild(buatKotakPesan('peringatan', `Belum ada slot mapel aktif di Kelas ${tk} pada TA ini. Nilai akan memakai cadangan KKTP Sekolah (${inputKktpSekolah.value || kktpDefault}).`));
      } else {
        adaSlot = true;
        const tbody = buatElemen('tbody');
        for (const sl of daftarSlot) {
          const nilaiSaatIni = petaNilaiKktpMapel.has(sl.id_slot)
            ? petaNilaiKktpMapel.get(sl.id_slot)
            : (parseInt(inputKktpSekolah.value, 10) || kktpDefault);
          petaNilaiKktpMapel.set(sl.id_slot, nilaiSaatIni);

          const inpSlot = buatElemen('input', {
            type: 'number',
            min: 0,
            max: 100,
            step: 1,
            className: 'kontrol-input angka-tabular',
            style: 'width:96px; min-height:34px; padding:4px 8px; text-align:right; margin-left:auto;',
            value: String(nilaiSaatIni),
            onInput: () => {
              const v = parseInt(inpSlot.value, 10);
              if (!isNaN(v)) petaNilaiKktpMapel.set(sl.id_slot, v);
            }
          });
          tbody.appendChild(
            buatElemen('tr', {}, [
              buatSel(sl.kode, 'angka-tabular'),
              buatSel(sl.nama),
              buatElemen('td', { style: 'text-align:right;' }, [inpSlot])
            ])
          );
        }
        grup.appendChild(
          buatElemen('div', { className: 'pembungkus-tabel' }, [
            buatElemen('table', { className: 'tabel-data' }, [
              buatElemen('thead', {}, [
                buatElemen('tr', {}, [
                  buatElemen('th', { textContent: 'Kode' }),
                  buatElemen('th', { textContent: 'Slot Mata Pelajaran' }),
                  buatElemen('th', { className: 'kolom-angka', textContent: 'KKTP (0–100)' })
                ])
              ]),
              tbody
            ])
          ])
        );
      }
      wadahKktpMapel.appendChild(grup);
    }

    if (!adaSlot) {
      wadahKktpMapel.appendChild(buatKotakPesan('info', 'Atur Slot & Varian Mapel di menu Data Master terlebih dahulu bila ingin mengisi KKTP berbeda per mapel.'));
    }
    segarkanIkon(wadahKktpMapel);
  }

  selectModeKktp.addEventListener('change', renderAreaKktpMapel);
  selectTa.addEventListener('change', async () => {
    idTaDipilih = selectTa.value;
    perbaruiNamaOtomatisJikaBelumManual();
    sedangMuatSlotTa = true;
    renderAreaKktpMapel();
    try {
      const resMapel = await panggilApi('ambilMapel', { id_ta: idTaDipilih }, ambilToken());
      const baru = { '7': [], '8': [], '9': [] };
      for (const sl of resMapel.slot || []) {
        if (sl.aktif && baru[sl.tingkat]) {
          baru[sl.tingkat].push({
            id_slot: sl.id_slot,
            tingkat: sl.tingkat,
            kode: sl.kode,
            nama: sl.nama,
            singkatan: sl.singkatan || sl.nama,
            urutan: Number(sl.urutan) || 0
          });
        }
      }
      ['7', '8', '9'].forEach((t) => baru[t].sort((a, b) => a.urutan - b.urutan));
      slotPerTingkat = baru;
    } catch {
      slotPerTingkat = { '7': [], '8': [], '9': [] };
    } finally {
      sedangMuatSlotTa = false;
      renderAreaKktpMapel();
    }
  });

  // Pengaturan Publikasi Siswa (hanya boleh diaktifkan jika status kegiatan sudah Dikunci)
  const adalahDikunci = Boolean(kegiatan && kegiatan.status === 'dikunci');
  const cbDipublikasikan = buatElemen('input', {
    type: 'checkbox',
    checked: Boolean(adalahDikunci && kegiatan && kegiatan.dipublikasikan),
    disabled: !adalahDikunci
  });
  const inputPubBuka = buatElemen('input', {
    type: 'date',
    className: 'kontrol-input',
    value: kegiatan ? (kegiatan.publikasi_buka || '') : ''
  });
  const inputPubTutup = buatElemen('input', {
    type: 'date',
    className: 'kontrol-input',
    value: kegiatan ? (kegiatan.publikasi_tutup || '') : ''
  });
  const defaultTampilPeringkat = peng.tampil_peringkat_siswa_default !== false;
  const defaultTampilPembanding = peng.tampil_pembanding_siswa_default !== false;
  const cbTampilPeringkat = buatElemen('input', {
    type: 'checkbox',
    checked: kegiatan ? Boolean(kegiatan.tampil_peringkat_siswa) : defaultTampilPeringkat
  });
  const cbTampilPembanding = buatElemen('input', {
    type: 'checkbox',
    checked: kegiatan ? Boolean(kegiatan.tampil_pembanding_siswa) : defaultTampilPembanding
  });

  const form = buatElemen('form', {
    style: 'display:flex; flex-direction:column; gap:18px;',
    onSubmit: (e) => e.preventDefault()
  }, [
    wadahPesan,

    // Bagian 1: Identitas
    buatElemen('div', { className: 'bagian-formulir' }, [
      buatElemen('h3', { className: 'judul-bagian-formulir', textContent: 'Identitas Kegiatan' }),
      buatElemen('div', { className: 'grid-dua-kolom' }, [
        buatElemen('div', { className: 'grup-input' }, [
          buatElemen('label', { className: 'label-input', textContent: 'Jenis Kegiatan *' }),
          selectJenis
        ]),
        buatElemen('div', { className: 'grup-input' }, [
          buatElemen('label', { className: 'label-input', textContent: 'Semester *' }),
          selectSemester
        ])
      ]),
      grupJenisBaru,
      buatElemen('div', { className: 'grid-dua-kolom' }, [
        buatElemen('div', { className: 'grup-input' }, [
          buatElemen('label', { className: 'label-input', textContent: 'Tahun Ajaran *' }),
          selectTa
        ]),
        buatElemen('div', { className: 'grup-input' }, [
          buatElemen('label', { className: 'label-input', textContent: 'Nama Kegiatan *' }),
          inputNama
        ])
      ]),
      buatElemen('div', { className: 'grup-input' }, [
        buatElemen('label', { className: 'label-input', textContent: 'Tingkat Peserta *' }),
        buatElemen('div', { className: 'daftar-centang-kelas' }, daftarCbTingkat)
      ])
    ]),

    // Bagian 2: Jadwal Input & Dokumen
    buatElemen('div', { className: 'bagian-formulir' }, [
      buatElemen('h3', { className: 'judul-bagian-formulir', textContent: 'Jadwal Input & Tanggal Dokumen' }),
      buatElemen('div', { className: 'grid-dua-kolom' }, [
        buatElemen('div', { className: 'grup-input' }, [
          buatElemen('label', { className: 'label-input', textContent: 'Tanggal Buka Input Guru *' }),
          inputTglBuka,
          buatElemen('span', { className: 'keterangan-input', textContent: 'Berlaku mulai pukul 00:00 WIB.' })
        ]),
        buatElemen('div', { className: 'grup-input' }, [
          buatElemen('label', { className: 'label-input', textContent: 'Tanggal Tutup Input Guru *' }),
          inputTglTutup,
          buatElemen('span', { className: 'keterangan-input', textContent: 'Berlaku inklusif sampai pukul 23:59 WIB.' })
        ])
      ]),
      buatElemen('div', { className: 'grup-input' }, [
        buatElemen('label', { className: 'label-input', textContent: 'Tanggal Dokumen Laporan' }),
        inputTglDokumen,
        buatElemen('span', { className: 'keterangan-input', textContent: 'Dicetak di bagian tanda tangan laporan kegiatan.' })
      ])
    ]),

    // Bagian 3: KKTP & Visibilitas
    buatElemen('div', { className: 'bagian-formulir' }, [
      buatElemen('h3', { className: 'judul-bagian-formulir', textContent: 'Ketuntasan (KKTP) & Visibilitas' }),
      buatElemen('label', { className: 'kotak-opsi-centang' }, [
        cbTampilKktp,
        buatElemen('span', { className: 'kotak-opsi-centang-teks' }, [
          buatElemen('strong', { textContent: 'Tampilkan KKTP di halaman web dan laporan' }),
          buatElemen('span', { textContent: 'Hilangkan centang apabila KKTP tidak perlu diperlihatkan pada tampilan pemantauan web maupun dokumen laporan kegiatan ini.' })
        ])
      ]),
      buatElemen('div', { className: 'grid-dua-kolom' }, [
        buatElemen('div', { className: 'grup-input' }, [
          buatElemen('label', { className: 'label-input', textContent: 'Mode KKTP *' }),
          selectModeKktp
        ]),
        buatElemen('div', { className: 'grup-input' }, [
          buatElemen('label', { className: 'label-input', textContent: 'KKTP Sekolah / Cadangan (0–100) *' }),
          inputKktpSekolah
        ])
      ]),
      wadahKktpMapel
    ]),

    // Bagian 4: Pengaturan Publikasi Siswa
    buatElemen('div', { className: 'bagian-formulir' }, [
      buatElemen('h3', { className: 'judul-bagian-formulir', textContent: 'Pengaturan Publikasi Portal Siswa' }),
      buatElemen('label', { className: 'kotak-opsi-centang' }, [
        cbDipublikasikan,
        buatElemen('span', { className: 'kotak-opsi-centang-teks' }, [
          buatElemen('strong', { textContent: 'Publikasikan ke halaman publik Cek Nilai' }),
          buatElemen('span', {
            textContent: adalahDikunci
              ? 'Kegiatan berstatus Dikunci dan dapat langsung dipublikasikan ke halaman cek-nilai.html.'
              : 'Hanya dapat diaktifkan setelah kegiatan berstatus Dikunci (atau kelola lewat tab Publikasi Nilai).'
          })
        ])
      ]),
      buatElemen('div', { className: 'grid-dua-kolom' }, [
        buatElemen('div', { className: 'grup-input' }, [
          buatElemen('label', { className: 'label-input', textContent: 'Tanggal Buka Publikasi Siswa' }),
          inputPubBuka
        ]),
        buatElemen('div', { className: 'grup-input' }, [
          buatElemen('label', { className: 'label-input', textContent: 'Tanggal Tutup Publikasi Siswa' }),
          inputPubTutup
        ])
      ]),
      buatElemen('div', { className: 'grid-dua-kolom' }, [
        buatElemen('label', { className: 'item-centang' }, [
          cbTampilPeringkat,
          buatElemen('span', { textContent: 'Tampilkan peringkat di laporan siswa' })
        ]),
        buatElemen('label', { className: 'item-centang' }, [
          cbTampilPembanding,
          buatElemen('span', { textContent: 'Tampilkan rata-rata pembanding' })
        ])
      ])
    ])
  ]);

  renderAreaKktpMapel();

  let sedangSimpan = false;
  const tombolSimpan = buatElemen('button', {
    type: 'button',
    className: 'tombol tombol-utama',
    onClick: async () => {
      if (sedangSimpan) return;
      bersihkan(wadahPesan);

      const jenisFinal = ambilJenisAktif();
      const tingkatArr = ['7', '8', '9'].filter((t) => cbTingkatMap[t].checked);
      const kktpSekolahAngka = parseInt(inputKktpSekolah.value, 10);

      if (!jenisFinal) {
        wadahPesan.appendChild(buatKotakPesan('bahaya', 'Jenis kegiatan wajib diisi.'));
        segarkanIkon(wadahPesan);
        return;
      }
      if (!inputNama.value.trim()) {
        wadahPesan.appendChild(buatKotakPesan('bahaya', 'Nama kegiatan wajib diisi.'));
        segarkanIkon(wadahPesan);
        return;
      }
      if (tingkatArr.length === 0) {
        wadahPesan.appendChild(buatKotakPesan('bahaya', 'Pilih minimal satu tingkat peserta.'));
        segarkanIkon(wadahPesan);
        return;
      }
      if (!inputTglBuka.value || !inputTglTutup.value || inputTglBuka.value > inputTglTutup.value) {
        wadahPesan.appendChild(buatKotakPesan('bahaya', 'Tanggal buka dan tanggal tutup input wajib valid (tanggal buka tidak boleh melebihi tanggal tutup).'));
        segarkanIkon(wadahPesan);
        return;
      }
      if (isNaN(kktpSekolahAngka) || kktpSekolahAngka < 0 || kktpSekolahAngka > 100) {
        wadahPesan.appendChild(buatKotakPesan('bahaya', 'Nilai KKTP sekolah harus bilangan bulat 0–100.'));
        segarkanIkon(wadahPesan);
        return;
      }

      const kktpMapelPayload = {};
      if (selectModeKktp.value === 'per_mapel') {
        for (const tk of tingkatArr) {
          for (const sl of slotPerTingkat[tk] || []) {
            const v = petaNilaiKktpMapel.has(sl.id_slot) ? petaNilaiKktpMapel.get(sl.id_slot) : kktpSekolahAngka;
            if (!Number.isInteger(Number(v)) || Number(v) < 0 || Number(v) > 100) {
              wadahPesan.appendChild(buatKotakPesan('bahaya', `KKTP mapel ${sl.nama} (Kelas ${tk}) harus bilangan bulat 0–100.`));
              segarkanIkon(wadahPesan);
              return;
            }
            kktpMapelPayload[sl.id_slot] = Number(v);
          }
        }
      }

      sedangSimpan = true;
      tombolSimpan.disabled = true;
      try {
        const res = await panggilApi(
          'simpanKegiatan',
          {
            id_kegiatan: kegiatan ? kegiatan.id_kegiatan : '',
            id_ta: selectTa.value,
            jenis: jenisFinal,
            nama: inputNama.value.trim(),
            semester: selectSemester.value,
            tingkat_peserta: tingkatArr,
            tanggal_buka: inputTglBuka.value,
            tanggal_tutup: inputTglTutup.value,
            tanggal_dokumen: inputTglDokumen.value || inputTglTutup.value,
            mode_kktp: selectModeKktp.value,
            kktp_sekolah: kktpSekolahAngka,
            tampil_kktp: cbTampilKktp.checked,
            kktp_mapel: kktpMapelPayload,
            dipublikasikan: cbDipublikasikan.checked,
            publikasi_buka: inputPubBuka.value,
            publikasi_tutup: inputPubTutup.value,
            tampil_peringkat_siswa: cbTampilPeringkat.checked,
            tampil_pembanding_siswa: cbTampilPembanding.checked
          },
          ambilToken()
        );
        modal.tutup();
        tampilkanToast(
          modeEdit ? 'Perubahan kegiatan berhasil disimpan.' : 'Kegiatan penilaian baru berhasil dibuat sebagai Draft.',
          'sukses'
        );
        onSelesai(res);
      } catch (err) {
        wadahPesan.appendChild(buatKotakPesan('bahaya', err.message || 'Gagal menyimpan kegiatan.'));
        segarkanIkon(wadahPesan);
        sedangSimpan = false;
        tombolSimpan.disabled = false;
      }
    }
  }, [ikonLucide('save'), buatElemen('span', { textContent: modeEdit ? 'Simpan Perubahan' : 'Buat Kegiatan (Draft)' })]);

  const modal = tampilkanModal({
    judul: modeEdit ? `Ubah Kegiatan: ${kegiatan.nama}` : 'Buat Kegiatan Penilaian Baru',
    isi: form,
    lebar: true,
    kaki: [
      buatElemen('button', {
        type: 'button',
        className: 'tombol tombol-sekunder',
        onClick: () => modal.tutup()
      }, [buatElemen('span', { textContent: 'Batal' })]),
      tombolSimpan
    ]
  });
}

/* ==========================================================================
   1. TAB PANEL STANDAR PENILAIAN
   ========================================================================== */

function renderTabPanelStandar({ wadah, state, pindahKeTab }) {
  const dataPanel = state.dataPanel;
  if (!dataPanel) return;
  bersihkan(wadah);

  const daftarTa = dataPanel.tahun_ajaran || [];
  const ring = dataPanel.ringkasan_status || {};
  const daftarKeg = dataPanel.kegiatan || [];
  const kegDibuka = daftarKeg.filter((k) => k.status === 'dibuka');

  const selectTa = buatElemen('select', {
    className: 'kontrol-input',
    onChange: async () => {
      state.idTaDipilih = selectTa.value;
      await state.muatPanel(selectTa.value);
    }
  }, daftarTa.map((t) =>
    buatElemen('option', {
      value: t.id_ta,
      textContent: `TA ${t.nama}${t.aktif ? ' (Aktif)' : ''}`,
      selected: t.id_ta === dataPanel.id_ta
    })
  ));

  wadah.appendChild(
    buatElemen('div', { className: 'bilah-alat' }, [
      buatElemen('div', { className: 'kelompok-filter' }, [selectTa]),
      buatElemen('div', { className: 'kelompok-aksi' }, [
        buatElemen('button', {
          type: 'button',
          className: 'tombol tombol-utama',
          onClick: () => pindahKeTab('daftar')
        }, [ikonLucide('calendar-check'), buatElemen('span', { textContent: 'Kelola Semua Kegiatan' })]),
        buatElemen('button', {
          type: 'button',
          className: 'tombol tombol-sekunder',
          onClick: () => pindahKeTab('peserta')
        }, [ikonLucide('users'), buatElemen('span', { textContent: 'Peserta Kegiatan' })])
      ])
    ])
  );

  // Strip KPI (single-elevation)
  wadah.appendChild(
    buatElemen('section', { className: 'grid-kpi' }, [
      buatKpi('Kegiatan Dibuka', ring.dibuka || 0, 'Siap menerima input nilai'),
      buatKpi('Kegiatan Draft', ring.draft || 0, 'Menunggu jadwal dibuka'),
      buatKpi('Kegiatan Dikunci', ring.dikunci || 0, `${ring.diarsipkan || 0} diarsipkan`),
      buatKpi('Siswa Aktif Sekolah', dataPanel.jumlah_siswa_aktif || 0, 'Tersebar di tingkat 7–9')
    ])
  );

  // Kartu Kegiatan Aktif & Ringkasan Peserta
  const isiKegiatanAktif = buatElemen('div', { className: 'daftar-ringkas-aktivitas' });
  if (kegDibuka.length === 0) {
    isiKegiatanAktif.appendChild(
      buatKotakPesan('info', 'Belum ada kegiatan berstatus "Dibuka" pada tahun ajaran ini. Buka menu Daftar Kegiatan untuk membuat atau membuka jadwal kegiatan.')
    );
  } else {
    for (const k of kegDibuka) {
      const rp = k.ringkasan_peserta || {};
      const izin = k.izin_input_saat_ini || {};
      isiKegiatanAktif.appendChild(
        buatElemen('div', { className: 'baris-ringkas-aktivitas' }, [
          buatElemen('div', { style: 'display:flex; flex-direction:column; gap:4px;' }, [
            buatElemen('strong', { style: 'font-size:15px;', textContent: k.nama }),
            buatElemen('div', { className: 'baris-metadata', style: 'margin-top:0;' }, [
              buatElemen('span', { textContent: `${k.jenis} · Sem ${k.semester}` }),
              buatElemen('span', { textContent: '·' }),
              buatElemen('span', { textContent: `Kelas ${k.tingkat_peserta.join(', ')}` }),
              buatElemen('span', { textContent: '·' }),
              buatElemen('span', { className: 'angka-tabular', textContent: `${formatTanggalRingkas(k.tanggal_buka)} – ${formatTanggalRingkas(k.tanggal_tutup)}` }),
              buatElemen('span', { textContent: '·' }),
              buatElemen('span', {
                className: 'angka-tabular',
                textContent: `Peserta: ${rp.ikut || 0} ikut, ${rp.susulan || 0} susulan`
              }),
              buatElemen('span', { textContent: '·' }),
              buatElemen('span', {
                textContent: k.tampil_kktp
                  ? (k.mode_kktp === 'per_mapel' ? 'KKTP Per Mapel (Tampil)' : `KKTP ${k.kktp_sekolah} (Tampil)`)
                  : 'KKTP Disembunyikan'
              })
            ]),
            izin.pesan
              ? buatElemen('span', { className: 'teks-sekunder-kecil', textContent: izin.pesan })
              : null
          ]),
          buatElemen('div', { className: 'kelompok-aksi' }, [
            buatElemen('button', {
              type: 'button',
              className: 'tombol tombol-sekunder tombol-kecil',
              onClick: () => pindahKeTab('peserta', k.id_kegiatan)
            }, [ikonLucide('users'), buatElemen('span', { textContent: 'Atur Peserta' })]),
            buatElemen('button', {
              type: 'button',
              className: 'tombol tombol-sekunder tombol-kecil',
              onClick: () => pindahKeTab('daftar')
            }, [ikonLucide('settings-2'), buatElemen('span', { textContent: 'Kelola' })])
          ])
        ])
      );
    }
  }

  wadah.appendChild(
    buatElemen('section', { className: 'kartu', style: 'margin-bottom:20px;' }, [
      buatElemen('div', { className: 'kepala-kartu' }, [
        buatElemen('div', {}, [
          buatElemen('p', { className: 'kicker-kartu', textContent: 'Kegiatan Berjalan' }),
          buatElemen('h2', { className: 'judul-kartu', textContent: 'Asesmen Sedang Dibuka' })
        ])
      ]),
      isiKegiatanAktif
    ])
  );

  // Tautan Cepat Standar Penilaian & Modul Tahap Berikutnya
  wadah.appendChild(
    buatElemen('section', { className: 'kartu' }, [
      buatElemen('div', { className: 'kepala-kartu' }, [
        buatElemen('div', {}, [
          buatElemen('p', { className: 'kicker-kartu', textContent: 'Navigasi Cepat' }),
          buatElemen('h2', { className: 'judul-kartu', textContent: 'Alur Kerja Standar Penilaian' })
        ])
      ]),
      buatElemen('p', {
        className: 'deskripsi-kartu',
        textContent: 'Kelola jadwal kegiatan, cek peserta susulan/pindahan, serta akses pemantauan progres guru dan penerbitan laporan resmi.'
      }),
      buatElemen('div', { className: 'daftar-tautan-kartu' }, [
        buatElemen('button', {
          type: 'button',
          className: 'tombol tombol-sekunder',
          onClick: () => pindahKeTab('daftar')
        }, [ikonLucide('calendar-check'), buatElemen('span', { textContent: 'Daftar & Status Kegiatan' })]),
        buatElemen('button', {
          type: 'button',
          className: 'tombol tombol-sekunder',
          onClick: () => pindahKeTab('peserta')
        }, [ikonLucide('users'), buatElemen('span', { textContent: 'Peserta Kegiatan' })]),
        buatElemen('button', {
          type: 'button',
          className: 'tombol tombol-sekunder',
          onClick: () => navigasiKe('#tahap/progres')
        }, [ikonLucide('bar-chart-2'), buatElemen('span', { textContent: 'Progres Input Guru (Tahap 3B)' })]),
        buatElemen('button', {
          type: 'button',
          className: 'tombol tombol-sekunder',
          onClick: () => navigasiKe('#tahap/laporan')
        }, [ikonLucide('file-text'), buatElemen('span', { textContent: 'Rekap & Laporan (Tahap 5A)' })])
      ])
    ])
  );

  segarkanIkon(wadah);
}

/* ==========================================================================
   2. TAB DAFTAR KEGIATAN PENILAIAN (KARTU)
   ========================================================================== */

function renderTabDaftarKegiatan({ wadah, state, pindahKeTab }) {
  const data = state.dataKegiatan;
  if (!data) return;
  bersihkan(wadah);

  const bolehKelola = Boolean(data.boleh_kelola);
  const daftarTa = data.tahun_ajaran || [];
  const daftarSemua = data.daftar || [];

  const selectTa = buatElemen('select', {
    className: 'kontrol-input',
    onChange: async () => {
      state.idTaDipilih = selectTa.value;
      await state.muatDaftarKegiatan(selectTa.value);
    }
  }, daftarTa.map((t) =>
    buatElemen('option', {
      value: t.id_ta,
      textContent: `TA ${t.nama}${t.aktif ? ' (Aktif)' : ''}`,
      selected: t.id_ta === data.id_ta
    })
  ));

  const opsiStatus = bolehKelola
    ? [
        { val: '', label: 'Semua Status' },
        { val: 'dibuka', label: 'Dibuka' },
        { val: 'draft', label: 'Draft' },
        { val: 'dikunci', label: 'Dikunci' },
        { val: 'diarsipkan', label: 'Diarsipkan' }
      ]
    : [
        { val: '', label: 'Semua Status Aktif/Selesai' },
        { val: 'dibuka', label: 'Dibuka' },
        { val: 'dikunci', label: 'Dikunci' },
        { val: 'diarsipkan', label: 'Diarsipkan' }
      ];

  const selectStatus = buatElemen('select', {
    className: 'kontrol-input',
    onChange: () => {
      state.filterStatus = selectStatus.value;
      renderGridKartu();
    }
  }, opsiStatus.map((o) =>
    buatElemen('option', {
      value: o.val,
      textContent: o.label,
      selected: state.filterStatus === o.val
    })
  ));

  const kelompokAksi = buatElemen('div', { className: 'kelompok-aksi' });
  if (bolehKelola) {
    kelompokAksi.appendChild(
      buatElemen('button', {
        type: 'button',
        className: 'tombol tombol-utama',
        onClick: () =>
          bukaModalFormKegiatan({
            dataKonteks: data,
            kegiatan: null,
            onSelesai: (res) => {
              state.dataKegiatan = res;
              renderTabDaftarKegiatan({ wadah, state, pindahKeTab });
            }
          })
      }, [ikonLucide('plus'), buatElemen('span', { textContent: 'Buat Kegiatan' })])
    );
  }

  wadah.appendChild(
    buatElemen('div', { className: 'bilah-alat' }, [
      buatElemen('div', { className: 'kelompok-filter' }, [selectTa, selectStatus]),
      kelompokAksi
    ])
  );

  if (!bolehKelola) {
    wadah.appendChild(
      buatElemen('div', { style: 'margin-bottom:16px;' }, [
        buatKotakPesan('info', 'Anda masuk dalam mode lihat untuk Guru/Kepala Sekolah. Kegiatan berstatus Draft tidak ditampilkan hingga dibuka oleh Tim Standar Penilaian.')
      ])
    );
  }

  const wadahGrid = buatElemen('div');
  wadah.appendChild(wadahGrid);

  function renderGridKartu() {
    bersihkan(wadahGrid);
    const terfilter = daftarSemua.filter((k) => !state.filterStatus || k.status === state.filterStatus);

    if (terfilter.length === 0) {
      wadahGrid.appendChild(
        buatElemen('section', { className: 'keadaan-kosong' }, [
          buatElemen('div', { className: 'ikon-keadaan-kosong' }, [ikonLucide('calendar-x', 'ikon-besar')]),
          buatElemen('h2', { textContent: 'Belum Ada Kegiatan Penilaian' }),
          buatElemen('p', {
            textContent: bolehKelola
              ? 'Buat kegiatan penilaian baru (misalnya ASLM atau ASAS) untuk tahun ajaran ini.'
              : 'Belum ada kegiatan penilaian yang dibuka atau selesai pada tahun ajaran ini.'
          }),
          bolehKelola
            ? buatElemen('button', {
                type: 'button',
                className: 'tombol tombol-utama',
                onClick: () =>
                  bukaModalFormKegiatan({
                    dataKonteks: data,
                    kegiatan: null,
                    onSelesai: (res) => {
                      state.dataKegiatan = res;
                      renderTabDaftarKegiatan({ wadah, state, pindahKeTab });
                    }
                  })
              }, [ikonLucide('plus'), buatElemen('span', { textContent: 'Buat Kegiatan Pertama' })])
            : null
        ])
      );
      segarkanIkon(wadahGrid);
      return;
    }

    const grid = buatElemen('div', { className: 'grid-kartu-kegiatan' });

    for (const k of terfilter) {
      const rp = k.ringkasan_peserta || {};
      const izin = k.izin_input_saat_ini || {};
      const taObj = daftarTa.find((t) => t.id_ta === k.id_ta);
      const namaTa = taObj ? taObj.nama : '-';

      let teksKktp = '';
      if (!k.tampil_kktp) {
        teksKktp = bolehKelola
          ? `${k.mode_kktp === 'per_mapel' ? 'Per Mapel' : `Sekolah (${k.kktp_sekolah})`} · Disembunyikan`
          : 'Disembunyikan oleh pengelola';
      } else {
        teksKktp = k.mode_kktp === 'per_mapel'
          ? `Per Mapel (Cadangan ${k.kktp_sekolah})`
          : `Sekolah (${k.kktp_sekolah})`;
      }

      const aksiKartu = [];
      if (bolehKelola) {
        if (k.status !== 'diarsipkan') {
          aksiKartu.push(
            buatElemen('button', {
              type: 'button',
              className: 'tombol tombol-sekunder tombol-kecil',
              onClick: () =>
                bukaModalFormKegiatan({
                  dataKonteks: data,
                  kegiatan: k,
                  onSelesai: (res) => {
                    state.dataKegiatan = res;
                    renderTabDaftarKegiatan({ wadah, state, pindahKeTab });
                  }
                })
            }, [ikonLucide('pencil'), buatElemen('span', { textContent: 'Ubah' })])
          );
        }

        aksiKartu.push(
          buatElemen('button', {
            type: 'button',
            className: 'tombol tombol-sekunder tombol-kecil',
            onClick: () =>
              bukaModalDuplikatKegiatan({
                kegiatan: k,
                daftarTa,
                onSelesai: (res) => {
                  state.dataKegiatan = res;
                  renderTabDaftarKegiatan({ wadah, state, pindahKeTab });
                }
              })
          }, [ikonLucide('copy'), buatElemen('span', { textContent: 'Duplikat' })]),
          buatElemen('button', {
            type: 'button',
            className: 'tombol tombol-sekunder tombol-kecil',
            onClick: () => pindahKeTab('peserta', k.id_kegiatan)
          }, [ikonLucide('users'), buatElemen('span', { textContent: `Peserta (${rp.ikut || 0})` })])
        );

        if (k.status === 'draft') {
          aksiKartu.push(
            buatElemen('button', {
              type: 'button',
              className: 'tombol tombol-utama tombol-kecil',
              onClick: () =>
                tampilkanDialogKonfirmasi({
                  judul: 'Buka Kegiatan Penilaian',
                  pesan: `Buka kegiatan "${k.nama}"? Setelah dibuka, kegiatan tampil untuk guru dan input nilai diizinkan sesuai jadwal ${formatTanggalRingkas(k.tanggal_buka)} – ${formatTanggalRingkas(k.tanggal_tutup)}.`,
                  labelSetuju: 'Buka Kegiatan',
                  onSetuju: async () => {
                    const res = await panggilApi(
                      'ubahStatusKegiatan',
                      { id_kegiatan: k.id_kegiatan, status_baru: 'dibuka', alasan: '' },
                      ambilToken()
                    );
                    state.dataKegiatan = res;
                    tampilkanToast(`Kegiatan "${k.nama}" sekarang berstatus Dibuka.`, 'sukses');
                    renderTabDaftarKegiatan({ wadah, state, pindahKeTab });
                  }
                })
            }, [ikonLucide('unlock'), buatElemen('span', { textContent: 'Buka Kegiatan' })])
          );
        } else if (k.status === 'dibuka') {
          aksiKartu.push(
            buatElemen('button', {
              type: 'button',
              className: 'tombol tombol-bahaya tombol-kecil',
              onClick: () =>
                tampilkanDialogKonfirmasi({
                  judul: 'Kunci Kegiatan Penilaian',
                  pesan: `Kunci kegiatan "${k.nama}"? Saat dikunci, seluruh peran (termasuk Standar Penilaian dan Admin) tidak dapat menginput nilai sebelum kunci dibuka kembali dengan alasan. Siswa baru yang masuk setelah dikunci otomatis tidak terdaftar pada kegiatan ini.`,
                  labelSetuju: 'Kunci Kegiatan',
                  bahaya: true,
                  onSetuju: async () => {
                    const res = await panggilApi(
                      'ubahStatusKegiatan',
                      { id_kegiatan: k.id_kegiatan, status_baru: 'dikunci', alasan: '' },
                      ambilToken()
                    );
                    state.dataKegiatan = res;
                    tampilkanToast(`Kegiatan "${k.nama}" berhasil dikunci.`, 'sukses');
                    renderTabDaftarKegiatan({ wadah, state, pindahKeTab });
                  }
                })
            }, [ikonLucide('lock'), buatElemen('span', { textContent: 'Kunci Kegiatan' })])
          );
        } else if (k.status === 'dikunci') {
          aksiKartu.push(
            buatElemen('button', {
              type: 'button',
              className: 'tombol tombol-utama tombol-kecil',
              onClick: () =>
                bukaModalBukaKunci({
                  kegiatan: k,
                  onSelesai: (res) => {
                    state.dataKegiatan = res;
                    renderTabDaftarKegiatan({ wadah, state, pindahKeTab });
                  }
                })
            }, [ikonLucide('unlock'), buatElemen('span', { textContent: 'Buka Kunci' })]),
            buatElemen('button', {
              type: 'button',
              className: 'tombol tombol-sekunder tombol-kecil',
              onClick: () => navigasiKe('#arsip')
            }, [ikonLucide('archive'), buatElemen('span', { textContent: 'Arsipkan' })])
          );
        }
      }

      // Tombol uji cepat izin input server (tersedia bagi semua peran agar alur 3A mudah diuji)
      aksiKartu.push(
        buatElemen('button', {
          type: 'button',
          className: 'tombol tombol-halus tombol-kecil',
          onClick: async () => {
            try {
              const resIzin = await panggilApi('cekIzinInputKegiatan', { id_kegiatan: k.id_kegiatan }, ambilToken());
              const hasil = resIzin.izin || {};
              tampilkanToast(
                `${hasil.diizinkan ? 'DIIZINKAN' : 'DITOLAK'}: ${hasil.pesan || ''}`,
                hasil.diizinkan ? 'sukses' : 'info'
              );
            } catch (err) {
              tampilkanToast(err.message || 'Gagal memeriksa izin input.', 'bahaya');
            }
          }
        }, [ikonLucide('shield-check'), buatElemen('span', { textContent: 'Cek Izin Input' })])
      );

      grid.appendChild(
        buatElemen('article', { className: 'kartu-kegiatan' }, [
          buatElemen('div', { className: 'kepala-kartu-kegiatan' }, [
            buatElemen('div', {}, [
              buatElemen('p', {
                className: 'kicker-kartu',
                textContent: `${k.jenis} · Semester ${k.semester} · TA ${namaTa}`
              }),
              buatElemen('h2', { className: 'judul-kartu', textContent: k.nama })
            ]),
            buatElemen('span', { className: `status-kegiatan status-kegiatan-${k.status}` }, [
              ikonLucide(IKON_STATUS_KEGIATAN[k.status] || 'circle'),
              buatElemen('span', { textContent: LABEL_STATUS_KEGIATAN[k.status] || k.status })
            ])
          ]),

          buatElemen('div', { className: 'rincian-kartu-kegiatan' }, [
            buatElemen('div', { className: 'item-rincian-kegiatan' }, [
              buatElemen('span', { className: 'label-rincian-kegiatan', textContent: 'Tingkat Peserta' }),
              buatElemen('span', { className: 'nilai-rincian-kegiatan', textContent: `Kelas ${k.tingkat_peserta.join(', ')}` })
            ]),
            buatElemen('div', { className: 'item-rincian-kegiatan' }, [
              buatElemen('span', { className: 'label-rincian-kegiatan', textContent: 'Jadwal Input (WIB)' }),
              buatElemen('span', {
                className: 'nilai-rincian-kegiatan angka-tabular',
                textContent: `${formatTanggalRingkas(k.tanggal_buka)} – ${formatTanggalRingkas(k.tanggal_tutup)}`
              })
            ]),
            buatElemen('div', { className: 'item-rincian-kegiatan' }, [
              buatElemen('span', { className: 'label-rincian-kegiatan', textContent: 'Ketuntasan (KKTP)' }),
              buatElemen('span', { className: 'nilai-rincian-kegiatan', textContent: teksKktp })
            ]),
            buatElemen('div', { className: 'item-rincian-kegiatan' }, [
              buatElemen('span', { className: 'label-rincian-kegiatan', textContent: 'Peserta & Tanggal Dokumen' }),
              buatElemen('span', {
                className: 'nilai-rincian-kegiatan angka-tabular',
                textContent: `${rp.ikut || 0} ikut · ${rp.susulan || 0} susulan · ${formatTanggalRingkas(k.tanggal_dokumen)}`
              })
            ])
          ]),

          buatElemen('div', { className: 'catatan-izin-input' }, [
            ikonLucide(izin.diizinkan ? 'check-circle-2' : 'info'),
            buatElemen('span', {
              textContent: izin.pesan || 'Status izin input diperiksa di server.'
            })
          ]),

          k.alasan_buka && k.status === 'dibuka'
            ? buatElemen('div', { className: 'teks-sekunder-kecil' }, [
                buatElemen('span', { textContent: `Catatan buka kunci terakhir: ${k.alasan_buka}` })
              ])
            : null,

          buatElemen('div', { className: 'aksi-kartu-kegiatan' }, aksiKartu)
        ])
      );
    }

    wadahGrid.appendChild(grid);
    segarkanIkon(wadahGrid);
  }

  renderGridKartu();
}

/* ==========================================================================
   3. TAB PESERTA KEGIATAN (ATURAN TURUNAN + PENIMPAAN MANUAL BATCH)
   ========================================================================== */

function renderTabPesertaKegiatan({ wadah, state }) {
  bersihkan(wadah);

  const daftarKegiatan = (state.dataKegiatan && state.dataKegiatan.daftar) || [];
  if (daftarKegiatan.length === 0) {
    wadah.appendChild(
      buatKotakPesan('info', 'Belum ada kegiatan penilaian pada tahun ajaran ini. Buat kegiatan di tab Daftar Kegiatan terlebih dahulu.')
    );
    segarkanIkon(wadah);
    return;
  }

  if (!state.idKegiatanPeserta || !daftarKegiatan.some((k) => k.id_kegiatan === state.idKegiatanPeserta)) {
    const dibuka = daftarKegiatan.find((k) => k.status === 'dibuka') || daftarKegiatan[0];
    state.idKegiatanPeserta = dibuka.id_kegiatan;
  }

  const selectKegiatan = buatElemen('select', {
    className: 'kontrol-input',
    onChange: async () => {
      state.idKegiatanPeserta = selectKegiatan.value;
      state.draftPeserta.clear();
      state.halamanPeserta = 1;
      await state.muatPeserta(selectKegiatan.value);
    }
  }, daftarKegiatan.map((k) =>
    buatElemen('option', {
      value: k.id_kegiatan,
      textContent: `${k.nama} (${LABEL_STATUS_KEGIATAN[k.status] || k.status})`,
      selected: k.id_kegiatan === state.idKegiatanPeserta
    })
  ));

  const wadahIsiPeserta = buatElemen('div');
  wadah.appendChild(
    buatElemen('div', { className: 'bilah-alat' }, [
      buatElemen('div', { className: 'kelompok-filter' }, [selectKegiatan])
    ])
  );
  wadah.appendChild(wadahIsiPeserta);

  if (!state.dataPeserta || (state.dataPeserta.kegiatan && state.dataPeserta.kegiatan.id_kegiatan !== state.idKegiatanPeserta)) {
    state.muatPeserta(state.idKegiatanPeserta);
    return;
  }

  renderIsiPeserta();

  function renderIsiPeserta() {
    bersihkan(wadahIsiPeserta);
    const dp = state.dataPeserta;
    if (!dp) return;

    const keg = dp.kegiatan;
    const daftarSiswa = dp.daftar || [];
    const daftarKelas = dp.kelas || [];
    const ring = dp.ringkasan || {};

    const inputCari = buatElemen('input', {
      type: 'search',
      className: 'kontrol-input input-cari',
      placeholder: 'Cari nama, NISN, atau NIS...',
      value: state.cariPeserta || ''
    });

    const selectKelas = buatElemen('select', { className: 'kontrol-input' }, [
      buatElemen('option', { value: '', textContent: 'Semua Kelas' }),
      ...daftarKelas.map((k) =>
        buatElemen('option', {
          value: k.id_kelas,
          textContent: `Kelas ${k.nama_kelas}`,
          selected: state.filterKelasPeserta === k.id_kelas
        })
      )
    ]);

    const selectStatusEfektif = buatElemen('select', { className: 'kontrol-input' }, [
      { v: '', l: 'Semua Status Peserta' },
      { v: 'ikut', l: 'Ikut' },
      { v: 'susulan', l: 'Susulan' },
      { v: 'tidak_terdaftar', l: 'Tidak Terdaftar' }
    ].map((o) =>
      buatElemen('option', { value: o.v, textContent: o.l, selected: state.filterStatusPeserta === o.v })
    ));

    const selectSumber = buatElemen('select', { className: 'kontrol-input' }, [
      { v: '', l: 'Semua Sumber' },
      { v: 'otomatis', l: 'Aturan Otomatis' },
      { v: 'manual', l: 'Diatur Manual' }
    ].map((o) =>
      buatElemen('option', { value: o.v, textContent: o.l, selected: state.filterSumberPeserta === o.v })
    ));

    const wadahTabel = buatElemen('div');
    const bilahSimpan = buatElemen('div');

    function renderBilahSimpan() {
      bersihkan(bilahSimpan);
      const jmlUbah = state.draftPeserta.size;
      if (jmlUbah === 0) return;
      bilahSimpan.appendChild(
        buatElemen('div', { className: 'bilah-alat', style: 'margin-bottom:14px;' }, [
          buatKotakPesan('peringatan', `Ada ${jmlUbah} perubahan status peserta yang belum disimpan ke server.`),
          buatElemen('div', { className: 'kelompok-aksi' }, [
            buatElemen('button', {
              type: 'button',
              className: 'tombol tombol-sekunder',
              onClick: () => {
                state.draftPeserta.clear();
                renderBilahSimpan();
                renderTabelPeserta();
              }
            }, [buatElemen('span', { textContent: 'Batalkan Draft' })]),
            buatElemen('button', {
              type: 'button',
              className: 'tombol tombol-utama',
              onClick: async () => {
                const perubahan = [];
                for (const [id_siswa, status] of state.draftPeserta.entries()) {
                  perubahan.push({ id_siswa, status });
                }
                try {
                  const res = await panggilApi(
                    'simpanStatusPesertaKegiatan',
                    { id_kegiatan: keg.id_kegiatan, perubahan },
                    ambilToken()
                  );
                  state.dataPeserta = res;
                  state.draftPeserta.clear();
                  tampilkanToast(`Berhasil menyimpan ${perubahan.length} pembaruan peserta kegiatan.`, 'sukses');
                  await state.muatDaftarKegiatan(state.idTaDipilih, false);
                  renderIsiPeserta();
                } catch (err) {
                  tampilkanToast(err.message || 'Gagal menyimpan perubahan peserta.', 'bahaya');
                }
              }
            }, [ikonLucide('save'), buatElemen('span', { textContent: `Simpan Perubahan (${jmlUbah})` })])
          ])
        ])
      );
      segarkanIkon(bilahSimpan);
    }

    function ambilTerfilter() {
      const q = String(state.cariPeserta || '').trim().toLowerCase();
      return daftarSiswa.filter((s) => {
        if (state.filterKelasPeserta && s.id_kelas !== state.filterKelasPeserta) return false;
        const stSaatIni = state.draftPeserta.has(s.id_siswa)
          ? (state.draftPeserta.get(s.id_siswa) || s.status_bawaan)
          : s.status_efektif;
        if (state.filterStatusPeserta && stSaatIni !== state.filterStatusPeserta) return false;
        if (state.filterSumberPeserta && s.sumber_status !== state.filterSumberPeserta) return false;
        if (q) {
          const teks = `${s.nama} ${s.nisn} ${s.nis}`.toLowerCase();
          if (!teks.includes(q)) return false;
        }
        return true;
      });
    }

    function renderTabelPeserta() {
      bersihkan(wadahTabel);
      const terfilter = ambilTerfilter();
      const perHal = state.perHalamanPeserta || 25;
      const totalHal = Math.max(1, Math.ceil(terfilter.length / perHal));
      if (state.halamanPeserta > totalHal) state.halamanPeserta = totalHal;
      const awal = (state.halamanPeserta - 1) * perHal;
      const potongan = terfilter.slice(awal, awal + perHal);

      if (terfilter.length === 0) {
        wadahTabel.appendChild(buatKotakPesan('info', 'Tidak ada peserta yang cocok dengan filter pencarian.'));
        segarkanIkon(wadahTabel);
        return;
      }

      const tbody = buatElemen('tbody');
      potongan.forEach((s, idx) => {
        const nilaiDraft = state.draftPeserta.has(s.id_siswa)
          ? state.draftPeserta.get(s.id_siswa)
          : (s.status_manual || 'otomatis');
        const sedangBerubah = state.draftPeserta.has(s.id_siswa);
        const statusEfektifTampil = nilaiDraft === 'otomatis' ? s.status_bawaan : nilaiDraft;

        const kelasWarnaEfektif = statusEfektifTampil === 'ikut'
          ? 'teks-status-sukses'
          : (statusEfektifTampil === 'susulan' ? 'teks-status-peringatan' : 'teks-status-bahaya');

        const selPilih = buatElemen('select', {
          className: 'kontrol-input',
          style: 'min-height:34px; padding:4px 8px; min-width:170px;',
          disabled: keg.status === 'diarsipkan',
          onChange: () => {
            const pilihan = selPilih.value;
            const nilaiAsli = s.status_manual || 'otomatis';
            if (pilihan === nilaiAsli) {
              state.draftPeserta.delete(s.id_siswa);
            } else {
              state.draftPeserta.set(s.id_siswa, pilihan);
            }
            renderBilahSimpan();
            renderTabelPeserta();
          }
        }, [
          buatElemen('option', {
            value: 'otomatis',
            textContent: `Otomatis (${LABEL_STATUS_PESERTA[s.status_bawaan] || s.status_bawaan})`,
            selected: nilaiDraft === 'otomatis'
          }),
          buatElemen('option', { value: 'ikut', textContent: 'Manual: Ikut', selected: nilaiDraft === 'ikut' }),
          buatElemen('option', { value: 'susulan', textContent: 'Manual: Susulan', selected: nilaiDraft === 'susulan' }),
          buatElemen('option', { value: 'tidak_terdaftar', textContent: 'Manual: Tidak Terdaftar', selected: nilaiDraft === 'tidak_terdaftar' })
        ]);

        tbody.appendChild(
          buatElemen('tr', { className: sedangBerubah ? 'baris-perubahan-peserta' : '' }, [
            buatSel(awal + idx + 1, 'kolom-angka'),
            buatElemen('td', { className: 'angka-tabular' }, [
              buatElemen('div', { textContent: s.nisn || '-' }),
              buatElemen('div', { className: 'teks-sekunder-kecil', textContent: `NIS: ${s.nis || '-'}` })
            ]),
            buatElemen('td', {}, [
              buatElemen('div', { style: 'font-weight:600;', textContent: s.nama }),
              buatElemen('div', {
                className: 'teks-sekunder-kecil',
                textContent: `Status siswa: ${s.status_siswa}${s.tanggal_masuk ? ` · Masuk ${s.tanggal_masuk}` : ''}${s.tanggal_keluar ? ` · Keluar ${s.tanggal_keluar}` : ''}`
              })
            ]),
            buatSel(s.nama_kelas),
            buatElemen('td', {}, [
              buatElemen('div', { textContent: LABEL_STATUS_PESERTA[s.status_bawaan] || s.status_bawaan }),
              buatElemen('div', { className: 'teks-sekunder-kecil', textContent: s.alasan_bawaan })
            ]),
            buatSel(
              `${LABEL_STATUS_PESERTA[statusEfektifTampil] || statusEfektifTampil}${nilaiDraft !== 'otomatis' ? ' (Manual)' : ''}`,
              kelasWarnaEfektif
            ),
            buatElemen('td', {}, [selPilih])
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
                buatElemen('th', { textContent: 'Kelas' }),
                buatElemen('th', { textContent: 'Aturan Turunan Bawaan' }),
                buatElemen('th', { textContent: 'Status Efektif' }),
                buatElemen('th', { textContent: 'Penimpaan Status' })
              ])
            ]),
            tbody
          ])
        ])
      );

      wadahTabel.appendChild(
        buatElemen('div', { className: 'bilah-paginasi' }, [
          buatElemen('span', {
            className: 'angka-tabular',
            textContent: `Menampilkan ${awal + 1}–${Math.min(awal + perHal, terfilter.length)} dari ${terfilter.length} siswa`
          }),
          buatElemen('div', { className: 'kontrol-paginasi' }, [
            buatElemen('button', {
              type: 'button',
              className: 'tombol tombol-sekunder tombol-kecil',
              disabled: state.halamanPeserta <= 1,
              onClick: () => {
                state.halamanPeserta = Math.max(1, state.halamanPeserta - 1);
                renderTabelPeserta();
              }
            }, [ikonLucide('chevron-left'), buatElemen('span', { textContent: 'Sebelumnya' })]),
            buatElemen('span', { className: 'angka-tabular', textContent: `Halaman ${state.halamanPeserta} / ${totalHal}` }),
            buatElemen('button', {
              type: 'button',
              className: 'tombol tombol-sekunder tombol-kecil',
              disabled: state.halamanPeserta >= totalHal,
              onClick: () => {
                state.halamanPeserta = Math.min(totalHal, state.halamanPeserta + 1);
                renderTabelPeserta();
              }
            }, [buatElemen('span', { textContent: 'Berikutnya' }), ikonLucide('chevron-right')])
          ])
        ])
      );

      segarkanIkon(wadahTabel);
    }

    inputCari.addEventListener('input', () => {
      state.cariPeserta = inputCari.value;
      state.halamanPeserta = 1;
      renderTabelPeserta();
    });
    selectKelas.addEventListener('change', () => {
      state.filterKelasPeserta = selectKelas.value;
      state.halamanPeserta = 1;
      renderTabelPeserta();
    });
    selectStatusEfektif.addEventListener('change', () => {
      state.filterStatusPeserta = selectStatusEfektif.value;
      state.halamanPeserta = 1;
      renderTabelPeserta();
    });
    selectSumber.addEventListener('change', () => {
      state.filterSumberPeserta = selectSumber.value;
      state.halamanPeserta = 1;
      renderTabelPeserta();
    });

    wadahIsiPeserta.appendChild(
      buatElemen('section', { className: 'grid-kpi' }, [
        buatKpi('Total Siswa Tingkat', ring.total || 0, `Tingkat ${keg.tingkat_peserta.join(', ')}`),
        buatKpi('Peserta Ikut', ring.ikut || 0, 'Dihitung dalam peringkat & rekap'),
        buatKpi('Peserta Susulan', ring.susulan || 0, 'Mengikuti penilaian susulan'),
        buatKpi('Tidak Terdaftar', ring.tidak_terdaftar || 0, `${ring.manual || 0} diatur manual`)
      ])
    );

    wadahIsiPeserta.appendChild(
      buatElemen('div', { className: 'bilah-alat' }, [
        buatElemen('div', { className: 'kelompok-filter' }, [
          inputCari,
          selectKelas,
          selectStatusEfektif,
          selectSumber
        ])
      ])
    );

    wadahIsiPeserta.appendChild(bilahSimpan);
    wadahIsiPeserta.appendChild(wadahTabel);

    renderBilahSimpan();
    renderTabelPeserta();
  }
}

/* ==========================================================================
   4. TAB PUBLIKASI NILAI & PRATINJAU "LIHAT SEBAGAI SISWA" (TAHAP 5C)
   ========================================================================== */

function bukaModalSiswaTanpaTglLahir(keg) {
  const daftar = (keg && keg.kesiapan && keg.kesiapan.siswa_tanpa_tgl_lahir) || [];
  const isi = buatElemen('div', { style: 'display:flex; flex-direction:column; gap:12px;' }, [
    buatKotakPesan(
      'peringatan',
      `Terdapat ${daftar.length} siswa peserta kegiatan "${keg.nama}" yang belum memiliki tanggal lahir valid. Tanpa tanggal lahir, siswa tersebut tidak dapat memverifikasi diri di portal Cek Nilai.`
    ),
    buatElemen('div', { className: 'pembungkus-tabel', style: 'max-height:360px; overflow:auto;' }, [
      buatElemen('table', { className: 'tabel-data' }, [
        buatElemen('thead', {}, [
          buatElemen('tr', {}, [
            buatElemen('th', { textContent: 'No' }),
            buatElemen('th', { textContent: 'Kelas' }),
            buatElemen('th', { textContent: 'NISN / NIS' }),
            buatElemen('th', { textContent: 'Nama Siswa' })
          ])
        ]),
        buatElemen(
          'tbody',
          {},
          daftar.map((s, idx) =>
            buatElemen('tr', {}, [
              buatSel(idx + 1, 'kolom-angka'),
              buatSel(s.nama_kelas || '-'),
              buatSel([s.nisn || '-', s.nis || '-'].join(' / '), 'angka-tabular'),
              buatSel(s.nama || '-')
            ])
          )
        )
      ])
    ])
  ]);

  const modal = tampilkanModal({
    judul: 'Siswa Belum Memiliki Tanggal Lahir',
    isi,
    lebar: true,
    kaki: [
      punyaPeran('admin')
        ? buatElemen('button', {
            type: 'button',
            className: 'tombol tombol-sekunder',
            onClick: () => {
              modal.tutup();
              navigasiKe('#siswa/daftar');
            }
          }, [ikonLucide('external-link'), buatElemen('span', { textContent: 'Buka Data Siswa' })])
        : null,
      buatElemen('button', {
        type: 'button',
        className: 'tombol tombol-utama',
        onClick: () => modal.tutup()
      }, [buatElemen('span', { textContent: 'Tutup' })])
    ]
  });
}

function bukaModalLihatSebagaiSiswa(keg, opsiSementara = null) {
  const wadahIsiModal = buatElemen('div', { style: 'display:flex; flex-direction:column; gap:14px;' });
  const wadahKontrol = buatElemen('div', { className: 'bilah-alat', style: 'margin-bottom:0;' });
  const wadahPratinjau = buatElemen('div', { className: 'wadah-pratinjau-laporan', style: 'max-height:70vh; overflow:auto;' });

  wadahIsiModal.appendChild(wadahKontrol);
  wadahIsiModal.appendChild(wadahPratinjau);

  const modal = tampilkanModal({
    judul: `Lihat sebagai Siswa — ${keg.nama}`,
    isi: wadahIsiModal,
    lebar: true,
    kaki: [
      buatElemen('button', {
        type: 'button',
        className: 'tombol tombol-utama',
        onClick: () => modal.tutup()
      }, [buatElemen('span', { textContent: 'Tutup Pratinjau' })])
    ]
  });

  let konteks = null;
  let idKelasPilih = '';
  let idSiswaPilih = '';
  const cacheGrafik = new Map();

  const tampilkanPeringkat = opsiSementara
    ? Boolean(opsiSementara.tampil_peringkat_siswa)
    : Boolean(keg.tampil_peringkat_siswa);
  const tampilkanPembanding = opsiSementara
    ? Boolean(opsiSementara.tampil_pembanding_siswa)
    : Boolean(keg.tampil_pembanding_siswa);

  async function muatPratinjauSiswaTerpilih() {
    if (!idSiswaPilih) {
      bersihkan(wadahPratinjau);
      wadahPratinjau.appendChild(buatKotakPesan('info', 'Pilih siswa terlebih dahulu untuk melihat pratinjau portal.'));
      segarkanIkon(wadahPratinjau);
      return;
    }

    renderStatusMemuat(wadahPratinjau, 'Menyusun pratinjau tampilan portal siswa...');
    try {
      const paket = await panggilApi(
        'ambilDataLaporanSiswaBatch',
        {
          id_kegiatan: keg.id_kegiatan,
          cakupan: { mode: 'satu_siswa', id_siswa: idSiswaPilih },
          hanya_final: false,
          tampilkan_peringkat: tampilkanPeringkat,
          tampilkan_pembanding: tampilkanPembanding,
          mode_lihat_siswa: true
        },
        ambilToken()
      );
      if (!wadahPratinjau.isConnected) return;

      cacheGrafik.clear();
      const pengLap = (konteks && konteks.pengaturan_laporan) || {};
      const opsi = {
        kertas: pengLap.kertas_default || 'F4',
        orientasi: 'portrait',
        tampilLogo: Boolean(pengLap.tampil_logo_default),
        tampilAlamat: Boolean(pengLap.tampil_alamat_default),
        nomorHalaman: false,
        tandaBelumFinal: true
      };

      renderPratinjauLaporanSiswa(
        wadahPratinjau,
        paket,
        opsi,
        0,
        () => {},
        (lap) => {
          const idKey = lap && lap.identitas_siswa ? lap.identitas_siswa.id_siswa : '';
          if (cacheGrafik.has(idKey)) return cacheGrafik.get(idKey);
          const url = renderGrafikPembandingSiswaDataUrl(lap);
          cacheGrafik.set(idKey, url);
          return url;
        }
      );
      segarkanIkon(wadahPratinjau);
    } catch (err) {
      if (!wadahPratinjau.isConnected) return;
      bersihkan(wadahPratinjau);
      wadahPratinjau.appendChild(buatKotakPesan('bahaya', err.message || 'Gagal memuat pratinjau siswa.'));
      segarkanIkon(wadahPratinjau);
    }
  }

  function renderKontrolPilihan() {
    bersihkan(wadahKontrol);
    const daftarKelas = (konteks && konteks.kelas) || [];
    const siswaDiKelas = (konteks && konteks.siswa_per_kelas && konteks.siswa_per_kelas[idKelasPilih]) || [];

    const selKelas = buatElemen(
      'select',
      {
        className: 'kontrol-input',
        style: 'width:auto; min-width:160px;',
        'aria-label': 'Pilih kelas pratinjau',
        onChange: () => {
          idKelasPilih = selKelas.value;
          const baru = (konteks.siswa_per_kelas && konteks.siswa_per_kelas[idKelasPilih]) || [];
          idSiswaPilih = baru[0] ? baru[0].id_siswa : '';
          renderKontrolPilihan();
          muatPratinjauSiswaTerpilih();
        }
      },
      daftarKelas.map((kl) =>
        buatElemen('option', {
          value: kl.id_kelas,
          selected: kl.id_kelas === idKelasPilih,
          textContent: `Kelas ${kl.nama_kelas}`
        })
      )
    );

    const selSiswa = buatElemen(
      'select',
      {
        className: 'kontrol-input',
        style: 'width:auto; min-width:240px;',
        'aria-label': 'Pilih siswa pratinjau',
        onChange: () => {
          idSiswaPilih = selSiswa.value;
          muatPratinjauSiswaTerpilih();
        }
      },
      siswaDiKelas.map((sw) =>
        buatElemen('option', {
          value: sw.id_siswa,
          selected: sw.id_siswa === idSiswaPilih,
          textContent: `${sw.nama}${sw.nisn ? ` (${sw.nisn})` : ''}`
        })
      )
    );

    wadahKontrol.appendChild(
      buatElemen('div', { className: 'kelompok-filter', style: 'flex-wrap:wrap;' }, [selKelas, selSiswa])
    );
    wadahKontrol.appendChild(
      buatElemen('div', { className: 'teks-sekunder-kecil' }, [
        buatElemen('span', {
          textContent: `Peringkat: ${tampilkanPeringkat ? 'Tampil' : 'Disembunyikan'} · Pembanding: ${tampilkanPembanding ? 'Tampil' : 'Disembunyikan'}`
        })
      ])
    );
  }

  (async () => {
    renderStatusMemuat(wadahPratinjau, 'Memuat daftar siswa peserta...');
    try {
      konteks = await panggilApi('ambilKonteksLaporanSiswa', { id_kegiatan: keg.id_kegiatan }, ambilToken());
      if (!wadahPratinjau.isConnected) return;
      const daftarKelas = konteks.kelas || [];
      if (daftarKelas.length === 0) {
        bersihkan(wadahPratinjau);
        wadahPratinjau.appendChild(buatKotakPesan('info', 'Belum ada kelas peserta pada kegiatan ini.'));
        return;
      }
      idKelasPilih = daftarKelas[0].id_kelas;
      const siswaAwal = (konteks.siswa_per_kelas && konteks.siswa_per_kelas[idKelasPilih]) || [];
      idSiswaPilih = siswaAwal[0] ? siswaAwal[0].id_siswa : '';
      renderKontrolPilihan();
      await muatPratinjauSiswaTerpilih();
    } catch (err) {
      if (!wadahPratinjau.isConnected) return;
      bersihkan(wadahPratinjau);
      wadahPratinjau.appendChild(buatKotakPesan('bahaya', err.message || 'Gagal memuat konteks pratinjau siswa.'));
    }
  })();
}

function renderTabPublikasiNilai({ wadah, state, pindahKeTab }) {
  bersihkan(wadah);
  const data = state.dataPublikasi;
  if (!data) return;

  const daftarTa = data.tahun_ajaran || [];
  const daftar = data.daftar || [];
  const wajibPin = Boolean(data.wajib_pin_siswa);

  const aktifPortal = daftar.filter((k) => k.aktif_di_portal_saat_ini).length;
  const totalTerkunci = daftar.filter((k) => k.status === 'dikunci').length;
  const maksTanpaTgl = daftar.reduce(
    (maks, k) => Math.max(maks, (k.kesiapan && k.kesiapan.jumlah_tanpa_tgl_lahir) || 0),
    0
  );

  // Bilah Alat Atas
  const selectTa = buatElemen(
    'select',
    {
      className: 'kontrol-input',
      style: 'width:auto; min-width:180px;',
      'aria-label': 'Pilih Tahun Ajaran publikasi',
      onChange: () => {
        state.idTaDipilih = selectTa.value;
        state.muatPublikasi(selectTa.value);
      }
    },
    daftarTa.map((t) =>
      buatElemen('option', {
        value: t.id_ta,
        selected: t.id_ta === data.id_ta,
        textContent: `${t.nama}${t.aktif ? ' (Aktif)' : ''}`
      })
    )
  );

  wadah.appendChild(
    buatElemen('div', { className: 'bilah-alat' }, [
      buatElemen('div', { className: 'kelompok-filter' }, [selectTa]),
      buatElemen('div', { className: 'kelompok-aksi' }, [
        buatElemen('a', {
          href: 'cek-nilai.html',
          target: '_blank',
          rel: 'noopener noreferrer',
          className: 'tombol tombol-sekunder'
        }, [ikonLucide('external-link'), buatElemen('span', { textContent: 'Buka Portal Cek Nilai' })]),
        punyaPeran('admin')
          ? buatElemen('button', {
              type: 'button',
              className: 'tombol tombol-sekunder',
              onClick: () => navigasiKe('#siswa/pin')
            }, [ikonLucide('key-round'), buatElemen('span', { textContent: 'Kelola PIN Siswa' })])
          : null
      ])
    ])
  );

  wadah.appendChild(
    buatElemen('section', { className: 'grid-kpi', style: 'margin-bottom:16px;' }, [
      buatKpi('Total Kegiatan TA', daftar.length, 'Kegiatan pada tahun ajaran ini'),
      buatKpi('Siap (Dikunci)', totalTerkunci, 'Hanya kegiatan Dikunci yang bisa dipublikasikan'),
      buatKpi('Aktif di Portal Hari Ini', aktifPortal, `Tanggal server: ${formatTanggalRingkas(data.hari_ini)}`),
      buatKpi(
        'Keamanan PIN Portal',
        wajibPin ? 'Wajib PIN 6 Digit' : 'Nonaktif',
        wajibPin ? 'NISN/NIS + Tgl Lahir + PIN' : 'NISN/NIS + Tanggal Lahir'
      )
    ])
  );

  if (maksTanpaTgl > 0) {
    wadah.appendChild(
      buatKotakPesan(
        'peringatan',
        `Ditemukan hingga ${maksTanpaTgl} siswa yang belum memiliki tanggal lahir valid. Siswa tanpa tanggal lahir tidak dapat membuka halaman publik Cek Nilai.`
      )
    );
  }

  if (daftar.length === 0) {
    wadah.appendChild(
      buatKotakPesan('info', 'Belum ada kegiatan penilaian pada tahun ajaran ini.')
    );
    segarkanIkon(wadah);
    return;
  }

  const daftarKartu = buatElemen('div', { style: 'display:flex; flex-direction:column; gap:16px; margin-top:14px;' });

  for (const keg of daftar) {
    const adalahDikunci = keg.status === 'dikunci';
    const adalahArsip = keg.status === 'diarsipkan';
    const siap = keg.kesiapan || {};
    const statusLabel = LABEL_STATUS_KEGIATAN[keg.status] || keg.status;
    const statusKelasBadge =
      keg.status === 'dikunci'
        ? 'badge-status aktif'
        : keg.status === 'dibuka'
          ? 'badge-status peringatan'
          : 'badge-status nonaktif';

    const portalBadge = keg.aktif_di_portal_saat_ini
      ? buatElemen('span', { className: 'badge-status aktif', textContent: 'Aktif di Portal' })
      : keg.dipublikasikan
        ? buatElemen('span', { className: 'badge-status peringatan', textContent: 'Di Luar Jadwal Publikasi' })
        : buatElemen('span', { className: 'badge-status nonaktif', textContent: 'Tidak Dipublikasikan' });

    const cbPub = buatElemen('input', {
      type: 'checkbox',
      checked: Boolean(keg.dipublikasikan),
      disabled: !adalahDikunci || adalahArsip
    });
    const inPubBuka = buatElemen('input', {
      type: 'date',
      className: 'kontrol-input',
      value: keg.publikasi_buka || '',
      disabled: adalahArsip
    });
    const inPubTutup = buatElemen('input', {
      type: 'date',
      className: 'kontrol-input',
      value: keg.publikasi_tutup || '',
      disabled: adalahArsip
    });
    const cbPeringkat = buatElemen('input', {
      type: 'checkbox',
      checked: Boolean(keg.tampil_peringkat_siswa),
      disabled: adalahArsip
    });
    const cbPembanding = buatElemen('input', {
      type: 'checkbox',
      checked: Boolean(keg.tampil_pembanding_siswa),
      disabled: adalahArsip
    });

    const wadahPesanKartu = buatElemen('div');
    let sedangSimpan = false;
    const tombolSimpan = buatElemen('button', {
      type: 'button',
      className: 'tombol tombol-utama tombol-kecil',
      disabled: adalahArsip,
      onClick: async () => {
        if (sedangSimpan) return;
        bersihkan(wadahPesanKartu);
        if (inPubBuka.value && inPubTutup.value && inPubBuka.value > inPubTutup.value) {
          wadahPesanKartu.appendChild(
            buatKotakPesan('bahaya', 'Tanggal buka publikasi tidak boleh melebihi tanggal tutup publikasi.')
          );
          segarkanIkon(wadahPesanKartu);
          return;
        }
        sedangSimpan = true;
        tombolSimpan.disabled = true;
        try {
          const res = await panggilApi(
            'simpanPublikasiKegiatan',
            {
              id_kegiatan: keg.id_kegiatan,
              dipublikasikan: cbPub.checked,
              publikasi_buka: inPubBuka.value,
              publikasi_tutup: inPubTutup.value,
              tampil_peringkat_siswa: cbPeringkat.checked,
              tampil_pembanding_siswa: cbPembanding.checked
            },
            ambilToken()
          );
          state.dataPublikasi = res;
          tampilkanToast(`Pengaturan publikasi "${keg.nama}" disimpan.`, 'sukses');
          renderTabPublikasiNilai({ wadah, state, pindahKeTab });
        } catch (err) {
          wadahPesanKartu.appendChild(buatKotakPesan('bahaya', err.message || 'Gagal menyimpan pengaturan publikasi.'));
          segarkanIkon(wadahPesanKartu);
          sedangSimpan = false;
          tombolSimpan.disabled = false;
        }
      }
    }, [ikonLucide('save'), buatElemen('span', { textContent: 'Simpan Publikasi' })]);

    const infoKesiapan = [];
    infoKesiapan.push(
      buatElemen('span', {
        className: 'teks-sekunder-kecil',
        textContent: `Peserta efektif: ${siap.total_peserta_aktif || 0} siswa`
      })
    );
    if ((siap.mapel_belum_final || 0) > 0 || (siap.nilai_draft_count || 0) > 0) {
      infoKesiapan.push(
        buatElemen('span', {
          className: 'badge-status peringatan',
          textContent: `${siap.mapel_belum_final || 0} slot belum final · ${siap.nilai_draft_count || 0} nilai draft`
        })
      );
    } else {
      infoKesiapan.push(
        buatElemen('span', { className: 'badge-status aktif', textContent: 'Seluruh slot terdata final' })
      );
    }

    if ((siap.jumlah_tanpa_tgl_lahir || 0) > 0) {
      infoKesiapan.push(
        buatElemen('button', {
          type: 'button',
          className: 'tombol tombol-bahaya tombol-kecil',
          onClick: () => bukaModalSiswaTanpaTglLahir(keg)
        }, [
          ikonLucide('alert-triangle'),
          buatElemen('span', { textContent: `${siap.jumlah_tanpa_tgl_lahir} siswa tanpa Tgl Lahir` })
        ])
      );
    }

    daftarKartu.appendChild(
      buatElemen('article', { className: 'kartu', style: 'display:flex; flex-direction:column; gap:14px;' }, [
        buatElemen('div', { style: 'display:flex; justify-content:space-between; align-items:flex-start; flex-wrap:wrap; gap:10px;' }, [
          buatElemen('div', {}, [
            buatElemen('div', { style: 'display:flex; align-items:center; flex-wrap:wrap; gap:8px; margin-bottom:4px;' }, [
              buatElemen('h2', { className: 'judul-kartu', style: 'margin:0;', textContent: keg.nama }),
              buatElemen('span', { className: statusKelasBadge, textContent: `Status: ${statusLabel}` }),
              portalBadge
            ]),
            buatElemen('div', {
              className: 'teks-sekunder-kecil',
              textContent: `${keg.jenis} · Semester ${keg.semester} · Tingkat ${(keg.tingkat_peserta || []).join(', ')}`
            })
          ]),
          buatElemen('div', { style: 'display:flex; flex-wrap:wrap; gap:8px; align-items:center;' }, [
            buatElemen('button', {
              type: 'button',
              className: 'tombol tombol-sekunder tombol-kecil',
              onClick: () =>
                bukaModalLihatSebagaiSiswa(keg, {
                  tampil_peringkat_siswa: cbPeringkat.checked,
                  tampil_pembanding_siswa: cbPembanding.checked
                })
            }, [ikonLucide('eye'), buatElemen('span', { textContent: 'Lihat sebagai Siswa' })]),
            !adalahDikunci && !adalahArsip
              ? buatElemen('button', {
                  type: 'button',
                  className: 'tombol tombol-sekunder tombol-kecil',
                  onClick: () => pindahKeTab('daftar')
                }, [ikonLucide('lock'), buatElemen('span', { textContent: 'Kunci di Daftar Kegiatan' })])
              : null
          ])
        ]),

        buatElemen('div', { style: 'display:flex; flex-wrap:wrap; gap:10px; align-items:center; padding:10px 12px; border-radius:8px; background:var(--latar-sekunder);' }, infoKesiapan),

        wadahPesanKartu,

        !adalahDikunci && !adalahArsip
          ? buatKotakPesan(
              'info',
              `Kegiatan ini masih berstatus "${statusLabel}". Publikasi ke portal siswa hanya dapat diaktifkan setelah kegiatan dikunci.`
            )
          : null,

        buatElemen('div', { className: 'grid-dua-kolom' }, [
          buatElemen('label', { className: 'kotak-opsi-centang' }, [
            cbPub,
            buatElemen('span', { className: 'kotak-opsi-centang-teks' }, [
              buatElemen('strong', { textContent: 'Aktifkan Publikasi ke Portal Cek Nilai' }),
              buatElemen('span', {
                textContent: adalahDikunci
                  ? 'Siswa dan orang tua dapat melihat laporan hasil kegiatan ini.'
                  : 'Kunci kegiatan terlebih dahulu untuk mengaktifkan.'
              })
            ])
          ]),
          buatElemen('div', { style: 'display:flex; flex-direction:column; gap:8px; justify-content:center;' }, [
            buatElemen('label', { className: 'item-centang' }, [
              cbPeringkat,
              buatElemen('span', { textContent: 'Tampilkan peringkat kelas & paralel siswa' })
            ]),
            buatElemen('label', { className: 'item-centang' }, [
              cbPembanding,
              buatElemen('span', { textContent: 'Tampilkan rata-rata pembanding & grafik mapel' })
            ])
          ])
        ]),

        buatElemen('div', { className: 'grid-dua-kolom' }, [
          buatElemen('div', { className: 'grup-input' }, [
            buatElemen('label', { className: 'label-input', textContent: 'Tanggal Buka Publikasi (Opsional)' }),
            inPubBuka,
            buatElemen('span', { className: 'keterangan-input', textContent: 'Kosongkan jika langsung terbuka sejak dipublikasikan.' })
          ]),
          buatElemen('div', { className: 'grup-input' }, [
            buatElemen('label', { className: 'label-input', textContent: 'Tanggal Tutup Publikasi (Opsional)' }),
            inPubTutup,
            buatElemen('span', { className: 'keterangan-input', textContent: 'Berlaku sampai pukul 23:59 WIB pada tanggal tutup.' })
          ])
        ]),

        buatElemen('div', { style: 'display:flex; justify-content:flex-end;' }, [tombolSimpan])
      ])
    );
  }

  wadah.appendChild(daftarKartu);
  segarkanIkon(wadah);
}

/* ==========================================================================
   5. TAB RIWAYAT AKSES PORTAL CEK NILAI (TAHAP 5C)
   ========================================================================== */

function badgeHasilCekNilai(hasil) {
  const h = String(hasil || '').toUpperCase();
  if (h === 'BERHASIL' || h === 'VERIFIKASI_BERHASIL') {
    return buatElemen('span', { className: 'badge-status aktif', textContent: h === 'BERHASIL' ? 'Lihat Laporan' : 'Verifikasi Sukses' });
  }
  if (h === 'DIBLOKIR') {
    return buatElemen('span', { className: 'badge-status nonaktif', textContent: 'Diblokir (Rate Limit)' });
  }
  if (h === 'DITOLAK') {
    return buatElemen('span', { className: 'badge-status peringatan', textContent: 'Ditolak' });
  }
  return buatElemen('span', { className: 'badge-status peringatan', textContent: 'Gagal Verifikasi' });
}

function renderTabRiwayatAkses({ wadah, state }) {
  bersihkan(wadah);
  const data = state.dataRiwayatAkses;
  if (!data) return;

  const ring = data.ringkasan || {};
  const daftar = data.daftar || [];
  const daftarKeg = data.daftar_kegiatan || [];
  const f = state.filterAkses;

  const inCari = buatElemen('input', {
    type: 'search',
    className: 'kontrol-input',
    placeholder: 'Cari nama siswa, NISN/NIS, kegiatan...',
    value: f.cari || ''
  });
  const selKeg = buatElemen(
    'select',
    { className: 'kontrol-input', 'aria-label': 'Filter kegiatan riwayat' },
    [
      buatElemen('option', { value: '', textContent: 'Semua Kegiatan' }),
      ...daftarKeg.map((k) =>
        buatElemen('option', {
          value: k.id_kegiatan,
          selected: f.id_kegiatan === k.id_kegiatan,
          textContent: k.nama
        })
      )
    ]
  );
  const selHasil = buatElemen(
    'select',
    { className: 'kontrol-input', 'aria-label': 'Filter hasil akses' },
    [
      { value: '', label: 'Semua Hasil' },
      { value: 'VERIFIKASI_BERHASIL', label: 'Verifikasi Sukses' },
      { value: 'BERHASIL', label: 'Buka Laporan' },
      { value: 'GAGAL', label: 'Gagal Verifikasi' },
      { value: 'DIBLOKIR', label: 'Diblokir Rate Limit' },
      { value: 'DITOLAK', label: 'Ditolak' }
    ].map((o) => buatElemen('option', { value: o.value, selected: f.hasil === o.value, textContent: o.label }))
  );
  const inTglMulai = buatElemen('input', {
    type: 'date',
    className: 'kontrol-input',
    value: f.tanggal_mulai || '',
    'aria-label': 'Tanggal mulai riwayat'
  });
  const inTglSelesai = buatElemen('input', {
    type: 'date',
    className: 'kontrol-input',
    value: f.tanggal_selesai || '',
    'aria-label': 'Tanggal selesai riwayat'
  });

  function terapkanFilter() {
    state.filterAkses = {
      cari: inCari.value.trim(),
      id_kegiatan: selKeg.value,
      hasil: selHasil.value,
      tanggal_mulai: inTglMulai.value,
      tanggal_selesai: inTglSelesai.value
    };
    state.muatRiwayatAkses();
  }

  inCari.addEventListener('keydown', (e) => {
    if (e.key === 'Enter') {
      e.preventDefault();
      terapkanFilter();
    }
  });

  wadah.appendChild(
    buatElemen('section', { className: 'grid-kpi', style: 'margin-bottom:16px;' }, [
      buatKpi('Total Catatan (Filter)', ring.total || 0, 'Tersimpan di tab log_cek_nilai'),
      buatKpi('Berhasil / Verifikasi', ring.berhasil || 0, 'Verifikasi valid & laporan dibuka'),
      buatKpi('Percobaan Gagal', ring.gagal || 0, 'Data identitas/Tgl Lahir/PIN tidak cocok'),
      buatKpi('Diblokir / Ditolak', (ring.diblokir || 0) + (ring.ditolak || 0), 'Tahan sementara atau luar jadwal')
    ])
  );

  wadah.appendChild(
    buatElemen('div', { className: 'bilah-alat' }, [
      buatElemen('div', { className: 'kelompok-filter', style: 'flex-wrap:wrap;' }, [
        inCari,
        selKeg,
        selHasil,
        inTglMulai,
        inTglSelesai
      ]),
      buatElemen('div', { className: 'kelompok-aksi' }, [
        buatElemen('button', {
          type: 'button',
          className: 'tombol tombol-utama tombol-kecil',
          onClick: terapkanFilter
        }, [ikonLucide('search'), buatElemen('span', { textContent: 'Terapkan' })]),
        buatElemen('button', {
          type: 'button',
          className: 'tombol tombol-sekunder tombol-kecil',
          onClick: () => {
            state.filterAkses = { cari: '', id_kegiatan: '', hasil: '', tanggal_mulai: '', tanggal_selesai: '' };
            state.muatRiwayatAkses();
          }
        }, [ikonLucide('rotate-ccw'), buatElemen('span', { textContent: 'Reset' })])
      ])
    ])
  );

  if (daftar.length === 0) {
    wadah.appendChild(
      buatKotakPesan('info', 'Belum ada catatan akses portal Cek Nilai yang sesuai dengan filter saat ini.')
    );
    segarkanIkon(wadah);
    return;
  }

  wadah.appendChild(
    buatElemen('div', { className: 'pembungkus-tabel' }, [
      buatElemen('table', { className: 'tabel-data' }, [
        buatElemen('thead', {}, [
          buatElemen('tr', {}, [
            buatElemen('th', { textContent: 'Waktu (WIB)' }),
            buatElemen('th', { textContent: 'Nama Siswa' }),
            buatElemen('th', { textContent: 'NISN / NIS Input' }),
            buatElemen('th', { textContent: 'Kegiatan' }),
            buatElemen('th', { textContent: 'Hasil' }),
            buatElemen('th', { textContent: 'Rincian' })
          ])
        ]),
        buatElemen(
          'tbody',
          {},
          daftar.map((item) =>
            buatElemen('tr', {}, [
              buatSel(item.waktu || '-', 'angka-tabular'),
              buatSel(item.nama_siswa || '-'),
              buatSel(item.nisn_nis_input || '-', 'angka-tabular'),
              buatSel(item.nama_kegiatan || '-'),
              buatElemen('td', {}, [badgeHasilCekNilai(item.hasil)]),
              buatSel(item.rincian || '-')
            ])
          )
        )
      ])
    ])
  );

  segarkanIkon(wadah);
}

/* ==========================================================================
   TITIK MASUK HALAMAN KEGIATAN PENILAIAN
   ========================================================================== */

export function renderHalamanKegiatan(wadah, subParam = '') {
  const adalahPengelola = punyaPeran('standar_penilaian') || punyaPeran('admin');
  const bolehLihat = adalahPengelola || punyaPeran('guru') || punyaPeran('kepsek');

  bersihkan(wadah);

  if (!bolehLihat) {
    wadah.appendChild(buatKotakPesan('bahaya', 'Anda tidak memiliki hak akses untuk membuka halaman Kegiatan Penilaian.'));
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

  const [bagianTab, idKegRute] = String(subParam || '').split('/').map((x) => x.trim());
  const tabDiizinkan = TAB_KEGIATAN.filter((t) => !t.khususPengelola || adalahPengelola);
  let tabAktif = (bagianTab || (adalahPengelola ? 'panel' : 'daftar')).toLowerCase();
  if (!tabDiizinkan.some((t) => t.id === tabAktif)) {
    tabAktif = adalahPengelola ? 'panel' : 'daftar';
  }

  const state = {
    idTaDipilih: '',
    filterStatus: '',
    dataPanel: null,
    dataKegiatan: null,
    dataPeserta: null,
    dataPublikasi: null,
    dataRiwayatAkses: null,
    filterAkses: {
      cari: '',
      id_kegiatan: '',
      hasil: '',
      tanggal_mulai: '',
      tanggal_selesai: ''
    },
    idKegiatanPeserta: idKegRute || '',
    cariPeserta: '',
    filterKelasPeserta: '',
    filterStatusPeserta: '',
    filterSumberPeserta: '',
    halamanPeserta: 1,
    perHalamanPeserta: 25,
    draftPeserta: new Map(),
    muatPanel: null,
    muatDaftarKegiatan: null,
    muatPeserta: null,
    muatPublikasi: null,
    muatRiwayatAkses: null
  };

  const kepala = buatElemen('header', { className: 'kepala-halaman' }, [
    buatElemen('div', {}, [
      buatElemen('h1', { className: 'judul-halaman', textContent: 'Kegiatan Penilaian' }),
      buatElemen('p', {
        className: 'subjudul-halaman',
        textContent: adalahPengelola
          ? 'Kelola kegiatan asesmen, jadwal buka–tutup, status penguncian, KKTP & tampilannya, peserta efektif, publikasi portal siswa, dan riwayat akses.'
          : 'Lihat daftar kegiatan asesmen, jadwal pengisian nilai, dan status kelengkapan.'
      })
    ])
  ]);

  const barTab = buatElemen('nav', { className: 'bar-tab', 'aria-label': 'Submenu Kegiatan Penilaian' });
  const wadahIsi = buatElemen('div');

  function sinkronTampilanHashKegiatan(idTab, idKegOpsional = '') {
    const hashTarget = idTab === 'peserta' && idKegOpsional
      ? `#kegiatan/peserta/${idKegOpsional}`
      : `#kegiatan/${idTab}`;
    if (window.location.hash !== hashTarget && window.history && window.history.replaceState) {
      window.history.replaceState(null, '', hashTarget);
    }
    const tabMeta = TAB_KEGIATAN.find((t) => t.id === idTab);
    const elJudulTopbar = document.querySelector('.judul-halaman-topbar');
    if (elJudulTopbar && tabMeta) {
      elJudulTopbar.textContent = tabMeta.label;
    }
    document.querySelectorAll('.navigasi-sidebar .item-menu').forEach((btn) => {
      const span = btn.querySelector('.isi-item-menu span');
      const teks = span ? span.textContent : '';
      const aktif =
        (idTab === 'panel' && teks === 'Panel Standar Penilaian') ||
        (idTab === 'daftar' && (teks === 'Kegiatan Penilaian' || teks === 'Jadwal Kegiatan')) ||
        (idTab === 'peserta' && teks === 'Peserta Kegiatan') ||
        (idTab === 'publikasi' && teks === 'Publikasi Nilai') ||
        (idTab === 'riwayat-akses' && teks === 'Riwayat Cek Nilai');
      btn.classList.toggle('aktif', aktif);
    });
  }

  function renderBarTab() {
    bersihkan(barTab);
    if (tabDiizinkan.length <= 1) {
      barTab.style.display = 'none';
      return;
    }
    barTab.style.display = '';
    for (const t of tabDiizinkan) {
      barTab.appendChild(
        buatElemen('button', {
          type: 'button',
          className: `tombol-tab${tabAktif === t.id ? ' aktif' : ''}`,
          onClick: () => {
            if (tabAktif !== t.id) {
              pindahKeTab(t.id);
            }
          }
        }, [ikonLucide(t.ikon), buatElemen('span', { textContent: t.label })])
      );
    }
    segarkanIkon(barTab);
  }

  async function muatPanel(idTaOpsional = '') {
    renderStatusMemuat(wadahIsi, 'Memuat ringkasan Panel Standar Penilaian...');
    try {
      const res = await panggilApi(
        'ambilPanelStandarPenilaian',
        { id_ta: idTaOpsional || state.idTaDipilih || '' },
        ambilToken()
      );
      if (!wadah.isConnected) return;
      state.dataPanel = res;
      state.idTaDipilih = res.id_ta;
      if (tabAktif === 'panel') renderTabPanelStandar({ wadah: wadahIsi, state, pindahKeTab });
    } catch (err) {
      if (!wadah.isConnected) return;
      bersihkan(wadahIsi);
      wadahIsi.appendChild(buatKotakPesan('bahaya', err.message || 'Gagal memuat Panel Standar Penilaian.'));
    }
  }

  async function muatDaftarKegiatan(idTaOpsional = '', tampilLoader = true) {
    if (tampilLoader) renderStatusMemuat(wadahIsi, 'Memuat daftar kegiatan penilaian...');
    try {
      const res = await panggilApi(
        'ambilDaftarKegiatan',
        { id_ta: idTaOpsional || state.idTaDipilih || '' },
        ambilToken()
      );
      if (!wadah.isConnected) return;
      state.dataKegiatan = res;
      state.idTaDipilih = res.id_ta;
      if (tabAktif === 'daftar') renderTabDaftarKegiatan({ wadah: wadahIsi, state, pindahKeTab });
      if (tabAktif === 'peserta' && tampilLoader) renderTabPesertaKegiatan({ wadah: wadahIsi, state });
    } catch (err) {
      if (!wadah.isConnected) return;
      bersihkan(wadahIsi);
      wadahIsi.appendChild(buatKotakPesan('bahaya', err.message || 'Gagal memuat daftar kegiatan.'));
    }
  }

  async function muatPeserta(idKegiatan) {
    renderStatusMemuat(wadahIsi, 'Memuat peserta efektif kegiatan...');
    try {
      const res = await panggilApi('ambilPesertaKegiatan', { id_kegiatan: idKegiatan }, ambilToken());
      if (!wadah.isConnected) return;
      state.dataPeserta = res;
      state.idKegiatanPeserta = res.kegiatan ? res.kegiatan.id_kegiatan : idKegiatan;
      if (tabAktif === 'peserta') renderTabPesertaKegiatan({ wadah: wadahIsi, state });
    } catch (err) {
      if (!wadah.isConnected) return;
      bersihkan(wadahIsi);
      wadahIsi.appendChild(buatKotakPesan('bahaya', err.message || 'Gagal memuat peserta kegiatan.'));
    }
  }

  async function muatPublikasi(idTaOpsional = '') {
    renderStatusMemuat(wadahIsi, 'Memuat status publikasi dan kesiapan portal siswa...');
    try {
      const res = await panggilApi(
        'ambilKonteksPublikasiNilai',
        { id_ta: idTaOpsional || state.idTaDipilih || '' },
        ambilToken()
      );
      if (!wadah.isConnected) return;
      state.dataPublikasi = res;
      state.idTaDipilih = res.id_ta;
      if (tabAktif === 'publikasi') renderTabPublikasiNilai({ wadah: wadahIsi, state, pindahKeTab });
    } catch (err) {
      if (!wadah.isConnected) return;
      bersihkan(wadahIsi);
      wadahIsi.appendChild(buatKotakPesan('bahaya', err.message || 'Gagal memuat data publikasi nilai.'));
    }
  }

  async function muatRiwayatAkses() {
    renderStatusMemuat(wadahIsi, 'Memuat riwayat akses portal Cek Nilai...');
    try {
      const res = await panggilApi('ambilRiwayatCekNilai', state.filterAkses, ambilToken());
      if (!wadah.isConnected) return;
      state.dataRiwayatAkses = res;
      if (tabAktif === 'riwayat-akses') renderTabRiwayatAkses({ wadah: wadahIsi, state });
    } catch (err) {
      if (!wadah.isConnected) return;
      bersihkan(wadahIsi);
      wadahIsi.appendChild(buatKotakPesan('bahaya', err.message || 'Gagal memuat riwayat akses portal Cek Nilai.'));
    }
  }

  state.muatPanel = muatPanel;
  state.muatDaftarKegiatan = muatDaftarKegiatan;
  state.muatPeserta = muatPeserta;
  state.muatPublikasi = muatPublikasi;
  state.muatRiwayatAkses = muatRiwayatAkses;

  async function pindahKeTab(idTab, idKegOpsional = '') {
    tabAktif = idTab;
    if (idKegOpsional) {
      state.idKegiatanPeserta = idKegOpsional;
      state.draftPeserta.clear();
      state.dataPeserta = null;
    }
    sinkronTampilanHashKegiatan(idTab, idKegOpsional);
    renderBarTab();

    if (idTab === 'panel') {
      await muatPanel(state.idTaDipilih);
    } else if (idTab === 'peserta') {
      if (!state.dataKegiatan) {
        await muatDaftarKegiatan(state.idTaDipilih, true);
      } else {
        renderTabPesertaKegiatan({ wadah: wadahIsi, state });
      }
    } else if (idTab === 'publikasi') {
      await muatPublikasi(state.idTaDipilih);
    } else if (idTab === 'riwayat-akses') {
      await muatRiwayatAkses();
    } else {
      await muatDaftarKegiatan(state.idTaDipilih, true);
    }
  }

  wadah.appendChild(kepala);
  wadah.appendChild(barTab);
  wadah.appendChild(wadahIsi);

  renderBarTab();
  sinkronTampilanHashKegiatan(tabAktif, state.idKegiatanPeserta);
  pindahKeTab(tabAktif, state.idKegiatanPeserta);
}
