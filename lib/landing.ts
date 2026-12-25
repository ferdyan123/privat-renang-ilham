import { unstable_cache } from 'next/cache'
import { DEFAULT_LP_SETTING, getHargaSetting, getJadwalSlot, getLpMedia, getLpSetting, type JadwalSlot } from './supabase'

// Isi dan data landing page

export const TENANG = [
  { judul: 'Berhalangan? Sesinya diganti', isi: 'Kabari sebelum jam latihan. Sesi dipindah ke minggu berikutnya, menyesuaikan jadwal coach.' },
  { judul: 'Sakit? Masa paket bisa diperpanjang', isi: 'Beri tahu coach supaya masa berlaku paket bisa diperpanjang. Anak pulih dulu, latihan menyusul.' },
]

export const LANGKAH = [
  { judul: 'Isi biodata', isi: 'Nama, usia, dan nomor WhatsApp.' },
  { judul: 'Pilih kelas dan jam', isi: 'Jam yang penuh langsung kelihatan.' },
  { judul: 'Kirim bukti transfer', isi: 'Admin konfirmasi lewat WhatsApp, lalu mulai latihan.' },
]

export const TANYA = [
  { t: 'Orang dewasa boleh ikut?', j: 'Boleh. Peserta dewasa masuk Kelas Eksklusif, satu coach untuk satu orang.' },
  { t: 'Anak berkebutuhan khusus bisa ikut?', j: 'Bisa. Pilih kategori ABK saat mendaftar. Ceritakan kondisi anak di kolom catatan supaya coach bisa bersiap.' },
  { t: 'Paketnya berlaku berapa lama?', j: '44 hari sejak latihan pertama, sekitar satu setengah bulan. Sesi yang belum dipakai setelah itu hangus, kecuali anak sakit dan coach sudah dikabari.' },
  { t: 'Biayanya sudah termasuk tiket kolam?', j: 'Belum. Tiket masuk dibayar sendiri di kolam setiap kali latihan.' },
  { t: 'Kalau adik datang tapi kakaknya tidak?', j: 'Di Kelas Adik Kakak, pertemuan itu tetap terhitung untuk keduanya. Kalau ada yang berhalangan, kabari sebelum latihan.' },
]

const HARI = ['Senin', 'Selasa', 'Rabu', 'Kamis', 'Jumat', 'Sabtu', 'Minggu']

// "Kolam Asa", "Kolam ASA" → "ASA". Nama pendek dianggap singkatan
const namaKolam = (k: string) => k.replace(/^kolam\s+/i, '').trim().split(/\s+/)
  .map((w) => (w.length <= 3 ? w.toUpperCase() : w[0].toUpperCase() + w.slice(1).toLowerCase())).join(' ')

// Di-cache biar cepat dibuka. Admin Atur LP membuang cache ini tiap ada perubahan
export const ambilDataLanding = unstable_cache(async () => {
  const [setting, media, harga, semuaSlot] = await Promise.all([
    getLpSetting().catch(() => DEFAULT_LP_SETTING),
    getLpMedia(true).catch(() => []),
    getHargaSetting(),
    getJadwalSlot().catch(() => [] as JadwalSlot[]),
  ])

  // Landing page khusus Coach Ilham
  const slot = semuaSlot.filter((s) => s.coach === 'Ilham')
  const kolam = Array.from(new Set(slot.map((s) => namaKolam(s.kolam))))
  const jadwal = HARI.map((hari) => {
    const hariIni = slot.filter((s) => s.hari === hari)
    const jam = Array.from(new Set(hariIni.map((s) => s.jam_mulai.slice(0, 5)))).sort()
    return { hari, jam: jam.map((j) => ({ j, buka: hariIni.some((s) => s.jam_mulai.startsWith(j) && s.status === 'tersedia') })) }
  }).filter((h) => h.jam.length)

  const nomor = setting.nomor_wa.replace(/^0/, '62').replace(/^8/, '628')
  const linkWa = nomor && `https://wa.me/${nomor}?text=${encodeURIComponent('Halo, saya mau tanya soal les renang di Privat Renang Ilham.')}`

  return {
    setting, harga, kolam, jadwal, linkWa,
    foto: media.filter((m) => m.jenis === 'foto'),
    testimoni: media.filter((m) => m.jenis === 'testimoni'),
  }
}, ['landing'], { revalidate: 60, tags: ['landing'] })
