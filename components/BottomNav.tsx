'use client'

import Link from 'next/link'
import { usePathname } from 'next/navigation'

const navItems = [
  { href: '/',         icon: '⊞',  label: 'Dashboard' },
  { href: '/riwayat',  icon: '📋', label: 'Riwayat'   },
  { href: '/balance',  icon: '💳', label: 'Balance'   },
  { href: '/laporan',  icon: '📊', label: 'Laporan'   },
  { href: '/settings', icon: '⚙️', label: 'Setting'   },
]

export default function BottomNav() {
  const pathname = usePathname()

  return (
    <nav
      style={{
        position: 'fixed',
        bottom: 0,
        left: '50%',
        transform: 'translateX(-50%)',
        width: '100%',
        maxWidth: 430,
        background: 'rgba(13,15,20,0.92)',
        backdropFilter: 'blur(20px)',
        WebkitBackdropFilter: 'blur(20px)',
        borderTop: '1px solid rgba(255,255,255,0.07)',
        display: 'flex',
        alignItems: 'center',
        padding: '10px 0 20px',
        zIndex: 100,
      }}
    >
      {navItems.map((item) => {
        const isActive = pathname === item.href
        return (
          <Link
            key={item.href}
            href={item.href}
            style={{
              flex: 1,
              display: 'flex',
              flexDirection: 'column',
              alignItems: 'center',
              gap: 4,
              padding: '6px 0',
              textDecoration: 'none',
              transition: 'opacity 0.15s',
            }}
          >
            <span
              style={{
                fontSize: 20,
                lineHeight: 1,
                filter: isActive ? 'drop-shadow(0 0 4px #C8FF57)' : 'none',
              }}
            >
              {item.icon}
            </span>
            <span
              style={{
                fontSize: 9,
                letterSpacing: '0.08em',
                textTransform: 'uppercase',
                fontFamily: "'DM Mono', monospace",
                color: isActive ? '#C8FF57' : '#6B7280',
              }}
            >
              {item.label}
            </span>
          </Link>
        )
      })}
    </nav>
  )
}