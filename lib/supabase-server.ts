// lib/supabase-server.ts
import { supabaseAdmin } from '@/lib/supabase-admin'
import { cookies } from 'next/headers'
import { createServerClient } from '@supabase/ssr'

// Untuk API routes yang butuh auth context (RLS aktif)
export async function requireUser() {
  // Ambil token dari cookie, verifikasi via admin
  const cookieStore = await cookies()
  const token = cookieStore.get('sb-access-token')?.value

  const { data: { user }, error } = await supabaseAdmin.auth.getUser(token)
  if (error || !user) throw new Error('Unauthorized')

  return { supabase: supabaseAdmin, user }
}