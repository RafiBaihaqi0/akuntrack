// app/api/accounts/route.ts
import { NextRequest, NextResponse } from 'next/server'
import { supabaseAdmin } from '@/lib/supabase-admin'
import { calcSaleProfit } from '@/lib/utils'

// Helper: ambil user dari Bearer token
async function getUserFromRequest(req: NextRequest) {
  const token = req.headers.get('Authorization')?.replace('Bearer ', '')
  if (!token) return null
  const { data: { user } } = await supabaseAdmin.auth.getUser(token)
  return user
}

export async function GET(req: NextRequest) {
  const user = await getUserFromRequest(req)
  if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

  const { searchParams } = new URL(req.url)
  const status = searchParams.get('status')
  const search = searchParams.get('search')
  const page   = parseInt(searchParams.get('page')  || '1')
  const limit  = parseInt(searchParams.get('limit') || '20')
  const offset = (page - 1) * limit

  // Filter by user_id — hanya data milik user ini
  let query = supabaseAdmin
    .from('accounts')
    .select('*', { count: 'exact' })
    .eq('user_id', user.id)           // ← filter per user
    .order('created_at', { ascending: false })
    .range(offset, offset + limit - 1)

  if (status && status !== 'all') query = query.eq('status', status)
  if (search) query = query.or(
    `game_name.ilike.%${search}%,account_content.ilike.%${search}%,username.ilike.%${search}%`
  )

  const { data, error, count } = await query
  if (error) return NextResponse.json({ error: error.message }, { status: 500 })
  return NextResponse.json({ data, count, page, limit })
}

export async function POST(req: NextRequest) {
  const user = await getUserFromRequest(req)
  if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

  const body = await req.json()
  const { game_name, account_content, username, modal_idr, status, notes, sold_price_usd, sold_kurs, sold_at } = body

  if (!game_name || !modal_idr) {
    return NextResponse.json({ error: 'game_name dan modal_idr wajib diisi' }, { status: 400 })
  }

  const { data: settings } = await supabaseAdmin
    .from('settings').select('fee_eldorado, kurs').single()

  let soldFields = {}
  if (status === 'sold' && sold_price_usd && sold_kurs) {
    const feePct = settings?.fee_eldorado || 15
    const { priceIdr, feeIdr, grossProfit, nettProfit } =
      calcSaleProfit(modal_idr, sold_price_usd, sold_kurs, feePct)

    soldFields = {
      sold_price_usd, sold_kurs,
      sold_at: sold_at || new Date().toISOString(),
      sold_price_idr: priceIdr,
      fee_pct: feePct, fee_idr: feeIdr,
      gross_profit: grossProfit, nett_profit: nettProfit,
    }

    // Tambah saldo Eldorado milik user ini
    await supabaseAdmin.rpc('increment_user_wallet', {
      p_user_id: user.id,
      p_wallet : 'eldorado',
      p_amount : sold_price_usd,
    })
  }

  const { data, error } = await supabaseAdmin
    .from('accounts')
    .insert({
      user_id: user.id,             // ← simpan user_id
      game_name,
      account_content: account_content || '',
      username: username || '',
      modal_idr,
      status: status || 'belum_post',
      notes: notes || '',
      ...soldFields,
    })
    .select()
    .single()

  if (error) return NextResponse.json({ error: error.message }, { status: 500 })
  return NextResponse.json({ data }, { status: 201 })
}