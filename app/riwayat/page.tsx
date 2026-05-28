'use client'
// app/riwayat/page.tsx

import { useState, useEffect, useCallback } from 'react'
import { useRouter } from 'next/navigation'
import { getAccounts, updateAccountStatus, deleteAccount, getSettings, fmtIDR } from '@/lib/api'
import StatusBadge, { STATUS_META } from '@/components/StatusBadge'
import StatusModal from '@/components/modals/StatusModal'
import FilterModal from '@/components/modals/FilterModal'
import { useRequireAuth } from '@/lib/useRequireAuth'

const STATUS_ORDER = ['belum_post', 'belum_sold', 'hold', 'sold', 'hb']

export default function RiwayatPage() {
  useRequireAuth()
  const router = useRouter()

  const [accounts, setAccounts]       = useState<any[]>([])
  const [loading, setLoading]         = useState(true)
  const [filterStatus, setFilterStatus] = useState('all')
  const [filterGame, setFilterGame]   = useState('all')
  const [search, setSearch]           = useState('')
  const [editing, setEditing]         = useState<any>(null)
  const [showFilter, setShowFilter]   = useState(false)
  const [gameList, setGameList]       = useState<{ emoji: string; name: string }[]>([])
  const [kurs, setKurs]               = useState(16340)
  const [feePct, setFeePct]           = useState(15)

  const load = useCallback(async () => {
    setLoading(true)
    try {
      const res = await getAccounts({
        status: filterStatus === 'all' ? undefined : filterStatus,
        search,
        limit: 50,
      })
      setAccounts(res.data || [])
    } catch (e) { console.error(e) }
    finally { setLoading(false) }
  }, [filterStatus, search])

  useEffect(() => { load() }, [load])

  useEffect(() => {
    getSettings()
      .then(r => {
        if (r.data) {
          setKurs(r.data.kurs)
          setFeePct(r.data.fee_eldorado)
          if (r.data.game_list && Array.isArray(r.data.game_list)) {
            setGameList(r.data.game_list)
          }
        }
      })
      .catch(() => {})
  }, [])

  useEffect(() => {
    const t = setTimeout(() => load(), 300)
    return () => clearTimeout(t)
  }, [search]) // eslint-disable-line

  // Filter game di client side
  const filteredAccounts = filterGame === 'all'
    ? accounts
    : accounts.filter(a => a.game_name === filterGame)

  const counts = accounts.reduce((acc: Record<string, number>, a: any) => {
    acc[a.status] = (acc[a.status] || 0) + 1; return acc
  }, {})

  const gameCounts = accounts.reduce((acc: Record<string, number>, a: any) => {
    acc[a.game_name] = (acc[a.game_name] || 0) + 1; return acc
  }, {})

  const activeFilterCount = (filterGame !== 'all' ? 1 : 0) + (filterStatus !== 'all' ? 1 : 0)

  async function handleStatusSave(payload: { id: string; status: string; sold_price_usd?: number; sold_kurs?: number }) {
    await updateAccountStatus(payload.id, {
      status: payload.status,
      ...(payload.status === 'sold' ? { sold_price_usd: payload.sold_price_usd, sold_kurs: payload.sold_kurs } : {}),
    })
    load()
  }

  async function handleDelete(id: string) {
    await deleteAccount(id)
    load()
  }

  return (
    <div className="bg-[#0D0F14] min-h-screen text-[#F0F2F8] font-mono pb-24">

      {/* Header */}
      <div className="px-5 pt-14 pb-4">
        <p className="text-[10px] text-gray-500 uppercase tracking-widest">Inventori akun</p>
        <h1 className="font-['Syne'] text-2xl font-black tracking-tight">
          Semua <span className="text-[#C8FF57]">Akun</span>
        </h1>
      </div>

      {/* Search + Filter Button */}
      <div className="px-5 mb-5 flex gap-2">
        <div className="relative flex-1">
          <span className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-500 text-sm">🔍</span>
          <input
            className="w-full bg-[#13161D] border border-white/10 rounded-xl py-3 pl-10 pr-4 text-sm text-[#F0F2F8] placeholder:text-gray-600 outline-none focus:border-[#C8FF57]/40 font-mono"
            placeholder="Cari isi akun, username..."
            value={search}
            onChange={e => setSearch(e.target.value)}
          />
        </div>
        <button
          onClick={() => setShowFilter(true)}
          className="flex items-center gap-2 px-4 rounded-xl text-sm font-mono border transition-all active:scale-95"
          style={{
            background: activeFilterCount > 0 ? 'rgba(200,255,87,0.08)' : '#13161D',
            border: activeFilterCount > 0 ? '1px solid rgba(200,255,87,0.4)' : '1px solid rgba(255,255,255,0.1)',
            color: activeFilterCount > 0 ? '#C8FF57' : '#6B7280',
          }}
        >
          {activeFilterCount > 0 && (
            <span className="bg-[#C8FF57]/20 text-[#C8FF57] text-[9px] px-1.5 py-0.5 rounded font-bold">
              {activeFilterCount}
            </span>
          )}
          Filter
        </button>
      </div>

      {/* Mini Stats — berdasarkan filtered */}
      <div className="flex gap-2 px-5 mb-5">
        {[
          { label: 'Total Akun',  val: filteredAccounts.length.toString() },
          { label: 'Total Modal', val: fmtIDR(filteredAccounts.reduce((s, a) => s + Number(a.modal_idr), 0)) },
          { label: 'Nett Profit', val: fmtIDR(filteredAccounts.filter(a => a.nett_profit != null).reduce((s, a) => s + Number(a.nett_profit), 0)), green: true },
        ].map(s => (
          <div key={s.label} className="flex-1 bg-[#13161D] border border-white/10 rounded-xl p-3 text-center">
            <p className={`font-['Syne'] text-base font-bold ${s.green ? 'text-green-400' : ''}`}>{s.val}</p>
            <p className="text-[9px] text-gray-500 uppercase tracking-wider mt-1">{s.label}</p>
          </div>
        ))}
      </div>

      {/* Active filter tags */}
      {activeFilterCount > 0 && (
        <div className="px-5 mb-3 flex items-center gap-2 flex-wrap">
          <p className="text-[10px] text-gray-500">Filter aktif:</p>
          {filterGame !== 'all' && (
            <span className="flex items-center gap-1 text-[10px] bg-[#C8FF57]/10 text-[#C8FF57] border border-[#C8FF57]/30 rounded-full px-2.5 py-0.5">
              {gameList.find(g => g.name === filterGame)?.emoji} {filterGame}
              <button onClick={() => setFilterGame('all')} className="ml-1 opacity-70">✕</button>
            </span>
          )}
          {filterStatus !== 'all' && (
            <span
              className="flex items-center gap-1 text-[10px] rounded-full px-2.5 py-0.5 border"
              style={{
                background: STATUS_META[filterStatus]?.bg,
                color: STATUS_META[filterStatus]?.text,
                borderColor: STATUS_META[filterStatus]?.border,
              }}
            >
              {STATUS_META[filterStatus]?.label}
              <button onClick={() => setFilterStatus('all')} className="ml-1 opacity-70">✕</button>
            </span>
          )}
        </div>
      )}

      {/* List */}
      <p className="px-5 text-[10px] text-gray-500 uppercase tracking-widest mb-3">
        Daftar akun {filteredAccounts.length > 0 && `(${filteredAccounts.length})`}
      </p>

      {loading ? (
        <div className="px-5 space-y-3">
          {[...Array(4)].map((_, i) => <div key={i} className="h-24 bg-[#13161D] rounded-2xl animate-pulse" />)}
        </div>
      ) : filteredAccounts.length === 0 ? (
        <p className="text-center text-gray-600 text-sm py-16">Tidak ada akun ditemukan</p>
      ) : (
        <div className="px-5 space-y-2.5">
          {filteredAccounts.map((a: any) => (
            <div key={a.id} onClick={() => setEditing(a)}
              className="bg-[#13161D] border border-white/10 rounded-2xl p-4 cursor-pointer active:scale-[0.99] transition-transform">
              <div className="flex items-start gap-3 mb-3">
                <div className="w-9 h-9 rounded-xl bg-[#1A1E28] border border-white/10 flex items-center justify-center text-lg flex-shrink-0">
                  {gameList.find(g => g.name === a.game_name)?.emoji ?? '🎮'}
                </div>
                <div className="flex-1 min-w-0">
                  <p className="font-['Syne'] text-sm font-bold truncate">{a.game_name}</p>
                  <p className="text-[11px] text-gray-500 truncate">{a.account_content}</p>
                  <p className="text-[10px] text-gray-600 truncate">@{a.username}</p>
                </div>
                <StatusBadge status={a.status} size="sm" />
              </div>
              <div className="flex items-center justify-between pt-3 border-t border-white/5">
                <div>
                  <p className="text-[11px] text-gray-500">Modal <span className="text-white">{fmtIDR(a.modal_idr)}</span></p>
                  <p className="text-[10px] text-gray-600">{new Date(a.created_at).toLocaleDateString('id-ID')}</p>
                </div>
                {a.nett_profit != null ? (
                  <p className={`font-['Syne'] text-sm font-bold ${a.nett_profit >= 0 ? 'text-green-400' : 'text-red-400'}`}>
                    {a.nett_profit >= 0 ? '+' : ''}{fmtIDR(a.nett_profit)}
                  </p>
                ) : (
                  <p className="text-[11px] text-gray-600">belum sold</p>
                )}
              </div>
            </div>
          ))}
        </div>
      )}

      {/* FAB */}
      <button onClick={() => router.push('/tambah')}
        className="fixed bottom-24 right-5 w-14 h-14 bg-[#C8FF57] text-[#0D0F14] rounded-2xl flex items-center justify-center text-2xl font-bold shadow-lg active:scale-95 transition-transform z-40">
        ＋
      </button>

      {/* Filter Modal */}
      <FilterModal
        isOpen={showFilter}
        onClose={() => setShowFilter(false)}
        gameList={gameList}
        gameCounts={gameCounts}
        statusCounts={counts}
        filterGame={filterGame}
        filterStatus={filterStatus}
        onApply={(game, status) => {
          setFilterGame(game)
          setFilterStatus(status)
        }}
      />

      {/* Status Modal */}
      {editing && (
        <StatusModal
          account={editing}
          defaultKurs={kurs}
          defaultFeePct={feePct}
          isOpen={!!editing}
          onClose={() => setEditing(null)}
          onSave={async (payload) => { await handleStatusSave(payload); setEditing(null) }}
          onDelete={async (id) => { await handleDelete(id); setEditing(null) }}
        />
      )}
    </div>
  )
}