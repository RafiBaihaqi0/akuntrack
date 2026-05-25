'use client'
// components/modals/StatusModal.tsx
// Dipakai di: app/riwayat/page.tsx
//
// Fitur:
//  - Pilih status baru (belum_post | belum_sold | hold | sold | hb)
//  - Kalau status → sold: muncul field harga jual + kurs + preview kalkulasi profit
//  - Tombol hapus akun (dengan konfirmasi inline)

import { useState } from 'react'
import { STATUS_META } from '../StatusBadge'
import { calcSaleProfit, fmtIDR } from '@/lib/utils'

const STATUS_ORDER = ['belum_post', 'belum_sold', 'hold', 'sold', 'hb'] as const
type StatusKey = typeof STATUS_ORDER[number]

export interface StatusModalProps {
  account: {
    id: string
    game_name: string
    account_content?: string
    status: string
    modal_idr: number
  }
  defaultKurs: number
  defaultFeePct: number
  isOpen: boolean
  onClose: () => void
  onSave: (payload: StatusSavePayload) => Promise<void>
  onDelete: (id: string) => Promise<void>
}

export interface StatusSavePayload {
  id: string
  status: string
  sold_price_usd?: number
  sold_kurs?: number
}

const inputStyle: React.CSSProperties = {
  width: '100%',
  background: '#0D0F14',
  border: '1px solid rgba(255,255,255,0.1)',
  borderRadius: 12,
  padding: '10px 14px',
  color: '#F0F2F8',
  fontFamily: "'DM Mono', monospace",
  fontSize: 13,
  outline: 'none',
}

export default function StatusModal({
  account, defaultKurs, defaultFeePct,
  isOpen, onClose, onSave, onDelete,
}: StatusModalProps) {
  const [pending,    setPending]    = useState<StatusKey | ''>('')
  const [hargaJual,  setHargaJual]  = useState('')
  const [kurs,       setKurs]       = useState(String(defaultKurs))
  const [saving,     setSaving]     = useState(false)
  const [confirmDel, setConfirmDel] = useState(false)
  const [error,      setError]      = useState('')

  if (!isOpen) return null

  const hargaNum = parseFloat(hargaJual) || 0
  const kursNum  = parseFloat(kurs) || 0

  const calc = pending === 'sold' && hargaNum && kursNum && account.modal_idr
    ? calcSaleProfit(account.modal_idr, hargaNum, kursNum, defaultFeePct)
    : null

  const canSave =
    !!pending &&
    !saving &&
    (pending !== 'sold' || (hargaNum > 0 && kursNum > 0))

  async function handleSave() {
    if (!canSave || !pending) return
    setSaving(true); setError('')
    try {
      await onSave({
        id: account.id,
        status: pending,
        ...(pending === 'sold' ? { sold_price_usd: hargaNum, sold_kurs: kursNum } : {}),
      })
      setPending(''); setHargaJual('')
      onClose()
    } catch (e: unknown) {
      setError(e instanceof Error ? e.message : 'Terjadi kesalahan')
    } finally {
      setSaving(false)
    }
  }

  async function handleDelete() {
    setSaving(true)
    try {
      await onDelete(account.id)
      onClose()
    } catch (e: unknown) {
      setError(e instanceof Error ? e.message : 'Gagal hapus')
      setSaving(false)
    }
  }

  return (
    <>
      {/* Backdrop */}
      <div
        onClick={onClose}
        style={{ position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.6)', backdropFilter: 'blur(4px)', zIndex: 200 }}
      />

      {/* Confirm delete overlay */}
      {confirmDel && (
        <div style={{ position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.7)', backdropFilter: 'blur(4px)', zIndex: 300, display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '0 32px' }}>
          <div style={{ background: '#13161D', border: '1px solid rgba(248,113,113,0.2)', borderRadius: 20, padding: '28px 24px', textAlign: 'center', width: '100%', maxWidth: 340 }}>
            <p style={{ fontSize: 28, marginBottom: 12 }}>🗑️</p>
            <p style={{ fontFamily: "'Syne',sans-serif", fontWeight: 700, fontSize: 16, color: '#F0F2F8', marginBottom: 8 }}>Hapus Akun?</p>
            <p style={{ fontSize: 12, color: '#6B7280', fontFamily: "'DM Mono',monospace", marginBottom: 20 }}>Tindakan ini tidak bisa dibatalkan.</p>
            <div style={{ display: 'flex', gap: 10 }}>
              <button
                onClick={() => setConfirmDel(false)}
                style={{ flex: 1, padding: '12px 0', borderRadius: 12, border: '1px solid rgba(255,255,255,0.1)', background: 'transparent', color: '#9CA3AF', fontFamily: "'Syne',sans-serif", fontWeight: 600, fontSize: 13, cursor: 'pointer' }}
              >Batal</button>
              <button
                onClick={handleDelete}
                disabled={saving}
                style={{ flex: 1, padding: '12px 0', borderRadius: 12, border: 'none', background: '#EF4444', color: '#fff', fontFamily: "'Syne',sans-serif", fontWeight: 700, fontSize: 13, cursor: 'pointer' }}
              >{saving ? 'Menghapus…' : 'Hapus'}</button>
            </div>
          </div>
        </div>
      )}

      {/* Sheet */}
      <div style={{
        position: 'fixed', bottom: 0, left: '50%', transform: 'translateX(-50%)',
        width: '100%', maxWidth: 430,
        background: '#13161D',
        border: '1px solid rgba(255,255,255,0.07)', borderBottom: 'none',
        borderRadius: '20px 20px 0 0',
        padding: '6px 20px 40px',
        zIndex: 201,
        animation: 'slideUp 0.25s cubic-bezier(0.32,0.72,0,1)',
        overflowY: 'auto', maxHeight: '90dvh',
      }}>
        <style>{`@keyframes slideUp{from{transform:translateX(-50%) translateY(100%)}to{transform:translateX(-50%) translateY(0)}}`}</style>

        {/* Handle */}
        <div style={{ width: 40, height: 4, borderRadius: 2, background: 'rgba(255,255,255,0.15)', margin: '10px auto 20px' }} />

        {/* Title */}
        <p style={{ fontFamily: "'Syne',sans-serif", fontWeight: 700, fontSize: 17, color: '#F0F2F8', marginBottom: 2, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
          {account.game_name}{account.account_content ? ` — ${account.account_content}` : ''}
        </p>
        <p style={{ fontSize: 11, color: '#6B7280', fontFamily: "'DM Mono',monospace", marginBottom: 20 }}>
          Status sekarang: {STATUS_META[account.status]?.label ?? account.status}
        </p>

        {/* Status grid */}
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 8, marginBottom: 16 }}>
          {STATUS_ORDER.map((s) => {
            const sm  = STATUS_META[s]
            const cur = s === account.status
            const sel = pending === s
            return (
              <button
                key={s}
                onClick={() => !cur && setPending(s)}
                disabled={cur}
                style={{
                  gridColumn: s === 'hb' ? 'span 2' : undefined,
                  display: 'flex', alignItems: 'center', gap: 10,
                  padding: '12px 14px', borderRadius: 12, cursor: cur ? 'not-allowed' : 'pointer',
                  background: sel ? sm.bg : '#1A1E28',
                  border: `1px solid ${sel ? sm.border : 'rgba(255,255,255,0.08)'}`,
                  opacity: cur ? 0.35 : 1,
                  transition: 'all 0.15s',
                  textAlign: 'left',
                }}
              >
                <div style={{ width: 8, height: 8, borderRadius: '50%', background: sm.dot, flexShrink: 0, boxShadow: sel ? `0 0 6px ${sm.dot}` : 'none' }} />
                <div>
                  <p style={{ fontSize: 12, fontWeight: 500, fontFamily: "'DM Mono',monospace", color: sel ? sm.text : '#9CA3AF' }}>{sm.label}</p>
                  {cur && <p style={{ fontSize: 9, color: '#4B5563', fontFamily: "'DM Mono',monospace" }}>Status saat ini</p>}
                </div>
              </button>
            )
          })}
        </div>

        {/* Sold extra fields */}
        {pending === 'sold' && (
          <div style={{ background: '#1A1E28', border: '1px solid rgba(74,222,128,0.2)', borderRadius: 16, padding: 16, marginBottom: 16 }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 14 }}>
              <div style={{ width: 6, height: 6, borderRadius: '50%', background: '#4ADE80', boxShadow: '0 0 6px #4ADE80' }} />
              <p style={{ fontSize: 10, color: '#4ADE80', textTransform: 'uppercase', letterSpacing: '0.1em', fontFamily: "'DM Mono',monospace" }}>Detail penjualan</p>
            </div>
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10, marginBottom: 14 }}>
              <div>
                <label style={{ fontSize: 10, color: '#6B7280', textTransform: 'uppercase', letterSpacing: '0.08em', fontFamily: "'DM Mono',monospace", display: 'block', marginBottom: 6 }}>Harga Jual ($)</label>
                <div style={{ position: 'relative' }}>
                  <span style={{ position: 'absolute', left: 12, top: '50%', transform: 'translateY(-50%)', color: '#6B7280', fontSize: 12, fontFamily: "'DM Mono',monospace" }}>$</span>
                  <input type="number" step="0.01" placeholder="0.00" value={hargaJual} onChange={e => setHargaJual(e.target.value)}
                    style={{ ...inputStyle, paddingLeft: 28, color: '#38BDF8' }} />
                </div>
              </div>
              <div>
                <label style={{ fontSize: 10, color: '#6B7280', textTransform: 'uppercase', letterSpacing: '0.08em', fontFamily: "'DM Mono',monospace", display: 'block', marginBottom: 6 }}>Kurs IDR</label>
                <div style={{ position: 'relative' }}>
                  <span style={{ position: 'absolute', left: 12, top: '50%', transform: 'translateY(-50%)', color: '#6B7280', fontSize: 12, fontFamily: "'DM Mono',monospace" }}>Rp</span>
                  <input type="number" value={kurs} onChange={e => setKurs(e.target.value)}
                    style={{ ...inputStyle, paddingLeft: 34, color: '#C8FF57' }} />
                </div>
              </div>
            </div>

            {calc ? (
              <div style={{ borderTop: '1px solid rgba(255,255,255,0.08)', paddingTop: 12, display: 'flex', flexDirection: 'column', gap: 8 }}>
                {[
                  { label: 'Gross profit',                        val: fmtIDR(calc.grossProfit), color: '#38BDF8'  },
                  { label: `Fee Eldorado (${defaultFeePct}%)`,   val: `−${fmtIDR(calc.feeIdr)}`, color: '#FB923C' },
                ].map(r => (
                  <div key={r.label} style={{ display: 'flex', justifyContent: 'space-between' }}>
                    <span style={{ fontSize: 12, color: '#6B7280', fontFamily: "'DM Mono',monospace" }}>{r.label}</span>
                    <span style={{ fontSize: 12, color: r.color, fontFamily: "'DM Mono',monospace" }}>{r.val}</span>
                  </div>
                ))}
                <div style={{ height: 1, background: 'rgba(255,255,255,0.08)' }} />
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                  <span style={{ fontSize: 13, color: '#D1D5DB', fontFamily: "'Syne',sans-serif", fontWeight: 600 }}>Nett profit</span>
                  <span style={{ fontSize: 16, fontFamily: "'Syne',sans-serif", fontWeight: 700, color: calc.nettProfit >= 0 ? '#4ADE80' : '#F87171' }}>
                    {calc.nettProfit >= 0 ? '+' : '−'}{fmtIDR(Math.abs(calc.nettProfit))}
                  </span>
                </div>
              </div>
            ) : (
              <p style={{ fontSize: 11, color: '#4B5563', fontFamily: "'DM Mono',monospace", textAlign: 'center', paddingTop: 4 }}>
                Isi harga jual untuk kalkulasi
              </p>
            )}
          </div>
        )}

        {error && (
          <p style={{ color: '#F87171', fontSize: 11, fontFamily: "'DM Mono',monospace", textAlign: 'center', marginBottom: 12 }}>⚠ {error}</p>
        )}

        {/* Save button */}
        <button
          onClick={handleSave}
          disabled={!canSave}
          style={{
            width: '100%', padding: '14px 0', borderRadius: 14, border: 'none',
            background: canSave ? '#C8FF57' : '#1A1E28',
            color: canSave ? '#0D0F14' : '#4B5563',
            fontFamily: "'Syne',sans-serif", fontWeight: 700, fontSize: 14,
            cursor: canSave ? 'pointer' : 'not-allowed',
            transition: 'all 0.15s', marginBottom: 8,
          }}
        >
          {saving ? 'Menyimpan…' : pending ? `Simpan → ${STATUS_META[pending]?.label}` : 'Pilih status dulu'}
        </button>

        {/* Delete button */}
        <button
          onClick={() => setConfirmDel(true)}
          style={{ width: '100%', padding: '12px 0', background: 'transparent', border: 'none', color: '#F87171', fontFamily: "'DM Mono',monospace", fontSize: 12, cursor: 'pointer', opacity: 0.7 }}
        >
          Hapus akun ini
        </button>
      </div>
    </>
  )
}