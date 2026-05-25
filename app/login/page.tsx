'use client'
// app/login/page.tsx

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import { supabase } from '@/lib/supabase'
import Image from 'next/image'

export default function LoginPage() {
  console.log('LoginPage rendered')
  const router = useRouter()
  const [email,    setEmail]    = useState('')
  const [password, setPassword] = useState('')
  const [loading,  setLoading]  = useState(false)
  const [error,    setError]    = useState('')

  async function handleLogin() {
    setError(''); setLoading(true)
    try {
      const { data, error } = await supabase.auth.signInWithPassword({ email, password })
      if (error) throw error
      if (data.session) {
        // Tunggu sebentar biar session tersimpan ke storage
        await new Promise(r => setTimeout(r, 100))
        router.push('/')
        router.refresh()
      }
    } catch (e: any) {
      setError(e.message ?? 'Login gagal')
    } finally {
      setLoading(false)
    }
  }

  const inputStyle = "w-full bg-[#1A1E28] border border-white/10 rounded-xl px-4 py-3.5 text-[#F0F2F8] font-mono text-sm outline-none focus:border-[#C8FF57]/40 focus:ring-2 focus:ring-[#C8FF57]/10 transition-all placeholder:text-gray-600"

  return (
    <div className="min-h-screen bg-[#0D0F14] flex flex-col items-center justify-center px-6">

      {/* Glow */}
      <div className="fixed top-1/3 left-1/2 -translate-x-1/2 w-96 h-96 rounded-full pointer-events-none"
        style={{ background: 'radial-gradient(circle, rgba(200,255,87,0.05) 0%, transparent 65%)' }} />

      <div className="w-full max-w-[360px] relative z-10">

        {/* Logo */}
        <div className="text-center mb-10">
          <div className="inline-flex items-center justify-center w-14 h-14 rounded-2xl bg-[#13161D] border border-[#C8FF57]/20 mb-4">
            <Image
              src="/icon-192.png"
              alt="AkunTrack"
              width={40}
              height={40}
              className="rounded-xl"
            />
          </div>
          <h1 className="font-['Syne'] text-2xl font-black text-[#F0F2F8] tracking-tight">
            Akun<span className="text-[#C8FF57]">Track</span>
          </h1>
          <p className="text-xs text-gray-500 font-mono mt-1 uppercase tracking-widest">
            Manajemen akun game
          </p>
        </div>

        {/* Form */}
        <div className="bg-[#13161D] border border-white/7 rounded-2xl p-6 space-y-4">
          <div>
            <label className="text-[10px] text-gray-500 uppercase tracking-widest font-mono block mb-2">
              Email
            </label>
            <input
              type="email"
              className={inputStyle}
              placeholder="email@kamu.com"
              value={email}
              onChange={e => setEmail(e.target.value)}
              onKeyDown={e => e.key === 'Enter' && handleLogin()}
              autoComplete="email"
            />
          </div>

          <div>
            <label className="text-[10px] text-gray-500 uppercase tracking-widest font-mono block mb-2">
              Password
            </label>
            <input
              type="password"
              className={inputStyle}
              placeholder="••••••••"
              value={password}
              onChange={e => setPassword(e.target.value)}
              onKeyDown={e => e.key === 'Enter' && handleLogin()}
              autoComplete="current-password"
            />
          </div>

          {error && (
            <div className="bg-red-500/10 border border-red-500/20 rounded-xl px-4 py-3">
              <p className="text-red-400 text-xs font-mono text-center">⚠ {error}</p>
            </div>
          )}

          <button
            onClick={handleLogin}
            disabled={!email || !password || loading}
            className={`w-full py-4 rounded-xl font-['Syne'] font-bold text-sm transition-all mt-2 ${
              email && password && !loading
                ? 'bg-[#C8FF57] text-[#0D0F14] active:scale-[0.98]'
                : 'bg-[#1A1E28] text-gray-600 cursor-not-allowed'
            }`}
          >
            {loading ? 'Masuk...' : 'Masuk'}
          </button>
        </div>

        <p className="text-center text-[11px] text-gray-600 font-mono mt-6">
          Hanya untuk pengguna terdaftar
        </p>
      </div>
    </div>
  )
}