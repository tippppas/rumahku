'use client'
import Link from 'next/link'
import { usePathname, useRouter } from 'next/navigation'
import Image from 'next/image'
import { createClient } from '@/lib/supabase'
import {
  LayoutDashboard, BedDouble, CalendarDays, Users, Wallet,
  ClipboardList, Package, ListOrdered, Wrench, Settings, LogOut,
} from 'lucide-react'

const NAV = [
  { href: '/',             icon: LayoutDashboard,  label: 'Dashboard' },
  { href: '/rooms',        icon: BedDouble,        label: 'Kamar' },
  { href: '/schedule',     icon: CalendarDays,     label: 'Jadwal Kamar' },
  { href: '/tenants',      icon: Users,            label: 'Penghuni' },
  { href: '/finance',      icon: Wallet,           label: 'Keuangan' },
  { href: '/audit',        icon: ClipboardList,    label: 'Audit' },
  { href: '/inventory',    icon: Package,          label: 'Inventori' },
  { href: '/waitlist',     icon: ListOrdered,      label: 'Waitlist' },
  { href: '/maintenance',  icon: Wrench,           label: 'Maintenance' },
  { href: '/settings',     icon: Settings,         label: 'Pengaturan' },
]

export default function Sidebar() {
  const pathname = usePathname()
  const router = useRouter()

  async function handleLogout() {
    const supabase = createClient()
    await supabase.auth.signOut()
    router.push('/login')
    router.refresh()
  }

  return (
    <aside style={{
      width: 240, minHeight: '100vh',
      background: '#ffffff',
      borderRight: '1px solid #e5e7eb',
      display: 'flex', flexDirection: 'column',
      position: 'fixed', left: 0, top: 0, zIndex: 30,
    }}>
      {/* Logo */}
      <div style={{ padding: '20px 20px 16px', borderBottom: '1px solid #f3f4f6' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
          <div style={{
            width: 36, height: 36, borderRadius: 10,
            background: '#FBF4E3', border: '1px solid #EDD68A',
            display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0,
          }}>
            <span style={{ fontSize: 18 }}>🏠</span>
          </div>
          <div>
            <div style={{ fontSize: 15, fontWeight: 700, color: '#111827', lineHeight: 1.2 }}>Rumahku</div>
            <div style={{ fontSize: 10, color: '#C49A3C', fontWeight: 600, letterSpacing: '0.1em', textTransform: 'uppercase' }}>Admin</div>
          </div>
        </div>
      </div>

      {/* Navigation */}
      <nav style={{ flex: 1, padding: '10px 8px', overflowY: 'auto' }}>
        <div style={{ fontSize: 10, fontWeight: 700, letterSpacing: '0.1em', textTransform: 'uppercase', color: '#9ca3af', padding: '8px 10px 4px' }}>Menu</div>
        {NAV.map(item => {
          const isActive = item.href === '/' ? pathname === '/' : pathname.startsWith(item.href)
          const Icon = item.icon
          return (
            <Link
              key={item.href}
              href={item.href}
              style={{
                display: 'flex', alignItems: 'center', gap: 10,
                padding: '9px 12px', borderRadius: 8, margin: '1px 0',
                background: isActive ? '#FBF4E3' : 'transparent',
                color: isActive ? '#A67C28' : '#6b7280',
                fontSize: 14, fontWeight: isActive ? 600 : 500,
                textDecoration: 'none', transition: 'all 0.15s',
              }}
            >
              <Icon size={17} style={{ flexShrink: 0, color: isActive ? '#C49A3C' : '#9ca3af' }} />
              {item.label}
            </Link>
          )
        })}
      </nav>

      {/* Footer */}
      <div style={{ padding: '12px 16px', borderTop: '1px solid #f3f4f6' }}>
        <button
          onClick={handleLogout}
          style={{
            display: 'flex', alignItems: 'center', gap: 8,
            width: '100%', padding: '9px 12px', borderRadius: 8,
            background: 'transparent', border: 'none',
            color: '#6b7280', fontSize: 14, fontWeight: 500,
            cursor: 'pointer', transition: 'all 0.15s',
          }}
          onMouseEnter={e => { (e.currentTarget as HTMLButtonElement).style.background = '#fee2e2'; (e.currentTarget as HTMLButtonElement).style.color = '#b91c1c' }}
          onMouseLeave={e => { (e.currentTarget as HTMLButtonElement).style.background = 'transparent'; (e.currentTarget as HTMLButtonElement).style.color = '#6b7280' }}
        >
          <LogOut size={17} style={{ flexShrink: 0 }} />
          Keluar
        </button>
      </div>
    </aside>
  )
}
