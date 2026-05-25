// components/StatusBadge.tsx
// Status yang dipakai di project: belum_post | belum_sold | hold | sold | hb

type StatusKey = 'belum_post' | 'belum_sold' | 'hold' | 'sold' | 'hb'

interface StatusBadgeProps {
  status: StatusKey | string
  size?: 'sm' | 'md'
}

const STATUS_META: Record<string, { label: string; dot: string; border: string; text: string; bg: string }> = {
  belum_post: { label: 'Belum di Post', dot: '#6B7280', border: 'rgba(107,114,128,0.4)', text: '#9CA3AF', bg: 'rgba(107,114,128,0.1)' },
  belum_sold: { label: 'Belum Sold',    dot: '#38BDF8', border: 'rgba(56,189,248,0.4)',  text: '#38BDF8', bg: 'rgba(56,189,248,0.1)'  },
  hold:       { label: 'Hold',          dot: '#FACC15', border: 'rgba(250,204,21,0.4)',  text: '#FACC15', bg: 'rgba(250,204,21,0.1)'  },
  sold:       { label: 'Sold',          dot: '#4ADE80', border: 'rgba(74,222,128,0.4)',  text: '#4ADE80', bg: 'rgba(74,222,128,0.1)'  },
  hb:         { label: 'HB',            dot: '#F87171', border: 'rgba(248,113,113,0.4)', text: '#F87171', bg: 'rgba(248,113,113,0.1)' },
}

export { STATUS_META }

export default function StatusBadge({ status, size = 'md' }: StatusBadgeProps) {
  const cfg = STATUS_META[status] ?? {
    label: status, dot: '#6B7280', border: 'rgba(107,114,128,0.4)', text: '#9CA3AF', bg: 'rgba(107,114,128,0.1)',
  }
  const sm = size === 'sm'

  return (
    <span style={{
      display: 'inline-flex', alignItems: 'center',
      gap: sm ? 4 : 5,
      padding: sm ? '2px 8px' : '3px 10px',
      borderRadius: 20,
      background: cfg.bg,
      border: `1px solid ${cfg.border}`,
      fontFamily: "'DM Mono', monospace",
      fontSize: sm ? 9 : 10,
      fontWeight: 500,
      color: cfg.text,
      letterSpacing: '0.06em',
      textTransform: 'uppercase',
      whiteSpace: 'nowrap',
    }}>
      <span style={{
        width: sm ? 5 : 6, height: sm ? 5 : 6,
        borderRadius: '50%', background: cfg.dot, flexShrink: 0,
        boxShadow: `0 0 4px ${cfg.dot}`,
      }} />
      {cfg.label}
    </span>
  )
}