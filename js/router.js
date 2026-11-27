// Router berbasis hash: alamat seperti  #/beranda
export const rutePath = () => location.hash.replace(/^#/, '') || '/beranda';

export function mulaiRouter(panggil) {
  const jalan = () => panggil(rutePath());
  window.addEventListener('hashchange', jalan);
  jalan();
  return () => window.removeEventListener('hashchange', jalan); // fungsi untuk menghentikan
}