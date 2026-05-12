'use client'
import { Bell, Search, ChevronDown, Plus, RefreshCw } from 'lucide-react'
import { useRouter } from 'next/navigation'
import { createClient } from '@/lib/supabase'
import { useEffect, useState } from 'react'

interface Props {
  title?: string
}

export default function Topbar({ title }: Props) {
  const router = useRouter()
  const [user, setUser] = useState<{ full_name?: string; role?: string } | null>(null)
  const [unread, setUnread] = useState(0)

  useEffect(() => {
    const supabase = createClient()
    supabase.auth.getUser().then(({ data }) => {
      if (data.user) {
        supabase.from('profiles').select('full_name, role').eq('id', data.user.id).single()
          .then(({ data: p }) => setUser(p))
        supabase.from('notifications').select('id', { count: 'exact', head: true })
          .eq('recipient_id', data.user.id).eq('is_read', false)
          .then(({ count }) => setUnread(count ?? 0))
      }
    })
  }, [])

  return (
    <header style={{
      height: 64, background: '#ffffff', borderBottom: '1px solid #e5e7eb',
      display: 'flex', alignItems: 'center', gap: 16,
      padding: '0 24px', position: 'sticky', top: 0, zIndex: 20,
    }}>
      {/* Search */}
      <div style={{ flex: 1, maxWidth: 400, position: 'relative' }}>
        <Search size={15} style={{ position: 'absolute', left: 12, top: '50%', transform: 'translateY(-50%)', color: '#9ca3af' }} />
        <input
          placeholder="Cari penghuni, kamar, invoice..."
          style={{
            width: '100%', paddingLeft: 36, paddingRight: 14, height: 38,
            border: '1px solid #e5e7eb', borderRadius: 8, background: '#f9fafb',
            fontSize: 13, color: '#374151', outline: 'none',
          }}
        />
      </div>

      <div style={{ flex: 1 }} />

      {/* Actions */}
      <button
        onClick={() => router.push('/rooms?action=add')}
        style={{
          display: 'flex', alignItems: 'center', gap: 6,
          padding: '7px 14px', borderRadius: 8,
          background: '#FBF4E3', border: '1px solid #EDD68A',
          color: '#A67C28', fontSize: 13, fontWeight: 600, cursor: 'pointer',
        }}
      >
        <Plus size={14} /> Kamar
      </button>
      <button
        onClick={() => router.push('/tenants?action=checkin')}
        style={{
          display: 'flex', alignItems: 'center', gap: 6,
          padding: '7px 14px', borderRadius: 8,
          background: '#C49A3C', border: 'none',
          color: '#fff', fontSize: 13, fontWeight: 600, cursor: 'pointer',
        }}
      >
        <Plus size={14} /> Check-In
      </button>

      {/* Refresh */}
      <button
        onClick={() => router.refresh()}
        style={{
          width: 36, height: 36, borderRadius: 8, border: '1px solid #e5e7eb',
          background: '#fff', display: 'flex', alignItems: 'center', justifyContent: 'center',
          cursor: 'pointer', color: '#6b7280',
        }}
        title="Refresh"
      >
        <RefreshCw size={15} />
      </button>

      {/* Notifications */}
      <button
        onClick={() => router.push('/settings?tab=notifications')}
        style={{
          width: 36, height: 36, borderRadius: 8, border: '1px solid #e5e7eb',
          background: '#fff', display: 'flex', alignItems: 'center', justifyContent: 'center',
          cursor: 'pointer', color: '#6b7280', position: 'relative',
        }}
        title="Notifikasi"
      >
        <Bell size={16} />
        {unread > 0 && (
          <span style={{
            position: 'absolute', top: 5, right: 5,
            width: 16, height: 16, borderRadius: '50%',
            background: '#ef4444', color: '#fff',
            fontSize: 9, fontWeight: 700,
            display: 'flex', alignItems: 'center', justifyContent: 'center',
          }}>{unread > 9 ? '9+' : unread}</span>
        )}
      </button>

      {/* User */}
      <div style={{
        display: 'flex', alignItems: 'center', gap: 8,
        padding: '6px 12px', borderRadius: 8, border: '1px solid #e5e7eb',
        cursor: 'pointer', background: '#fff',
      }}>
        <div style={{
          width: 28, height: 28, borderRadius: '50%',
          background: '#FBF4E3', border: '1px solid #EDD68A',
          display: 'flex', alignItems: 'center', justifyContent: 'center',
          fontSize: 12, fontWeight: 700, color: '#A67C28',
        }}>
          {user?.full_name?.[0] ?? 'A'}
        </div>
        <div style={{ fontSize: 13 }}>
          <div style={{ fontWeight: 600, color: '#111827', lineHeight: 1.2 }}>{user?.full_name ?? 'Admin'}</div>
          <div style={{ fontSize: 10, color: '#9ca3af', textTransform: 'uppercase', letterSpacing: '0.06em' }}>{user?.role ?? 'admin'}</div>
        </div>
        <ChevronDown size={13} style={{ color: '#9ca3af' }} />
      </div>
    </header>
  )
}
