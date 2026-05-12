'use client'
import { useEffect, useState } from 'react'
import { createClient } from '@/lib/supabase'
import { Wrench, Plus, X, ChevronRight, AlertTriangle } from 'lucide-react'
import type { MaintenanceTicket, Property, Room } from '@/types/database'

interface TicketRow extends Omit<MaintenanceTicket, 'profiles'> {
  properties?: Property
  rooms?: Room
  profiles?: { full_name: string | null }
}

const STATUS_MAP: Record<string, string> = {
  open: 'badge-amber',
  in_progress: 'badge-blue',
  resolved: 'badge-green',
  closed: 'badge-gray',
  cancelled: 'badge-gray',
}
const PRIORITY_MAP: Record<string, string> = {
  low: 'badge-gray',
  medium: 'badge-blue',
  high: 'badge-amber',
  urgent: 'badge-red',
}

const EMPTY: Partial<MaintenanceTicket> = {
  property_id: '', room_id: '', title: '', description: '', priority: 'medium', status: 'open',
}
const inputStyle: React.CSSProperties = {
  width: '100%', height: 38, border: '1px solid #e5e7eb', borderRadius: 6,
  padding: '0 12px', fontSize: 13, fontFamily: 'DM Sans, sans-serif', outline: 'none',
  background: '#fff', color: '#111827',
}
const labelStyle: React.CSSProperties = {
  fontSize: 11, fontWeight: 600, letterSpacing: '0.08em', textTransform: 'uppercase',
  color: '#6b7280', display: 'block', marginBottom: 5,
}

export default function MaintenancePage() {
  const [tickets, setTickets] = useState<TicketRow[]>([])
  const [properties, setProperties] = useState<Property[]>([])
  const [rooms, setRooms] = useState<Room[]>([])
  const [loading, setLoading] = useState(true)
  const [filterStatus, setFilterStatus] = useState('')
  const [filterProp, setFilterProp] = useState('')
  const [filterPriority, setFilterPriority] = useState('')
  const [modal, setModal] = useState<'add' | 'view' | null>(null)
  const [form, setForm] = useState<Partial<MaintenanceTicket>>(EMPTY)
  const [selected, setSelected] = useState<TicketRow | null>(null)
  const [saving, setSaving] = useState(false)
  const [err, setErr] = useState('')
  const [adminProfileId, setAdminProfileId] = useState('')

  async function load() {
    const supabase = createClient()
    const [{ data: t }, { data: p }, { data: user }] = await Promise.all([
      supabase.from('maintenance_tickets').select('*, properties(name), rooms(room_no), profiles(full_name)').order('created_at', { ascending: false }),
      supabase.from('properties').select('id, name').eq('status', 'active').order('name'),
      supabase.auth.getUser(),
    ])
    setTickets((t as TicketRow[]) || [])
    setProperties((p || []) as unknown as Property[])
    if (user.user) setAdminProfileId(user.user.id)
    setLoading(false)
  }
  useEffect(() => { load() }, [])

  async function loadRooms(propertyId: string) {
    const supabase = createClient()
    const { data } = await supabase.from('rooms').select('id, room_no').eq('property_id', propertyId).order('room_no')
    setRooms((data || []) as unknown as Room[])
  }

  async function save() {
    setSaving(true); setErr('')
    const supabase = createClient()
    const { error } = await supabase.from('maintenance_tickets').insert({
      property_id: form.property_id,
      room_id: form.room_id || null,
      profile_id: adminProfileId,
      title: form.title,
      description: form.description || null,
      priority: form.priority || 'medium',
      status: 'open',
    })
    if (error) { setErr(error.message) } else { setModal(null); await load() }
    setSaving(false)
  }

  async function updateTicket(id: string, updates: Partial<MaintenanceTicket>) {
    const supabase = createClient()
    await supabase.from('maintenance_tickets').update(updates).eq('id', id)
    await load()
    if (selected?.id === id) setSelected(s => s ? { ...s, ...updates } : null)
  }

  const filtered = tickets.filter(t =>
    (!filterStatus || t.status === filterStatus) &&
    (!filterProp || t.property_id === filterProp) &&
    (!filterPriority || t.priority === filterPriority)
  )

  const statusCounts = { open: 0, in_progress: 0, resolved: 0 }
  tickets.forEach(t => { if (t.status in statusCounts) statusCounts[t.status as keyof typeof statusCounts]++ })

  return (
    <div style={{ background: '#f9fafb', minHeight: '100vh' }}>
      {/* Header */}
      <div style={{ background: '#fff', borderBottom: '1px solid #e5e7eb', padding: '14px 32px', display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: 12, position: 'sticky', top: 0, zIndex: 20 }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
          <Wrench size={20} color="#C49A3C" />
          <div>
            <h1 style={{ fontFamily: 'DM Serif Display, serif', fontSize: 20, lineHeight: 1, color: '#111827' }}>Maintenance</h1>
            <p style={{ fontSize: 11, color: '#6b7280', marginTop: 3 }}>{filtered.length} tiket</p>
          </div>
        </div>
        <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap', alignItems: 'center' }}>
          <select value={filterProp} onChange={e => setFilterProp(e.target.value)}
            style={{ height: 36, border: '1px solid #e5e7eb', borderRadius: 6, padding: '0 12px', fontSize: 13, outline: 'none', background: '#fff' }}>
            <option value="">Semua Properti</option>
            {properties.map(p => <option key={p.id} value={p.id}>{p.name}</option>)}
          </select>
          <select value={filterStatus} onChange={e => setFilterStatus(e.target.value)}
            style={{ height: 36, border: '1px solid #e5e7eb', borderRadius: 6, padding: '0 12px', fontSize: 13, outline: 'none', background: '#fff' }}>
            <option value="">Semua Status</option>
            {['open', 'in_progress', 'resolved', 'closed', 'cancelled'].map(s => <option key={s} value={s}>{s}</option>)}
          </select>
          <select value={filterPriority} onChange={e => setFilterPriority(e.target.value)}
            style={{ height: 36, border: '1px solid #e5e7eb', borderRadius: 6, padding: '0 12px', fontSize: 13, outline: 'none', background: '#fff' }}>
            <option value="">Semua Prioritas</option>
            {['low', 'medium', 'high', 'urgent'].map(s => <option key={s} value={s}>{s}</option>)}
          </select>
          <button onClick={() => { setForm({ ...EMPTY, property_id: properties[0]?.id || '' }); setRooms([]); setErr(''); setModal('add') }}
            style={{ height: 36, padding: '0 16px', background: '#C49A3C', color: '#fff', border: 'none', borderRadius: 6, fontSize: 12, fontWeight: 700, letterSpacing: '0.06em', textTransform: 'uppercase', cursor: 'pointer', display: 'flex', alignItems: 'center', gap: 6 }}>
            <Plus size={14} /> Tiket
          </button>
        </div>
      </div>

      {/* Stat cards */}
      <div style={{ padding: '20px 32px 0', display: 'flex', gap: 14 }}>
        {[
          { label: 'Open', count: statusCounts.open, color: '#f59e0b', bg: '#fffbeb' },
          { label: 'In Progress', count: statusCounts.in_progress, color: '#3b82f6', bg: '#eff6ff' },
          { label: 'Resolved', count: statusCounts.resolved, color: '#10b981', bg: '#f0fdf4' },
        ].map(s => (
          <div key={s.label} style={{ background: '#fff', border: '1px solid #e5e7eb', borderRadius: 8, padding: '14px 20px', display: 'flex', alignItems: 'center', gap: 12, minWidth: 140 }}>
            <div style={{ width: 8, height: 8, borderRadius: '50%', background: s.color }} />
            <div>
              <div style={{ fontSize: 22, fontWeight: 700, color: '#111827', lineHeight: 1 }}>{s.count}</div>
              <div style={{ fontSize: 11, color: '#6b7280', marginTop: 2, textTransform: 'uppercase', letterSpacing: '0.06em' }}>{s.label}</div>
            </div>
          </div>
        ))}
      </div>

      {/* Table */}
      <div style={{ padding: '20px 32px 28px' }}>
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
                  {['Judul', 'Pelapor', 'Properti', 'Kamar', 'Prioritas', 'Status', 'Tanggal', 'Aksi'].map(h => (
                    <th key={h} style={{ padding: '10px 16px', textAlign: 'left', fontSize: 10, fontWeight: 700, letterSpacing: '0.1em', textTransform: 'uppercase', color: '#6b7280' }}>{h}</th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {filtered.map(t => (
                  <tr key={t.id} style={{ borderBottom: '1px solid #f3f4f6', cursor: 'pointer' }}
                    onMouseEnter={e => (e.currentTarget.style.background = '#fafafa')}
                    onMouseLeave={e => (e.currentTarget.style.background = '')}
                    onClick={() => { setSelected(t); setModal('view') }}>
                    <td style={{ padding: '12px 16px', fontSize: 13, fontWeight: 500, maxWidth: 240, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap', color: '#111827' }}>
                      {t.priority === 'urgent' && <AlertTriangle size={12} color="#ef4444" style={{ display: 'inline', marginRight: 4, verticalAlign: 'middle' }} />}
                      {t.title}
                    </td>
                    <td style={{ padding: '12px 16px', fontSize: 13, color: '#6b7280' }}>{t.profiles?.full_name || '—'}</td>
                    <td style={{ padding: '12px 16px', fontSize: 12, color: '#6b7280' }}>{(t.properties as Property | undefined)?.name || '—'}</td>
                    <td style={{ padding: '12px 16px', fontSize: 13, fontFamily: 'DM Mono, monospace', color: '#C49A3C', fontWeight: 600 }}>{(t.rooms as Room | undefined)?.room_no || '—'}</td>
                    <td style={{ padding: '12px 16px' }}><span className={`badge ${PRIORITY_MAP[t.priority] || 'badge-gray'}`}>{t.priority}</span></td>
                    <td style={{ padding: '12px 16px' }}><span className={`badge ${STATUS_MAP[t.status] || 'badge-gray'}`}>{t.status}</span></td>
                    <td style={{ padding: '12px 16px', fontSize: 12, color: '#6b7280' }}>{new Date(t.created_at).toLocaleDateString('id-ID')}</td>
                    <td style={{ padding: '12px 16px' }}>
                      <div style={{ display: 'flex', gap: 6 }}>
                        {t.status === 'open' && (
                          <button onClick={e => { e.stopPropagation(); updateTicket(t.id, { status: 'in_progress' }) }}
                            style={{ height: 26, padding: '0 10px', background: '#eff6ff', border: '1px solid #bfdbfe', borderRadius: 5, fontSize: 11, cursor: 'pointer', color: '#1d4ed8', fontWeight: 600 }}>
                            Proses
                          </button>
                        )}
                        {t.status === 'in_progress' && (
                          <button onClick={e => { e.stopPropagation(); updateTicket(t.id, { status: 'resolved' }) }}
                            style={{ height: 26, padding: '0 10px', background: '#f0fdf4', border: '1px solid #bbf7d0', borderRadius: 5, fontSize: 11, cursor: 'pointer', color: '#166534', fontWeight: 600 }}>
                            Selesai
                          </button>
                        )}
                        <button onClick={e => { e.stopPropagation(); setSelected(t); setModal('view') }}
                          style={{ width: 26, height: 26, display: 'flex', alignItems: 'center', justifyContent: 'center', background: 'transparent', border: '1px solid #e5e7eb', borderRadius: 5, cursor: 'pointer', color: '#9ca3af' }}>
                          <ChevronRight size={13} />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
                {filtered.length === 0 && (
                  <tr>
                    <td colSpan={8} style={{ padding: '48px', textAlign: 'center', color: '#9ca3af', fontSize: 13 }}>
                      <Wrench size={32} color="#e5e7eb" style={{ margin: '0 auto 8px', display: 'block' }} />
                      Tidak ada tiket maintenance
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Add Modal */}
      {modal === 'add' && (
        <div style={{ position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.4)', display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 50 }} onClick={() => setModal(null)}>
          <div style={{ background: '#fff', borderRadius: 12, padding: '28px', width: 500, maxHeight: '90vh', overflow: 'auto', boxShadow: '0 20px 60px rgba(0,0,0,0.15)' }} onClick={e => e.stopPropagation()}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 20 }}>
              <h2 style={{ fontFamily: 'DM Serif Display, serif', fontSize: 18, color: '#111827' }}>Buat Tiket Maintenance</h2>
              <button onClick={() => setModal(null)} style={{ background: 'none', border: 'none', cursor: 'pointer', color: '#9ca3af', padding: 4 }}><X size={18} /></button>
            </div>
            {err && <div style={{ background: '#fef2f2', border: '1px solid #fecaca', padding: '8px 12px', borderRadius: 6, marginBottom: 16, fontSize: 13, color: '#dc2626' }}>{err}</div>}
            <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
              <div>
                <label style={labelStyle}>Properti *</label>
                <select value={form.property_id || ''} onChange={e => { setForm(f => ({ ...f, property_id: e.target.value })); loadRooms(e.target.value) }} style={{ ...inputStyle }}>
                  <option value="">Pilih Properti</option>
                  {properties.map(p => <option key={p.id} value={p.id}>{p.name}</option>)}
                </select>
              </div>
              <div>
                <label style={labelStyle}>Kamar (opsional)</label>
                <select value={form.room_id || ''} onChange={e => setForm(f => ({ ...f, room_id: e.target.value }))} style={{ ...inputStyle }}>
                  <option value="">Umum / Area Bersama</option>
                  {rooms.map(r => <option key={r.id} value={r.id}>{r.room_no}</option>)}
                </select>
              </div>
              <div>
                <label style={labelStyle}>Judul *</label>
                <input value={form.title || ''} onChange={e => setForm(f => ({ ...f, title: e.target.value }))} placeholder="Deskripsi singkat masalah" style={inputStyle} />
              </div>
              <div>
                <label style={labelStyle}>Deskripsi</label>
                <textarea value={form.description || ''} onChange={e => setForm(f => ({ ...f, description: e.target.value }))} rows={3} placeholder="Detail masalah…"
                  style={{ width: '100%', border: '1px solid #e5e7eb', borderRadius: 6, padding: '10px 12px', fontSize: 13, fontFamily: 'DM Sans, sans-serif', outline: 'none', resize: 'vertical' }} />
              </div>
              <div>
                <label style={labelStyle}>Prioritas</label>
                <select value={form.priority || 'medium'} onChange={e => setForm(f => ({ ...f, priority: e.target.value as MaintenanceTicket['priority'] }))} style={{ ...inputStyle }}>
                  <option value="low">Low</option>
                  <option value="medium">Medium</option>
                  <option value="high">High</option>
                  <option value="urgent">Urgent</option>
                </select>
              </div>
            </div>
            <div style={{ display: 'flex', gap: 10, marginTop: 24, justifyContent: 'flex-end' }}>
              <button onClick={() => setModal(null)} style={{ height: 36, padding: '0 16px', background: 'transparent', border: '1px solid #e5e7eb', borderRadius: 6, fontSize: 13, fontWeight: 600, cursor: 'pointer', color: '#374151' }}>Batal</button>
              <button onClick={save} disabled={saving}
                style={{ height: 36, padding: '0 20px', background: saving ? '#d4a853' : '#C49A3C', color: '#fff', border: 'none', borderRadius: 6, fontSize: 12, fontWeight: 700, letterSpacing: '0.06em', textTransform: 'uppercase', cursor: saving ? 'not-allowed' : 'pointer' }}>
                {saving ? 'Menyimpan…' : 'Buat Tiket'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* View Modal */}
      {modal === 'view' && selected && (
        <div style={{ position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.4)', display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 50 }} onClick={() => setModal(null)}>
          <div style={{ background: '#fff', borderRadius: 12, padding: '28px', width: 500, boxShadow: '0 20px 60px rgba(0,0,0,0.15)' }} onClick={e => e.stopPropagation()}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: 20 }}>
              <h2 style={{ fontFamily: 'DM Serif Display, serif', fontSize: 18, flex: 1, marginRight: 12, color: '#111827' }}>{selected.title}</h2>
              <div style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
                <span className={`badge ${PRIORITY_MAP[selected.priority]}`}>{selected.priority}</span>
                <button onClick={() => setModal(null)} style={{ background: 'none', border: 'none', cursor: 'pointer', color: '#9ca3af', padding: 4 }}><X size={18} /></button>
              </div>
            </div>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 10, fontSize: 13 }}>
              {[
                ['Properti', (selected.properties as Property | undefined)?.name || '—'],
                ['Kamar', (selected.rooms as Room | undefined)?.room_no || '—'],
                ['Pelapor', selected.profiles?.full_name || '—'],
                ['Status', selected.status],
                ['Dibuat', new Date(selected.created_at).toLocaleDateString('id-ID', { day: 'numeric', month: 'long', year: 'numeric' })],
              ].map(([k, v]) => (
                <div key={k} style={{ display: 'flex', justifyContent: 'space-between', borderBottom: '1px solid #f3f4f6', paddingBottom: 10 }}>
                  <span style={labelStyle as React.CSSProperties}>{k}</span>
                  <span style={{ fontWeight: 500, color: '#111827' }}>{v}</span>
                </div>
              ))}
              {selected.description && (
                <div style={{ background: '#f9fafb', border: '1px solid #e5e7eb', borderRadius: 6, padding: '10px 12px', fontSize: 13, color: '#374151', whiteSpace: 'pre-wrap' }}>
                  {selected.description}
                </div>
              )}
            </div>
            <div style={{ display: 'flex', gap: 10, marginTop: 24, justifyContent: 'flex-end', flexWrap: 'wrap' }}>
              <button onClick={() => setModal(null)} style={{ height: 36, padding: '0 16px', background: 'transparent', border: '1px solid #e5e7eb', borderRadius: 6, fontSize: 13, fontWeight: 600, cursor: 'pointer', color: '#374151' }}>Tutup</button>
              {selected.status === 'open' && <button onClick={() => updateTicket(selected.id, { status: 'in_progress' })} style={{ height: 36, padding: '0 14px', background: '#1d4ed8', color: '#fff', border: 'none', borderRadius: 6, fontSize: 12, fontWeight: 700, letterSpacing: '0.06em', textTransform: 'uppercase', cursor: 'pointer' }}>Proses</button>}
              {selected.status === 'in_progress' && <button onClick={() => updateTicket(selected.id, { status: 'resolved' })} style={{ height: 36, padding: '0 14px', background: '#16a34a', color: '#fff', border: 'none', borderRadius: 6, fontSize: 12, fontWeight: 700, letterSpacing: '0.06em', textTransform: 'uppercase', cursor: 'pointer' }}>Selesaikan</button>}
              {(selected.status === 'resolved' || selected.status === 'open') && <button onClick={() => updateTicket(selected.id, { status: 'closed' })} style={{ height: 36, padding: '0 14px', background: 'transparent', border: '1px solid #e5e7eb', borderRadius: 6, fontSize: 12, fontWeight: 600, cursor: 'pointer', color: '#374151' }}>Tutup Tiket</button>}
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
