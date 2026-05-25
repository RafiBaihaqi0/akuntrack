// app/api/accounts/[id]/status/route.ts
import { NextRequest, NextResponse } from 'next/server'
import { supabaseAdmin } from '@/lib/supabase-admin'
import { calcSaleProfit } from '@/lib/utils'

async function getUserFromRequest(req: NextRequest) {
  const token = req.headers.get('Authorization')?.replace('Bearer ', '')
  if (!token) return null
  const { data: { user } } = await supabaseAdmin.auth.getUser(token)
  return user
}

export async function PATCH(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const user = await getUserFromRequest(req)
  if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

  const { id } = await params
  const body = await req.json()
  const { status, sold_price_usd, sold_kurs } = body

  if (!status) {
    return NextResponse.json({ error: 'status wajib diisi' }, { status: 400 })
  }

  // Ambil akun — pastikan milik user ini
  const { data: account, error: fetchErr } = await supabaseAdmin
    .from('accounts')
    .select('*')
    .eq('id', id)
    .eq('user_id', user.id)   // ← cek kepemilikan
    .single()

  if (fetchErr) return NextResponse.json({ error: 'Akun tidak ditemukan' }, { status: 404 })

  let updateFields: Record<string, any> = { status }

  if (status === 'sold') {
    if (!sold_price_usd || !sold_kurs) {
      return NextResponse.json(
        { error: 'sold_price_usd dan sold_kurs wajib diisi saat sold' },
        { status: 400 }
      )
    }

    const { data: settings } = await supabaseAdmin
      .from('settings').select('fee_eldorado').single()
    const feePct = settings?.fee_eldorado || 15

    const { priceIdr, feeIdr, grossProfit, nettProfit } =
      calcSaleProfit(account.modal_idr, sold_price_usd, sold_kurs, feePct)

    updateFields = {
      ...updateFields,
      sold_price_usd, sold_kurs,
      sold_at: new Date().toISOString(),
      sold_price_idr: priceIdr,
      fee_pct: feePct,
      fee_idr: feeIdr,
      gross_profit: grossProfit,
      nett_profit: nettProfit,
    }

    // Update saldo Eldorado milik user ini (user_wallets, bukan wallets lama)
    const { data: eldorado } = await supabaseAdmin
      .from('user_wallets')
      .select('balance')
      .eq('user_id', user.id)
      .eq('wallet_type', 'eldorado')
      .single()

    await supabaseAdmin
      .from('user_wallets')
      .update({ balance: (eldorado?.balance || 0) + sold_price_usd, updated_at: new Date().toISOString() })
      .eq('user_id', user.id)
      .eq('wallet_type', 'eldorado')

    // Catat transaksi dengan user_id
    await supabaseAdmin.from('wallet_transactions').insert({
      user_id: user.id,             // ← tag ke user
      transfer_type: 'sale_in',
      to_wallet: 'eldorado',
      amount_usd: sold_price_usd,
      amount_idr: priceIdr,
      kurs: sold_kurs,
      account_id: id,
      notes: `${account.game_name} — ${account.account_content} terjual`,
    })
  }

  const { data, error } = await supabaseAdmin
    .from('accounts')
    .update(updateFields)
    .eq('id', id)
    .eq('user_id', user.id)
    .select()
    .single()

  if (error) return NextResponse.json({ error: error.message }, { status: 500 })
  return NextResponse.json({ data })
}