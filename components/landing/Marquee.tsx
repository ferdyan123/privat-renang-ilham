'use client'
import { useEffect, useRef, useState } from 'react'
import type { LpMedia } from '@/lib/supabase'

// Baris gambar yang jalan sendiri ke samping. Berhenti saat disentuh/di-hover,
// tap gambar untuk lihat ukuran penuh.
export default function Marquee({ items, alt, tinggi, balik = false, detik = 6 }: {
  items: LpMedia[]; alt: string; tinggi: string; balik?: boolean; detik?: number
}) {
  const [buka, setBuka] = useState<LpMedia | null>(null)
  const dialog = useRef<HTMLDialogElement>(null)

  useEffect(() => { if (buka) dialog.current?.showModal() }, [buka])

  // Satu putaran harus lebih lebar dari layar, jadi isi yang sedikit diulang
  const ulang = Math.max(1, Math.ceil(10 / items.length))
  const putaran = Array.from({ length: ulang }, () => items).flat()

  return (
    <>
      <div className="lp-marquee" style={{ ['--durasi' as any]: `${putaran.length * detik}s` }}>
        <div className={`lp-track ${balik ? 'lp-balik' : ''}`}>
          {[0, 1].map((salinan) => (
            <ul key={salinan} className="flex flex-shrink-0 gap-4 pr-4" aria-hidden={salinan === 1}>
              {putaran.map((m, i) => {
                const kembar = salinan === 1 || i >= items.length
                return (
                  <li key={i} className="flex-shrink-0" aria-hidden={kembar}>
                    <button onClick={() => setBuka(m)} tabIndex={kembar ? -1 : 0}
                      aria-label={`Perbesar: ${m.keterangan || alt}`}
                      className={`block ${tinggi} rounded-2xl overflow-hidden bg-white/20 focus-visible:outline focus-visible:outline-[3px] focus-visible:outline-offset-2 focus-visible:outline-[#F08A3C]`}
                      style={{ aspectRatio: Math.min(1.8, Math.max(0.52, m.lebar / m.tinggi)) }}>
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img src={m.url} alt={kembar ? '' : m.keterangan || alt} loading="lazy" draggable={false}
                        className="w-full h-full object-cover object-top" />
                    </button>
                  </li>
                )
              })}
            </ul>
          ))}
        </div>
      </div>

      <dialog ref={dialog} onClose={() => setBuka(null)} onClick={() => dialog.current?.close()}
        className="lp-dialog" aria-label={buka?.keterangan || alt}>
        {buka && (
          <figure>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={buka.url} alt={buka.keterangan || alt} className="max-w-[92vw] max-h-[80dvh] rounded-xl mx-auto" />
            {buka.keterangan && <figcaption className="text-white text-center text-[14px] mt-3">{buka.keterangan}</figcaption>}
          </figure>
        )}
        <button className="block mx-auto mt-4 h-11 px-5 rounded-full bg-white text-[#0C447C] text-[14px] font-semibold">Tutup</button>
      </dialog>
    </>
  )
}
