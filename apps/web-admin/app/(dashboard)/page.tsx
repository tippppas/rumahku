'use client'
import { useEffect, useState } from 'react'
import { createClient } from '@/lib/supabase'
import { TrendingUp, Users, Home, DollarSign, AlertTriangle, CheckCircle, Clock, Wrench } from 'lucide-react'

interface Stats {
  rooms: number; occupied: number; tenants: number
  revenueMonth: number; outstanding: number; pendingPayments: number
  openTickets: number; occupancyRate: number
}
interface RecentPayment { id: string; amount: number; status: string; profiles: { full_name: string } | null; invoices: { invoice_no: string } | null }
interface RecentTicket { id: string; title: string; priority: string; status: string }

function KpiCard({ icon: Icon, label, value, sub, color, bg }: {
  icon: React.ElementType; label: string; value: string; sub?: string; color: string; bg: string
}) {
  return (
    <div style={{ background: '#fff', borderRadius: 12, padding: '20px 22px', border: '1px solid #e5e7eb', boxShadow: '0 1px 3px rgba(0,0,0,0.04)' }}>
      <div style={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between' }}>
        <div>
          <div style={{ fontSize: 11, fontWeight: 600, color: '#6b7280', letterSpacing: '0.05em', textTransform: 'uppercase', marginBottom: 8 }}>{label}</div>
          <div style={{ fontSize: 22, fontWeight: 700, color: '#111827' }}>{value}</div>
          {sub && <div style={{ fontSize: 12, color: '#9ca3af', marginTop: 4 }}>{sub}</div>}
        </div>
        <div style={{ width: 44, height: 44, borderRadius: 12, background: bg, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
          <Icon size={20} style={{ color }} />
        </div>
      </div>
    </div>
  )
}

function fmt(n: number) {
  if (n >= 1_000_000) return 'Rp ' + (n / 1_000_000).toFixed(1) + 'jt'
  if (n >= 1_000) return 'Rp ' + (n / 1_000).toFixed(0) + 'rb'
  return 'Rp ' + n.toLocaleString('id')
}

const priColor: Record<string, string> = { low: 'badge-gray', medium: 'badge-blue', high: 'badge-amber', urgent: 'badge-red' }

export default function DashboardPage() {
  const [stats, setStats] = useState<Stats | null>(null)
  const [payments, setPayments] = useState<RecentPayment[]>([])
  const [tickets, setTickets] = useState<RecentTicket[]>([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    const supabase = createClient()
    const monthStart = new Date(new Date().getFullYear(), new Date().getMonth(), 1).toISOString().split('T')[0]
    Promise.all([
      supabase.from('rooms').select('id', { count: 'exact', head: true }),
      supabase.from('rooms').select('id', { count: 'exact', head: true }).eq('status', 'occupied'),
      supabase.from('tenants').select('id', { count: 'exact', head: true }).eq('status', 'active'),
      supabase.from('payments').select('amount').eq('status', 'verified').gte('created_at', monthStart),
      supabase.from('invoices').select('amount').in('status', ['unpaid', 'partial']),
      supabase.from('payments').select('id', { count: 'exact', head: true }).eq('status', 'pending'),
      supabase.from('maintenance_tickets').select('id', { count: 'exact', head: true }).in('status', ['open', 'in_progress']),
      supabase.from('payments').select('id,amount,status,profiles(full_name),invoices(invoice_no)').order('created_at', { ascending: false }).limit(5),
      supabase.from('maintenance_tickets').select('id,title,priority,status').order('created_at', { ascending: false }).limit(5),
    ]).then(([r, o, t, pay, out, pend, tix, rPay, rTix]) => {
      const revenue = ((pay.data ?? []) as { amount: number }[]).reduce((s, p) => s + p.amount, 0)
      const outstanding = ((out.data ?? []) as { amount: number }[]).reduce((s, i) => s + i.amount, 0)
      setStats({ rooms: r.count ?? 0, occupied: o.count ?? 0, tenants: t.count ?? 0, revenueMonth: revenue, outstanding, pendingPayments: pend.count ?? 0, openTickets: tix.count ?? 0, occupancyRate: r.count ? Math.round(((o.count ?? 0) / r.count) * 100) : 0 })
      setPayments((rPay.data ?? []) as unknown as RecentPayment[])
      setTickets((rTix.data ?? []) as unknown as RecentTicket[])
      setLoading(false)
    })
  }, [])

  if (loading) return (
    <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', height: 300, color: '#9ca3af', fontSize: 14, gap: 10 }}>
      <span style={{ width: 20, height: 20, border: '2px solid #e5e7eb', borderTopColor: '#C49A3C', borderRadius: '50%', display: 'inline-block', animation: 'spin 0.8s linear infinite' }} />
      Memuat data...
    </div>
  )

  return (
    <div className="animate-fadeIn">
      <div style={{ marginBottom: 26 }}>
        <h1 style={{ fontSize: 22, fontWeight: 700, color: '#111827', marginBottom: 4 }}>Dashboard</h1>
        <p style={{ fontSize: 14, color: '#6b7280' }}>Ringkasan operasional properti kamu hari ini</p>
      </div>

      {(stats?.pendingPayments ?? 0) > 0 && (
        <div style={{ background: '#fef3c7', border: '1px solid #fde68a', borderRadius: 10, padding: '12px 16px', marginBottom: 22, display: 'flex', alignItems: 'center', gap: 10 }}>
          <AlertTriangle size={15} style={{ color: '#d97706', flexShrink: 0 }} />
          <span style={{ fontSize: 13, color: '#92400e' }}>
            <strong>{stats?.pendingPayments} bukti pembayaran</strong> menunggu verifikasi.{' '}
            <a href="/finance?tab=payments" style={{ color: '#d97706', fontWeight: 600 }}>Verifikasi sekarang</a>
          </span>
        </div>
      )}

      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: 14, marginBottom: 24 }}>
        <KpiCard icon={Home} label="Total Kamar" value={String(stats?.rooms ?? 0)} sub={(stats?.occupied ?? 0) + ' terisi'} color="#C49A3C" bg="#FBF4E3" />
        <KpiCard icon={Users} label="Penghuni Aktif" value={String(stats?.tenants ?? 0)} sub="kontrak aktif" color="#2563eb" bg="#dbeafe" />
        <KpiCard icon={TrendingUp} label="Revenue Bulan Ini" value={fmt(stats?.revenueMonth ?? 0)} sub="sudah terverifikasi" color="#059669" bg="#d1fae5" />
        <KpiCard icon={DollarSign} label="Outstanding" value={fmt(stats?.outstanding ?? 0)} sub="belum dibayar" color="#dc2626" bg="#fee2e2" />
        <KpiCard icon={CheckCircle} label="Occupancy Rate" value={(stats?.occupancyRate ?? 0) + '%'} sub={(stats?.occupied ?? 0) + ' dari ' + (stats?.rooms ?? 0) + ' kamar'} color="#7c3aed" bg="#ede9fe" />
        <KpiCard icon={Clock} label="Bayar Pending" value={String(stats?.pendingPayments ?? 0)} sub="menunggu verifikasi" color="#d97706" bg="#fef3c7" />
        <KpiCard icon={Wrench} label="Tiket Open" value={String(stats?.openTickets ?? 0)} sub="open / in progress" color="#0891b2" bg="#cffafe" />
        <KpiCard icon={TrendingUp} label="Gross Revenue" value={fmt((stats?.revenueMonth ?? 0) + (stats?.outstanding ?? 0))} sub="total tagihan bulan ini" color="#C49A3C" bg="#FBF4E3" />
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 18 }}>
        <div style={{ background: '#fff', border: '1px solid #e5e7eb', borderRadius: 12, overflow: 'hidden' }}>
          <div style={{ padding: '16px 20px', borderBottom: '1px solid #f3f4f6', display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
            <h3 style={{ fontSize: 14, fontWeight: 700, color: '#111827' }}>Pembayaran Terbaru</h3>
            <a href="/finance?tab=payments" style={{ fontSize: 12, color: '#C49A3C', fontWeight: 600, textDecoration: 'none' }}>Lihat semua</a>
          </div>
          {payments.length === 0
            ? <div style={{ padding: '32px 20px', textAlign: 'center', color: '#9ca3af', fontSize: 13 }}>Belum ada data</div>
            : payments.map(p => (
              <div key={p.id} style={{ padding: '12px 20px', borderBottom: '1px solid #f9fafb', display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                <div>
                  <div style={{ fontSize: 13, fontWeight: 600, color: '#111827' }}>{p.profiles?.full_name ?? '—'}</div>
                  <div style={{ fontSize: 11, color: '#9ca3af' }}>{p.invoices?.invoice_no ?? ''}</div>
                </div>
                <div style={{ textAlign: 'right' }}>
                  <div style={{ fontSize: 13, fontWeight: 600 }}>{fmt(p.amount)}</div>
                  <span className={'badge ' + (p.status === 'verified' ? 'badge-green' : p.status === 'rejected' ? 'badge-red' : 'badge-amber')}>{p.status}</span>
                </div>
              </div>
            ))}
        </div>

        <div style={{ background: '#fff', border: '1px solid #e5e7eb', borderRadius: 12, overflow: 'hidden' }}>
          <div style={{ padding: '16px 20px', borderBottom: '1px solid #f3f4f6', display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
            <h3 style={{ fontSize: 14, fontWeight: 700, color: '#111827' }}>Tiket Maintenance</h3>
            <a href="/maintenance" style={{ fontSize: 12, color: '#C49A3C', fontWeight: 600, textDecoration: 'none' }}>Lihat semua</a>
          </div>
          {tickets.length === 0
            ? <div style={{ padding: '32px 20px', textAlign: 'center', color: '#9ca3af', fontSize: 13 }}>Belum ada tiket</div>
            : tickets.map(t => (
              <div key={t.id} style={{ padding: '12px 20px', borderBottom: '1px solid #f9fafb', display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 10 }}>
                <div style={{ flex: 1, minWidth: 0 }}>
                  <div style={{ fontSize: 13, fontWeight: 600, color: '#111827', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{t.title}</div>
                  <span className={'badge ' + (t.status === 'resolved' ? 'badge-green' : t.status === 'in_progress' ? 'badge-blue' : 'badge-gray')}>{t.status}</span>
                </div>
                <span className={'badge ' + (priColor[t.priority] ?? 'badge-gray')}>{t.priority}</span>
              </div>
            ))}
        </div>
      </div>
    </div>
  )
}
