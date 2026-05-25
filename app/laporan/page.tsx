'use client'
// app/laporan/page.tsx — Laporan & Analitik (Halaman 5)

import { useState, useEffect } from 'react'
import { getLaporan, fmtIDR } from '@/lib/api'
import { useRequireAuth } from '@/lib/useRequireAuth'

type Period = 'minggu' | 'bulan' | 'tahun'

const STATUS_META: Record<string, { label: string; dot: string; color: string }> = {
  belum_post : { label: 'Belum di Post', dot: 'bg-gray-500',    color: '#6B7280' },
  belum_sold : { label: 'Belum Sold',    dot: 'bg-sky-400',     color: '#57C8FF' },
  hold       : { label: 'Hold',          dot: 'bg-yellow-400',  color: '#FACC15' },
  sold       : { label: 'Sold',          dot: 'bg-green-400',   color: '#4ADE80' },
  hb         : { label: 'HB',            dot: 'bg-red-400',     color: '#F87171' },
}

export default function LaporanPage() {
    useRequireAuth()
  const [period,  setPeriod]  = useState<Period>('bulan')
  const [offset,  setOffset]  = useState(0)
  const [data,    setData]    = useState<any>(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    setLoading(true)
    getLaporan({ period, offset })
      .then(setData)
      .catch(console.error)
      .finally(() => setLoading(false))
  }, [period, offset])

  const summary         = data?.summary || {}
  const topAccounts     = data?.topAccounts || []
  const statusBreakdown = data?.statusBreakdown || {}
  const allSold: any[]  = data?.allSold || []

  // Chart bars — group sold accounts by sub-period
  const chartData = (() => {
    if (!allSold.length) return []
    if (period === 'bulan') {
      // Group by week of month
      const weeks: Record<number, { gross: number; nett: number }> = {}
      allSold.forEach((a: any) => {
        const d = new Date(a.sold_at)
        const w = Math.ceil(d.getDate() / 7)
        weeks[w] = weeks[w] || { gross: 0, nett: 0 }
        weeks[w].gross += a.gross_profit || 0
        weeks[w].nett  += a.nett_profit  || 0
      })
      return [1,2,3,4].map(w => ({ l: `M${w}`, ...((weeks[w]) || { gross:0, nett:0 }) }))
    }
    if (period === 'minggu') {
      const days = ['Sen','Sel','Rab','Kam','Jum','Sab','Min']
      const res = days.map(l => ({ l, gross: 0, nett: 0 }))
      allSold.forEach((a: any) => {
        const dow = (new Date(a.sold_at).getDay() + 6) % 7 // 0=Mon
        res[dow].gross += a.gross_profit || 0
        res[dow].nett  += a.nett_profit  || 0
      })
      return res
    }
    // Tahun — by month
    const months = ['Jan','Feb','Mar','Apr','Mei','Jun','Jul','Agu','Sep','Okt','Nov','Des']
    const res = months.map(l => ({ l, gross: 0, nett: 0 }))
    allSold.forEach((a: any) => {
      const m = new Date(a.sold_at).getMonth()
      res[m].gross += a.gross_profit || 0
      res[m].nett  += a.nett_profit  || 0
    })
    return res
  })()

  const maxBar = Math.max(...chartData.map(d => d.gross), 1)

  const periodLabel = (() => {
    const now = new Date()
    if (period === 'bulan') {
      const d = new Date(now.getFullYear(), now.getMonth() - offset, 1)
      return d.toLocaleDateString('id-ID', { month: 'long', year: 'numeric' })
    }
    if (period === 'minggu') {
      const from = new Date(now); from.setDate(from.getDate() - 7 * offset)
      const to   = new Date(now); to.setDate(to.getDate() - 7 * offset + 6)
      return `${from.getDate()}–${to.getDate()} ${from.toLocaleDateString('id-ID', { month: 'short', year: 'numeric' })}`
    }
    return String(now.getFullYear() - offset)
  })()

  const totalAkun = Object.values(statusBreakdown as Record<string, number>).reduce((a, b) => a + b, 0)

  return (
    <div className="bg-[#0D0F14] min-h-screen text-[#F0F2F8] font-mono pb-24">
      <div className="relative z-10">

        {/* Header */}
        <div className="px-5 pt-14 pb-5">
          <p className="text-[10px] text-gray-500 uppercase tracking-widest">Analitik penjualan</p>
          <h1 className="font-['Syne'] text-2xl font-black tracking-tight">
            Laporan & <span className="text-[#C8FF57]">Profit</span>
          </h1>
        </div>

        {/* Period Tabs */}
        <div className="flex gap-2 px-5 mb-4">
          {(['minggu', 'bulan', 'tahun'] as Period[]).map(p => (
            <button key={p} onClick={() => { setPeriod(p); setOffset(0) }}
              className={`flex-1 py-2.5 rounded-xl text-xs border transition-all capitalize font-mono ${
                period === p ? 'border-[#C8FF57] bg-[#C8FF57]/10 text-[#C8FF57]' : 'border-white/10 bg-[#13161D] text-gray-500'
              }`}>
              {p.charAt(0).toUpperCase() + p.slice(1)}
            </button>
          ))}
        </div>

        {/* Date Nav */}
        <div className="flex items-center justify-between px-5 mb-5">
          <button onClick={() => setOffset(o => o + 1)}
            className="w-9 h-9 rounded-xl bg-[#1A1E28] border border-white/10 flex items-center justify-center text-gray-500 hover:text-white transition-colors text-sm">
            ←
          </button>
          <span className="font-['Syne'] text-sm font-bold">{periodLabel}</span>
          <button onClick={() => setOffset(o => Math.max(0, o - 1))} disabled={offset === 0}
            className="w-9 h-9 rounded-xl bg-[#1A1E28] border border-white/10 flex items-center justify-center text-gray-500 hover:text-white disabled:opacity-30 transition-colors text-sm">
            →
          </button>
        </div>

        {loading ? (
          <div className="px-5 space-y-3">
            {[...Array(4)].map((_,i) => <div key={i} className="h-24 bg-[#13161D] rounded-2xl animate-pulse" />)}
          </div>
        ) : (
          <>
            {/* Summary Cards */}
            <div className="grid grid-cols-2 gap-2.5 px-5 mb-2.5">
              <div className="col-span-2 bg-[#C8FF57] rounded-2xl p-4 relative overflow-hidden">
                <div className="absolute top-0 right-0 w-20 h-20 rounded-full bg-black/10 translate-x-4 -translate-y-4" />
                <span className="text-xl block mb-2">💰</span>
                <p className="text-[10px] text-black/50 uppercase tracking-wider mb-1">Nett Profit</p>
                <p className="font-['Syne'] text-2xl font-black text-[#0D0F14] tracking-tight">
                  {fmtIDR(summary.totalNett || 0)}
                </p>
                <p className="text-[10px] text-black/40 mt-1">setelah fee & modal</p>
              </div>

              <div className="bg-[#13161D] border border-white/10 rounded-2xl p-4">
                <span className="text-base block mb-2">📦</span>
                <p className="text-[10px] text-gray-500 uppercase tracking-wider mb-1">Terjual</p>
                <p className="font-['Syne'] text-xl font-bold">{summary.totalSold || 0}</p>
                <p className="text-[10px] text-gray-500 mt-1">akun</p>
              </div>

              <div className="bg-[#13161D] border border-white/10 rounded-2xl p-4">
                <span className="text-base block mb-2">📈</span>
                <p className="text-[10px] text-gray-500 uppercase tracking-wider mb-1">Gross</p>
                <p className="font-['Syne'] text-lg font-bold text-sky-400">{fmtIDR(summary.totalGross || 0)}</p>
              </div>

              <div className="bg-[#13161D] border border-white/10 rounded-2xl p-4">
                <span className="text-base block mb-2">🏷️</span>
                <p className="text-[10px] text-gray-500 uppercase tracking-wider mb-1">Modal</p>
                <p className="font-['Syne'] text-lg font-bold">{fmtIDR(summary.totalModal || 0)}</p>
              </div>

              <div className="bg-[#13161D] border border-white/10 rounded-2xl p-4">
                <span className="text-base block mb-2">💸</span>
                <p className="text-[10px] text-gray-500 uppercase tracking-wider mb-1">Fee</p>
                <p className="font-['Syne'] text-lg font-bold text-orange-400">{fmtIDR(summary.totalFee || 0)}</p>
              </div>
            </div>

            {/* Bar Chart */}
            {chartData.length > 0 && (
              <div className="px-5 mb-5">
                <div className="bg-[#13161D] border border-white/10 rounded-2xl p-4">
                  <div className="flex items-center justify-between mb-4">
                    <p className="text-[11px] text-gray-500 uppercase tracking-wider">Tren profit</p>
                    <div className="flex gap-3">
                      <div className="flex items-center gap-1.5 text-[10px] text-gray-500">
                        <div className="w-2 h-2 rounded-full bg-sky-400/50" />Gross
                      </div>
                      <div className="flex items-center gap-1.5 text-[10px] text-gray-500">
                        <div className="w-2 h-2 rounded-full bg-[#C8FF57]" />Nett
                      </div>
                    </div>
                  </div>
                  <div className="flex items-end gap-1.5 h-24">
                    {chartData.map((d, i) => (
                      <div key={i} className="flex-1 flex flex-col items-center gap-1">
                        <div className="w-full flex gap-0.5 items-end" style={{ height: '84px' }}>
                          <div className="flex-1 rounded-t bg-sky-400/40 min-h-[3px] transition-all"
                               style={{ height: `${(d.gross / maxBar) * 84}px` }} />
                          <div className="flex-1 rounded-t bg-[#C8FF57] min-h-[3px] transition-all"
                               style={{ height: `${(d.nett / maxBar) * 84}px` }} />
                        </div>
                        <span className="text-[9px] text-gray-600">{d.l}</span>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            )}

            {/* Status Breakdown */}
            {totalAkun > 0 && (
              <>
                <p className="px-5 text-[10px] text-gray-500 uppercase tracking-widest mb-3">Breakdown status akun</p>
                <div className="px-5 mb-5">
                  <div className="bg-[#13161D] border border-white/10 rounded-2xl p-4">
                    <p className="text-xs text-gray-500 mb-4">Total {totalAkun} akun dicatat</p>
                    <div className="space-y-4">
                      {Object.entries(statusBreakdown as Record<string, number>)
                        .sort((a, b) => b[1] - a[1])
                        .map(([s, count]) => {
                          const sm = STATUS_META[s]
                          if (!sm) return null
                          const pct = Math.round((count / totalAkun) * 100)
                          return (
                            <div key={s}>
                              <div className="flex items-center justify-between mb-1.5">
                                <div className="flex items-center gap-2">
                                  <div className={`w-2 h-2 rounded-full ${sm.dot}`} />
                                  <span className="text-xs">{sm.label}</span>
                                  <span className="text-[10px] text-gray-500">{count} akun</span>
                                </div>
                                <span className="text-xs font-['Syne'] font-bold" style={{ color: sm.color }}>{pct}%</span>
                              </div>
                              <div className="h-1.5 bg-[#1A1E28] rounded-full overflow-hidden">
                                <div className="h-full rounded-full transition-all" style={{ width: `${pct}%`, background: sm.color }} />
                              </div>
                            </div>
                          )
                        })}
                    </div>
                  </div>
                </div>
              </>
            )}

            {/* Top Akun */}
            {topAccounts.length > 0 && (
              <>
                <p className="px-5 text-[10px] text-gray-500 uppercase tracking-widest mb-3">Top akun — profit tertinggi</p>
                <div className="px-5">
                  {topAccounts.map((a: any, i: number) => (
                    <div key={a.id} className="flex items-center gap-3 py-3 border-b border-white/5 last:border-0">
                      <div className="w-7 font-['Syne'] text-sm font-black text-center flex-shrink-0">
                        {i === 0 ? '🥇' : i === 1 ? '🥈' : i === 2 ? '🥉' : <span className="text-gray-600">{i + 1}</span>}
                      </div>
                      <div className="w-8 h-8 rounded-lg bg-[#1A1E28] border border-white/10 flex items-center justify-center text-sm flex-shrink-0">
                        🎮
                      </div>
                      <div className="flex-1 min-w-0">
                        <p className="text-sm truncate">{a.game_name}</p>
                        <p className="text-[10px] text-gray-500 truncate">{a.account_content}</p>
                      </div>
                      <div className="text-right flex-shrink-0">
                        <p className="font-['Syne'] text-sm font-bold text-green-400">
                          {fmtIDR(a.nett_profit)}
                        </p>
                        {a.modal_idr > 0 && (
                          <p className="text-[10px] text-[#C8FF57]">
                            {((a.nett_profit / a.modal_idr) * 100).toFixed(0)}% margin
                          </p>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              </>
            )}

            {!summary.totalSold && (
              <p className="text-center text-gray-600 text-sm py-12">Belum ada data untuk periode ini</p>
            )}
          </>
        )}
      </div>
    </div>
  )
}