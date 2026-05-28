'use client'
// app/settings/page.tsx

import { useState, useEffect } from 'react'
import { useRouter } from 'next/navigation'
import { getSettings, updateSettings } from '@/lib/api'
import { useRequireAuth } from '@/lib/useRequireAuth'
import { supabase } from '@/lib/supabase'

type ModalType = 'kurs' | 'fee' | 'profile' | 'addgame' | 'reset' | 'logout' | null

export default function SettingsPage() {
  useRequireAuth()
  const router = useRouter()

  const [settings,  setSettings]  = useState<any>(null)
  const [userEmail, setUserEmail] = useState('')
  const [games,     setGames]     = useState<{ emoji: string; name: string }[]>([])
  const [emojiVal,  setEmojiVal]  = useState('🎮')
  const [modal,     setModal]     = useState<ModalType>(null)
  const [loading,   setLoading]   = useState(true)
  const [saving,    setSaving]    = useState(false)
  const [toast,     setToast]     = useState('')

  const [kursVal, setKursVal] = useState('')
  const [feeVal,  setFeeVal]  = useState('')
  const [nameVal, setNameVal] = useState('')
  const [linkVal, setLinkVal] = useState('')
  const [gameVal, setGameVal] = useState('')

  const [autoKurs,  setAutoKurs]  = useState(true)
  const [notifDay,  setNotifDay]  = useState(true)
  const [notifKurs, setNotifKurs] = useState(false)
  const [backup,    setBackup]    = useState(false)

  useEffect(() => {
    supabase.auth.getUser().then(({ data: { user } }) => {
      if (user) setUserEmail(user.email ?? '')
    })

    getSettings()
      .then(r => {
        if (r.data) {
          setSettings(r.data)
          setAutoKurs(r.data.auto_kurs)
          setKursVal(String(r.data.kurs))
          setFeeVal(String(r.data.fee_eldorado))
          setNameVal(r.data.user_name || '')
          setLinkVal(r.data.store_link || '')
          // Load game_list dari database
          if (r.data.game_list && Array.isArray(r.data.game_list)) {
            setGames(r.data.game_list)
          }
        }
      })
      .catch(console.error)
      .finally(() => setLoading(false))
  }, [])

  function showToast(msg: string) {
    setToast(msg)
    setTimeout(() => setToast(''), 2500)
  }

  async function save(fields: Record<string, any>) {
    setSaving(true)
    try {
      const r = await updateSettings(fields)
      if (r.data) setSettings(r.data)
      showToast('✓ Tersimpan')
    } catch {
      showToast('⚠️ Gagal menyimpan')
    } finally { setSaving(false) }
  }

  // Simpan game list ke database
  async function saveGames(newGames: { emoji: string; name: string }[]) {
    setGames(newGames)
    await save({ game_list: newGames })
  }

  async function handleLogout() {
    await supabase.auth.signOut()
    window.location.href = '/login'
  }

  function openModal(type: ModalType) {
    if (settings) {
      setKursVal(String(settings.kurs))
      setFeeVal(String(settings.fee_eldorado))
      setNameVal(settings.user_name || '')
      setLinkVal(settings.store_link || '')
    }
    setGameVal('')
    setEmojiVal('🎮')
    setModal(type)
  }
  function closeModal() { setModal(null) }

  const inputCls = "w-full bg-[#0D0F14] border border-white/10 rounded-xl px-3.5 py-3 text-[#F0F2F8] font-mono text-sm outline-none focus:border-[#C8FF57]/40 focus:ring-2 focus:ring-[#C8FF57]/10 transition-all"

  function Toggle({ on, onToggle }: { on: boolean; onToggle: () => void }) {
    return (
      <div onClick={onToggle} className={`w-11 h-6 rounded-full cursor-pointer transition-colors relative flex-shrink-0 ${on ? 'bg-[#C8FF57]' : 'bg-gray-700'}`}>
        <div className={`w-5 h-5 rounded-full bg-white absolute top-0.5 transition-transform ${on ? 'translate-x-5' : 'translate-x-0.5'}`} />
      </div>
    )
  }

  function SettingRow({ icon, iconBg, label, sub, right, onClick, danger }: {
    icon: string; iconBg: string; label: string; sub?: string
    right?: React.ReactNode; onClick?: () => void; danger?: boolean
  }) {
    return (
      <div onClick={onClick}
        className={`flex items-center gap-3 px-4 py-3.5 border-b border-white/5 last:border-0 ${onClick ? 'cursor-pointer active:bg-white/5' : ''} transition-colors`}>
        <div className={`w-9 h-9 rounded-xl flex items-center justify-center text-base flex-shrink-0 ${iconBg}`}>{icon}</div>
        <div className="flex-1 min-w-0">
          <p className={`text-sm ${danger ? 'text-red-400' : ''}`}>{label}</p>
          {sub && <p className="text-[10px] text-gray-500 mt-0.5 truncate">{sub}</p>}
        </div>
        {right}
      </div>
    )
  }

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-screen bg-[#0D0F14]">
        <div className="text-[#C8FF57] font-mono text-sm animate-pulse">Memuat...</div>
      </div>
    )
  }

  return (
    <div className="bg-[#0D0F14] min-h-screen text-[#F0F2F8] font-mono pb-24">

      {toast && (
        <div className="fixed top-6 left-1/2 -translate-x-1/2 z-[100] bg-[#1A1E28] border border-white/10 text-sm px-5 py-3 rounded-2xl shadow-xl">
          {toast}
        </div>
      )}

      <div className="relative z-10">
        {/* Header */}
        <div className="px-5 pt-14 pb-5">
          <p className="text-[10px] text-gray-500 uppercase tracking-widest">Konfigurasi</p>
          <h1 className="font-['Syne'] text-2xl font-black tracking-tight">
            Peng<span className="text-purple-400">aturan</span>
          </h1>
        </div>

        {/* Profile Card */}
        <div className="mx-5 mb-5 bg-[#13161D] border border-white/10 rounded-2xl p-5 flex items-center gap-4 relative overflow-hidden">
          <div className="absolute top-0 left-0 right-0 h-0.5 bg-gradient-to-r from-purple-400 to-transparent" />
          <div className="w-14 h-14 rounded-2xl flex items-center justify-center font-['Syne'] text-2xl font-black text-[#0D0F14] flex-shrink-0"
               style={{ background: 'linear-gradient(135deg, #A78BFA, #57C8FF)' }}>
            {(settings?.user_name || userEmail.split('@')[0])?.[0]?.toUpperCase() || 'S'}
          </div>
          <div className="flex-1 min-w-0">
            <p className="font-['Syne'] text-base font-bold">
              {settings?.user_name || userEmail.split('@')[0] || 'Seller'}
            </p>
            <p className="text-[11px] text-gray-400 truncate">{userEmail}</p>
            {settings?.store_link && (
              <p className="text-[10px] text-gray-600 truncate mt-0.5">{settings.store_link}</p>
            )}
          </div>
          <button onClick={() => openModal('profile')}
            className="w-9 h-9 rounded-xl bg-[#1A1E28] border border-white/10 flex items-center justify-center text-gray-400 hover:text-white transition-colors flex-shrink-0">
            ✎
          </button>
        </div>

        {/* Kurs & Konversi */}
        <p className="px-5 text-[10px] text-gray-500 uppercase tracking-widest mb-2">Kurs & Konversi</p>
        <div className="mx-5 mb-5 bg-[#13161D] border border-white/10 rounded-2xl overflow-hidden">
          <SettingRow
            icon="💱" iconBg="bg-[#C8FF57]/10" label="Kurs USD/IDR"
            sub="Dipakai di kalkulasi profit"
            right={<div className="flex items-center gap-2"><span className="text-xs text-[#C8FF57]">Rp {Number(settings?.kurs || 0).toLocaleString('id')}</span><span className="text-gray-600 text-sm">›</span></div>}
            onClick={() => openModal('kurs')}
          />
          <SettingRow
            icon="⚡" iconBg="bg-[#C8FF57]/10" label="Auto-fetch kurs"
            sub={autoKurs ? 'Ambil kurs terkini otomatis' : 'Kurs manual aktif'}
            right={<Toggle on={autoKurs} onToggle={async () => { const v = !autoKurs; setAutoKurs(v); await save({ auto_kurs: v }) }} />}
          />
        </div>

        {/* Marketplace */}
        <p className="px-5 text-[10px] text-gray-500 uppercase tracking-widest mb-2">Marketplace</p>
        <div className="mx-5 mb-5 bg-[#13161D] border border-white/10 rounded-2xl overflow-hidden">
          <SettingRow
            icon="🏷️" iconBg="bg-orange-400/10" label="Admin Fee Eldorado"
            sub="Persentase dari harga jual"
            right={<div className="flex items-center gap-2"><span className="text-xs text-orange-400">{settings?.fee_eldorado || 15}%</span><span className="text-gray-600 text-sm">›</span></div>}
            onClick={() => openModal('fee')}
          />
          <SettingRow
            icon="🔗" iconBg="bg-orange-400/10" label="Link Toko Eldorado"
            sub={settings?.store_link || 'Belum diset'}
            right={<span className="text-gray-600 text-sm">›</span>}
            onClick={() => openModal('profile')}
          />
        </div>

        {/* Kategori Game — tersimpan ke database */}
        <p className="px-5 text-[10px] text-gray-500 uppercase tracking-widest mb-2">Kategori game</p>
        <div className="mx-5 mb-5">
          {games.length === 0 ? (
            <p className="text-[11px] text-gray-600 mb-3">Belum ada game. Tambahkan dulu di sini, nanti bisa dipilih saat tambah akun.</p>
          ) : (
            <div className="flex flex-wrap gap-2 mb-3">
              {games.map((g, i) => (
                <div key={i} className="flex items-center gap-1.5 bg-[#13161D] border border-white/10 rounded-full px-3 py-1.5 text-xs text-gray-400">
                  {g.emoji} {g.name}
                  <button
                    onClick={() => saveGames(games.filter((_, j) => j !== i))}
                    className="text-gray-600 hover:text-red-400 transition-colors ml-1"
                  >✕</button>
                </div>
              ))}
            </div>
          )}
          <button onClick={() => openModal('addgame')}
            className="flex items-center gap-1.5 border border-dashed border-gray-600 rounded-full px-3 py-1.5 text-xs text-gray-500 hover:border-[#C8FF57] hover:text-[#C8FF57] transition-colors">
            ＋ Tambah Game
          </button>
        </div>

        {/* Data & Backup */}
        <p className="px-5 text-[10px] text-gray-500 uppercase tracking-widest mb-2">Data & Backup</p>
        <div className="mx-5 mb-5 bg-[#13161D] border border-white/10 rounded-2xl overflow-hidden">
          <SettingRow icon="📤" iconBg="bg-sky-400/10" label="Export Data" sub="Download semua data sebagai CSV" right={<span className="text-gray-600 text-sm">›</span>} onClick={() => showToast('Export CSV akan diunduh')} />
          <SettingRow icon="☁️" iconBg="bg-sky-400/10" label="Backup Otomatis" sub="Simpan ke cloud setiap hari" right={<Toggle on={backup} onToggle={() => setBackup(!backup)} />} />
          <SettingRow icon="📥" iconBg="bg-sky-400/10" label="Import dari Excel" sub="Migrasi data dari spreadsheet lama" right={<span className="text-gray-600 text-sm">›</span>} onClick={() => showToast('Fitur segera hadir')} />
        </div>

        {/* Notifikasi */}
        <p className="px-5 text-[10px] text-gray-500 uppercase tracking-widest mb-2">Notifikasi</p>
        <div className="mx-5 mb-5 bg-[#13161D] border border-white/10 rounded-2xl overflow-hidden">
          <SettingRow icon="📊" iconBg="bg-purple-400/10" label="Ringkasan harian" sub="Rekap profit setiap malam" right={<Toggle on={notifDay} onToggle={() => setNotifDay(!notifDay)} />} />
          <SettingRow icon="💱" iconBg="bg-purple-400/10" label="Alert perubahan kurs" sub="Notif kalau kurs berubah ±2%" right={<Toggle on={notifKurs} onToggle={() => setNotifKurs(!notifKurs)} />} />
        </div>

        {/* Akun */}
        <p className="px-5 text-[10px] text-gray-500 uppercase tracking-widest mb-2">Akun</p>
        <div className="mx-5 mb-5 bg-[#13161D] border border-white/10 rounded-2xl overflow-hidden">
          <SettingRow
            icon="🚪" iconBg="bg-orange-400/10" label="Keluar"
            sub={userEmail}
            right={<span className="text-orange-400 text-sm">›</span>}
            onClick={() => openModal('logout')}
            danger
          />
        </div>

        {/* Danger */}
        <p className="px-5 text-[10px] text-gray-500 uppercase tracking-widest mb-2">Zona Bahaya</p>
        <div className="mx-5 mb-5 bg-red-500/5 border border-red-500/20 rounded-2xl overflow-hidden">
          <SettingRow icon="🗑️" iconBg="bg-red-500/10" label="Reset Semua Data" sub="Hapus seluruh transaksi & akun" right={<span className="text-red-400 text-sm">›</span>} onClick={() => openModal('reset')} danger />
        </div>

        <p className="text-center text-gray-600 text-[11px] pb-4">AkunTrack v1.0.0 · Dibuat untuk seller Eldorado ☕</p>
      </div>

      {/* Modal */}
      {modal && (
        <div className="fixed inset-0 bg-black/60 backdrop-blur-sm z-50 flex items-end justify-center"
          onClick={e => { if (e.target === e.currentTarget) closeModal() }}>
          <div className="w-full max-w-[430px] bg-[#13161D] border-t border-white/10 rounded-t-3xl px-5 pb-10 pt-1 max-h-[90dvh] overflow-y-auto">
            <div className="w-10 h-1 rounded-full bg-gray-600 mx-auto mt-3 mb-5" />

            {modal === 'kurs' && <>
              <h2 className="font-['Syne'] text-lg font-bold mb-1">Kurs USD/IDR</h2>
              <p className="text-[11px] text-gray-500 mb-5">Dipakai untuk kalkulasi profit dan konversi balance</p>
              <div className="mb-5">
                <label className="text-[10px] text-gray-500 uppercase block mb-1.5">Kurs Saat Ini</label>
                <div className="relative">
                  <span className="absolute left-3.5 top-1/2 -translate-y-1/2 text-gray-500 text-xs">Rp</span>
                  <input className={`${inputCls} pl-10 text-[#C8FF57]`} type="number" value={kursVal} onChange={e => setKursVal(e.target.value)} />
                </div>
              </div>
              <button onClick={async () => { await save({ kurs: parseFloat(kursVal) }); closeModal() }} disabled={saving}
                className="w-full bg-[#C8FF57] text-[#0D0F14] rounded-2xl py-4 font-['Syne'] font-bold text-sm mb-2 disabled:opacity-50">
                {saving ? 'Menyimpan...' : 'Simpan Kurs'}
              </button>
            </>}

            {modal === 'fee' && <>
              <h2 className="font-['Syne'] text-lg font-bold mb-1">Admin Fee Eldorado</h2>
              <p className="text-[11px] text-gray-500 mb-5">Persentase yang dipotong dari harga jual</p>
              <div className="mb-5">
                <label className="text-[10px] text-gray-500 uppercase block mb-1.5">Fee (%)</label>
                <div className="relative">
                  <span className="absolute left-3.5 top-1/2 -translate-y-1/2 text-gray-500 text-xs">%</span>
                  <input className={`${inputCls} pl-10 text-orange-400`} type="number" step="0.1" value={feeVal} onChange={e => setFeeVal(e.target.value)} />
                </div>
              </div>
              <button onClick={async () => { await save({ fee_eldorado: parseFloat(feeVal) }); closeModal() }} disabled={saving}
                className="w-full bg-[#C8FF57] text-[#0D0F14] rounded-2xl py-4 font-['Syne'] font-bold text-sm mb-2 disabled:opacity-50">
                {saving ? 'Menyimpan...' : 'Simpan Fee'}
              </button>
            </>}

            {modal === 'profile' && <>
              <h2 className="font-['Syne'] text-lg font-bold mb-1">Edit Profil</h2>
              <p className="text-[11px] text-gray-500 mb-5">Nama dan link toko Eldorado</p>
              <div className="space-y-3 mb-5">
                <div>
                  <label className="text-[10px] text-gray-500 uppercase block mb-1.5">Nama</label>
                  <input className={inputCls} value={nameVal} onChange={e => setNameVal(e.target.value)} placeholder="Nama kamu" />
                </div>
                <div>
                  <label className="text-[10px] text-gray-500 uppercase block mb-1.5">Link Toko Eldorado</label>
                  <input className={`${inputCls} text-sm`} value={linkVal} onChange={e => setLinkVal(e.target.value)} placeholder="eldorado.gg/seller/..." />
                </div>
              </div>
              <button onClick={async () => { await save({ user_name: nameVal, store_link: linkVal }); closeModal() }} disabled={saving}
                className="w-full bg-[#C8FF57] text-[#0D0F14] rounded-2xl py-4 font-['Syne'] font-bold text-sm mb-2 disabled:opacity-50">
                {saving ? 'Menyimpan...' : 'Simpan Profil'}
              </button>
            </>}

            {modal === 'addgame' && <>
              <h2 className="font-['Syne'] text-lg font-bold mb-1">Tambah Kategori Game</h2>
              <p className="text-[11px] text-gray-500 mb-5">Game atau platform yang sering kamu jual</p>
              <div className="space-y-3 mb-5">
                <div>
                  <label className="text-[10px] text-gray-500 uppercase block mb-1.5">Emoji</label>
                  <input className={`${inputCls} text-2xl`} value={emojiVal}
                    onChange={e => setEmojiVal(e.target.value)} placeholder="🎮" maxLength={2} />
                </div>
                <div>
                  <label className="text-[10px] text-gray-500 uppercase block mb-1.5">Nama Game / Platform</label>
                  <input className={inputCls} value={gameVal} onChange={e => setGameVal(e.target.value)}
                    placeholder="cth: Fortnite, Disney+, Roblox..." autoFocus />
                </div>
              </div>
              <button
                onClick={async () => {
                  if (gameVal.trim()) {
                    const newGames = [...games, { emoji: emojiVal || '🎮', name: gameVal.trim() }]
                    await saveGames(newGames)
                    closeModal()
                  }
                }}
                disabled={saving}
                className="w-full bg-[#C8FF57] text-[#0D0F14] rounded-2xl py-4 font-['Syne'] font-bold text-sm mb-2 disabled:opacity-50">
                {saving ? 'Menyimpan...' : 'Tambah & Simpan'}
              </button>
            </>}

            {modal === 'logout' && <>
              <h2 className="font-['Syne'] text-lg font-bold mb-1">Keluar?</h2>
              <p className="text-[11px] text-gray-500 mb-5">Kamu akan keluar dari akun <span className="text-white">{userEmail}</span></p>
              <button onClick={handleLogout}
                className="w-full bg-orange-500 text-white rounded-2xl py-4 font-['Syne'] font-bold text-sm mb-2 active:scale-[0.98] transition-transform">
                Ya, Keluar
              </button>
            </>}

            {modal === 'reset' && <>
              <h2 className="font-['Syne'] text-lg font-bold mb-1 text-red-400">⚠️ Reset Semua Data</h2>
              <p className="text-[11px] text-gray-500 mb-4">Tindakan ini tidak bisa dibatalkan.</p>
              <div className="bg-red-500/10 border border-red-500/20 rounded-xl p-4 mb-5 text-xs text-red-300 leading-relaxed">
                Pastikan kamu sudah export/backup data sebelum melanjutkan.
              </div>
              <button onClick={closeModal} className="w-full bg-red-500 text-white rounded-2xl py-4 font-['Syne'] font-bold text-sm mb-2">
                Ya, Hapus Semua Data
              </button>
            </>}

            <button onClick={closeModal} className="w-full py-3 text-xs text-gray-500">Batal</button>
          </div>
        </div>
      )}
    </div>
  )
}