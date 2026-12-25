'use client'
import { useState } from 'react'
import Link from 'next/link'
import { Kolam, useAngkaJalan } from './Kolam'
import { ADIK_KAKAK_MAX, ADIK_KAKAK_MIN, POTONGAN_ADIK_KAKAK, HargaSetting, fmtRupiah, hitungHarga, hitungHargaAdikKakak } from '@/lib/utils'

type Siapa = 'normal' | 'dewasa' | 'abk'
type Cara = 'sendiri' | 'teman' | 'saudara'

const SIAPA: { id: Siapa; label: string }[] = [
  { id: 'normal', label: 'Anak' }, { id: 'dewasa', label: 'Dewasa' }, { id: 'abk', label: 'Anak ABK' },
]
const CARA: { id: Cara; label: string }[] = [
  { id: 'sendiri', label: 'Sendiri' }, { id: 'teman', label: 'Bareng teman' }, { id: 'saudara', label: 'Adik kakak' },
]
function Pilihan<T extends string | number>({ judul, nama, isi, nilai, ubah }: {
  judul: string; nama: string; isi: { id: T; label: string }[]; nilai: T; ubah: (v: T) => void
}) {
  return (
    <fieldset className="mt-6">
      <legend className="font-semibold text-[16px] mb-2.5">{judul}</legend>
      <div className="flex flex-wrap gap-2">
        {isi.map((o) => (
          <label key={o.id} className="lp-pilih">
            <input type="radio" name={nama} checked={nilai === o.id} onChange={() => ubah(o.id)} />
            <span>{o.label}</span>
          </label>
        ))}
      </div>
    </fieldset>
  )
}

export default function PilihKelas({ harga, linkDaftar }: { harga: HargaSetting; linkDaftar: string }) {
  const [siapa, setSiapa] = useState<Siapa>('normal')
  const [caraPilih, setCara] = useState<Cara>('teman')
  const [sesi, setSesi] = useState(4)
  const [saudara, setSaudara] = useState(ADIK_KAKAK_MIN)

  // Peserta dewasa hanya punya kelas eksklusif
  const cara: Cara = siapa === 'dewasa' ? 'sendiri' : caraPilih
  const jumlah = cara === 'sendiri' ? 1 : cara === 'teman' ? 4 : saudara

  const total = cara === 'saudara'
    ? hitungHargaAdikKakak(harga, siapa, saudara, sesi)
    : hitungHarga(harga, cara === 'sendiri' ? 'Eksklusif' : 'Semi Privat', siapa, sesi)
  const angka = useAngkaJalan(total)

  const hasil = {
    sendiri: { nama: 'Kelas Eksklusif', isi: 'Satu coach untuk satu murid. Seluruh waktu latihan dipakai buat satu orang.', satuan: `untuk ${sesi} sesi` },
    teman: { nama: 'Kelas Semi Privat', isi: 'Belajar bareng, maksimal 4 anak. Bisa lebih kalau kemampuannya setara.', satuan: `per anak, untuk ${sesi} sesi` },
    saudara: { nama: 'Kelas Adik Kakak', isi: `Latihan di jam yang sama, sekali antar. Sudah dipotong ${fmtRupiah(POTONGAN_ADIK_KAKAK)} per anak.`, satuan: `untuk ${saudara} anak, ${sesi} sesi` },
  }[cara]

  return (
    <div className="grid lg:grid-cols-[1fr_1.1fr] gap-8 lg:gap-16 items-center">
      <div>
        <h2 className="lp-h2">Siapa yang mau belajar renang?</h2>
        <Pilihan judul="Yang belajar" nama="lp-siapa" isi={SIAPA} nilai={siapa} ubah={setSiapa} />
        {siapa !== 'dewasa' && <Pilihan judul="Latihannya" nama="lp-cara" isi={CARA} nilai={cara} ubah={setCara} />}
        {cara === 'saudara' && (
          <Pilihan judul="Berapa bersaudara?" nama="lp-saudara" nilai={saudara} ubah={setSaudara}
            isi={Array.from({ length: ADIK_KAKAK_MAX - ADIK_KAKAK_MIN + 1 }, (_, i) => ({ id: i + ADIK_KAKAK_MIN, label: `${i + ADIK_KAKAK_MIN} anak` }))} />
        )}
        <Pilihan judul="Seberapa sering?" nama="lp-sesi" nilai={sesi} ubah={setSesi}
          isi={[{ id: 4, label: '1x seminggu' }, { id: 8, label: '2x seminggu' }]} />
      </div>

      <div className="rounded-[28px] overflow-hidden bg-white shadow-[0_24px_50px_-24px_rgba(6,48,107,.55)]">
        <Kolam jumlah={jumlah} dewasa={siapa === 'dewasa'} />
        <div className="p-6 sm:p-8" aria-live="polite">
          <h3 className="text-[26px] leading-tight font-extrabold">{hasil.nama}</h3>
          <p className="mt-1.5 text-[16px] leading-relaxed text-[#35557D] sm:min-h-[52px]">{hasil.isi}</p>
          <div className="mt-5 flex flex-wrap items-end justify-between gap-x-6 gap-y-4">
            <div>
              <div className="lp-angka text-[38px] leading-none font-extrabold tabular-nums">{fmtRupiah(angka)}</div>
              <div className="mt-1.5 text-[14px] text-[#35557D]">{hasil.satuan}</div>
            </div>
            <Link href={linkDaftar} className="lp-tombol lp-tombol-biru">Daftar kelas ini</Link>
          </div>
          <p className="mt-5 pt-4 border-t border-[#D5E3F2] text-[14px] text-[#35557D]">Tiket masuk kolam dibayar terpisah.</p>
        </div>
      </div>
    </div>
  )
}
