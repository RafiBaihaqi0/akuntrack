'use client'
// app/balance/page.tsx

import { useState, useEffect, useCallback } from 'react'
import TransferModal, { TransferType, TransferPayload } from '@/components/modals/TransferModal'
import { supabase } from '@/lib/supabase'
import {
  getWallets, getTransactions, getSettings,
  transferEldoradoToPayoneer, transferPayoneerToBank, withdrawFromBank,
  fmtIDR,
} from '@/lib/api'
import { useRequireAuth } from '@/lib/useRequireAuth'

const TX_ICONS:  Record<string, string> = { sale_in:'💰', eldorado_to_payoneer:'💸', payoneer_to_bank:'🏦', bank_withdrawal:'🏧', joint_withdrawal:'🤝' }
const TX_LABELS: Record<string, string> = { sale_in:'Akun Terjual → Eldorado', eldorado_to_payoneer:'Eldorado → Payoneer', payoneer_to_bank:'Payoneer → Bank', bank_withdrawal:'Bank → Ditarik', joint_withdrawal:'Cairkan Bareng' }

export default function BalancePage() {
    useRequireAuth()
  const [wallets,  setWallets]  = useState<any[]>([])
  const [txs,      setTxs]      = useState<any[]>([])
  const [kurs,     setKurs]     = useState(16340)
  const [modal,    setModal]    = useState<TransferType | null>(null)
  const [loading,  setLoading]  = useState(true)

  // Partner info
  const [partnerName,    setPartnerName]    = useState('Partner')
  const [partnerEldorado,setPartnerEldorado]= useState(0)

  const load = useCallback(async () => {
    setLoading(true)
    try {
      const [wRes, tRes, sRes] = await Promise.all([
        getWallets(),
        getTransactions({ limit: 20 }),
        getSettings(),
      ])
      setWallets(wRes.data || [])
      setTxs(tRes.data || [])
      if (sRes.data?.kurs) setKurs(sRes.data.kurs)

      // Load saldo Eldorado partner (baca dari user_wallets semua user)
      // user_profiles: semua bisa baca (policy SELECT USING true)
      const { data: profiles } = await supabase
        .from('user_profiles')
        .select('id, display_name')

      const { data: { user } } = await supabase.auth.getUser()

      if (profiles && user) {
        const partner = profiles.find(p => p.id !== user.id)
        if (partner) {
          setPartnerName(partner.display_name)

          // Ambil saldo Eldorado partner
          // NOTE: user_wallets hanya bisa baca milik sendiri,
          // jadi buat server function / RPC khusus untuk ini
          const { data: partnerWallet } = await supabase
            .rpc('get_partner_eldorado', { p_partner_id: partner.id })

          setPartnerEldorado(partnerWallet ?? 0)
        }
      }
    } catch (e) { console.error(e) }
    finally { setLoading(false) }
  }, [])

  useEffect(() => { load() }, [load])

  const getW = (t: string) => wallets.find(w => w.wallet_type === t)
  const eld  = getW('eldorado')
  const pay  = getW('payoneer')
  const bnk  = getW('bank')

  async function handleTransfer(payload: TransferPayload) {
    if (payload.type === 'cairkan') {
      await transferEldoradoToPayoneer({ amount_usd: payload.amount, kurs: payload.kurs!, notes: payload.notes })
    } else if (payload.type === 'cairkan-joint') {
      const res = await fetch('/api/wallets/withdraw-joint', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          my_amount     : payload.amount,
          partner_amount: payload.partnerAmount,
          kurs          : payload.kurs,
          notes         : payload.notes,
        }),
      })
      if (!res.ok) {
        const d = await res.json()
        throw new Error(d.error ?? 'Gagal cairkan bareng')
      }
    } else if (payload.type === 'tarik') {
      await transferPayoneerToBank({ amount_usd: payload.amount, kurs: payload.kurs!, notes: payload.notes })
    } else {
      await withdrawFromBank({ amount_idr: payload.amount, notes: payload.notes })
    }
    load()
  }

  return (
    <div className="bg-[#0D0F14] min-h-screen text-[#F0F2F8] font-mono pb-24">

      <div className="fixed bottom-20 left-0 w-64 h-64 rounded-full pointer-events-none"
        style={{ background: 'radial-gradient(circle, rgba(87,200,255,0.05) 0%, transparent 70%)', zIndex: 0 }} />

      <div className="relative z-10">
        {/* Header */}
        <div className="px-5 pt-14 pb-5">
          <p className="text-[10px] text-gray-500 uppercase tracking-widest">Alur dana</p>
          <h1 className="font-['Syne'] text-2xl font-black tracking-tight">
            Dompet & <span className="text-sky-400">Balance</span>
          </h1>
        </div>

        {loading ? (
          <div className="px-5 space-y-3">
            {[...Array(3)].map((_,i) => <div key={i} className="h-40 bg-[#13161D] rounded-2xl animate-pulse" />)}
          </div>
        ) : (
          <>
            {/* ── Eldorado ── */}
            <p className="px-5 text-[10px] text-gray-500 uppercase tracking-widest mb-2">Marketplace</p>
            <div className="px-5">
              <div className="bg-[#13161D] border border-[#C8FF57]/20 rounded-2xl p-5 relative overflow-hidden">
                <div className="absolute top-0 left-0 right-0 h-0.5 bg-gradient-to-r from-[#C8FF57] to-transparent" />
                <div className="flex items-center justify-between mb-4">
                  <div className="flex items-center gap-2">
                    <div className="w-2 h-2 rounded-full bg-[#C8FF57]" />
                    <span className="text-[11px] text-[#C8FF57] uppercase tracking-wider font-medium">Eldorado</span>
                  </div>
                  <span className="text-[10px] text-[#C8FF57] border border-[#C8FF57]/25 rounded-full px-2.5 py-0.5">USD Wallet</span>
                </div>

                {/* Saldo saya */}
                <p className="font-['Syne'] text-3xl font-black text-[#C8FF57] tracking-tight">
                  ${eld ? Number(eld.balance).toFixed(2) : '0.00'}
                </p>
                <p className="text-xs text-gray-500 mt-1">
                  ≈ {eld ? fmtIDR(Number(eld.balance) * kurs) : 'Rp 0'}
                </p>

                {/* Saldo partner (read-only, redup) */}
                <div className="mt-3 mb-4 px-3 py-2 bg-[#0D0F14] rounded-xl flex items-center justify-between">
                  <span className="text-[10px] text-gray-600 font-mono">Porsi {partnerName}</span>
                  <span className="text-[11px] text-gray-500 font-mono">${partnerEldorado.toFixed(2)}</span>
                </div>

                {/* Tombol cairkan */}
                <div className="flex gap-2">
                  <button onClick={() => setModal('cairkan')}
                    className="flex-1 py-2.5 rounded-xl border border-[#C8FF57]/30 text-[#C8FF57] text-xs bg-[#C8FF57]/10 hover:bg-[#C8FF57]/15 transition-colors">
                    ↓ Cairkan Sendiri
                  </button>
                  <button onClick={() => setModal('cairkan-joint')}
                    className="flex-1 py-2.5 rounded-xl border border-[#C8FF57]/20 text-[#C8FF57]/70 text-xs bg-[#C8FF57]/5 hover:bg-[#C8FF57]/10 transition-colors">
                    🤝 Cairkan Bareng
                  </button>
                </div>
              </div>
            </div>

            {/* Arrow */}
            <div className="flex items-center gap-3 px-8 py-3 text-gray-600 text-xs">
              <div className="flex-1 h-px bg-white/5" />⬇ Cairkan ke Payoneer
              <div className="flex-1 h-px bg-white/5" />
            </div>

            {/* ── Payoneer ── */}
            <p className="px-5 text-[10px] text-gray-500 uppercase tracking-widest mb-2">E-wallet</p>
            <div className="px-5">
              <div className="bg-[#13161D] border border-sky-400/20 rounded-2xl p-5 relative overflow-hidden">
                <div className="absolute top-0 left-0 right-0 h-0.5 bg-gradient-to-r from-sky-400 to-transparent" />
                <div className="flex items-center justify-between mb-4">
                  <div className="flex items-center gap-2">
                    <div className="w-2 h-2 rounded-full bg-sky-400" />
                    <span className="text-[11px] text-sky-400 uppercase tracking-wider font-medium">Payoneer</span>
                  </div>
                  <span className="text-[10px] text-sky-400 border border-sky-400/25 rounded-full px-2.5 py-0.5">USD Wallet</span>
                </div>
                <p className="font-['Syne'] text-3xl font-black text-sky-400 tracking-tight">
                  ${pay ? Number(pay.balance).toFixed(2) : '0.00'}
                </p>
                <p className="text-xs text-gray-500 mt-1 mb-4">
                  ≈ {pay ? fmtIDR(Number(pay.balance) * kurs) : 'Rp 0'}
                </p>
                <button onClick={() => setModal('tarik')}
                  className="w-full py-2.5 rounded-xl border border-sky-400/30 text-sky-400 text-xs bg-sky-400/10 hover:bg-sky-400/15 transition-colors">
                  ↓ Tarik ke Bank
                </button>
              </div>
            </div>

            {/* Arrow */}
            <div className="flex items-center gap-3 px-8 py-3 text-gray-600 text-xs">
              <div className="flex-1 h-px bg-white/5" />⬇ Tarik ke rekening
              <div className="flex-1 h-px bg-white/5" />
            </div>

            {/* ── Bank ── */}
            <p className="px-5 text-[10px] text-gray-500 uppercase tracking-widest mb-2">Rekening bank</p>
            <div className="px-5 mb-6">
              <div className="bg-[#13161D] border border-purple-400/20 rounded-2xl p-5 relative overflow-hidden">
                <div className="absolute top-0 left-0 right-0 h-0.5 bg-gradient-to-r from-purple-400 to-transparent" />
                <div className="flex items-center justify-between mb-4">
                  <div className="flex items-center gap-2">
                    <div className="w-2 h-2 rounded-full bg-purple-400" />
                    <span className="text-[11px] text-purple-400 uppercase tracking-wider font-medium">Bank</span>
                  </div>
                  <span className="text-[10px] text-purple-400 border border-purple-400/25 rounded-full px-2.5 py-0.5">IDR</span>
                </div>
                <p className="font-['Syne'] text-3xl font-black text-purple-400 tracking-tight">
                  {bnk ? fmtIDR(Number(bnk.balance)) : 'Rp 0'}
                </p>
                <p className="text-xs text-gray-500 mt-1 mb-4">Saldo tercatat</p>
                <button onClick={() => setModal('tarik-bank')}
                  className="w-full py-2.5 rounded-xl border border-purple-400/30 text-purple-400 text-xs bg-purple-400/10 hover:bg-purple-400/15 transition-colors">
                  ↑ Catat Penarikan
                </button>
              </div>
            </div>

            {/* ── Riwayat ── */}
            <p className="px-5 text-[10px] text-gray-500 uppercase tracking-widest mb-3">Riwayat perpindahan dana</p>
            <div className="px-5">
              {txs.length === 0 ? (
                <p className="text-center text-gray-600 text-sm py-8">Belum ada transaksi</p>
              ) : (
                txs.map((tx: any) => {
                  const isOut = tx.transfer_type === 'bank_withdrawal'
                  const isUsd = !tx.amount_idr || tx.transfer_type === 'eldorado_to_payoneer'
                  const amt   = tx.net_amount_idr || tx.amount_idr || tx.net_amount_usd || tx.amount_usd
                  return (
                    <div key={tx.id} className="flex items-center gap-3 py-3 border-b border-white/5 last:border-0">
                      <div className="w-9 h-9 rounded-xl bg-[#1A1E28] border border-white/10 flex items-center justify-center text-base flex-shrink-0">
                        {TX_ICONS[tx.transfer_type] ?? '💱'}
                      </div>
                      <div className="flex-1 min-w-0">
                        <p className="text-sm truncate">{TX_LABELS[tx.transfer_type] ?? tx.transfer_type}</p>
                        {tx.notes && <p className="text-[10px] text-gray-500">{tx.notes}</p>}
                      </div>
                      <div className="text-right flex-shrink-0">
                        <p className={`font-['Syne'] text-sm font-bold ${isOut ? 'text-orange-400' : 'text-green-400'}`}>
                          {isOut ? '−' : '+'}{isUsd ? `$${Number(tx.net_amount_usd ?? tx.amount_usd).toFixed(2)}` : fmtIDR(amt)}
                        </p>
                        <p className="text-[10px] text-gray-600">
                          {new Date(tx.transaction_at).toLocaleDateString('id-ID')}
                        </p>
                      </div>
                    </div>
                  )
                })
              )}
            </div>
          </>
        )}
      </div>

      <TransferModal
        type={modal ?? 'cairkan'}
        isOpen={modal !== null}
        onClose={() => setModal(null)}
        onSubmit={handleTransfer}
        defaultKurs={kurs}
        eldorado={{ balance: Number(eld?.balance ?? 0) }}
        payoneer={{ balance: Number(pay?.balance ?? 0) }}
        bank={{ balance: Number(bnk?.balance ?? 0) }}
        partner={{ displayName: partnerName, eldoradoBalance: partnerEldorado }}
      />
    </div>
  )
}