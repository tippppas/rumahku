'use client'
import { useEffect, useState } from 'react'
import { createClient } from '@/lib/supabase'
import { BedDouble, Plus, Search, Edit, Trash2, X } from 'lucide-react'
import type { Room, Property } from '@/types/database'

const STATUS_COLORS: Record<string, string> = {
  available: 'badge-green',
  occupied: 'badge-blue',
  maintenance: 'badge-amber',
  blocked: 'badge-gray',
}

const EMPTY: Partial<Room> = {
  property_id: '', room_no: '', floor: 1, room_type: 'standard',
  monthly_price: 0, deposit_amount: 0, status: 'available', capacity: 1, notes: '',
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

export default function RoomsPage() {
  const [rooms, setRooms] = useState<Room[]>([])
  const [properties, setProperties] = useState<Property[]>([])
  const [loading, setLoading] = useState(true)
  const [search, setSearch] = useState('')
  const [filterProp, setFilterProp] = useState('')
  const [filterStatus, setFilterStatus] = useState('')
  const [modal, setModal] = useState<'add' | 'edit' | null>(null)
  const [form, setForm] = useState<Partial<Room>>(EMPTY)
  const [saving, setSaving] = useState(false)
  const [err, setErr] = useState('')

  async function load() {
    const supabase = createClient()
    const [{ data: r }, { data: p }] = await Promise.all([
      supabase.from('rooms').select('*, properties(name)').order('room_no'),
      supabase.from('properties').select('id, name').eq('status', 'active').order('name'),
    ])
    setRooms((r || []) as unknown as Room[])
    setProperties((p || []) as unknown as Property[])
    setLoading(false)
  }
  useEffect(() => { load() }, [])

  function openAdd() {
    setForm({ ...EMPTY, property_id: properties[0]?.id || '' })
    setErr(''); setModal('add')
  }
  function openEdit(r: Room) { setForm(r); setErr(''); setModal('edit') }

  async function save() {
    setSaving(true); setErr('')
    const supabase = createClient()
    try {
      const payload = {
        property_id: form.property_id, room_no: form.room_no, floor: form.floor,
        room_type: form.room_type, monthly_price: Number(form.monthly_price),
        deposit_amount: Number(form.deposit_amount), status: form.status,
        capacity: Number(form.capacity), notes: form.notes,
      }
      const { error } = modal === 'add'
        ? await supabase.from('rooms').insert(payload)
        : await supabase.from('rooms').update(payload).eq('id', form.id!)
      if (error) throw error
      setModal(null); await load()
    } catch (e: unknown) { setErr(e instanceof Error ? e.message : 'Error') }
    setSaving(false)
  }

  async function del(id: string) {
    if (!confirm('Hapus kamar ini?')) return
    const supabase = createClient()
    const { error } = await supabase.from('rooms').delete().eq('id', id)
    if (error) alert(error.message); else await load()
  }

  const filtered = rooms.filter(r => {
    const matchSearch = !search || r.room_no?.toLowerCase().includes(search.toLowerCase()) || r.room_type?.toLowerCase().includes(search.toLowerCase())
    const matchProp = !filterProp || r.property_id === filterProp
    const matchStatus = !filterStatus || r.status === filterStatus
    return matchSearch && matchProp && matchStatus
  })

  return (
    <div style={{ background: '#f9fafb', minHeight: '100vh' }}>
      {/* Header */}
      <div style={{ background: '#fff', borderBottom: '1px solid #e5e7eb', padding: '14px 32px', display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: 12, position: 'sticky', top: 0, zIndex: 20 }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
          <BedDouble size={20} color="#C49A3C" />
          <div>
            <h1 style={{ fontFamily: 'DM Serif Display, serif', fontSize: 20, lineHeight: 1, color: '#111827' }}>Kamar</h1>
            <p style={{ fontSize: 11, color: '#6b7280', marginTop: 3 }}>{filtered.length} kamar</p>
          </div>
        </div>
        <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap', alignItems: 'center' }}>
          <div style={{ position: 'relative' }}>
            <Search size={14} color="#9ca3af" style={{ position: 'absolute', left: 10, top: '50%', transform: 'translateY(-50%)' }} />
            <input value={search} onChange={e => setSearch(e.target.value)} placeholder="Cari kamar…"
              style={{ height: 36, border: '1px solid #e5e7eb', borderRadius: 6, padding: '0 12px 0 32px', fontSize: 13, outline: 'none', width: 180 }} />
          </div>
          <select value={filterProp} onChange={e => setFilterProp(e.target.value)}
            style={{ height: 36, border: '1px solid #e5e7eb', borderRadius: 6, padding: '0 12px', fontSize: 13, outline: 'none', background: '#fff' }}>
            <option value="">Semua Properti</option>
            {properties.map(p => <option key={p.id} value={p.id}>{p.name}</option>)}
          </select>
          <select value={filterStatus} onChange={e => setFilterStatus(e.target.value)}
            style={{ height: 36, border: '1px solid #e5e7eb', borderRadius: 6, padding: '0 12px', fontSize: 13, outline: 'none', background: '#fff' }}>
            <option value="">Semua Status</option>
            <option value="available">Available</option>
            <option value="occupied">Occupied</option>
            <option value="maintenance">Maintenance</option>
            <option value="blocked">Blocked</option>
          </select>
          <button onClick={openAdd}
            style={{ height: 36, padding: '0 16px', background: '#C49A3C', color: '#fff', border: 'none', borderRadius: 6, fontSize: 12, fontWeight: 700, letterSpacing: '0.06em', textTransform: 'uppercase', cursor: 'pointer', display: 'flex', alignItems: 'center', gap: 6 }}>
            <Plus size={14} /> Kamar
          </button>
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
                  {['No. Kamar', 'Lantai', 'Tipe', 'Harga/Bulan', 'Deposit', 'Status', 'Properti', 'Aksi'].map(h => (
                    <th key={h} style={{ padding: '10px 16px', textAlign: 'left', fontSize: 10, fontWeight: 700, letterSpacing: '0.1em', textTransform: 'uppercase', color: '#6b7280' }}>{h}</th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {filtered.map(r => (
                  <tr key={r.id} style={{ borderBottom: '1px solid #f3f4f6' }} onMouseEnter={e => (e.currentTarget.style.background = '#fafafa')} onMouseLeave={e => (e.currentTarget.style.background = '')}>
                    <td style={{ padding: '12px 16px', fontSize: 13, fontWeight: 700, fontFamily: 'DM Mono, monospace', color: '#111827' }}>{r.room_no}</td>
                    <td style={{ padding: '12px 16px', fontSize: 13, color: '#374151' }}>{r.floor ?? '—'}</td>
                    <td style={{ padding: '12px 16px', fontSize: 13, color: '#374151', textTransform: 'capitalize' }}>{r.room_type || '—'}</td>
                    <td style={{ padding: '12px 16px', fontSize: 13, fontFamily: 'DM Mono, monospace', color: '#111827' }}>Rp {Number(r.monthly_price).toLocaleString('id-ID')}</td>
                    <td style={{ padding: '12px 16px', fontSize: 13, fontFamily: 'DM Mono, monospace', color: '#6b7280' }}>Rp {Number(r.deposit_amount).toLocaleString('id-ID')}</td>
                    <td style={{ padding: '12px 16px' }}><span className={`badge ${STATUS_COLORS[r.status] || 'badge-gray'}`}>{r.status}</span></td>
                    <td style={{ padding: '12px 16px', fontSize: 12, color: '#6b7280' }}>{(r as unknown as { properties?: { name: string } }).properties?.name || '—'}</td>
                    <td style={{ padding: '12px 16px' }}>
                      <div style={{ display: 'flex', gap: 6 }}>
                        <button onClick={() => openEdit(r)} title="Edit"
                          style={{ width: 28, height: 28, display: 'flex', alignItems: 'center', justifyContent: 'center', background: 'transparent', border: '1px solid #e5e7eb', borderRadius: 6, cursor: 'pointer', color: '#6b7280' }}>
                          <Edit size={13} />
                        </button>
                        <button onClick={() => del(r.id)} title="Hapus"
                          style={{ width: 28, height: 28, display: 'flex', alignItems: 'center', justifyContent: 'center', background: 'transparent', border: '1px solid #fee2e2', borderRadius: 6, cursor: 'pointer', color: '#ef4444' }}>
                          <Trash2 size={13} />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
                {filtered.length === 0 && (
                  <tr>
                    <td colSpan={8} style={{ padding: '48px', textAlign: 'center', color: '#9ca3af', fontSize: 13 }}>
                      <BedDouble size={32} color="#e5e7eb" style={{ margin: '0 auto 8px', display: 'block' }} />
                      Tidak ada kamar ditemukan
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Modal */}
      {modal && (
        <div style={{ position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.4)', display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 50 }} onClick={() => setModal(null)}>
          <div style={{ background: '#fff', borderRadius: 12, padding: '28px', width: 500, maxHeight: '90vh', overflow: 'auto', boxShadow: '0 20px 60px rgba(0,0,0,0.15)' }} onClick={e => e.stopPropagation()}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 20 }}>
              <h2 style={{ fontFamily: 'DM Serif Display, serif', fontSize: 18, color: '#111827' }}>
                {modal === 'add' ? 'Tambah Kamar' : 'Edit Kamar'}
              </h2>
              <button onClick={() => setModal(null)} style={{ background: 'none', border: 'none', cursor: 'pointer', color: '#9ca3af', padding: 4 }}>
                <X size={18} />
              </button>
            </div>
            {err && <div style={{ background: '#fef2f2', border: '1px solid #fecaca', padding: '8px 12px', borderRadius: 6, marginBottom: 16, fontSize: 13, color: '#dc2626' }}>{err}</div>}
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 14 }}>
              <div style={{ gridColumn: '1 / -1' }}>
                <label style={labelStyle}>Properti *</label>
                <select value={form.property_id || ''} onChange={e => setForm(p => ({ ...p, property_id: e.target.value }))} style={{ ...inputStyle }}>
                  <option value="">Pilih Properti</option>
                  {properties.map(p => <option key={p.id} value={p.id}>{p.name}</option>)}
                </select>
              </div>
              {[
                { key: 'room_no', label: 'No. Kamar *', type: 'text', placeholder: '101' },
                { key: 'floor', label: 'Lantai', type: 'number', placeholder: '1' },
                { key: 'room_type', label: 'Tipe Kamar', type: 'text', placeholder: 'standard' },
                { key: 'monthly_price', label: 'Harga/Bulan (Rp)', type: 'number', placeholder: '1500000' },
                { key: 'deposit_amount', label: 'Deposit (Rp)', type: 'number', placeholder: '1500000' },
                { key: 'capacity', label: 'Kapasitas', type: 'number', placeholder: '1' },
              ].map(f => (
                <div key={f.key}>
                  <label style={labelStyle}>{f.label}</label>
                  <input type={f.type} value={(form as Record<string, string | number>)[f.key] ?? ''} onChange={e => setForm(p => ({ ...p, [f.key]: e.target.value }))} placeholder={f.placeholder} style={inputStyle} />
                </div>
              ))}
              <div>
                <label style={labelStyle}>Status</label>
                <select value={form.status || 'available'} onChange={e => setForm(p => ({ ...p, status: e.target.value as Room['status'] }))} style={{ ...inputStyle }}>
                  <option value="available">Available</option>
                  <option value="occupied">Occupied</option>
                  <option value="maintenance">Maintenance</option>
                  <option value="blocked">Blocked</option>
                </select>
              </div>
              <div style={{ gridColumn: '1 / -1' }}>
                <label style={labelStyle}>Catatan</label>
                <textarea value={form.notes || ''} onChange={e => setForm(p => ({ ...p, notes: e.target.value }))} rows={2} placeholder="Catatan tambahan…"
                  style={{ width: '100%', border: '1px solid #e5e7eb', borderRadius: 6, padding: '8px 12px', fontSize: 13, fontFamily: 'DM Sans, sans-serif', outline: 'none', resize: 'vertical' }} />
              </div>
            </div>
            <div style={{ display: 'flex', gap: 10, marginTop: 24, justifyContent: 'flex-end' }}>
              <button onClick={() => setModal(null)}
                style={{ height: 36, padding: '0 16px', background: 'transparent', border: '1px solid #e5e7eb', borderRadius: 6, fontSize: 13, fontWeight: 600, cursor: 'pointer', color: '#374151' }}>
                Batal
              </button>
              <button onClick={save} disabled={saving}
                style={{ height: 36, padding: '0 20px', background: saving ? '#d4a853' : '#C49A3C', color: '#fff', border: 'none', borderRadius: 6, fontSize: 12, fontWeight: 700, letterSpacing: '0.06em', textTransform: 'uppercase', cursor: saving ? 'not-allowed' : 'pointer' }}>
                {saving ? 'Menyimpan…' : 'Simpan'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
