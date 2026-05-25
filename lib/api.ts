// lib/api.ts
import { supabase } from '@/lib/supabase'

const BASE = '/api'

// ─── Helper: fetch dengan Authorization header otomatis ──────
async function authFetch(input: string, init: RequestInit = {}) {
  const { data: { session } } = await supabase.auth.getSession()
  const token = session?.access_token ?? ''

  const res = await fetch(input, {
    ...init,
    headers: {
      'Content-Type': 'application/json',
      'Authorization': `Bearer ${token}`,
      ...init.headers,
    },
  })
  return res
}

// ─── ACCOUNTS ───────────────────────────────────────────────

export async function getAccounts(params?: {
  status?: string
  search?: string
  page?  : number
  limit? : number
}) {
  const qs = new URLSearchParams(
    Object.fromEntries(
      Object.entries(params || {})
        .filter(([, v]) => v != null)
        .map(([k, v]) => [k, String(v)])
    )
  ).toString()
  const res = await authFetch(`${BASE}/accounts?${qs}`)
  if (!res.ok) throw new Error('Gagal mengambil data akun')
  return res.json()
}

export async function createAccount(body: {
  game_name       : string
  account_content : string
  username        : string
  modal_idr       : number
  status          : string
  notes?          : string
  sold_price_usd? : number
  sold_kurs?      : number
}) {
  const res = await authFetch(`${BASE}/accounts`, {
    method: 'POST',
    body  : JSON.stringify(body),
  })
  if (!res.ok) throw new Error('Gagal menyimpan akun')
  return res.json()
}

export async function updateAccountStatus(id: string, body: {
  status         : string
  sold_price_usd?: number
  sold_kurs?     : number
}) {
  const res = await authFetch(`${BASE}/accounts/${id}/status`, {
    method: 'PATCH',
    body  : JSON.stringify(body),
  })
  if (!res.ok) throw new Error('Gagal mengubah status')
  return res.json()
}

export async function deleteAccount(id: string) {
  const res = await authFetch(`${BASE}/accounts/${id}`, { method: 'DELETE' })
  if (!res.ok) throw new Error('Gagal menghapus akun')
  return res.json()
}

// ─── WALLETS ────────────────────────────────────────────────

export async function getWallets() {
  const res = await authFetch(`${BASE}/wallets`)
  if (!res.ok) throw new Error('Gagal mengambil data wallet')
  return res.json()
}

export async function transferEldoradoToPayoneer(body: {
  amount_usd: number
  kurs      : number
  notes?    : string
}) {
  const res = await authFetch(`${BASE}/wallets/transfer`, {
    method: 'POST',
    body  : JSON.stringify({ type: 'eldorado_to_payoneer', ...body }),
  })
  if (!res.ok) throw new Error('Gagal melakukan transfer')
  return res.json()
}

export async function transferPayoneerToBank(body: {
  amount_usd: number
  kurs      : number
  notes?    : string
}) {
  const res = await authFetch(`${BASE}/wallets/transfer`, {
    method: 'POST',
    body  : JSON.stringify({ type: 'payoneer_to_bank', ...body }),
  })
  if (!res.ok) throw new Error('Gagal melakukan transfer')
  return res.json()
}

export async function withdrawFromBank(body: {
  amount_idr: number
  notes?    : string
}) {
  const res = await authFetch(`${BASE}/wallets/transfer`, {
    method: 'POST',
    body  : JSON.stringify({ type: 'bank_withdrawal', ...body }),
  })
  if (!res.ok) throw new Error('Gagal mencatat penarikan')
  return res.json()
}

// ─── TRANSACTIONS ────────────────────────────────────────────

export async function getTransactions(params?: { type?: string; limit?: number }) {
  const qs = new URLSearchParams(
    Object.fromEntries(
      Object.entries(params || {})
        .filter(([, v]) => v != null)
        .map(([k, v]) => [k, String(v)])
    )
  ).toString()
  const res = await authFetch(`${BASE}/transactions?${qs}`)
  if (!res.ok) throw new Error('Gagal mengambil transaksi')
  return res.json()
}

// ─── LAPORAN ─────────────────────────────────────────────────

export async function getLaporan(params?: {
  period?: 'minggu' | 'bulan' | 'tahun'
  offset?: number
}) {
  const qs = new URLSearchParams(
    Object.fromEntries(
      Object.entries(params || {})
        .filter(([, v]) => v != null)
        .map(([k, v]) => [k, String(v)])
    )
  ).toString()
  const res = await authFetch(`${BASE}/laporan?${qs}`)
  if (!res.ok) throw new Error('Gagal mengambil laporan')
  return res.json()
}

// ─── SETTINGS ────────────────────────────────────────────────

export async function getSettings() {
  const res = await authFetch(`${BASE}/settings`)
  if (!res.ok) throw new Error('Gagal mengambil settings')
  return res.json()
}

export async function updateSettings(body: Partial<{
  user_name    : string
  store_link   : string
  kurs         : number
  auto_kurs    : boolean
  fee_eldorado : number
}>) {
  const res = await authFetch(`${BASE}/settings`, {
    method: 'PATCH',
    body  : JSON.stringify(body),
  })
  if (!res.ok) throw new Error('Gagal menyimpan settings')
  return res.json()
}

// ─── UTILS ───────────────────────────────────────────────────

export function fmtIDR(n: number): string {
  if (n >= 1_000_000) return `Rp ${(n / 1_000_000).toFixed(2)}jt`
  if (n >= 1_000)     return `Rp ${Math.round(n / 1_000)}K`
  return `Rp ${Math.round(n)}`
}

export function calcSaleProfit(modalIdr: number, priceUsd: number, kurs: number, feePct = 15) {
  const priceIdr    = priceUsd * kurs
  const feeIdr      = priceIdr * (feePct / 100)
  const grossProfit = priceIdr - modalIdr
  const nettProfit  = grossProfit - feeIdr
  return { priceIdr, feeIdr, grossProfit, nettProfit }
}

export function calcWithdrawalFee(amountUsd: number, kurs: number) {
  const feeUsd = parseFloat(((amountUsd * 0.04) + 2).toFixed(2))
  const netUsd = parseFloat((amountUsd - feeUsd).toFixed(2))
  const feeIdr = Math.round(feeUsd * kurs)
  const netIdr = Math.round(netUsd * kurs)
  return { feeUsd, netUsd, feeIdr, netIdr }
}