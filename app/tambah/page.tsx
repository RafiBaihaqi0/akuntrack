'use client'
// app/tambah/page.tsx

import { useState, useEffect } from 'react'
import { useRouter } from 'next/navigation'
import { createAccount, getSettings, calcSaleProfit, fmtIDR } from '@/lib/api'
import StatusBadge from '@/components/StatusBadge'
import { useRequireAuth } from '@/lib/useRequireAuth'

const STATUS_OPTIONS = [
  { value: 'belum_post', sub: 'Baru dibeli',        wide: false },
  { value: 'belum_sold', sub: 'Sudah di listing',   wide: false },
  { value: 'hold',       sub: 'Lagi dimainin',      wide: false },
  { value: 'sold',       sub: 'Sudah terjual',      wide: false },
  { value: 'hb',         sub: 'Akun kena hackback', wide: true  },
]

export default function TambahPage() {
  useRequireAuth()
  const router = useRouter()

  const [gameName,  setGameName]  = useState('')
  const [isiAkun,   setIsiAkun]   = useState('')
  const [username,  setUsername]  = useState('')
  const [modal,     setModal]     = useState('')
  const [status,    setStatus]    = useState('belum_post')
  const [notes,     setNotes]     = useState('')

  const [gameList,  setGameList]  = useState<{ emoji: string; name: string }[]>([])

  const [hargaJual, setHargaJual] = useState('')
  const [kurs,      setKurs]      = useState('16340')
  const [feePct,    setFeePct]    = useState(15)
  const [loading,   setLoading]   = useState(false)
  const [error,     setError]     = useState('')

  useEffect(() => {
    getSettings()
      .then(r => {
        if (r.data) {
          setKurs(String(r.data.kurs))
          setFeePct(r.data.fee_eldorado)
          if (r.data.game_list && Array.isArray(r.data.game_list)) {
            setGameList(r.data.game_list)
          }
        }
      })
      .catch(() => {})
  }, [])

  const isSold   = status === 'sold'
  const modalNum = parseFloat(modal) || 0
  const hargaNum = parseFloat(hargaJual) || 0
  const kursNum  = parseFloat(kurs) || 0

  const calc = isSold && hargaNum && kursNum && modalNum
    ? calcSaleProfit(modalNum, hargaNum, kursNum, feePct)
    : null

  const canSubmit = gameName.trim() && modal && (!isSold || (hargaJual && kurs))

  async function handleSubmit() {
    if (!canSubmit) return
    setLoading(true); setError('')
    try {
      await createAccount({
        game_name       : gameName.trim(),
        account_content : isiAkun.trim(),
        username        : username.trim(),
        modal_idr       : modalNum,
        status,
        notes           : notes.trim(),
        ...(isSold && hargaNum && kursNum ? { sold_price_usd: hargaNum, sold_kurs: kursNum } : {}),
      })
      router.push('/riwayat')
    } catch (e: any) {
      setError(e.message || 'Terjadi kesalahan')
    } finally {
      setLoading(false)
    }
  }

  const inputCls = "w-full bg-[#1A1E28] border border-white/10 rounded-xl px-3.5 py-3 text-[#F0F2F8] font-mono text-sm outline-none focus:border-[#C8FF57]/40 focus:ring-2 focus:ring-[#C8FF57]/10 transition-all placeholder:text-gray-600"

  return (
    <div className="bg-[#0D0F14] min-h-screen text-[#F0F2F8] font-mono pb-52">

      {/* Header */}
      <div className="px-5 pt-14 pb-5 flex items-center gap-3.5">
        <button onClick={() => router.back()}
          className="w-10 h-10 rounded-xl bg-[#1A1E28] border border-white/10 flex items-center justify-center text-gray-400 hover:text-white transition-colors">
          ←
        </button>
        <div>
          <p className="text-[10px] text-gray-500 uppercase tracking-widest">Inventori akun</p>
          <h1 className="font-['Syne'] text-xl font-black tracking-tight">
            Tambah <span className="text-[#C8FF57]">Akun</span>
          </h1>
        </div>
      </div>

      <div className="px-5 space-y-5">

        {/* Pilih Game */}
        <section>
          <div className="flex items-center gap-2 mb-3">
            <p className="text-[9px] text-gray-500 uppercase tracking-widest">Nama game / platform</p>
            <div className="flex-1 h-px bg-white/5" />
          </div>

          {gameList.length === 0 ? (
            <div className="bg-[#1A1E28] border border-dashed border-white/10 rounded-2xl p-5 text-center">
              <p className="text-sm text-gray-500 mb-3">Belum ada game ditambahkan</p>
              <button onClick={() => router.push('/settings')}
                className="text-[11px] text-[#C8FF57] border border-[#C8FF57]/30 rounded-full px-4 py-1.5 hover:bg-[#C8FF57]/10 transition-colors">
                ＋ Tambah di Settings
              </button>
            </div>
          ) : (
            <div className="grid grid-cols-2 gap-2">
              {gameList.map((g, i) => {
                const active = gameName === g.name
                return (
                  <button key={i} onClick={() => setGameName(active ? '' : g.name)}
                    className="flex items-center gap-2.5 p-3 rounded-xl border transition-all text-left"
                    style={{
                      background: active ? 'rgba(200,255,87,0.08)' : '#1A1E28',
                      border: active ? '1px solid rgba(200,255,87,0.4)' : '1px solid rgba(255,255,255,0.08)',
                    }}>
                    <span className="text-xl flex-shrink-0">{g.emoji}</span>
                    <p className={`text-xs font-medium truncate ${active ? 'text-[#C8FF57]' : 'text-gray-300'}`}>
                      {g.name}
                    </p>
                    {active && <span className="ml-auto text-[#C8FF57] text-xs flex-shrink-0">✓</span>}
                  </button>
                )
              })}
            </div>
          )}

          {/* Indikator yang terpilih */}
          {gameName && (
            <div className="mt-2 flex items-center gap-2">
              <div className="w-1.5 h-1.5 rounded-full bg-[#C8FF57]" />
              <p className="text-[11px] text-[#C8FF57]">Dipilih: {gameName}</p>
            </div>
          )}
        </section>

        {/* Detail Akun */}
        <section>
          <div className="flex items-center gap-2 mb-3">
            <p className="text-[9px] text-gray-500 uppercase tracking-widest">Detail akun</p>
            <div className="flex-1 h-px bg-white/5" />
          </div>
          <div className="space-y-3">
            <div>
              <label className="text-[10px] text-gray-500 uppercase tracking-wider block mb-1.5">Isi Akun</label>
              <input className={inputCls} value={isiAkun} onChange={e => setIsiAkun(e.target.value)}
                placeholder="cth: CSGO Prime, Immortal Rank, Premium 1 Bulan..." />
            </div>
            <div>
              <label className="text-[10px] text-gray-500 uppercase tracking-wider block mb-1.5">Username / Email Akun</label>
              <div className="relative">
                <span className="absolute left-3.5 top-1/2 -translate-y-1/2 text-gray-500 text-base">@</span>
                <input className={`${inputCls} pl-8`} value={username} onChange={e => setUsername(e.target.value)}
                  placeholder="username atau email akun" />
              </div>
            </div>
          </div>
        </section>

        {/* Modal */}
        <section>
          <div className="flex items-center gap-2 mb-3">
            <p className="text-[9px] text-gray-500 uppercase tracking-widest">Modal beli</p>
            <div className="flex-1 h-px bg-white/5" />
          </div>
          <div className="relative">
            <span className="absolute left-3.5 top-1/2 -translate-y-1/2 text-gray-500 text-xs">Rp</span>
            <input className={`${inputCls} pl-10`} type="number" value={modal}
              onChange={e => setModal(e.target.value)} placeholder="0" />
          </div>
        </section>

        {/* Status */}
        <section>
          <div className="flex items-center gap-2 mb-3">
            <p className="text-[9px] text-gray-500 uppercase tracking-widest">Status awal</p>
            <div className="flex-1 h-px bg-white/5" />
          </div>
          <div className="grid grid-cols-2 gap-2">
            {STATUS_OPTIONS.map(opt => {
              const active = status === opt.value
              return (
                <button key={opt.value} onClick={() => setStatus(opt.value)}
                  className={`flex items-center gap-2.5 p-3 rounded-xl border transition-all text-left ${opt.wide ? 'col-span-2' : ''}`}
                  style={{
                    background: active ? 'rgba(255,255,255,0.04)' : '#1A1E28',
                    border: active ? '1px solid rgba(255,255,255,0.2)' : '1px solid rgba(255,255,255,0.08)',
                    outline: active ? '2px solid rgba(200,255,87,0.25)' : '2px solid transparent',
                  }}>
                  <StatusBadge status={opt.value} size="sm" />
                  <p className="text-[10px] text-gray-500 ml-1">{opt.sub}</p>
                </button>
              )
            })}
          </div>
        </section>

        {/* Sold Extra Fields */}
        {isSold && (
          <section className="bg-[#1A1E28] border border-green-400/20 rounded-2xl p-4">
            <div className="flex items-center gap-2 mb-4">
              <div className="w-1.5 h-1.5 rounded-full bg-green-400 animate-pulse" />
              <p className="text-[10px] text-green-400 uppercase tracking-widest">Detail penjualan</p>
            </div>
            <div className="grid grid-cols-2 gap-3 mb-4">
              <div>
                <label className="text-[10px] text-gray-500 uppercase tracking-wider block mb-1.5">Harga Jual (USD)</label>
                <div className="relative">
                  <span className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-500 text-xs">$</span>
                  <input className={`${inputCls} pl-7 text-sky-400`} type="number" step="0.01"
                    value={hargaJual} onChange={e => setHargaJual(e.target.value)} placeholder="0.00" />
                </div>
              </div>
              <div>
                <label className="text-[10px] text-gray-500 uppercase tracking-wider block mb-1.5">Kurs USD/IDR</label>
                <div className="relative">
                  <span className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-500 text-xs">Rp</span>
                  <input className={`${inputCls} pl-8 text-[#C8FF57]`} type="number"
                    value={kurs} onChange={e => setKurs(e.target.value)} />
                </div>
              </div>
            </div>
            {calc ? (
              <div className="space-y-2 pt-3 border-t border-white/10">
                {[
                  { label: 'Harga jual (IDR)', val: fmtIDR(calc.priceIdr),    color: '' },
                  { label: 'Modal beli',        val: `−${fmtIDR(modalNum)}`,   color: '' },
                  { label: 'Gross profit',      val: fmtIDR(calc.grossProfit), color: 'text-sky-400' },
                ].map(r => (
                  <div key={r.label} className={`flex justify-between text-xs ${r.color}`}>
                    <span className="text-gray-500">{r.label}</span><span>{r.val}</span>
                  </div>
                ))}
                <div className="h-px bg-white/10" />
                <div className="flex justify-between text-xs">
                  <span className="text-gray-500">Fee Eldorado ({feePct}%)</span>
                  <span className="text-orange-400">−{fmtIDR(calc.feeIdr)}</span>
                </div>
                <div className="h-px bg-white/10" />
                <div className="flex justify-between">
                  <span className="text-sm text-gray-400">Nett profit</span>
                  <span className={`font-['Syne'] text-base font-bold ${calc.nettProfit >= 0 ? 'text-green-400' : 'text-red-400'}`}>
                    {calc.nettProfit >= 0 ? '+' : '−'}{fmtIDR(Math.abs(calc.nettProfit))}
                  </span>
                </div>
                <div className="flex justify-between text-xs">
                  <span className="text-gray-500">Margin</span>
                  <span className={calc.nettProfit >= 0 ? 'text-green-400' : 'text-red-400'}>
                    {modalNum > 0 ? ((calc.nettProfit / modalNum) * 100).toFixed(1) : '0'}%
                  </span>
                </div>
              </div>
            ) : (
              <p className="text-center text-gray-600 text-xs py-2">Isi harga jual untuk melihat kalkulasi</p>
            )}
          </section>
        )}

        {/* Catatan */}
        <section>
          <div className="flex items-center gap-2 mb-3">
            <p className="text-[9px] text-gray-500 uppercase tracking-widest">Catatan (opsional)</p>
            <div className="flex-1 h-px bg-white/5" />
          </div>
          <textarea className={`${inputCls} min-h-[80px] resize-none leading-relaxed`}
            value={notes} onChange={e => setNotes(e.target.value)}
            placeholder="Info tambahan, source akun, link listing Eldorado, dll..." />
        </section>

        {error && (
          <p className="text-red-400 text-xs text-center bg-red-400/10 border border-red-400/20 rounded-xl px-4 py-3">
            ⚠️ {error}
          </p>
        )}
      </div>

      {/* Fixed Submit */}
      <div className="fixed bottom-0 left-1/2 -translate-x-1/2 w-full max-w-[430px] bg-[#0D0F14]/95 backdrop-blur-xl border-t border-white/10 px-5 pt-3.5 pb-24 z-50">
        <button onClick={handleSubmit} disabled={!canSubmit || loading}
          className={`w-full rounded-2xl py-4 font-['Syne'] font-bold text-sm transition-all ${
            canSubmit && !loading
              ? 'bg-[#C8FF57] text-[#0D0F14] active:scale-[0.98]'
              : 'bg-[#1A1E28] text-gray-600 cursor-not-allowed'
          }`}>
          {loading
            ? 'Menyimpan...'
            : canSubmit
              ? `Simpan Akun${calc ? ` — Nett ${fmtIDR(calc.nettProfit)}` : ''}`
              : `${!gameName ? 'Pilih game dulu' : 'Isi modal dulu'}`}
        </button>
      </div>
    </div>
  )
}