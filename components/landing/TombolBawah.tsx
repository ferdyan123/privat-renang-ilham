'use client'
import { useEffect, useState } from 'react'
import Link from 'next/link'

// Tombol daftar yang nempel di bawah layar HP, di antara bagian pembuka dan penutup
export default function TombolBawah({ linkWa, linkDaftar }: { linkWa: string; linkDaftar: string }) {
  const [tampil, setTampil] = useState(false)
  useEffect(() => {
    const terlihat = new Set<Element>()
    const io = new IntersectionObserver((d) => {
      d.forEach((x) => (x.isIntersecting ? terlihat.add(x.target) : terlihat.delete(x.target)))
      setTampil(terlihat.size === 0)
    })
    document.querySelectorAll('[data-ada-tombol]').forEach((el) => io.observe(el))
    return () => io.disconnect()
  }, [])
  return (
    <div className={`lp-bawah sm:hidden ${tampil ? '' : 'lp-bawah-sembunyi'}`} inert={tampil ? undefined : ('' as any)}>
      <Link href={linkDaftar} className="lp-tombol lp-tombol-kuning flex-1">Pilih jadwal latihan</Link>
      {linkWa && (
        <a href={linkWa} target="_blank" rel="noopener" aria-label="Tanya lewat WhatsApp" className="lp-tombol lp-tombol-putih !px-0 w-[52px]">
          <i className="ti ti-brand-whatsapp text-[22px]" aria-hidden />
        </a>
      )}
    </div>
  )
}
