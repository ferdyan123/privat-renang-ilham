'use client'
import { useEffect, useRef, useState } from 'react'

const TOPI = ['#F26B1D', '#FFFFFF', '#E8486B', '#8B5CF6', '#22B07D']

// Posisi murid di kolam (dilihat dari atas) untuk 1 sampai 5 orang
const POSISI: Record<number, [number, number][]> = {
  1: [[240, 235]],
  2: [[165, 235], [315, 235]],
  3: [[120, 230], [240, 255], [360, 230]],
  4: [[90, 225], [190, 255], [290, 255], [390, 225]],
  5: [[75, 215], [155, 260], [240, 235], [325, 260], [405, 215]],
}

const Orang = ({ topi, besar = 1 }: { topi: string; besar?: number }) => (
  <g transform={`scale(${besar})`}>
    <circle r="42" className="lp-riak" />
    <path d="M-34 10C-30-6-14-8 0-8S30-6 34 10" fill="none" stroke="#F3B793" strokeWidth="13" strokeLinecap="round" />
    <circle r="19" cy="-2" fill={topi} stroke="#06306B" strokeWidth="3" />
    <path d="M-17-9Q0-17 17-9" fill="none" stroke="#06306B" strokeWidth="3" />
  </g>
)

export function useAngkaJalan(tujuan: number) {
  const [n, setN] = useState(tujuan)
  const kini = useRef(tujuan)
  useEffect(() => {
    const awal = kini.current
    if (awal === tujuan) return
    if (matchMedia('(prefers-reduced-motion: reduce)').matches) { kini.current = tujuan; setN(tujuan); return }
    let raf = 0
    const t0 = performance.now()
    const jalan = (t: number) => {
      const p = Math.min(1, Math.max(0, (t - t0) / 420))
      kini.current = p === 1 ? tujuan : Math.round((awal + (tujuan - awal) * (1 - (1 - p) ** 3)) / 1000) * 1000
      setN(kini.current)
      if (p < 1) raf = requestAnimationFrame(jalan)
    }
    raf = requestAnimationFrame(jalan)
    // Pengaman: harga akhir tetap tampil walau animasinya dijeda browser
    const pasti = setTimeout(() => { cancelAnimationFrame(raf); kini.current = tujuan; setN(tujuan) }, 480)
    return () => { cancelAnimationFrame(raf); clearTimeout(pasti) }
  }, [tujuan])
  return n
}

// Kolam dilihat dari atas. Murid bergerak ke posisinya tiap jumlahnya berubah
export function Kolam({ jumlah, dewasa }: { jumlah: number; dewasa: boolean }) {
  return (
    <svg viewBox="0 0 480 320" className="block w-full h-auto" role="img"
      aria-label={`Kolam dilihat dari atas: satu coach dan ${jumlah} murid`}>
      <rect width="480" height="320" fill="#1C9AD6" />
      <g className="lp-kilau" stroke="#5CC8EE" strokeWidth="4" strokeLinecap="round" fill="none">
        <path d="M-40 60q30-16 60 0t60 0M150 40q30-16 60 0t60 0M370 96q30-16 60 0t60 0M20 170q30-16 60 0t60 0M330 180q30-16 60 0t60 0M-20 296q30-16 60 0t60 0M210 304q30-16 60 0t60 0" />
      </g>
      <path d="M0 14H480" stroke="#fff" strokeWidth="9" strokeDasharray="26 5 26 5 26 34" />
      <path d="M88 14H480" stroke="#F26B1D" strokeWidth="9" strokeDasharray="29 93" />
      <g transform="translate(240 98)">
        <Orang topi="#FFD23F" besar={1.25} />
        <text y="-36" textAnchor="middle" className="lp-svg-teks">Coach</text>
      </g>
      {TOPI.map((topi, i) => {
        const ada = i < jumlah
        const [x, y] = POSISI[jumlah][i] ?? [240, 380]
        return (
          <g key={topi} className="lp-murid" style={{ transform: `translate(${x}px, ${y}px) scale(${ada ? 1 : 0.4})`, opacity: ada ? 1 : 0, transitionDelay: `${i * 45}ms` }}>
            <Orang topi={topi} besar={dewasa ? 1.25 : 0.95} />
          </g>
        )
      })}
    </svg>
  )
}
