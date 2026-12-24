'use client'
import { useEffect } from 'react'

// Penggerak animasi landing page. Tanpa JS atau saat "kurangi gerakan" aktif,
// semua isi tetap terlihat karena keadaan awalnya sudah tampil penuh.
export default function Gerak() {
  useEffect(() => {
    if (matchMedia('(prefers-reduced-motion: reduce)').matches) return
    const root = document.querySelector<HTMLElement>('.lp')!

    // Muncul saat masuk layar. Yang sudah terlihat waktu halaman dibuka dibiarkan
    const pengamat = new IntersectionObserver((daftar) => {
      daftar.forEach((d) => {
        if (!d.isIntersecting) return
        d.target.classList.remove('lp-tunggu')
        pengamat.unobserve(d.target)
      })
    }, { rootMargin: '0px 0px -12% 0px' })
    const muncul = Array.from(root.querySelectorAll<HTMLElement>('[data-muncul]'))
    muncul.forEach((el) => {
      if (el.getBoundingClientRect().top < innerHeight) return
      el.classList.add('lp-tunggu')
      pengamat.observe(el)
    })

    // --p = seberapa jauh elemen sudah digulir, 0 sampai 1
    const gulir = Array.from(root.querySelectorAll<HTMLElement>('[data-gulir]'))
    let antre = 0
    const hitung = () => {
      antre = 0
      const t = innerHeight
      gulir.forEach((el) => {
        const r = el.getBoundingClientRect()
        const p = (t * 0.88 - r.top) / (t * 0.5 + r.height * 0.5)
        el.style.setProperty('--p', Math.min(1, Math.max(0, p)).toFixed(3))
      })
    }
    const minta = () => { if (!antre) antre = requestAnimationFrame(hitung) }
    hitung()
    addEventListener('scroll', minta, { passive: true })
    addEventListener('resize', minta)

    return () => {
      pengamat.disconnect()
      cancelAnimationFrame(antre)
      removeEventListener('scroll', minta)
      removeEventListener('resize', minta)
      muncul.forEach((el) => el.classList.remove('lp-tunggu'))
      gulir.forEach((el) => el.style.removeProperty('--p'))
    }
  }, [])
  return null
}
