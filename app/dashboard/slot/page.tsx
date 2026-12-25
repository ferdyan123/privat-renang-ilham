'use client'
import { useEffect, useState, Suspense } from 'react'
import { useSearchParams, useRouter } from 'next/navigation'
import { getSlotDariJadwal, setSlotPenuh, setSlotTersedia, setSlotKuota, getPemilikSuggestions, getHargaSetting, updateHargaSetting, SlotInfo } from '@/lib/supabase'
import { PEMILIK_TETAP, COACH_LIST, HargaSetting, DEFAULT_HARGA_SETTING, formatRibuan, parseRibuan } from '@/lib/utils'
import { showToast } from '@/components/ui/Toast'

// Grup input harga: 1 kartu per paket biar jelas ini harga buat apa
const HARGA_GROUP: { judul: string; ket: string; fields: [string, string][] }[] = [
  { judul: 'Semi Privat', ket: 'maks 4 anak', fields: [['semi_privat_normal', 'Normal'], ['semi_privat_abk', 'ABK']] },
  { judul: 'Eksklusif', ket: 'sesi 1-on-1', fields: [['eksklusif_normal', 'Normal'], ['eksklusif_abk', 'ABK']] },
  { judul: 'Adik Kakak', ket: 'harga per anak', fields: [['adik_kakak_normal', 'Normal'], ['adik_kakak_abk', 'ABK']] },
  { judul: 'Dewasa', ket: 'Eksklusif, satu harga', fields: [['dewasa_eksklusif', 'Eksklusif']] },
]

export default function SlotPage() {
  return (
    <Suspense fallback={null}>
      <SlotPageContent />
    </Suspense>
  )
}

function SlotPageContent() {
  const searchParams = useSearchParams()
  const router = useRouter()
  // Tab coach dari URL: ?coach=ilham | riska (default ilham)
  const coachParam = (searchParams.get('coach') || 'ilham').toLowerCase()
  const coachAktif = COACH_LIST.find((c) => c.toLowerCase() === coachParam) ?? COACH_LIST[0]
  const [kolamAktif, setKolamAktif] = useState('')
  const gantiCoach = (c: string) => router.replace(`/dashboard/slot?coach=${c.toLowerCase()}`, { scroll: false })

  const [slots, setSlots] = useState<SlotInfo[]>([])
  const [loading, setLoading] = useState(true)
  const [generatedLink, setGeneratedLink] = useState('')
  const [toggling, setToggling] = useState<string | null>(null)
  const [kuotaInput, setKuotaInput] = useState<Record<string, string>>({})

  // Pemilik rekening tujuan buat link pendaftaran yang di-generate
  const [pemilikPilihan, setPemilikPilihan] = useState<string>('Ilham')
  const [pakaiCustom, setPakaiCustom] = useState(false)
  const [customInput, setCustomInput] = useState('')
  const [pemilikSuggestions, setPemilikSuggestions] = useState<string[]>([])

  // Setting harga (admin-editable, tersimpan di Supabase)
  const [hargaSetting, setHargaSetting] = useState<HargaSetting>(DEFAULT_HARGA_SETTING)
  const [hargaForm, setHargaForm] = useState<Record<string, string>>({})
  const [savingHarga, setSavingHarga] = useState(false)
  const [hargaBerubah, setHargaBerubah] = useState(false)

  const loadHarga = async () => {
    try {
      const s = await getHargaSetting()
      setHargaSetting(s)
      setHargaForm({
        semi_privat_normal: formatRibuan(s.semi_privat_normal),
        semi_privat_abk: formatRibuan(s.semi_privat_abk),
        eksklusif_normal: formatRibuan(s.eksklusif_normal),
        eksklusif_abk: formatRibuan(s.eksklusif_abk),
        adik_kakak_normal: formatRibuan(s.adik_kakak_normal),
        adik_kakak_abk: formatRibuan(s.adik_kakak_abk),
        dewasa_eksklusif: formatRibuan(s.dewasa_eksklusif),
      })
      setHargaBerubah(false)
    } catch { showToast('Gagal load setting harga', 'error') }
  }

  const ubahHargaForm = (key: string, val: string) => {
    setHargaForm(prev => ({ ...prev, [key]: formatRibuan(val) }))
    setHargaBerubah(true)
  }

  const simpanHarga = async () => {
    setSavingHarga(true)
    try {
      const next: HargaSetting = {
        semi_privat_normal: parseRibuan(hargaForm.semi_privat_normal),
        semi_privat_abk: parseRibuan(hargaForm.semi_privat_abk),
        eksklusif_normal: parseRibuan(hargaForm.eksklusif_normal),
        eksklusif_abk: parseRibuan(hargaForm.eksklusif_abk),
        adik_kakak_normal: parseRibuan(hargaForm.adik_kakak_normal),
        adik_kakak_abk: parseRibuan(hargaForm.adik_kakak_abk),
        dewasa_eksklusif: parseRibuan(hargaForm.dewasa_eksklusif),
      }
      await updateHargaSetting(next)
      setHargaSetting(next)
      setHargaBerubah(false)
      showToast('Harga tersimpan ✓ Berlaku buat pendaftaran baru mulai sekarang', 'success')
    } catch (e: any) { showToast('Gagal simpan harga: ' + e?.message, 'error') }
    finally { setSavingHarga(false) }
  }

  const load = async () => {
    setLoading(true)
    try { setSlots(await getSlotDariJadwal()) }
    catch (e: any) { showToast('Gagal load slot: ' + e?.message, 'error') }
    finally { setLoading(false) }
  }

  useEffect(() => {
    load()
    getPemilikSuggestions().then(setPemilikSuggestions).catch(() => {})
    loadHarga()
  }, [])

  const slotKey = (slot: SlotInfo) => `${slot.hari}__${slot.jam_mulai}__${slot.kolam}__${slot.coach}`

  const updateLokal = (slot: SlotInfo, next: Partial<SlotInfo>) => {
    setSlots(prev => prev.map(s =>
      s.hari === slot.hari && s.jam_mulai === slot.jam_mulai && s.kolam === slot.kolam && s.coach === slot.coach
        ? { ...s, ...next } : s
    ))
  }

  // Toggle tombol Tersedia ↔ Penuh
  const toggleStatus = async (slot: SlotInfo) => {
    const key = slotKey(slot)
    setToggling(key)
    try {
      if (slot.status === 'tersedia') {
        // Klik jadi Penuh → kuota otomatis 0
        await setSlotPenuh(slot.hari, slot.jam_mulai, slot.kolam, slot.coach)
        updateLokal(slot, { status: 'penuh', kuota: 0 })
        showToast(`${slot.kolam} ${slot.hari} ${slot.jam_mulai} → Penuh`, 'success')
      } else {
        // Klik jadi Tersedia → kuota default 1 (bisa diubah manual di angka kuota)
        const kuotaBaru = 1
        await setSlotTersedia(slot.hari, slot.jam_mulai, slot.kolam, slot.coach, kuotaBaru)
        updateLokal(slot, { status: 'tersedia', kuota: kuotaBaru })
        showToast(`${slot.kolam} ${slot.hari} ${slot.jam_mulai} → Tersedia`, 'success')
      }
    } catch (e: any) { showToast('Gagal update: ' + e?.message, 'error') }
    finally { setToggling(null) }
  }

  // Ubah angka kuota (dari tombol +/- atau ketik manual)
  const ubahKuota = async (slot: SlotInfo, kuotaBaru: number) => {
    const key = slotKey(slot)
    const final = Math.max(0, kuotaBaru)
    setToggling(key)
    try {
      await setSlotKuota(slot.hari, slot.jam_mulai, slot.kolam, slot.coach, final)
      updateLokal(slot, { kuota: final, status: final > 0 ? 'tersedia' : 'penuh' })
      setKuotaInput(prev => ({ ...prev, [key]: String(final) }))
    } catch (e: any) { showToast('Gagal update kuota: ' + e?.message, 'error') }
    finally { setToggling(null) }
  }

  const generateLink = () => {
    const pemilikFinal = pakaiCustom ? customInput.trim() : pemilikPilihan
    if (pakaiCustom && !pemilikFinal) {
      showToast('Isi dulu nama pemiliknya', 'error')
      return
    }
    const appUrl = process.env.NEXT_PUBLIC_APP_URL || window.location.origin
    // Buka landing page dulu, tombol daftarnya meneruskan pemilik ke form
    const link = `${appUrl}/les?pemilik=${encodeURIComponent(pemilikFinal)}`
    setGeneratedLink(link)
    showToast('Link berhasil dibuat ✓', 'success')
  }

  const copyLink = () => {
    navigator.clipboard.writeText(generatedLink)
      .then(() => showToast('Link disalin ✓', 'success'))
  }

  // Group by kolam
  const slotsCoach = slots.filter(s => s.coach === coachAktif)
  const grouped = slotsCoach.reduce<Record<string, SlotInfo[]>>((acc, s) => {
    acc[s.kolam] = acc[s.kolam] ? [...acc[s.kolam], s] : [s]
    return acc
  }, {})

  // Kolam terpilih; kalau belum dipilih / tidak ada di coach ini → kolam pertama yang punya data
  const daftarKolam = Object.keys(grouped)
  const kolamTampil = daftarKolam.includes(kolamAktif) ? kolamAktif : (daftarKolam[0] ?? '')

  const tersediaCount = slots.filter(s => s.status === 'tersedia').length
  const penuhCount = slots.filter(s => s.status === 'penuh').length

  return (
    <div className="max-w-[720px] mx-auto">

      {/* Info cara kerja */}
      <div className="bg-blue-light border border-blue/20 rounded-lg px-4 py-3 mb-4 text-[12px] text-blue">
        <div className="font-semibold mb-1 flex items-center gap-1.5">
          <i className="ti ti-info-circle text-sm" />Cara kerja Tab Slot
        </div>
        <div className="text-blue/70 leading-relaxed">
          Slot jadwal diambil otomatis dari data sesi di tab <strong>Jadwal</strong> — deduplikasi berdasarkan hari + jam + kolam yang sama.
          Klik tombol untuk toggle <strong>Tersedia ↔ Penuh</strong>. Jadwal penuh tetap muncul di form pendaftaran tapi tidak bisa dipilih orang tua.
        </div>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-3 gap-2 mb-4">
        <div className="bg-bg border border-border rounded-md px-3 py-2 text-center">
          <div className="text-[18px] font-bold text-text">{slots.length}</div>
          <div className="text-[11px] text-text-muted">Total slot</div>
        </div>
        <div className="bg-green/10 border border-green/20 rounded-md px-3 py-2 text-center">
          <div className="text-[18px] font-bold text-green">{tersediaCount}</div>
          <div className="text-[11px] text-text-muted">Tersedia</div>
        </div>
        <div className="bg-red/10 border border-red/20 rounded-md px-3 py-2 text-center">
          <div className="text-[18px] font-bold text-red">{penuhCount}</div>
          <div className="text-[11px] text-text-muted">Penuh</div>
        </div>
      </div>

      {/* Atur Harga — admin-editable, kesimpen persist di Supabase */}
      <div className="bg-bg border border-border rounded-lg px-4 py-3 mb-4">
        <div className="text-[13px] font-bold text-text mb-2 flex items-center gap-1.5">
          <i className="ti ti-tag text-sm" />Atur Harga (per 4x/bulan)
        </div>
        <div className="text-[11px] text-text-muted mb-3">
          Harga ini yang dipakai form pendaftaran. Kalau diubah, murid yang <strong>udah kadung daftar tetap kekunci</strong> di harga lama —
          cuma pendaftaran baru yang kena harga terbaru. 8x/bulan otomatis 2× lipat dari harga ini.
        </div>

        <div className="border border-border rounded-lg overflow-hidden">
          {/* Judul kolom sekali saja di atas */}
          <div className="grid grid-cols-[minmax(0,1fr)_88px_88px] gap-2 items-center pl-[15px] pr-3 py-1.5 bg-bg-2 border-b border-border">
            <span className="text-[10.5px] font-semibold text-text-muted uppercase tracking-wide">Paket · Rp</span>
            <span className="justify-self-center px-1.5 py-0.5 rounded text-[10px] font-bold uppercase tracking-wide bg-blue-light text-blue">Normal</span>
            <span className="justify-self-center px-1.5 py-0.5 rounded text-[10px] font-bold uppercase tracking-wide bg-yellow/10 text-yellow">ABK</span>
          </div>
          {HARGA_GROUP.map((g) => (
            <div key={g.judul}
              className="grid grid-cols-[minmax(0,1fr)_88px_88px] gap-2 items-center pl-3 pr-3 py-2 border-l-[3px] border-l-blue border-b border-b-border last:border-b-0">
              <div className="min-w-0">
                <div className="text-[12.5px] font-bold text-text leading-tight">{g.judul}</div>
                <div className="text-[10px] text-text-muted truncate">{g.ket}</div>
              </div>
              {g.fields.map(([key, label]) => (
                <input key={key}
                  id={`harga-${key}`}
                  aria-label={`${g.judul} ${label}`}
                  value={hargaForm[key] ?? ''}
                  onChange={(e) => ubahHargaForm(key, e.target.value)}
                  inputMode="numeric"
                  placeholder="0"
                  className={`w-full min-w-0 border border-border rounded-md px-2 py-1.5 text-[12.5px] text-right text-text focus:outline-none focus:border-blue ${g.fields.length === 1 ? 'col-span-2' : ''}`}
                />
              ))}
            </div>
          ))}
        </div>

        <div className="text-[10.5px] text-text-muted mt-2.5">
          Adik Kakak dapat potongan flat <strong>Rp 100.000/anak</strong> (2–5 anak). Contoh: 2 anak @Rp500rb = harusnya 1jt, jadi Rp800rb.
        </div>

        <button onClick={simpanHarga} disabled={savingHarga || !hargaBerubah}
          className="w-full mt-3 bg-[#185FA5] text-white rounded-md py-2 text-[13px] font-semibold hover:bg-[#0C447C] transition-all disabled:opacity-40 flex items-center justify-center gap-2">
          {savingHarga ? <i className="ti ti-loader-2 animate-spin text-base" /> : <i className="ti ti-device-floppy text-base" />}
          {hargaBerubah ? 'Simpan Harga' : 'Tersimpan'}
        </button>
      </div>

      {/* Pemilik rekening tujuan link pendaftaran */}
      <div className="bg-bg border border-border rounded-lg px-4 py-3 mb-4">
        <div className="text-[13px] font-bold text-text mb-2 flex items-center gap-1.5">
          <i className="ti ti-building-bank text-sm" />Pemilik Rekening (buat Link Pendaftaran)
        </div>
        <div className="text-[11px] text-text-muted mb-2.5">
          Pilihan ini nentuin rekening yang muncul ke orang tua pas daftar, dan ikut kesimpen ke data muridnya.
        </div>
        <div className="flex flex-wrap gap-2">
          {PEMILIK_TETAP.map(p => (
            <button key={p} onClick={() => { setPemilikPilihan(p); setPakaiCustom(false) }}
              className={`px-3.5 py-1.5 rounded-md text-[12px] font-semibold border transition-colors ${
                !pakaiCustom && pemilikPilihan === p
                  ? 'bg-blue text-white border-blue'
                  : 'bg-bg border-border text-text-muted hover:border-blue/40'}`}>
              {p}
            </button>
          ))}
          <button onClick={() => setPakaiCustom(true)}
            className={`px-3.5 py-1.5 rounded-md text-[12px] font-semibold border transition-colors ${
              pakaiCustom ? 'bg-blue text-white border-blue' : 'bg-bg border-border text-text-muted hover:border-blue/40'}`}>
            <i className="ti ti-pencil text-[11px] mr-1" />Ketik sendiri
          </button>
        </div>

        {pakaiCustom && (
          <div className="mt-2.5">
            <input value={customInput} onChange={e => setCustomInput(e.target.value)}
              placeholder="Contoh: Ferdy"
              className="w-full px-3 py-2 rounded-md border border-border text-[13px] focus:outline-none focus:border-blue" />
            {pemilikSuggestions.length > 0 && (
              <div className="flex flex-wrap gap-1.5 mt-2">
                {pemilikSuggestions.map(s => (
                  <button key={s} onClick={() => setCustomInput(s)}
                    className="px-2.5 py-1 rounded-full text-[11px] font-medium bg-blue-light text-blue border border-blue/20 hover:bg-blue/10">
                    {s}
                  </button>
                ))}
              </div>
            )}
          </div>
        )}
      </div>

      {loading && (
        <div className="text-center py-12 text-text-muted text-sm">
          <i className="ti ti-loader-2 text-3xl block mb-2 animate-spin" />Memuat dari data jadwal...
        </div>
      )}

      {!loading && slots.length === 0 && (
        <div className="text-center py-12 text-text-muted">
          <i className="ti ti-calendar-off text-4xl block mb-2 opacity-40" />
          <p className="text-sm font-medium">Belum ada slot jadwal</p>
          <p className="text-[12px] mt-1">Tambahkan sesi di tab <strong>Jadwal</strong> dulu, nanti akan muncul otomatis di sini.</p>
        </div>
      )}

      {/* Tab coach */}
      <div className="flex gap-1 mb-3 bg-bg border border-border rounded-xl p-1">
        {COACH_LIST.map((c) => (
          <button key={c} onClick={() => gantiCoach(c)}
            className={`flex-1 flex items-center justify-center gap-1.5 py-2 rounded-lg text-[13px] font-semibold transition-all ${coachAktif === c ? 'bg-[#185FA5] text-white shadow' : 'text-text-muted hover:text-text'}`}>
            <i className="ti ti-user text-base" />Coach {c}
          </button>
        ))}
      </div>

      {/* Pill kolam (dinamis dari data coach ini) */}
      {daftarKolam.length > 0 && (
        <div className="flex flex-wrap gap-2 mb-4">
          {daftarKolam.map((k) => (
            <button key={k} onClick={() => setKolamAktif(k)}
              className={`px-3.5 py-1.5 rounded-full text-[12px] font-semibold border transition-colors ${
                kolamTampil === k
                  ? 'bg-blue text-white border-blue'
                  : 'bg-bg border-border text-text-muted hover:border-blue/40'}`}>
              {k}
            </button>
          ))}
        </div>
      )}

      {!loading && slots.length > 0 && slotsCoach.length === 0 && (
        <div className="text-center py-8 text-text-muted text-[12px]">
          Belum ada jadwal untuk Coach {coachAktif}. Tambahkan di tab <strong>Jadwal</strong>.
        </div>
      )}

      {/* Slot per kolam (hanya kolam terpilih) */}
      {Object.entries(grouped).filter(([kolam]) => kolam === kolamTampil).map(([kolam, kolamSlots]) => (
        <div key={kolam} className="mb-5">
          <div className="flex items-center gap-2 mb-2.5">
            <div className="w-2 h-2 rounded-full bg-blue flex-shrink-0" />
            <div className="text-[13px] font-bold text-text">{kolam}</div>
            <div className="text-[11px] text-text-muted ml-1">
              {kolamSlots.filter(s=>s.status==='tersedia').length} tersedia ·{' '}
              {kolamSlots.filter(s=>s.status==='penuh').length} penuh
            </div>
          </div>
          <div className="flex flex-col gap-2">
            {kolamSlots.map((slot) => {
              const key = slotKey(slot)
              const isToggling = toggling === key
              const kuotaTampil = kuotaInput[key] ?? (slot.kuota ?? 0).toString()
              return (
                <div key={key} className={`flex flex-col gap-2.5 px-4 py-3 rounded-lg border transition-all shadow-sm ${
                  slot.status === 'penuh' ? 'bg-red/5 border-red/20' : 'bg-bg border-border'
                }`}>
                  <div className="flex items-center gap-3">
                    <div className="flex-1">
                      <div className="text-[13px] font-semibold text-text">{slot.hari}</div>
                      <div className="text-[12px] text-text-muted">{slot.jam_mulai} – {slot.jam_selesai}</div>
                    </div>
                    <button
                      onClick={() => toggleStatus(slot)}
                      disabled={isToggling}
                      className={`flex items-center gap-1.5 px-3 py-1.5 rounded-full text-[11px] font-semibold border transition-all disabled:opacity-50 ${
                        slot.status === 'tersedia'
                          ? 'bg-green/10 border-green/30 text-green hover:bg-green hover:text-white'
                          : 'bg-red/10 border-red/30 text-red hover:bg-red hover:text-white'
                      }`}
                    >
                      {isToggling ? (
                        <i className="ti ti-loader-2 animate-spin text-sm" />
                      ) : (
                        <i className={`ti ${slot.status === 'tersedia' ? 'ti-circle-check' : 'ti-circle-x'} text-sm`} />
                      )}
                      {slot.status === 'tersedia' ? 'Tersedia' : 'Penuh'}
                    </button>
                  </div>

                  {/* Kontrol sisa kuota */}
                  <div className="flex items-center gap-2 pt-2 border-t border-border/60">
                    <span className="text-[11px] text-text-muted flex-shrink-0">Sisa kelas</span>
                    <div className="flex items-center gap-1 ml-auto">
                      <button
                        onClick={() => ubahKuota(slot, (slot.kuota ?? 0) - 1)}
                        disabled={isToggling || (slot.kuota ?? 0) <= 0}
                        className="w-7 h-7 flex items-center justify-center rounded-md border border-border text-text-muted hover:bg-bg-2 disabled:opacity-30 transition-all"
                      >
                        <i className="ti ti-minus text-sm" />
                      </button>
                      <input
                        type="number"
                        min={0}
                        value={kuotaTampil}
                        onChange={(e) => setKuotaInput(prev => ({ ...prev, [key]: e.target.value }))}
                        onBlur={(e) => {
                          const v = parseInt(e.target.value)
                          ubahKuota(slot, isNaN(v) ? 0 : v)
                        }}
                        onKeyDown={(e) => { if (e.key === 'Enter') (e.target as HTMLInputElement).blur() }}
                        className="w-14 text-center text-[13px] font-semibold text-text border border-border rounded-md py-1 focus:outline-none focus:border-blue"
                      />
                      <button
                        onClick={() => ubahKuota(slot, (slot.kuota ?? 0) + 1)}
                        disabled={isToggling}
                        className="w-7 h-7 flex items-center justify-center rounded-md border border-border text-text-muted hover:bg-bg-2 disabled:opacity-30 transition-all"
                      >
                        <i className="ti ti-plus text-sm" />
                      </button>
                      <span className="text-[11px] text-text-muted ml-1">anak</span>
                    </div>
                  </div>
                </div>
              )
            })}
          </div>
        </div>
      ))}

      {/* Refresh button */}
      {!loading && slots.length > 0 && (
        <button onClick={load}
          className="flex items-center gap-1.5 text-[12px] text-text-muted hover:text-text mb-6 mx-auto">
          <i className="ti ti-refresh text-sm" />Refresh dari data jadwal
        </button>
      )}

      {/* Generate link */}
      <div className="bg-bg border border-border rounded-lg p-4 shadow-sm">
        <div className="text-[14px] font-semibold text-text mb-1">Generate Link Pendaftaran</div>
        <div className="text-[12px] text-text-muted mb-4">
          Link menampilkan semua slot di atas. Yang <strong className="text-red">Penuh</strong> tidak bisa dipilih.
        </div>

        {/* Mini preview */}
        <div className="bg-bg-2 rounded-md p-3 mb-4">
          <div className="text-[10px] font-semibold text-text-muted uppercase tracking-wide mb-2">Preview di form pendaftaran</div>
          <div className="flex flex-col gap-1">
            {slots.map(s => (
              <div key={`${s.hari}${s.jam_mulai}${s.kolam}${s.coach}`}
                className={`flex items-center gap-2 text-[12px] py-0.5 ${s.status === 'penuh' ? 'opacity-40' : ''}`}>
                <i className={`ti ${s.status === 'tersedia' ? 'ti-circle-check text-green' : 'ti-circle-x text-red'} text-sm flex-shrink-0`} />
                <span className="text-text">{s.kolam} · Coach {s.coach} · {s.hari} {s.jam_mulai}–{s.jam_selesai}</span>
                {s.status === 'penuh' ? (
                  <span className="text-[10px] text-red font-semibold ml-auto">Penuh</span>
                ) : s.kuota !== null && (
                  <span className="text-[10px] text-green font-semibold ml-auto">Sisa {s.kuota}</span>
                )}
              </div>
            ))}
            {slots.length === 0 && <div className="text-[12px] text-text-muted">Belum ada slot</div>}
          </div>
        </div>

        <button onClick={generateLink}
          className="w-full bg-[#185FA5] text-white rounded-md py-2.5 text-[14px] font-semibold hover:bg-[#0C447C] transition-all flex items-center justify-center gap-2 mb-3">
          <i className="ti ti-link text-base" />Generate Link Pendaftaran
        </button>

        {generatedLink && (
          <div className="flex flex-col gap-2">
            <div className="bg-bg-2 border border-border rounded-md px-3 py-2 text-[12px] text-blue break-all font-medium">
              {generatedLink}
            </div>
            <div className="flex gap-2">
              <button onClick={copyLink}
                className="flex-1 flex items-center justify-center gap-1.5 border border-border text-text text-[13px] font-medium py-2 rounded-md hover:bg-bg-2 transition-all">
                <i className="ti ti-copy text-base" />Salin Link
              </button>
              <button onClick={() => {
                const msg = `Halo! Berikut link pendaftaran les renang Privat Renang Ilham:\n\n${generatedLink}\n\nSilakan pilih jadwal yang tersedia 🏊`
                window.open(`https://wa.me/?text=${encodeURIComponent(msg)}`, '_blank')
              }}
                className="flex-1 flex items-center justify-center gap-1.5 bg-[#25D366] text-white text-[13px] font-semibold py-2 rounded-md hover:bg-[#1ab254] transition-all">
                <i className="ti ti-brand-whatsapp text-base" />Share WA
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  )
}