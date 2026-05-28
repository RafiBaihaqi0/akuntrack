'use client'
// components/modals/FilterModal.tsx

import { useState, useEffect } from 'react'
import { STATUS_META } from '@/components/StatusBadge'

const STATUS_ORDER = ['belum_post', 'belum_sold', 'hold', 'sold', 'hb']

interface Props {
  isOpen: boolean
  onClose: () => void
  gameList: { emoji: string; name: string }[]
  gameCounts: Record<string, number>
  statusCounts: Record<string, number>
  filterGame: string
  filterStatus: string
  onApply: (game: string, status: string) => void
}

export default function FilterModal({
  isOpen,
  onClose,
  gameList,
  gameCounts,
  statusCounts,
  filterGame,
  filterStatus,
  onApply,
}: Props) {
  const [localGame, setLocalGame]     = useState(filterGame)
  const [localStatus, setLocalStatus] = useState(filterStatus)

  useEffect(() => {
    if (isOpen) {
      setLocalGame(filterGame)
      setLocalStatus(filterStatus)
    }
  }, [isOpen, filterGame, filterStatus])

  if (!isOpen) return null

  return (
    <div
      className="fixed inset-0 bg-black/60 z-50 flex items-end justify-center"
      onClick={onClose}
    >
      <div
        className="w-full bg-[#13161D] rounded-t-2xl border-t border-white/10 flex flex-col"
        style={{ maxHeight: 'calc(100dvh - 64px)', maxWidth: '480px' }}
        onClick={e => e.stopPropagation()}
      >
        {/* Handle */}
        <div className="flex-shrink-0 pt-4 pb-2 px-5">
          <div className="w-9 h-[3px] bg-white/15 rounded-full mx-auto" />
        </div>

        {/* Scrollable content */}
        <div className="flex-1 overflow-y-auto px-5 py-2">

          {/* Filter Game */}
          <p className="text-[10px] text-gray-500 uppercase tracking-widest mb-2.5">Filter Game</p>
          <div className="flex flex-wrap gap-2 mb-4">
            <button
              onClick={() => setLocalGame('all')}
              className="px-3.5 py-1.5 rounded-full text-[11px] border font-mono transition-all"
              style={{
                border: localGame === 'all' ? '1px solid rgba(200,255,87,0.5)' : '1px solid rgba(255,255,255,0.12)',
                background: localGame === 'all' ? 'rgba(200,255,87,0.1)' : '#1A1E28',
                color: localGame === 'all' ? '#C8FF57' : '#6B7280',
              }}
            >
              Semua Game
            </button>
            {gameList.map((g, i) => {
              const count  = gameCounts[g.name] || 0
              if (count === 0) return null
              const active = localGame === g.name
              return (
                <button
                  key={i}
                  onClick={() => setLocalGame(active ? 'all' : g.name)}
                  className="flex items-center gap-1.5 px-3.5 py-1.5 rounded-full text-[11px] border font-mono transition-all"
                  style={{
                    border: active ? '1px solid rgba(200,255,87,0.5)' : '1px solid rgba(255,255,255,0.12)',
                    background: active ? 'rgba(200,255,87,0.1)' : '#1A1E28',
                    color: active ? '#C8FF57' : '#6B7280',
                  }}
                >
                  {g.emoji} {g.name}
                  <span className="opacity-50">{count}</span>
                </button>
              )
            })}
          </div>

          <div className="h-px bg-white/7 mb-4" />

          {/* Filter Status */}
          <p className="text-[10px] text-gray-500 uppercase tracking-widest mb-2.5">Filter Status</p>
          <div className="flex flex-wrap gap-2 pb-4">
            <button
              onClick={() => setLocalStatus('all')}
              className="px-3.5 py-1.5 rounded-full text-[11px] border font-mono transition-all"
              style={{
                border: localStatus === 'all' ? '1px solid rgba(200,255,87,0.5)' : '1px solid rgba(255,255,255,0.12)',
                background: localStatus === 'all' ? 'rgba(200,255,87,0.1)' : '#1A1E28',
                color: localStatus === 'all' ? '#C8FF57' : '#6B7280',
              }}
            >
              Semua Status
            </button>
            {STATUS_ORDER.map(s => {
              const sm     = STATUS_META[s]
              const active = localStatus === s
              return (
                <button
                  key={s}
                  onClick={() => setLocalStatus(active ? 'all' : s)}
                  className="flex items-center gap-1.5 px-3.5 py-1.5 rounded-full text-[11px] border font-mono transition-all"
                  style={{
                    border: active ? `1px solid ${sm.border}` : '1px solid rgba(255,255,255,0.12)',
                    background: active ? sm.bg : '#1A1E28',
                    color: active ? sm.text : '#6B7280',
                  }}
                >
                  <div className="w-1.5 h-1.5 rounded-full flex-shrink-0" style={{ background: sm.dot }} />
                  {sm.label}
                  {(statusCounts[s] || 0) > 0 && (
                    <span className="opacity-50">{statusCounts[s]}</span>
                  )}
                </button>
              )
            })}
          </div>
        </div>

        {/* Actions — sticky di bawah, atas bottom nav */}
        <div
          className="flex-shrink-0 flex gap-2 px-5 pt-3 pb-safe border-t border-white/5 bg-[#13161D]"
          style={{ paddingBottom: 'max(env(safe-area-inset-bottom), 80px)' }}
        >
          <button
            onClick={() => { setLocalGame('all'); setLocalStatus('all') }}
            className="flex-1 py-3 rounded-xl text-sm font-mono bg-[#1A1E28] border border-white/10 text-gray-400 active:scale-95 transition-transform"
          >
            Reset
          </button>
          <button
            onClick={() => { onApply(localGame, localStatus); onClose() }}
            className="flex-[2] py-3 rounded-xl text-sm font-mono bg-[#C8FF57] text-[#0D0F14] font-bold active:scale-95 transition-transform"
          >
            Set Filter
          </button>
        </div>
      </div>
    </div>
  )
}