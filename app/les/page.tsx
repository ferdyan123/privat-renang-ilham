import type { CSSProperties } from 'react'
import type { Metadata } from 'next'
import Image from 'next/image'
import Link from 'next/link'
import localFont from 'next/font/local'
import { LANGKAH, TANYA, TENANG, ambilDataLanding } from '@/lib/landing'
import Gerak from '@/components/landing/Gerak'
import Marquee from '@/components/landing/Marquee'
import PilihKelas from '@/components/landing/PilihKelas'
import TombolBawah from '@/components/landing/TombolBawah'
import '@/components/landing/landing.css'

// Font disimpan di proyek supaya build tidak bergantung ke Google Fonts
const judulFont = localFont({ src: '../../components/landing/font/baloo2-800.woff2', weight: '800', variable: '--font-judul' })
const isiFont = localFont({ src: '../../components/landing/font/plus-jakarta-sans.woff2', weight: '200 800', variable: '--font-isi' })

const judulSeo = 'Les Renang Privat Anak dan Dewasa | Privat Renang Ilham'
const deskripsiSeo = 'Les renang privat bareng Coach Ilham untuk anak, dewasa, dan anak ABK. Jadwal pilih sendiri, daftar online.'

export const metadata: Metadata = {
  metadataBase: new URL('https://privat-renang-ilham.vercel.app'),
  title: judulSeo,
  description: deskripsiSeo,
  alternates: { canonical: '/les' },
  openGraph: { title: judulSeo, description: deskripsiSeo, url: '/les', locale: 'id_ID', type: 'website', images: ['/icon-512.png'] },
}

const JANJI = 'Takut air itu wajar. Mulai dari berani masuk kolam, lalu mengapung, lalu meluncur, sampai akhirnya bisa berenang sendiri.'

const gaya = (v: Record<string, string | number>) => v as CSSProperties

const Ombak = ({ dari, ke }: { dari: string; ke: string }) => (
  <svg viewBox="0 0 1440 70" preserveAspectRatio="none" aria-hidden className="block w-full h-9 sm:h-16 -my-px" style={{ background: `linear-gradient(${dari} 82%, ${ke} 82%)` }}>
    <path fill={ke} d="M0 38C120 8 240 8 360 34S600 66 720 38s240-34 360-8 240 34 360 6v41H0Z" />
  </svg>
)

// Dua gelombang kembar berjejer, jadi geserannya nyambung terus
const Gelombang = ({ warna, tinggi, lama, lawan }: { warna: string; tinggi: number; lama: number; lawan?: boolean }) => (
  <svg viewBox="0 0 2880 120" preserveAspectRatio="none" aria-hidden className={`lp-gelombang ${lawan ? 'lp-lawan' : ''}`} style={gaya({ height: tinggi, '--lama': `${lama}s` })}>
    <path fill={warna} d="M0 40Q180 0 360 40T720 40T1080 40T1440 40T1800 40T2160 40T2520 40T2880 40V121H0Z" />
  </svg>
)

// Dibuka dari link yang di-generate di halaman Slot: /les?pemilik=Nama.
// Pemilik diteruskan ke form daftar karena menentukan rekening pembayaran
export default async function LandingPage({ searchParams }: { searchParams: { pemilik?: string | string[] } }) {
  const pemilik = [searchParams.pemilik].flat()[0]?.trim()
  const linkDaftar = pemilik ? `/daftar?pemilik=${encodeURIComponent(pemilik)}` : '/daftar'
  const { setting, foto, testimoni, harga, kolam, jadwal, linkWa } = await ambilDataLanding()

  const kataJudul = setting.judul.split(' ')
  const kataJanji = JANJI.split(' ')

  return (
    <div className={`lp ${judulFont.variable} ${isiFont.variable}`}>
      <Gerak />

      <div className="lp-hero" data-ada-tombol>
        <header className="lp-wadah w-full h-[76px] flex-none flex items-center gap-3">
          <Image src="/logo-app.png" alt="" width={38} height={38} className="rounded-[11px] bg-white" />
          <span className="font-bold text-[16px]">Privat Renang Ilham</span>
          <Link href={linkDaftar} className="lp-tombol lp-tombol-putih !h-11 !px-5 !text-[15px] ml-auto">Daftar</Link>
        </header>
        <section className="lp-wadah w-full flex-none pt-6 sm:pt-10 relative z-10">
          <h1 aria-label={setting.judul}>
            {kataJudul.map((k, i) => <span key={i} aria-hidden><span className="lp-kata" style={gaya({ '--i': i })}>{k}</span>{' '}</span>)}
          </h1>
          <p className="lp-susul mt-5 text-[17px] sm:text-[19px] leading-relaxed max-w-[46ch]" style={gaya({ '--tunda': '.55s' })}>{setting.subjudul}</p>
          <div className="lp-susul mt-7 flex flex-wrap gap-3" style={gaya({ '--tunda': '.7s' })}>
            <Link href={linkDaftar} className="lp-tombol lp-tombol-kuning">Pilih jadwal latihan</Link>
            {linkWa && (
              <a href={linkWa} target="_blank" rel="noopener" className="lp-tombol lp-tombol-putih">
                <i className="ti ti-brand-whatsapp text-xl" aria-hidden />Tanya dulu
              </a>
            )}
          </div>
        </section>
        <div className="lp-air" aria-hidden>
          {[[8, 16, 7, 0], [21, 10, 9, 2.5], [38, 22, 8, 4], [57, 12, 10, 1.2], [90, 18, 8.5, 3.3]].map(([x, u, l, t]) => (
            <span key={x} className="lp-gelembung" style={gaya({ left: `${x}%`, width: u, height: u, '--lama': `${l}s`, '--tunda': `${t}s` })} />
          ))}
          <Gelombang warna="#1B86CE" tinggi={170} lama={26} />
          <Gelombang warna="#1F93D2" tinggi={128} lama={19} lawan />
          <div className="lp-perenang">
            <Image src="/ilustrasi/hero-renang.png" alt="" width={1200} height={624} priority sizes="(min-width:720px) 620px, 88vw" className="lp-ayun w-full h-auto" />
          </div>
          <Gelombang warna="#2B9CC4" tinggi={92} lama={14} />
          <Gelombang warna="#FFFFFF" tinggi={40} lama={22} lawan />
        </div>
      </div>

      <section className="lp-wadah py-16 sm:py-28">
        <p className="lp-besar max-w-[30ch]" data-gulir style={gaya({ '--n': kataJanji.length })}>
          {kataJanji.map((k, i) => <span key={i} style={gaya({ '--i': i })}>{k} </span>)}
        </p>
      </section>

      <Ombak dari="#FFFFFF" ke="#FFD23F" />
      <section className="bg-[#FFD23F] pt-10 pb-14 sm:pt-14 sm:pb-20">
        <div className="lp-wadah"><PilihKelas harga={harga} linkDaftar={linkDaftar} /></div>
      </section>
      <Ombak dari="#FFD23F" ke={foto.length ? '#06306B' : '#FFFFFF'} />

      {foto.length > 0 && (
        <>
          <section className="bg-[#06306B] text-white pt-10 pb-12 sm:pt-14 sm:pb-16">
            <div className="lp-wadah mb-8" data-muncul>
              <h2 className="lp-h2">Begini serunya latihan</h2>
              <p className="mt-3 text-[17px] text-[#C9DEF7]">Tap foto untuk memperbesar.</p>
            </div>
            <div className="lp-tali mb-4" aria-hidden />
            <Marquee items={foto} alt="Foto latihan renang" tinggi="h-[250px] sm:h-[360px]" />
            <div className="lp-tali mt-4" aria-hidden />
          </section>
          <Ombak dari="#06306B" ke="#FFFFFF" />
        </>
      )}

      <section className="lp-wadah py-14 sm:py-20 grid lg:grid-cols-[1.1fr_1fr] gap-12 lg:gap-20 items-center">
        <div>
          <h2 className="lp-h2" data-muncul>Rencana berubah, sesinya tetap aman</h2>
          <ul className="mt-8 grid gap-7">
            {TENANG.map((t, i) => (
              <li key={t.judul} data-muncul style={gaya({ '--tunda': `${i * 90}ms` })}>
                <h3 className="text-[23px] leading-tight font-extrabold">{t.judul}</h3>
                <p className="mt-1.5 text-[17px] leading-relaxed text-[#35557D] max-w-[48ch]">{t.isi}</p>
              </li>
            ))}
          </ul>
        </div>
        <div className="rounded-[32px] bg-[#CDEFFA] overflow-hidden" data-muncul aria-hidden>
          <Image src="/ilustrasi/lp-berdua.png" alt="" width={900} height={900} sizes="(min-width:1024px) 500px, 90vw" className="w-full h-auto -mt-[22%]" />
        </div>
      </section>

      {testimoni.length > 0 && (
        <>
          <Ombak dari="#FFFFFF" ke="#CDEFFA" />
          <section className="bg-[#CDEFFA] pt-10 pb-12 sm:pt-14 sm:pb-16">
            <div className="lp-wadah mb-8" data-muncul>
              <h2 className="lp-h2">Kata mereka di WhatsApp</h2>
              <p className="mt-3 text-[17px] text-[#27496F]">Chat asli dari orang tua dan murid. Tap untuk membaca.</p>
            </div>
            <div className="lp-tali mb-4" style={gaya({ '--tali': '#0B5FC4' })} aria-hidden />
            <Marquee items={testimoni} alt="Testimoni WhatsApp" tinggi="h-[380px] sm:h-[460px]" balik />
            <div className="lp-tali mt-4" style={gaya({ '--tali': '#0B5FC4' })} aria-hidden />
          </section>
          <Ombak dari="#CDEFFA" ke="#FFFFFF" />
        </>
      )}

      {jadwal.length > 0 && (
        <section className="lp-wadah py-14 sm:py-20">
          <div data-muncul>
            <h2 className="lp-h2">Cari jam yang cocok</h2>
            <p className="mt-3 text-[17px] leading-relaxed text-[#35557D] max-w-[60ch]">Latihan bareng Coach Ilham di kolam {new Intl.ListFormat('id').format(kolam)}. Jam yang dicoret sedang penuh.</p>
          </div>
          <div className="mt-8 grid lg:grid-flow-col lg:auto-cols-fr lg:gap-3">
            {jadwal.map((h, i) => (
              <div key={h.hari} data-muncul style={gaya({ '--tunda': `${i * 60}ms` })}
                className="grid grid-cols-[84px_1fr] lg:grid-cols-1 lg:content-start gap-x-4 gap-y-3 py-4 border-t-[3px] border-[#0B5FC4]">
                <h3 className="text-[20px] leading-[1.9] lg:leading-tight font-extrabold">{h.hari}</h3>
                <ul className="flex flex-wrap lg:grid gap-2">
                  {h.jam.map(({ j, buka }) => (
                    <li key={j} className={`h-10 px-3.5 rounded-full flex items-center justify-center text-[15px] font-semibold tabular-nums ${buka ? 'bg-[#CDEFFA]' : 'text-[#5B7596] line-through'}`}>
                      {j}{!buka && <span className="sr-only"> penuh</span>}
                    </li>
                  ))}
                </ul>
              </div>
            ))}
          </div>
        </section>
      )}

      <section className="lp-wadah pt-6 pb-14 sm:pb-20">
        <h2 className="lp-h2" data-muncul>Tiga langkah, langsung nyemplung</h2>
        <div data-gulir className="mt-8">
          <div className="lp-lintasan" aria-hidden>
            <div className="lp-tali absolute inset-x-0 top-4" />
            <div className="lp-lintasan-orang">
              <Image src="/ilustrasi/hero-renang.png" alt="" width={1200} height={624} sizes="270px" className="lp-ayun w-full h-auto" />
            </div>
            <div className="lp-tali absolute inset-x-0 bottom-4" />
          </div>
          <ol className="mt-7 grid sm:grid-cols-3 gap-6 sm:gap-8">
            {LANGKAH.map((l, i) => (
              <li key={l.judul} className="lp-langkah flex gap-4" style={gaya({ '--i': i })}>
                <span className="lp-angka flex-none w-11 h-11 rounded-full bg-[#FFD23F] text-[22px] font-extrabold flex items-center justify-center">{i + 1}</span>
                <div>
                  <h3 className="text-[22px] leading-tight font-extrabold">{l.judul}</h3>
                  <p className="mt-1 text-[16px] leading-relaxed text-[#35557D]">{l.isi}</p>
                </div>
              </li>
            ))}
          </ol>
        </div>
      </section>

      <section className="lp-wadah pb-16 sm:pb-24 grid lg:grid-cols-[1fr_1.5fr] gap-6 lg:gap-16">
        <h2 className="lp-h2" data-muncul>Yang sering ditanya</h2>
        <div className="border-b-2 border-[#D5E3F2]">
          {TANYA.map((q) => (
            <details key={q.t} className="lp-tanya border-t-2 border-[#D5E3F2]">
              <summary>{q.t}<i className="ti ti-plus" aria-hidden /></summary>
              <p className="pb-6 pr-10 text-[17px] leading-relaxed text-[#35557D]">{q.j}</p>
            </details>
          ))}
        </div>
      </section>

      <Ombak dari="#FFFFFF" ke="#0B5FC4" />
      <section className="bg-[#0B5FC4] text-white overflow-hidden" data-ada-tombol>
        <div className="lp-wadah pt-8 sm:pt-12 grid md:grid-cols-[1.2fr_1fr] items-center gap-8">
          <div className="md:pb-16" data-muncul>
            <h2 className="lp-h2 !text-[clamp(42px,6.4vw,76px)] !leading-none">Kolamnya siap. Tinggal nyemplung.</h2>
            <div className="mt-7 flex flex-wrap gap-3">
              <Link href={linkDaftar} className="lp-tombol lp-tombol-kuning">Pilih jadwal latihan</Link>
              {linkWa && <a href={linkWa} target="_blank" rel="noopener" className="lp-tombol lp-tombol-putih"><i className="ti ti-brand-whatsapp text-xl" aria-hidden />Tanya dulu</a>}
            </div>
          </div>
          <div className="relative h-[300px] sm:h-[380px]" aria-hidden>
            <Image src="/ilustrasi/lp-ban.png" alt="" width={760} height={760} sizes="380px" className="lp-ayun absolute bottom-3 left-1/2 -ml-[140px] sm:-ml-[180px] w-[280px] sm:w-[360px] h-auto" />
          </div>
        </div>
        <div className="relative h-[70px] -mt-[70px]" aria-hidden><Gelombang warna="#06306B" tinggi={70} lama={18} /></div>
        <div className="bg-[#06306B] -mt-px h-8" />
      </section>

      <TombolBawah linkWa={linkWa} linkDaftar={linkDaftar} />
    </div>
  )
}
