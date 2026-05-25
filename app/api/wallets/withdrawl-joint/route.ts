// app/api/wallets/withdraw-joint/route.ts
import { NextResponse } from 'next/server'
import { supabaseAdmin } from '@/lib/supabase-admin'
import { calcJointWithdraw } from '@/lib/calc-joint'

export async function POST(req: Request) {
  try {
    // Auth: ambil user dari Bearer token
    const authHeader = req.headers.get('Authorization')
    const token = authHeader?.replace('Bearer ', '')
    const { data: { user }, error: authError } = await supabaseAdmin.auth.getUser(token)
    if (!user || authError) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    const body = await req.json()
    const { my_amount, partner_amount, kurs, notes = '' } = body

    if (!my_amount || !partner_amount || !kurs) {
      return NextResponse.json({ error: 'my_amount, partner_amount, kurs wajib diisi' }, { status: 400 })
    }

    // Cari partner (user lain selain yang login)
    const { data: profiles, error: profErr } = await supabaseAdmin
      .from('user_profiles')
      .select('id')

    if (profErr) throw profErr

    const partnerId = profiles?.find(p => p.id !== user.id)?.id
    if (!partnerId) {
      return NextResponse.json({ error: 'Partner tidak ditemukan' }, { status: 404 })
    }

    // Kalkulasi fee proporsional
    const calc = calcJointWithdraw(my_amount, partner_amount, kurs)

    // Atomic update via DB function
    const { data, error } = await supabaseAdmin.rpc('process_joint_withdrawal', {
      p_initiated_by  : user.id,
      p_user_a_id     : user.id,
      p_user_b_id     : partnerId,
      p_user_a_amount : calc.aGross,
      p_user_b_amount : calc.bGross,
      p_user_a_fee    : calc.aFee,
      p_user_b_fee    : calc.bFee,
      p_user_a_net    : calc.aNet,
      p_user_b_net    : calc.bNet,
      p_kurs          : kurs,
      p_notes         : notes,
    })

    if (error) throw error

    return NextResponse.json({ success: true, withdrawal_id: data, calc })
  } catch (e: any) {
    console.error('[withdraw-joint]', e)
    return NextResponse.json({ error: e.message ?? 'Terjadi kesalahan' }, { status: 500 })
  }
}