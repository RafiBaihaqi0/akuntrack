'use client'
// components/modals/TransferModal.tsx
//
// Tipe:
//   'cairkan'       → Eldorado → Payoneer (sendiri, fee 4% + $2 flat)
//   'cairkan-joint' → Eldorado → Payoneer (bareng, fee proporsional)
//   'tarik'         → Payoneer → Bank (USD → IDR)
//   'tarik-bank'    → catat penarikan IDR

import { useState, useEffect } from 'react'
import { calcSoloWithdraw, calcJointWithdraw } from '@/lib/calc-joint'
import { fmtIDR } from '@/lib/utils'

export type TransferType = 'cairkan' | 'cairkan-joint' | 'tarik' | 'tarik-bank'

interface WalletInfo { balance: number }
interface PartnerInfo { displayName: string; eldoradoBalance: number }

export interface TransferPayload {
  type          : TransferType
  amount        : number
  partnerAmount?: number
  kurs?         : number
  notes         : string
}

export interface TransferModalProps {
  type       : TransferType
  eldorado   : WalletInfo
  payoneer   : WalletInfo
  bank       : WalletInfo
  partner    : PartnerInfo
  defaultKurs: number
  isOpen     : boolean
  onClose    : () => void
  onSubmit   : (payload: TransferPayload) => Promise<void>
}

const inputBase: React.CSSProperties = {
  width: '100%', background: '#0D0F14',
  border: '1px solid rgba(255,255,255,0.1)',
  borderRadius: 12, padding: '11px 14px 11px 36px',
  color: '#F0F2F8', fontFamily: "'DM Mono', monospace",
  fontSize: 14, outline: 'none',
}
const labelStyle: React.CSSProperties = {
  fontSize: 10, color: '#6B7280', textTransform: 'uppercase',
  letterSpacing: '0.1em', fontFamily: "'DM Mono',monospace",
  display: 'block', marginBottom: 6,
}
const prefixStyle: React.CSSProperties = {
  position: 'absolute', left: 13, top: '50%', transform: 'translateY(-50%)',
  color: '#6B7280', fontFamily: "'DM Mono',monospace", fontSize: 13, pointerEvents: 'none',
}

function Row({ l, v, color }: { l: string; v: string; color?: string }) {
  return (
    <div style={{ display: 'flex', justifyContent: 'space-between' }}>
      <span style={{ fontSize: 12, color: '#6B7280', fontFamily: "'DM Mono',monospace" }}>{l}</span>
      <span style={{ fontSize: 12, color: color ?? '#F0F2F8', fontFamily: "'DM Mono',monospace" }}>{v}</span>
    </div>
  )
}

export default function TransferModal({
  type, eldorado, payoneer, bank, partner,
  defaultKurs, isOpen, onClose, onSubmit,
}: TransferModalProps) {
  const [myAmount,      setMyAmount]      = useState('')
  const [partnerAmount, setPartnerAmount] = useState('')
  const [kursInput,     setKursInput]     = useState(String(defaultKurs))
  const [notes,         setNotes]         = useState('')
  const [saving,        setSaving]        = useState(false)
  const [error,         setError]         = useState('')

  useEffect(() => {
    if (isOpen) {
      setMyAmount(''); setPartnerAmount('')
      setNotes(''); setError('')
      setKursInput(String(defaultKurs))
    }
  }, [isOpen, defaultKurs])

  if (!isOpen) return null

  const isJoint    = type === 'cairkan-joint'
  const isBankOnly = type === 'tarik-bank'
  const myNum      = parseFloat(myAmount)      || 0
  const partnerNum = parseFloat(partnerAmount) || 0
  const kursNum    = parseFloat(kursInput)     || defaultKurs

  const myMax =
    type === 'cairkan' || isJoint ? eldorado.balance :
    type === 'tarik'              ? payoneer.balance  : bank.balance

  function setQuick(pct: number, who: 'my' | 'partner') {
    const max = who === 'partner' ? partner.eldoradoBalance : myMax
    const val = pct === 1 ? max : max * pct
    const str = isBankOnly ? Math.round(val).toString() : val.toFixed(2)
    who === 'my' ? setMyAmount(str) : setPartnerAmount(str)
  }

  const soloCalc  = type === 'cairkan' && myNum > 0 ? calcSoloWithdraw(myNum, kursNum) : null
  const jointCalc = isJoint && myNum > 0 && partnerNum > 0 ? calcJointWithdraw(myNum, partnerNum, kursNum) : null

  const ACCENT: Record<TransferType, string> = {
    'cairkan'       : '#C8FF57',
    'cairkan-joint' : '#C8FF57',
    'tarik'         : '#57C8FF',
    'tarik-bank'    : '#C084FC',
  }
  const accent = ACCENT[type]

  const titles: Record<TransferType, string> = {
    'cairkan'       : 'Cairkan ke Payoneer',
    'cairkan-joint' : 'Cairkan Bareng',
    'tarik'         : 'Tarik ke Bank',
    'tarik-bank'    : 'Catat Penarikan Bank',
  }
  const subtitles: Record<TransferType, string> = {
    'cairkan'       : `Saldo Eldoramu: $${eldorado.balance.toFixed(2)} · Fee: 4% + $2`,
    'cairkan-joint' : `Kamu: $${eldorado.balance.toFixed(2)} · ${partner.displayName}: $${partner.eldoradoBalance.toFixed(2)}`,
    'tarik'         : `Saldo Payoneer: $${payoneer.balance.toFixed(2)}`,
    'tarik-bank'    : `Saldo Bank: ${fmtIDR(bank.balance)}`,
  }

  let btnLabel = 'Konfirmasi'
  if (type === 'cairkan'       && soloCalc)             btnLabel = `Cairkan $${soloCalc.net.toFixed(2)} ke Payoneer`
  if (type === 'cairkan-joint' && jointCalc)            btnLabel = `Cairkan $${(myNum+partnerNum).toFixed(2)} (Bareng)`
  if (type === 'tarik'         && myNum && kursNum)     btnLabel = `Tarik $${myNum.toFixed(2)} → ${fmtIDR(myNum * kursNum)}`
  if (type === 'tarik-bank'    && myNum)                btnLabel = `Catat ${fmtIDR(myNum)}`

  const canSubmit = myNum > 0 && (isBankOnly || kursNum > 0) && (!isJoint || partnerNum > 0) && !saving

  async function handleSubmit() {
    setError('')
    if (myNum > myMax) { setError('Jumlah melebihi saldo kamu.'); return }
    if (isJoint && partnerNum > partner.eldoradoBalance) {
      setError(`Porsi ${partner.displayName} melebihi saldo mereka.`); return
    }
    setSaving(true)
    try {
      await onSubmit({ type, amount: myNum, partnerAmount: isJoint ? partnerNum : undefined, kurs: kursNum, notes })
      onClose()
    } catch (e: unknown) {
      setError(e instanceof Error ? e.message : 'Terjadi kesalahan')
    } finally { setSaving(false) }
  }

  const quickBtns = (who: 'my' | 'partner', accentColor: string) => (
    <div style={{ display: 'flex', gap: 8, marginBottom: 10 }}>
      {[0.25, 0.5, 0.75, 1].map(p => (
        <button key={p} onClick={() => setQuick(p, who)} style={{
          flex: 1, padding: '7px 0', borderRadius: 10, fontSize: 10,
          fontFamily: "'DM Mono',monospace", background: 'transparent', cursor: 'pointer',
          border: p === 1 ? `1px solid ${accentColor}66` : '1px solid rgba(255,255,255,0.1)',
          color: p === 1 ? accentColor : '#6B7280', transition: 'all 0.15s',
        }}>
          {p === 1 ? 'Semua' : `${p * 100}%`}
        </button>
      ))}
    </div>
  )

  return (
    <>
      <div onClick={onClose} style={{ position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.6)', backdropFilter: 'blur(4px)', zIndex: 200 }} />
      <div style={{
        position: 'fixed', bottom: 0, left: '50%', transform: 'translateX(-50%)',
        width: '100%', maxWidth: 430, background: '#13161D',
        border: '1px solid rgba(255,255,255,0.07)', borderBottom: 'none',
        borderRadius: '20px 20px 0 0', padding: '6px 20px 40px',
        zIndex: 201, maxHeight: '92dvh', overflowY: 'auto',
        animation: 'slideUp 0.25s cubic-bezier(0.32,0.72,0,1)',
      }}>
        <style>{`@keyframes slideUp{from{transform:translateX(-50%) translateY(100%)}to{transform:translateX(-50%) translateY(0)}}`}</style>
        <div style={{ width: 40, height: 4, borderRadius: 2, background: 'rgba(255,255,255,0.15)', margin: '10px auto 20px' }} />

        <h2 style={{ fontFamily: "'Syne',sans-serif", fontWeight: 700, fontSize: 18, color: '#F0F2F8', marginBottom: 4 }}>
          {titles[type]}
        </h2>
        <p style={{ fontSize: 11, color: '#6B7280', fontFamily: "'DM Mono',monospace", marginBottom: 20 }}>
          {subtitles[type]}
        </p>

        {/* Porsi saya */}
        <label style={labelStyle}>{isJoint ? 'Porsi Kamu (USD)' : isBankOnly ? 'Jumlah Ditarik (IDR)' : 'Jumlah (USD)'}</label>
        {quickBtns('my', accent)}
        <div style={{ position: 'relative', marginBottom: 14 }}>
          <span style={prefixStyle}>{isBankOnly ? 'Rp' : '$'}</span>
          <input type="number" step={isBankOnly ? '1000' : '0.01'} placeholder="0"
            value={myAmount} onChange={e => setMyAmount(e.target.value)}
            style={{ ...inputBase, color: accent }} />
        </div>

        {/* Porsi partner (joint only) */}
        {isJoint && (
          <>
            <label style={labelStyle}>Porsi {partner.displayName} (USD)</label>
            {quickBtns('partner', '#57C8FF')}
            <div style={{ position: 'relative', marginBottom: 14 }}>
              <span style={prefixStyle}>$</span>
              <input type="number" step="0.01" placeholder="0"
                value={partnerAmount} onChange={e => setPartnerAmount(e.target.value)}
                style={{ ...inputBase, color: '#57C8FF' }} />
            </div>
          </>
        )}

        {/* Kurs */}
        {!isBankOnly && (
          <div style={{ marginBottom: 14 }}>
            <label style={labelStyle}>Kurs USD/IDR</label>
            <div style={{ position: 'relative' }}>
              <span style={prefixStyle}>Rp</span>
              <input type="number" value={kursInput} onChange={e => setKursInput(e.target.value)}
                style={{ ...inputBase, color: '#C8FF57' }} />
            </div>
          </div>
        )}

        {/* Preview: solo cairkan */}
        {soloCalc && (
          <div style={{ background: '#0D0F14', border: '1px solid rgba(255,255,255,0.08)', borderRadius: 12, padding: '12px 14px', marginBottom: 14, display: 'flex', flexDirection: 'column', gap: 6 }}>
            <Row l="Dicairkan"      v={`$${myNum.toFixed(2)}`} />
            <Row l="Fee (4% + $2)"  v={`−$${soloCalc.fee.toFixed(2)}`} color="#FB923C" />
            <div style={{ height: 1, background: 'rgba(255,255,255,0.08)' }} />
            <Row l="Masuk Payoneer" v={`$${soloCalc.net.toFixed(2)}`}   color="#57C8FF" />
            <Row l="≈ IDR"          v={fmtIDR(soloCalc.netIdr)}          color="#6B7280" />
          </div>
        )}

        {/* Preview: joint cairkan */}
        {jointCalc && (
          <div style={{ background: '#0D0F14', border: '1px solid rgba(200,255,87,0.12)', borderRadius: 12, padding: '12px 14px', marginBottom: 14, display: 'flex', flexDirection: 'column', gap: 5 }}>
            <Row l="Total dicairkan"          v={`$${(myNum+partnerNum).toFixed(2)}`} />
            <Row l="Total fee (4%+$2, dibagi proporsional)" v={`−$${jointCalc.totalFee.toFixed(2)}`} color="#FB923C" />
            <div style={{ height: 1, background: 'rgba(255,255,255,0.08)', margin: '4px 0' }} />

            <p style={{ fontSize: 9, color: '#C8FF57', fontFamily: "'DM Mono',monospace", textTransform: 'uppercase', letterSpacing: '0.1em' }}>Porsi Kamu</p>
            <Row l={`Fee kamu (${myNum.toFixed(2)}/${(myNum+partnerNum).toFixed(2)} × total fee)`} v={`−$${jointCalc.aFee.toFixed(2)}`} color="#FB923C" />
            <Row l="Nett kamu → Payoneer" v={`$${jointCalc.aNet.toFixed(2)}`} color="#C8FF57" />
            <Row l="≈ IDR" v={fmtIDR(jointCalc.aNetIdr)} color="#6B7280" />
            <div style={{ height: 1, background: 'rgba(255,255,255,0.08)', margin: '4px 0' }} />

            <p style={{ fontSize: 9, color: '#57C8FF', fontFamily: "'DM Mono',monospace", textTransform: 'uppercase', letterSpacing: '0.1em' }}>Porsi {partner.displayName}</p>
            <Row l={`Fee ${partner.displayName} (${partnerNum.toFixed(2)}/${(myNum+partnerNum).toFixed(2)} × total fee)`} v={`−$${jointCalc.bFee.toFixed(2)}`} color="#FB923C" />
            <Row l={`Nett → Payoneer`} v={`$${jointCalc.bNet.toFixed(2)}`} color="#57C8FF" />
            <Row l="≈ IDR" v={fmtIDR(jointCalc.bNetIdr)} color="#6B7280" />
          </div>
        )}

        {/* Preview: payoneer → bank */}
        {type === 'tarik' && myNum > 0 && kursNum > 0 && (
          <div style={{ background: '#0D0F14', border: '1px solid rgba(255,255,255,0.08)', borderRadius: 12, padding: '12px 14px', marginBottom: 14 }}>
            <Row l="Diterima di Bank" v={fmtIDR(myNum * kursNum)} color="#C084FC" />
          </div>
        )}

        {/* Notes */}
        <div style={{ marginBottom: 16 }}>
          <label style={labelStyle}>Keterangan (opsional)</label>
          <input type="text" placeholder="cth: kebutuhan pribadi..."
            value={notes} onChange={e => setNotes(e.target.value)}
            style={{ ...inputBase, paddingLeft: 14, color: '#F0F2F8' }} />
        </div>

        {error && <p style={{ color: '#F87171', fontSize: 11, fontFamily: "'DM Mono',monospace", textAlign: 'center', marginBottom: 12 }}>⚠ {error}</p>}

        <button onClick={handleSubmit} disabled={!canSubmit} style={{
          width: '100%', padding: '15px 0', borderRadius: 14, border: 'none',
          background: canSubmit ? '#C8FF57' : '#1A1E28',
          color: canSubmit ? '#0D0F14' : '#4B5563',
          fontFamily: "'Syne',sans-serif", fontWeight: 700, fontSize: 14,
          cursor: canSubmit ? 'pointer' : 'not-allowed',
          transition: 'all 0.15s', marginBottom: 8,
        }}>
          {saving ? 'Memproses…' : btnLabel}
        </button>
        <button onClick={onClose} style={{ width: '100%', padding: '12px 0', background: 'transparent', border: 'none', color: '#6B7280', fontFamily: "'DM Mono',monospace", fontSize: 12, cursor: 'pointer' }}>
          Batal
        </button>
      </div>
    </>
  )
}