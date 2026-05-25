// app/api/laporan/route.ts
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
  const period = searchParams.get('period') || 'bulan'
  const offset = parseInt(searchParams.get('offset') || '0')

  const now = new Date()
  let dateFrom: Date
  let dateTo = new Date(now)

  if (period === 'minggu') {
    dateFrom = new Date(now)
    dateFrom.setDate(dateFrom.getDate() - 7 * offset)
    dateTo   = new Date(dateFrom)
    dateFrom.setDate(dateFrom.getDate() - 7)
  } else if (period === 'bulan') {
    dateFrom = new Date(now.getFullYear(), now.getMonth() - offset, 1)
    dateTo   = new Date(now.getFullYear(), now.getMonth() - offset + 1, 0)
  } else {
    dateFrom = new Date(now.getFullYear() - offset, 0, 1)
    dateTo   = new Date(now.getFullYear() - offset, 11, 31)
  }

  // Hanya akun milik user ini
  const { data: soldAccounts, error } = await supabaseAdmin
    .from('accounts')
    .select('*')
    .eq('user_id', user.id)       // ← filter per user
    .eq('status', 'sold')
    .gte('sold_at', dateFrom.toISOString())
    .lte('sold_at', dateTo.toISOString())
    .order('nett_profit', { ascending: false })

  if (error) return NextResponse.json({ error: error.message }, { status: 500 })

  const totalSold  = soldAccounts?.length || 0
  const totalModal = soldAccounts?.reduce((s, a) => s + a.modal_idr, 0)    || 0
  const totalGross = soldAccounts?.reduce((s, a) => s + a.gross_profit, 0) || 0
  const totalFee   = soldAccounts?.reduce((s, a) => s + a.fee_idr, 0)      || 0
  const totalNett  = soldAccounts?.reduce((s, a) => s + a.nett_profit, 0)  || 0

  // Status breakdown — hanya akun milik user ini
  const { data: statusBreakdown } = await supabaseAdmin
    .from('accounts')
    .select('status')
    .eq('user_id', user.id)       // ← filter per user

  const statusCount: Record<string, number> = {}
  statusBreakdown?.forEach(a => {
    statusCount[a.status] = (statusCount[a.status] || 0) + 1
  })

  return NextResponse.json({
    period, dateFrom, dateTo,
    summary: { totalSold, totalModal, totalGross, totalFee, totalNett },
    topAccounts: soldAccounts?.slice(0, 5),
    statusBreakdown: statusCount,
    allSold: soldAccounts,
  })
}