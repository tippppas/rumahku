'use client'
import { useEffect, useState } from 'react'
import { createClient } from '@/lib/supabase'
import { Users, Search, X, LogOut, Eye } from 'lucide-react'
import type { Tenant, Property, Room } from '@/types/database'

interface TenantRow extends Omit<Tenant, 'profiles'> {
  properties?: Property
  rooms?: Room
  profiles?: { full_name: string | null; phone: string | null; email?: string | null }
}

const STATUS_MAP: Record<string, string> = {
  active: 'badge-green',
  checked_out: 'badge-gray',
  terminated: 'badge-red',
  pending: 'badge-amber',
}

const labelStyle: React.CSSProperties = {
  fontSize: 11, fontWeight: 600, letterSpacing: '0.08em', textTransform: 'uppercase',
  color: '#6b7280', display: 'block', marginBottom: 5,
}

export default function TenantsPage() {
  const [tenants, setTenants] = useState<TenantRow[]>([])
  const [properties, setProperties] = useState<Property[]>([])
  const [loading, setLoading] = useState(true)
  const [filterProp, setFilterProp] = useState('')
  const [filterStatus, setFilterStatus] = useState('active')
  const [search, setSearch] = useState('')
  const [selected, setSelected] = useState<TenantRow | null>(null)

  async function load() {
    const supabase = createClient()
    const [{ data: t }, { data: p }] = await Promise.all([
      supabase.from('tenants')
        .select('*, properties(name, address), rooms(room_no, room_type, monthly_price), profiles(full_name, phone)')
        .order('created_at', { ascending: false }),
      supabase.from('properties').select('id, name').eq('status', 'active').order('name'),
    ])
    setTenants((t as TenantRow[]) || [])
    setProperties((p || []) as unknown as Property[])
    setLoading(false)
  }
  useEffect(() => { load() }, [])

  async function checkout(tenantId: string) {
    if (!confirm('Checkout penghuni ini?')) return
    const supabase = createClient()
    const { error } = await supabase.from('tenants').update({ status: 'checked_out', end_date: new Date().toISOString().split('T')[0] }).eq('id', tenantId)
    if (error) alert(error.message); else { setSelected(null); await load() }
  }

  const filtered = tenants.filter(t => {
    const name = t.profiles?.full_name?.toLowerCase() || ''
    const room = (t.rooms as Room | undefined)?.room_no?.toLowerCase() || ''
    const matchSearch = !search || name.includes(search.toLowerCase()) || room.includes(search.toLowerCase())
    const matchProp = !filterProp || t.property_id === filterProp
    const matchStatus = !filterStatus || t.status === filterStatus
    return matchSearch && matchProp && matchStatus
  })

  return (
    <div style={{ background: '#f9fafb', minHeight: '100vh' }}>
      {/* Header */}
      <div style={{ background: '#fff', borderBottom: '1px solid #e5e7eb', padding: '14px 32px', display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: 12, position: 'sticky', top: 0, zIndex: 20 }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
          <Users size={20} color="#C49A3C" />
          <div>
            <h1 style={{ fontFamily: 'DM Serif Display, serif', fontSize: 20, lineHeight: 1, color: '#111827' }}>Penghuni</h1>
            <p style={{ fontSize: 11, color: '#6b7280', marginTop: 3 }}>{filtered.length} penghuni</p>
          </div>
        </div>
        <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap', alignItems: 'center' }}>
          <div style={{ position: 'relative' }}>
            <Search size={14} color="#9ca3af" style={{ position: 'absolute', left: 10, top: '50%', transform: 'translateY(-50%)' }} />
            <input value={search} onChange={e => setSearch(e.target.value)} placeholder="Cari nama / kamar…"
              style={{ height: 36, border: '1px solid #e5e7eb', borderRadius: 6, padding: '0 12px 0 32px', fontSize: 13, outline: 'none', width: 200 }} />
          </div>
          <select value={filterProp} onChange={e => setFilterProp(e.target.value)}
            style={{ height: 36, border: '1px solid #e5e7eb', borderRadius: 6, padding: '0 12px', fontSize: 13, outline: 'none', background: '#fff' }}>
            <option value="">Semua Properti</option>
            {properties.map(p => <option key={p.id} value={p.id}>{p.name}</option>)}
          </select>
          <select value={filterStatus} onChange={e => setFilterStatus(e.target.value)}
            style={{ height: 36, border: '1px solid #e5e7eb', borderRadius: 6, padding: '0 12px', fontSize: 13, outline: 'none', background: '#fff' }}>
            <option value="">Semua Status</option>
            <option value="active">Active</option>
            <option value="checked_out">Checked Out</option>
            <option value="terminated">Terminated</option>
            <option value="pending">Pending</option>
          </select>
        </div>
      </div>

      {/* Table */}
      <div style={{ padding: '28px 32px' }}>
        {loading ? (
          <div style={{ textAlign: 'center', padding: 80, color: '#9ca3af' }}>
            <div style={{ width: 32, height: 32, border: '3px solid #e5e7eb', borderTopColor: '#C49A3C', borderRadius: '50%', animation: 'spin 0.8s linear infinite', margin: '0 auto 12px' }} />
            Memuat data…
          </div>
        ) : (
          <div style={{ background: '#fff', border: '1px solid #e5e7eb', borderRadius: 10, overflow: 'hidden' }}>
            <table style={{ width: '100%', borderCollapse: 'collapse' }}>
              <thead>
                <tr style={{ background: '#f9fafb', borderBottom: '1px solid #e5e7eb' }}>
                  {['Nama', 'No. HP', 'Properti', 'Kamar', 'Mulai', 'Selesai', 'Status', 'Aksi'].map(h => (
                    <th key={h} style={{ padding: '10px 16px', textAlign: 'left', fontSize: 10, fontWeight: 700, letterSpacing: '0.1em', textTransform: 'uppercase', color: '#6b7280' }}>{h}</th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {filtered.map(t => (
                  <tr key={t.id} style={{ borderBottom: '1px solid #f3f4f6', cursor: 'pointer' }}
                    onMouseEnter={e => (e.currentTarget.style.background = '#fafafa')}
                    onMouseLeave={e => (e.currentTarget.style.background = '')}
                    onClick={() => setSelected(t)}>
                    <td style={{ padding: '12px 16px', fontSize: 13, fontWeight: 600, color: '#111827' }}>{t.profiles?.full_name || '—'}</td>
                    <td style={{ padding: '12px 16px', fontSize: 13, fontFamily: 'DM Mono, monospace', color: '#374151' }}>{t.profiles?.phone || '—'}</td>
                    <td style={{ padding: '12px 16px', fontSize: 12, color: '#6b7280' }}>{(t.properties as Property | undefined)?.name || '—'}</td>
                    <td style={{ padding: '12px 16px', fontSize: 13, fontFamily: 'DM Mono, monospace', fontWeight: 600, color: '#C49A3C' }}>{(t.rooms as Room | undefined)?.room_no || '—'}</td>
                    <td style={{ padding: '12px 16px', fontSize: 12, color: '#6b7280' }}>{t.start_date ? new Date(t.start_date).toLocaleDateString('id-ID') : '—'}</td>
                    <td style={{ padding: '12px 16px', fontSize: 12, color: '#6b7280' }}>{t.end_date ? new Date(t.end_date).toLocaleDateString('id-ID') : '—'}</td>
                    <td style={{ padding: '12px 16px' }}><span className={`badge ${STATUS_MAP[t.status] || 'badge-gray'}`}>{t.status}</span></td>
                    <td style={{ padding: '12px 16px' }}>
                      <div style={{ display: 'flex', gap: 6 }}>
                        <button onClick={e => { e.stopPropagation(); setSelected(t) }} title="Lihat detail"
                          style={{ width: 28, height: 28, display: 'flex', alignItems: 'center', justifyContent: 'center', background: 'transparent', border: '1px solid #e5e7eb', borderRadius: 6, cursor: 'pointer', color: '#6b7280' }}>
                          <Eye size={13} />
                        </button>
                        {t.status === 'active' && (
                          <button onClick={e => { e.stopPropagation(); checkout(t.id) }} title="Checkout"
                            style={{ width: 28, height: 28, display: 'flex', alignItems: 'center', justifyContent: 'center', background: 'transparent', border: '1px solid #fee2e2', borderRadius: 6, cursor: 'pointer', color: '#ef4444' }}>
                            <LogOut size={13} />
                          </button>
                        )}
                      </div>
                    </td>
                  </tr>
                ))}
                {filtered.length === 0 && (
                  <tr>
                    <td colSpan={8} style={{ padding: '48px', textAlign: 'center', color: '#9ca3af', fontSize: 13 }}>
                      <Users size={32} color="#e5e7eb" style={{ margin: '0 auto 8px', display: 'block' }} />
                      Tidak ada penghuni ditemukan
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Detail Modal */}
      {selected && (
        <div style={{ position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.4)', display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 50 }} onClick={() => setSelected(null)}>
          <div style={{ background: '#fff', borderRadius: 12, padding: '28px', width: 460, boxShadow: '0 20px 60px rgba(0,0,0,0.15)' }} onClick={e => e.stopPropagation()}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 20 }}>
              <h2 style={{ fontFamily: 'DM Serif Display, serif', fontSize: 18, color: '#111827' }}>Detail Penghuni</h2>
              <button onClick={() => setSelected(null)} style={{ background: 'none', border: 'none', cursor: 'pointer', color: '#9ca3af', padding: 4 }}>
                <X size={18} />
              </button>
            </div>

            {/* Avatar + Name */}
            <div style={{ display: 'flex', alignItems: 'center', gap: 14, marginBottom: 20, padding: '16px', background: '#FBF4E3', borderRadius: 8 }}>
              <div style={{ width: 48, height: 48, borderRadius: '50%', background: '#C49A3C', display: 'flex', alignItems: 'center', justifyContent: 'center', color: '#fff', fontWeight: 700, fontSize: 18, flexShrink: 0 }}>
                {selected.profiles?.full_name?.[0]?.toUpperCase() || '?'}
              </div>
              <div>
                <div style={{ fontWeight: 700, fontSize: 15, color: '#111827' }}>{selected.profiles?.full_name || '—'}</div>
                <div style={{ fontSize: 12, color: '#6b7280', marginTop: 2 }}>{selected.profiles?.phone || '—'}</div>
              </div>
              <span className={`badge ${STATUS_MAP[selected.status] || 'badge-gray'}`} style={{ marginLeft: 'auto' }}>{selected.status}</span>
            </div>

            <div style={{ display: 'flex', flexDirection: 'column', gap: 10, fontSize: 13 }}>
              {[
                ['Properti', (selected.properties as Property | undefined)?.name || '—'],
                ['Kamar', (selected.rooms as Room | undefined)?.room_no || '—'],
                ['Tipe Kamar', (selected.rooms as Room | undefined)?.room_type || '—'],
                ['Harga/Bulan', `Rp ${Number((selected.rooms as Room | undefined)?.monthly_price || 0).toLocaleString('id-ID')}`],
                ['Tanggal Masuk', selected.start_date ? new Date(selected.start_date).toLocaleDateString('id-ID', { day: 'numeric', month: 'long', year: 'numeric' }) : '—'],
                ['Tanggal Keluar', selected.end_date ? new Date(selected.end_date).toLocaleDateString('id-ID', { day: 'numeric', month: 'long', year: 'numeric' }) : '—'],
              ].map(([k, v]) => (
                <div key={k} style={{ display: 'flex', justifyContent: 'space-between', borderBottom: '1px solid #f3f4f6', paddingBottom: 10 }}>
                  <span style={labelStyle as React.CSSProperties}>{k}</span>
                  <span style={{ fontWeight: 500, color: '#111827' }}>{v}</span>
                </div>
              ))}
            </div>
            <div style={{ display: 'flex', gap: 10, marginTop: 24, justifyContent: 'flex-end' }}>
              <button onClick={() => setSelected(null)}
                style={{ height: 36, padding: '0 16px', background: 'transparent', border: '1px solid #e5e7eb', borderRadius: 6, fontSize: 13, fontWeight: 600, cursor: 'pointer', color: '#374151' }}>
                Tutup
              </button>
              {selected.status === 'active' && (
                <button onClick={() => checkout(selected.id)}
                  style={{ height: 36, padding: '0 16px', background: '#ef4444', color: '#fff', border: 'none', borderRadius: 6, fontSize: 12, fontWeight: 700, letterSpacing: '0.06em', textTransform: 'uppercase', cursor: 'pointer', display: 'flex', alignItems: 'center', gap: 6 }}>
                  <LogOut size={13} /> Checkout
                </button>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
