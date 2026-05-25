'use client'
// app/page.tsx — Dashboard (Halaman 1)

import { useState, useEffect, useCallback } from 'react'
import { useRouter } from 'next/navigation'
import { getWallets, getAccounts, getLaporan, getSettings, fmtIDR } from '@/lib/api'
import { useRequireAuth } from '@/lib/useRequireAuth'
import { supabase } from '@/lib/supabase'

const STATUS_META: Record<string, { label: string; color: string; dot: string }> = {
  belum_post : { label: 'Belum di Post', color: 'text-gray-400',   dot: 'bg-gray-500'   },
  belum_sold : { label: 'Belum Sold',    color: 'text-sky-400',    dot: 'bg-sky-400'    },
  hold       : { label: 'Hold',          color: 'text-yellow-400', dot: 'bg-yellow-400' },
  sold       : { label: 'Sold',          color: 'text-green-400',  dot: 'bg-green-400'  },
  hb         : { label: 'HB',            color: 'text-red-400',    dot: 'bg-red-400'    },
}

export default function DashboardPage() {
  useRequireAuth()
  const router = useRouter()

  const [wallets,     setWallets]     = useState<any[]>([])
  const [accounts,    setAccounts]    = useState<any[]>([])
  const [summary,     setSummary]     = useState<any>(null)
  const [kurs,        setKurs]        = useState(16340)
  const [userInitial, setUserInitial] = useState('?')
  const [userName,    setUserName]    = useState('')
  const [loading,     setLoading]     = useState(true)

  const load = useCallback(async () => {
    try {
      // Ambil user info
      const { data: { user } } = await supabase.auth.getUser()
      if (user?.email) {
        setUserInitial(user.email[0].toUpperCase())
        setUserName(user.email.split('@')[0])
      }

      const [wRes, aRes, lRes, sRes] = await Promise.all([
        getWallets(),
        getAccounts({ limit: 5 }),
        getLaporan({ period: 'bulan', offset: 0 }),
        getSettings(),
      ])
      setWallets(wRes.data    || [])
      setAccounts(aRes.data   || [])
      setSummary(lRes.summary || null)
      if (sRes.data?.kurs) setKurs(sRes.data.kurs)
    } catch (e) {
      console.error(e)
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => { load() }, [load])

  const getWallet = (type: string) => wallets.find(w => w.wallet_type === type)
  const eldorado  = getWallet('eldorado')
  const payoneer  = getWallet('payoneer')

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-screen bg-[#0D0F14]">
        <div className="text-[#C8FF57] font-mono text-sm animate-pulse">Memuat data...</div>
      </div>
    )
  }

  return (
    <div className="bg-[#0D0F14] min-h-screen text-[#F0F2F8] font-mono relative pb-24">

      {/* Glow */}
      <div className="fixed top-0 right-0 w-80 h-80 rounded-full pointer-events-none"
           style={{ background: 'radial-gradient(circle, rgba(200,255,87,0.07) 0%, transparent 70%)', zIndex: 0 }} />

      <div className="relative z-10">

        {/* Header */}
        <div className="px-5 pt-14 pb-4 flex items-center justify-between">
          <div>
            <p className="text-[10px] text-gray-500 tracking-widest uppercase">
              {new Date().toLocaleDateString('id-ID', { weekday:'long', day:'numeric', month:'long', year:'numeric' })}
            </p>
            <h1 className="font-['Syne'] text-2xl font-black tracking-tight">
              Halo, <span className="text-[#C8FF57]">{userName}</span> 👋
            </h1>
          </div>
          {/* Avatar dari initial email */}
          <button
            onClick={() => router.push('/settings')}
            className="w-10 h-10 rounded-xl bg-[#1A1E28] border border-white/10 flex items-center justify-center font-['Syne'] font-bold text-[#C8FF57] hover:border-[#C8FF57]/40 transition-colors"
          >
            {userInitial}
          </button>
        </div>

        {/* Kurs Strip — dari settings */}
        <div className="mx-5 mb-5 bg-[#1A1E28] border border-white/10 rounded-xl px-4 py-2.5 flex items-center justify-between">
          <div>
            <p className="text-[10px] text-gray-500 uppercase tracking-wider">Kurs USD/IDR</p>
            <p className="text-[#C8FF57] font-medium tracking-wide">Rp {kurs.toLocaleString('id')}</p>
          </div>
          <div className="flex items-center gap-2">
            <span className="text-[10px] text-gray-500">Live</span>
            <div className="w-1.5 h-1.5 rounded-full bg-green-400 animate-pulse shadow-[0_0_6px_#4ADE80]" />
          </div>
        </div>

        {/* Stat Cards — data dari laporan per-user */}
        <p className="px-5 text-[10px] text-gray-500 uppercase tracking-widest mb-2.5">Bulan ini</p>
        <div className="grid grid-cols-2 gap-2.5 px-5 mb-2.5">

          <div className="col-span-2 bg-[#C8FF57] rounded-2xl p-4 relative overflow-hidden">
            <div className="absolute top-0 right-0 w-20 h-20 rounded-full bg-black/10 translate-x-4 -translate-y-4" />
            <span className="text-2xl block mb-2">💰</span>
            <p className="text-[10px] text-black/50 uppercase tracking-wider mb-1">Nett Profit</p>
            <p className="font-['Syne'] text-2xl font-black text-[#0D0F14] tracking-tight">
              {summary ? fmtIDR(summary.totalNett) : 'Rp 0'}
            </p>
            <p className="text-[10px] text-black/40 mt-1">setelah fee & modal</p>
          </div>

          <div className="bg-[#13161D] border border-white/10 rounded-2xl p-4">
            <span className="text-lg block mb-2">📦</span>
            <p className="text-[10px] text-gray-500 uppercase tracking-wider mb-1">Terjual</p>
            <p className="font-['Syne'] text-xl font-bold">{summary?.totalSold ?? 0}</p>
            <p className="text-[10px] text-gray-500 mt-1">akun bulan ini</p>
          </div>

          <div className="bg-[#13161D] border border-white/10 rounded-2xl p-4">
            <span className="text-lg block mb-2">📈</span>
            <p className="text-[10px] text-gray-500 uppercase tracking-wider mb-1">Gross Profit</p>
            <p className="font-['Syne'] text-lg font-bold text-sky-400">
              {summary ? fmtIDR(summary.totalGross) : 'Rp 0'}
            </p>
            <p className="text-[10px] text-gray-500 mt-1">sebelum fee</p>
          </div>

          <div className="col-span-2 bg-[#13161D] border border-white/10 rounded-2xl p-4">
            <span className="text-lg block mb-2">💸</span>
            <p className="text-[10px] text-gray-500 uppercase tracking-wider mb-1">Fee Eldorado</p>
            <p className="font-['Syne'] text-xl font-bold text-orange-400">
              {summary ? fmtIDR(summary.totalFee) : 'Rp 0'}
            </p>
          </div>
        </div>

        {/* Balance Wallets — per-user dari user_wallets */}
        <p className="px-5 text-[10px] text-gray-500 uppercase tracking-widest mb-2.5 mt-4">Balance dompet</p>
        <div className="flex gap-2.5 px-5 mb-5 overflow-x-auto scrollbar-hide">
          <div className="flex-shrink-0 w-44 bg-[#13161D] border border-[#C8FF57]/20 rounded-2xl p-4 relative overflow-hidden">
            <div className="absolute top-0 left-0 right-0 h-0.5 bg-gradient-to-r from-[#C8FF57] to-transparent" />
            <div className="flex items-center gap-2 mb-3">
              <div className="w-2 h-2 rounded-full bg-[#C8FF57]" />
              <span className="text-[10px] text-[#C8FF57] uppercase tracking-wider font-medium">Eldorado</span>
            </div>
            <p className="font-['Syne'] text-xl font-black text-[#C8FF57]">
              ${eldorado ? Number(eldorado.balance).toFixed(2) : '0.00'}
            </p>
            <p className="text-[10px] text-gray-500 mt-1">
              ≈ {eldorado ? fmtIDR(Number(eldorado.balance) * kurs) : 'Rp 0'}
            </p>
            <button onClick={() => router.push('/balance')}
              className="mt-3 text-[10px] text-[#C8FF57] border border-[#C8FF57]/30 rounded-full px-3 py-1 hover:bg-[#C8FF57]/10 transition-colors">
              Cairkan →
            </button>
          </div>

          <div className="flex-shrink-0 w-44 bg-[#13161D] border border-sky-400/20 rounded-2xl p-4 relative overflow-hidden">
            <div className="absolute top-0 left-0 right-0 h-0.5 bg-gradient-to-r from-sky-400 to-transparent" />
            <div className="flex items-center gap-2 mb-3">
              <div className="w-2 h-2 rounded-full bg-sky-400" />
              <span className="text-[10px] text-sky-400 uppercase tracking-wider font-medium">Payoneer</span>
            </div>
            <p className="font-['Syne'] text-xl font-black text-sky-400">
              ${payoneer ? Number(payoneer.balance).toFixed(2) : '0.00'}
            </p>
            <p className="text-[10px] text-gray-500 mt-1">
              ≈ {payoneer ? fmtIDR(Number(payoneer.balance) * kurs) : 'Rp 0'}
            </p>
            <button onClick={() => router.push('/balance')}
              className="mt-3 text-[10px] text-sky-400 border border-sky-400/30 rounded-full px-3 py-1 hover:bg-sky-400/10 transition-colors">
              Tarik →
            </button>
          </div>
        </div>

        {/* CTA */}
        <div className="px-5 mb-6">
          <button onClick={() => router.push('/tambah')}
            className="w-full bg-[#C8FF57] text-[#0D0F14] rounded-2xl py-4 font-['Syne'] font-bold text-base flex items-center justify-center gap-3 active:scale-[0.98] transition-transform">
            <div className="w-7 h-7 rounded-lg bg-black/15 flex items-center justify-center text-lg">＋</div>
            Catat Penjualan Baru
          </button>
        </div>

        {/* Recent Accounts */}
        <p className="px-5 text-[10px] text-gray-500 uppercase tracking-widest mb-2.5">Akun terakhir</p>
        <div className="px-5">
          {accounts.length === 0 ? (
            <p className="text-center text-gray-600 text-sm py-8">Belum ada akun</p>
          ) : (
            accounts.map((a: any) => {
              const sm = STATUS_META[a.status] || STATUS_META.belum_post
              return (
                <div key={a.id} onClick={() => router.push('/riwayat')}
                  className="flex items-center gap-3 py-3 border-b border-white/5 cursor-pointer last:border-0">
                  <div className="w-10 h-10 rounded-xl bg-[#1A1E28] border border-white/10 flex items-center justify-center text-lg flex-shrink-0">
                    🎮
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="font-['Syne'] text-sm font-semibold truncate">{a.game_name}</p>
                    <p className="text-[10px] text-gray-500 truncate">{a.account_content}</p>
                  </div>
                  <div className="text-right flex-shrink-0">
                    {a.nett_profit != null ? (
                      <p className={`font-['Syne'] text-sm font-bold ${a.nett_profit >= 0 ? 'text-green-400' : 'text-red-400'}`}>
                        {a.nett_profit >= 0 ? '+' : ''}{fmtIDR(a.nett_profit)}
                      </p>
                    ) : (
                      <span className={`text-[10px] px-2 py-0.5 rounded-full border ${sm.color} border-current`}>
                        {sm.label}
                      </span>
                    )}
                  </div>
                </div>
              )
            })
          )}
        </div>

      </div>
    </div>
  )
}