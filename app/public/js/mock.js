/* mock.js — PENANDA MODE MOCK (produksi bersih).
   USE_MOCK = false (bawaan & satu-satunya nilai yang boleh di-commit):
   aplikasi selalu memakai API sungguhan lewat api.js.
   Backend palsu pengembangan beserta seluruh data/kredensial demo telah
   dihapus dari file ini agar tidak ikut terunduh di produksi (QA BUG-03).
   Bila suatu saat perlu mock dev lagi, buat file terpisah yang tidak
   di-serve di produksi — jangan mengembalikan data demo ke file ini. */

export const USE_MOCK = false;

/* Stub: tetap diekspor agar impor di api.js tetap valid, tetapi tidak pernah
   dipanggil selama USE_MOCK = false. Jika flag dipaksa true, gagal jelas
   (bukan diam-diam memakai data palsu). */
export async function mockFetch() {
  throw new Error('Mock backend sudah dihapus dari bundle produksi (USE_MOCK harus tetap false).');
}
