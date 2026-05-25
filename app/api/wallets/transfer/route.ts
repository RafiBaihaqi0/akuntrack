// app/api/wallets/transfer/route.ts
import { NextRequest, NextResponse } from 'next/server'
import { supabaseAdmin } from '@/lib/supabase-admin'
import { calcWithdrawalFee } from '@/lib/utils'

async function getUserFromRequest(req: NextRequest) {
  const token = req.headers.get('Authorization')?.replace('Bearer ', '')
  if (!token) return null
  const { data: { user } } = await supabaseAdmin.auth.getUser(token)
  return user
}

export async function POST(req: NextRequest) {
  const user = await getUserFromRequest(req)
  if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

  const body = await req.json()
  const { type, amount_usd, amount_idr, kurs, notes } = body

  // Helper: ambil saldo wallet milik user ini
  const getWallet = async (walletType: string) => {
    const { data } = await supabaseAdmin
      .from('user_wallets')
      .select('*')
      .eq('user_id', user.id)
      .eq('wallet_type', walletType)
      .single()
    return data
  }

  // Helper: update saldo wallet milik user ini
  const updateWallet = async (walletType: string, newBalance: number) => {
    await supabaseAdmin
      .from('user_wallets')
      .update({ balance: newBalance, updated_at: new Date().toISOString() })
      .eq('user_id', user.id)
      .eq('wallet_type', walletType)
  }

  // ── Eldorado → Payoneer ──────────────────────────────────
  if (type === 'eldorado_to_payoneer') {
    if (!amount_usd || !kurs) {
      return NextResponse.json({ error: 'amount_usd dan kurs wajib diisi' }, { status: 400 })
    }

    const eldorado = await getWallet('eldorado')
    if (!eldorado || eldorado.balance < amount_usd) {
      return NextResponse.json({ error: 'Saldo Eldorado tidak cukup' }, { status: 400 })
    }

    const { feeUsd, netUsd, feeIdr, netIdr } = calcWithdrawalFee(amount_usd, kurs)
    if (netUsd <= 0) {
      return NextResponse.json({ error: 'Jumlah terlalu kecil, fee melebihi nominal' }, { status: 400 })
    }

    const payoneer = await getWallet('payoneer')
    await updateWallet('eldorado', eldorado.balance - amount_usd)
    await updateWallet('payoneer', (payoneer?.balance || 0) + netUsd)

    const { data, error } = await supabaseAdmin
      .from('wallet_transactions')
      .insert({
        user_id      : user.id,
        transfer_type: 'eldorado_to_payoneer',
        from_wallet  : 'eldorado',
        to_wallet    : 'payoneer',
        amount_usd,
        amount_idr   : Math.round(amount_usd * kurs),
        kurs,
        fee_pct      : 4,
        fee_flat_usd : 2,
        fee_usd      : feeUsd,
        fee_idr      : feeIdr,
        net_amount_usd: netUsd,
        net_amount_idr: netIdr,
        notes        : notes || '',
      })
      .select().single()

    if (error) return NextResponse.json({ error: error.message }, { status: 500 })

    return NextResponse.json({
      data,
      summary: {
        amount_usd, fee_usd: feeUsd, net_usd: netUsd,
        fee_idr: feeIdr, net_idr: netIdr,
        message: `Berhasil cairkan $${netUsd} ke Payoneer (fee: $${feeUsd})`
      }
    })
  }

  // ── Payoneer → Bank ──────────────────────────────────────
  if (type === 'payoneer_to_bank') {
    if (!amount_usd || !kurs) {
      return NextResponse.json({ error: 'amount_usd dan kurs wajib diisi' }, { status: 400 })
    }

    const payoneer = await getWallet('payoneer')
    if (!payoneer || payoneer.balance < amount_usd) {
      return NextResponse.json({ error: 'Saldo Payoneer tidak cukup' }, { status: 400 })
    }

    const amountIdr = Math.round(amount_usd * kurs)
    const bank      = await getWallet('bank')

    await updateWallet('payoneer', payoneer.balance - amount_usd)
    await updateWallet('bank', (bank?.balance || 0) + amountIdr)

    const { data, error } = await supabaseAdmin
      .from('wallet_transactions')
      .insert({
        user_id       : user.id,
        transfer_type : 'payoneer_to_bank',
        from_wallet   : 'payoneer',
        to_wallet     : 'bank',
        amount_usd,
        amount_idr    : amountIdr,
        kurs,
        net_amount_usd: amount_usd,
        net_amount_idr: amountIdr,
        notes         : notes || '',
      })
      .select().single()

    if (error) return NextResponse.json({ error: error.message }, { status: 500 })

    return NextResponse.json({
      data,
      summary: {
        amount_usd, amount_idr: amountIdr,
        message: `Berhasil tarik $${amount_usd} → Rp ${amountIdr.toLocaleString('id')}`
      }
    })
  }

  // ── Bank Withdrawal ──────────────────────────────────────
  if (type === 'bank_withdrawal') {
    if (!amount_idr) {
      return NextResponse.json({ error: 'amount_idr wajib diisi' }, { status: 400 })
    }

    const bank = await getWallet('bank')
    if (!bank || bank.balance < amount_idr) {
      return NextResponse.json({ error: 'Saldo bank tidak cukup' }, { status: 400 })
    }

    await updateWallet('bank', bank.balance - amount_idr)

    const { data, error } = await supabaseAdmin
      .from('wallet_transactions')
      .insert({
        user_id      : user.id,
        transfer_type: 'bank_withdrawal',
        from_wallet  : 'bank',
        amount_idr,
        notes        : notes || 'Penarikan tunai',
      })
      .select().single()

    if (error) return NextResponse.json({ error: error.message }, { status: 500 })

    return NextResponse.json({
      data,
      summary: {
        amount_idr,
        remaining: bank.balance - amount_idr,
        message: `Berhasil catat penarikan Rp ${amount_idr.toLocaleString('id')}`
      }
    })
  }

  return NextResponse.json({ error: 'Transfer type tidak dikenal' }, { status: 400 })
}