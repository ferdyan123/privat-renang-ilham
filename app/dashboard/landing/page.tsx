'use client'
import { useEffect, useState } from 'react'
import {
  getLpMedia, getLpSetting, updateLpSetting, uploadLpMedia, updateLpMedia, deleteLpMedia,
  DEFAULT_LP_SETTING, LpJenis, LpMedia, LpSetting,
} from '@/lib/supabase'
import { showToast } from '@/components/ui/Toast'
import { segarkanLandingPage } from './actions'

const JENIS: { key: LpJenis; label: string; hint: string }[] = [
  { key: 'foto', label: 'Foto latihan', hint: 'Foto suasana latihan di kolam. Pastikan orang tua sudah mengizinkan foto anaknya ditampilkan.' },
  { key: 'testimoni', label: 'Testimoni WA', hint: 'Screenshot chat WhatsApp. Tutup dulu nomor HP dan nama lengkap sebelum upload.' },
]

const LABEL = 'text-[12px] font-medium text-text-muted block mb-1.5'
const INPUT = 'w-full border border-border rounded-md px-3 py-2 text-[13px] text-text bg-bg focus:outline-none focus:border-blue focus:ring-2 focus:ring-blue/15'

// Kecilin foto di HP dulu biar upload cepat & landing page ringan
const kecilkan = async (file: File, maks = 1600) => {
  const src = URL.createObjectURL(file)
  try {
    const img = new Image()
    img.src = src
    await img.decode()
    const skala = Math.min(1, maks / Math.max(img.naturalWidth, img.naturalHeight))
    const lebar = Math.round(img.naturalWidth * skala)
    const tinggi = Math.round(img.naturalHeight * skala)
    const canvas = document.createElement('canvas')
    canvas.width = lebar
    canvas.height = tinggi
    const ctx = canvas.getContext('2d')!
    ctx.fillStyle = '#fff'
    ctx.fillRect(0, 0, lebar, tinggi)
    ctx.drawImage(img, 0, 0, lebar, tinggi)
    const blob = await new Promise<Blob | null>((r) => canvas.toBlob(r, 'image/jpeg', 0.84))
    if (!blob) throw new Error('gagal diproses')
    return { blob, lebar, tinggi }
  } catch {
    throw new Error(`${file.name} tidak bisa dibaca, pakai JPG atau PNG`)
  } finally { URL.revokeObjectURL(src) }
}

export default function AturLandingPage() {
  const [media, setMedia] = useState<LpMedia[]>([])
  const [setting, setSetting] = useState<LpSetting>(DEFAULT_LP_SETTING)
  const [tab, setTab] = useState<LpJenis>('foto')
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [progres, setProgres] = useState('')
  const [sibuk, setSibuk] = useState(false)

  const load = async () => {
    try {
      const [m, s] = await Promise.all([getLpMedia(), getLpSetting()])
      setMedia(m); setSetting(s); setError('')
    } catch (e: any) {
      setError(e?.code === 'PGRST205' || e?.code === '42P01'
        ? 'Tabel landing page belum dibuat. Jalankan isi file supabase/landing-page.sql di Supabase → SQL Editor, lalu muat ulang halaman ini.'
        : 'Gagal memuat data: ' + e?.message)
    } finally { setLoading(false) }
  }
  useEffect(() => { load() }, [])

  const muatMedia = async () => setMedia(await getLpMedia())

  const jalankan = async (aksi: () => Promise<void>, sukses?: string) => {
    setSibuk(true)
    try { await aksi(); await segarkanLandingPage(); if (sukses) showToast(sukses, 'success') }
    catch (e: any) { showToast('Gagal: ' + e?.message, 'error') }
    finally { setSibuk(false) }
  }

  const list = media.filter((m) => m.jenis === tab)
  const aktif = JENIS.find((j) => j.key === tab)!

  const upload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(e.target.files ?? [])
    e.target.value = ''
    if (!files.length) return
    setSibuk(true)
    let urutan = Math.max(0, ...list.map((m) => m.urutan))
    let berhasil = 0
    const gagal: string[] = []
    for (let i = 0; i < files.length; i++) {
      setProgres(`Mengupload ${i + 1} dari ${files.length}`)
      try { await uploadLpMedia(tab, await kecilkan(files[i]), ++urutan); berhasil++ }
      catch (err: any) { gagal.push(err?.message ?? files[i].name) }
    }
    try { await muatMedia(); await segarkanLandingPage() } catch {}
    setProgres(''); setSibuk(false)
    if (gagal.length) showToast(`${berhasil} berhasil, ${gagal.length} gagal: ${gagal[0]}`, 'error')
    else showToast(`${berhasil} gambar diupload`, 'success')
  }

  const geser = (i: number, arah: -1 | 1) => jalankan(async () => {
    const baru = [...list]
    ;[baru[i], baru[i + arah]] = [baru[i + arah], baru[i]]
    // Tulis ulang nomor yang berubah saja, jadi urutan kembar pun tetap beres
    await Promise.all(baru.map((m, n) => m.urutan === n + 1 ? null : updateLpMedia(m.id, { urutan: n + 1 })))
    await muatMedia()
  })

  const simpanKeterangan = (m: LpMedia, isi: string) => {
    const keterangan = isi.trim() || null
    if (keterangan === m.keterangan) return
    jalankan(async () => { await updateLpMedia(m.id, { keterangan }); await muatMedia() }, 'Keterangan disimpan')
  }

  const hapus = (m: LpMedia) => {
    if (!confirm('Hapus gambar ini dari landing page? Tidak bisa dikembalikan.')) return
    jalankan(async () => { await deleteLpMedia(m); await muatMedia() }, 'Gambar dihapus')
  }

  const simpanSetting = () => {
    const nomor = setting.nomor_wa.replace(/\D/g, '')
    if (nomor && (nomor.length < 9 || nomor.length > 15)) return showToast('Nomor WA belum benar', 'error')
    jalankan(() => updateLpSetting({ ...setting, nomor_wa: nomor }), 'Teks landing page disimpan')
  }

  if (loading) return (
    <div className="text-center py-10 text-text-muted text-sm">
      <i className="ti ti-loader-2 text-2xl block mb-2 animate-spin" />Memuat...
    </div>
  )

  if (error) return (
    <div className="max-w-[720px] mx-auto bg-yellow/10 border border-yellow/30 rounded-lg p-4 text-[13px] text-text leading-relaxed">
      {error}
    </div>
  )

  return (
    <div className="max-w-[720px] mx-auto flex flex-col gap-5">
      <div className="flex items-center justify-between gap-3">
        <p className="text-[13px] text-text-muted">Perubahan di sini langsung muncul di landing page.</p>
        <a href="/les" target="_blank"
          className="flex-shrink-0 flex items-center gap-1.5 border border-border rounded-md px-3 py-2 text-[13px] font-medium text-blue hover:bg-blue-light">
          <i className="ti ti-external-link" />Lihat LP
        </a>
      </div>

      <section className="bg-bg border border-border rounded-lg p-4 shadow-sm">
        <div className="flex gap-2 mb-3">
          {JENIS.map((j) => (
            <button key={j.key} onClick={() => setTab(j.key)} aria-pressed={tab === j.key}
              className={`flex-1 py-2 rounded-md border text-[13px] font-medium ${
                tab === j.key ? 'border-blue bg-blue-light text-blue' : 'border-border text-text-muted hover:text-text'
              }`}>
              {j.label} ({media.filter((m) => m.jenis === j.key).length})
            </button>
          ))}
        </div>
        <p className="text-[12px] text-text-muted leading-relaxed mb-3">{aktif.hint}</p>

        <label className={`flex items-center justify-center gap-2 border-2 border-dashed border-border rounded-md py-5 text-[13px] font-medium text-blue focus-within:border-blue ${
          sibuk ? 'opacity-60' : 'cursor-pointer hover:border-blue hover:bg-blue-light/50'
        }`}>
          <input type="file" accept="image/*" multiple onChange={upload} disabled={sibuk} className="sr-only" />
          <i className={`ti ${progres ? 'ti-loader-2 animate-spin' : 'ti-upload'} text-lg`} />
          {progres || 'Pilih gambar, bisa beberapa sekaligus'}
        </label>

        {list.length === 0 ? (
          <p className="text-center text-[13px] text-text-muted py-8">
            Belum ada {aktif.label.toLowerCase()}. Bagian ini disembunyikan di landing page sampai ada isinya.
          </p>
        ) : (
          <ul className="grid grid-cols-2 sm:grid-cols-3 gap-3 mt-4">
            {list.map((m, i) => (
              <li key={m.id} className="border border-border rounded-md overflow-hidden flex flex-col">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={m.url} alt={m.keterangan ?? aktif.label} loading="lazy"
                  className={`w-full h-40 bg-bg-2 ${tab === 'foto' ? 'object-cover' : 'object-contain'} ${m.tampil ? '' : 'opacity-35'}`} />
                <input defaultValue={m.keterangan ?? ''} placeholder="Keterangan (opsional)" maxLength={80} aria-label="Keterangan"
                  onBlur={(e) => simpanKeterangan(m, e.target.value)}
                  className="border-t border-border px-2.5 py-2 text-[12px] text-text bg-bg focus:outline-none focus:bg-blue-light/50" />
                <div className="flex border-t border-border text-text-muted">
                  {[
                    { icon: 'ti-arrow-left', label: 'Geser ke depan', aksi: () => geser(i, -1), mati: i === 0 },
                    { icon: 'ti-arrow-right', label: 'Geser ke belakang', aksi: () => geser(i, 1), mati: i === list.length - 1 },
                    { icon: m.tampil ? 'ti-eye' : 'ti-eye-off', label: m.tampil ? 'Sembunyikan' : 'Tampilkan', mati: false,
                      aksi: () => jalankan(async () => { await updateLpMedia(m.id, { tampil: !m.tampil }); await muatMedia() }) },
                    { icon: 'ti-trash', label: 'Hapus', aksi: () => hapus(m), mati: false },
                  ].map((b) => (
                    <button key={b.icon} onClick={b.aksi} disabled={sibuk || b.mati} title={b.label} aria-label={b.label}
                      className={`flex-1 h-10 hover:bg-bg-2 disabled:opacity-30 ${b.icon === 'ti-trash' ? 'text-red' : ''}`}>
                      <i className={`ti ${b.icon} text-base`} />
                    </button>
                  ))}
                </div>
              </li>
            ))}
          </ul>
        )}
      </section>

      <section className="bg-bg border border-border rounded-lg p-4 shadow-sm flex flex-col gap-4">
        <h2 className="text-[14px] font-semibold text-text">Teks dan kontak</h2>
        <div>
          <label htmlFor="lp-judul" className={LABEL}>Judul utama</label>
          <input id="lp-judul" value={setting.judul} maxLength={80} className={INPUT}
            onChange={(e) => setSetting({ ...setting, judul: e.target.value })} />
        </div>
        <div>
          <label htmlFor="lp-sub" className={LABEL}>Penjelasan singkat</label>
          <textarea id="lp-sub" value={setting.subjudul} maxLength={240} rows={3} className={INPUT}
            onChange={(e) => setSetting({ ...setting, subjudul: e.target.value })} />
        </div>
        <div>
          <label htmlFor="lp-wa" className={LABEL}>Nomor WA untuk calon murid</label>
          <input id="lp-wa" value={setting.nomor_wa} inputMode="tel" placeholder="08xxxxxxxxxx" className={INPUT}
            onChange={(e) => setSetting({ ...setting, nomor_wa: e.target.value })} />
          <p className="text-[12px] text-text-muted mt-1.5">Kalau kosong, tombol WhatsApp tidak ditampilkan.</p>
        </div>
        <button onClick={simpanSetting} disabled={sibuk}
          className="w-full bg-blue text-white rounded-md py-2.5 text-[14px] font-semibold hover:bg-blue-dark disabled:opacity-50">
          Simpan teks
        </button>
      </section>
    </div>
  )
}
