// app/api/transactions/route.ts
import { NextRequest, NextResponse } from 'next/server'
import { supabaseAdmin } from '@/lib/supabase-admin'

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
  const type  = searchParams.get('type')
  const limit = parseInt(searchParams.get('limit') || '30')

  let query = supabaseAdmin
    .from('wallet_transactions')
    .select('*, accounts(game_name, account_content)')
    .eq('user_id', user.id)       // ← filter per user
    .order('transaction_at', { ascending: false })
    .limit(limit)

  if (type) query = query.eq('transfer_type', type)

  const { data, error } = await query
  if (error) return NextResponse.json({ error: error.message }, { status: 500 })
  return NextResponse.json({ data })
}