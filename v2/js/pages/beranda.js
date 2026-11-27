/**
 * Beranda dan shell. Menu data master digabung untuk standar_penilaian dan admin.
 * Kartu pada tahap berikutnya memakai keadaan kosong rapi.
 */
import { profil, logout, punyaPeran } from '../auth.js';
import { ikon, gantiHalaman, toast, escape, keadaanKosong } from '../ui.js';
import { aturTema, aturGelap, statusTema } from '../tema.js';
import { menuju } from '../router.js';

const KARTU_PERAN=[
  {peran:['guru','standar_penilaian','admin'],judul:'Tugas Mengajar Saya',pesan:'Daftar mapel dan kelas yang Anda ajar.',ikon:'book',rute:'#/mengajar',tahap:'Tahap 3'},
  {peran:['guru','standar_penilaian','admin','kepsek'],judul:'Kelas Perwalian',pesan:'Rekap dan laporan kelas perwalian.',ikon:'users',rute:'#/perwalian',tahap:'Tahap 2'},
  {peran:['standar_penilaian','admin'],judul:'Panel Standar Penilaian',pesan:'Kelola kegiatan penilaian dan pantau progres.',ikon:'clipboard',rute:'#/panel-sp',tahap:'Tahap 3'},
  {peran:['admin'],judul:'Administrasi',pesan:'Dasbor, tahun ajaran, akun, kelas, mapel, penugasan, pengaturan.',ikon:'settings',rute:'#/admin',tahap:'Tahap 2A'},
  {peran:['kepsek','standar_penilaian','admin'],judul:'Pemantauan Kepala Sekolah',pesan:'Ringkasan progres dan hasil asesmen.',ikon:'chart',rute:'#/pemantauan',tahap:'Tahap 4'}
];

const MENU_SIDEBAR=[
  {judul:'Umum',peran:['guru','standar_penilaian','admin','kepsek'],item:[{label:'Beranda',rute:'#/',ikon:'home'}]},
  {judul:'Data Master',peran:['standar_penilaian','admin'],item:[
    {label:'Dasbor Admin',rute:'#/admin',ikon:'chart'},
    {label:'Tahun Ajaran',rute:'#/admin/tahun-ajaran',ikon:'clipboard'},
    {label:'Pengguna & Guru',rute:'#/admin/pengguna',ikon:'users'},
    {label:'Kelas',rute:'#/admin/kelas',ikon:'book'},
    {label:'Mapel & Varian',rute:'#/admin/mapel',ikon:'settings'},
    {label:'Penugasan',rute:'#/admin/penugasan',ikon:'shield'}
  ]},
  {judul:'Pengajaran',peran:['guru','standar_penilaian','admin'],item:[{label:'Tugas Mengajar',rute:'#/mengajar',ikon:'book'}]},
  {judul:'Standar Penilaian',peran:['standar_penilaian','admin'],item:[{label:'Kegiatan Penilaian',rute:'#/panel-sp',ikon:'clipboard'}]},
  {judul:'Administrasi',peran:['admin'],item:[{label:'Pengaturan Sekolah',rute:'#/pengaturan',ikon:'settings'}]},
  {judul:'Pemantauan',peran:['kepsek','standar_penilaian','admin'],item:[{label:'Ringkasan Sekolah',rute:'#/pemantauan',ikon:'chart'}]}
];

function labelPeran(d){const p={admin:'Administrator',standar_penilaian:'Standar Penilaian',guru:'Guru',kepsek:'Kepala Sekolah'};return (d||[]).map(r=>p[r]||r).join(' • ');}

export async function gambarShell(kontenHtml,opsi={}){
  const p=profil()||{};
  const namaSekolah=(window.__enilai&&window.__enilai.infoPublik&&window.__enilai.infoPublik.nama_sekolah)||'E-Nilai';
  const logoSrc=(window.__enilai&&window.__enilai.infoPublik&&window.__enilai.infoPublik.logo_data_uri)
    ?`<img src="${window.__enilai.infoPublik.logo_data_uri}" alt="">`:ikon('shield',22);
  const grupTampil=MENU_SIDEBAR.filter(g=>punyaPeran(...g.peran));
  let menuHtml='';
  grupTampil.forEach(g=>{
    menuHtml+=`<div class="nav-grup"><div class="nav-grup-judul">${escape(g.judul)}</div>`;
    g.item.forEach(it=>{
      const aktif=opsi.aktif===it.rute?' aria-current="page"':'';
      menuHtml+=`<a class="nav
