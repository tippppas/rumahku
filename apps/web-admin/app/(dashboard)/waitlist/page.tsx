'use client'
import { useEffect, useState } from 'react'
import { createClient } from '@/lib/supabase'
import { ClipboardList, Plus, X, UserCheck } from 'lucide-react'

interface WaitlistEntry {
  id: string
  name: string
  phone: string
  email: string | null
  preferred_room_type: string | null
  budget: number | null
  status: 'waiting' | 'contacted' | 'converted' | 'cancelled'
  source: string | null
  notes: string | null
  created_at: string
}

const STATUS_MAP: Record<string, string> = {
  waiting: 'badge-amber',
  contacted: 'badge-blue',
  converted: 'badge-green',
  cancelled: 'badge-gray',
}

const EMPTY: Partial<WaitlistEntry> = {
  name: '', phone: '', email: '', preferred_room_type: '', budget: undefined, source: '', notes: '', status: 'waiting',
}

const inputStyle: React.CSSProperties = {
  width: '100%', height: 38, border: '1px solid #e5e7eb', borderRadius: 6,
  padding: '0 12px', fontSize: 13, outline: 'none', background: '#fff', color: '#111827',
}
const labelStyle: React.CSSProperties = {
  fontSize: 11, fontWeight: 600, letterSpacing: '0.08em', textTransform: 'uppercase',
  color: '#6b7280', display: 'block', marginBottom: 5,
}

export default function WaitlistPage() {
  const [entries, setEntries] = useState<WaitlistEntry[]>([])
  const [loading, setLoading] = useState(true)
  const [filterStatus, setFilterStatus] = useState('')
  const [modal, setModal] = useState<'add' | null>(null)
  const [form, setForm] = useState<Partial<WaitlistEntry>>(EMPTY)
  const [saving, setSaving] = useState(false)
  const [err, setErr] = useState('')

  async function load() {
    const supabase = createClient()
    const { data } = await supabase.from('waitlist').select('*').order('created_at', { ascending: false })
    setEntries((data || []) as WaitlistEntry[])
    setLoading(false)
  }
  useEffect(() => { load() }, [])

  async function save() {
    setSaving(true); setErr('')
    const supabase = createClient()
    const { error } = await supabase.from('waitlist').insert({
      name: form.name, phone: form.phone, email: form.email || null,
      preferred_room_type: form.preferred_room_type || null,
      budget: form.budget ? Number(form.budget) : null,
      source: form.source || null, notes: form.notes || null, status: 'waiting',
    })
    if (error) { setErr(error.message) } else { setModal(null); await load() }
    setSaving(false)
  }

  async function updateStatus(id: string, status: WaitlistEntry['status']) {
    const supabase = createClient()
    await supabase.from('waitlist').update({ status }).eq('id', id)
    await load()
  }

  async function convertToTenant(entry: WaitlistEntry) {
    if (!confirm(`Konversi ${entry.name} menjadi penghuni?`)) return
    await updateStatus(entry.id, 'converted')
    // In a full implementation, this would navigate to create tenant page with pre-filled data
    alert(`${entry.name} telah ditandai sebagai "converted". Silakan buat record penghuni secara manual di halaman Penghuni.`)
  }

  const filtered = entries.filter(e => !filterStatus || e.status === filterStatus)

  const statusCounts = { waiting: 0, contacted: 0, converted: 0, cancelled: 0 }
  entries.forEach(e => { if (e.status in statusCounts) statusCounts[e.status]++ })

  return (
    <div style={{ background: '#f9fafb', minHeight: '100vh' }}>
      {/* Header */}
      <div style={{ background: '#fff', borderBottom: '1px solid #e5e7eb', padding: '14px 32px', display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: 12, position: 'sticky', top: 0, zIndex: 20 }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
          <ClipboardList size={20} color="#C49A3C" />
          <div>
            <h1 style={{ fontFamily: 'DM Serif Display, serif', fontSize: 20, lineHeight: 1, color: '#111827' }}>Waitlist</h1>
            <p style={{ fontSize: 11, color: '#6b7280', marginTop: 3 }}>{filtered.length} calon penghuni</p>
          </div>
        </div>
        <div style={{ display: 'flex', gap: 10, alignItems: 'center' }}>
          <select value={filterStatus} onChange={e => setFilterStatus(e.target.value)}
            style={{ height: 36, border: '1px solid #e5e7eb', borderRadius: 6, padding: '0 12px', fontSize: 13, outline: 'none', background: '#fff' }}>
            <option value="">Semua Status</option>
            <option value="waiting">Waiting</option>
            <option value="contacted">Contacted</option>
            <option value="converted">Converted</option>
            <option value="cancelled">Cancelled</option>
          </select>
          <button onClick={() => { setForm(EMPTY); setErr(''); setModal('add') }}
            style={{ height: 36, padding: '0 16px', background: '#C49A3C', color: '#fff', border: 'none', borderRadius: 6, fontSize: 12, fontWeight: 700, letterSpacing: '0.06em', textTransform: 'uppercase', cursor: 'pointer', display: 'flex', alignItems: 'center', gap: 6 }}>
            <Plus size={14} /> Tambah
          </button>
        </div>
      </div>

      <div style={{ padding: '20px 32px 28px' }}>
        {/* Status cards */}
        <div style={{ display: 'flex', gap: 14, marginBottom: 20, flexWrap: 'wrap' }}>
          {[
            { label: 'Waiting', count: statusCounts.waiting, color: '#f59e0b' },
            { label: 'Contacted', count: statusCounts.contacted, color: '#3b82f6' },
            { label: 'Converted', count: statusCounts.converted, color: '#10b981' },
            { label: 'Cancelled', count: statusCounts.cancelled, color: '#9ca3af' },
          ].map(s => (
            <div key={s.label} style={{ background: '#fff', border: '1px solid #e5e7eb', borderRadius: 8, padding: '14px 20px', display: 'flex', gap: 12, alignItems: 'center', flex: '1 1 140px' }}>
              <div style={{ width: 8, height: 8, borderRadius: '50%', background: s.color, flexShrink: 0 }} />
              <div>
                <div style={{ fontSize: 22, fontWeight: 700, color: '#111827', lineHeight: 1 }}>{s.count}</div>
                <div style={{ fontSize: 11, color: '#6b7280', marginTop: 2, textTransform: 'uppercase', letterSpacing: '0.06em' }}>{s.label}</div>
              </div>
            </div>
          ))}
        </div>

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
                  {['Nama', 'No. HP', 'Tipe Kamar', 'Budget', 'Status', 'Sumber', 'Terdaftar', 'Aksi'].map(h => (
                    <th key={h} style={{ padding: '10px 16px', textAlign: 'left', fontSize: 10, fontWeight: 700, letterSpacing: '0.1em', textTransform: 'uppercase', color: '#6b7280' }}>{h}</th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {filtered.map(entry => (
                  <tr key={entry.id} style={{ borderBottom: '1px solid #f3f4f6' }}
                    onMouseEnter={e => (e.currentTarget.style.background = '#fafafa')}
                    onMouseLeave={e => (e.currentTarget.style.background = '')}>
                    <td style={{ padding: '12px 16px', fontSize: 13, fontWeight: 600, color: '#111827' }}>{entry.name}</td>
                    <td style={{ padding: '12px 16px', fontSize: 13, fontFamily: 'DM Mono, monospace', color: '#374151' }}>{entry.phone}</td>
                    <td style={{ padding: '12px 16px', fontSize: 12, color: '#6b7280', textTransform: 'capitalize' }}>{entry.preferred_room_type || '—'}</td>
                    <td style={{ padding: '12px 16px', fontSize: 13, fontFamily: 'DM Mono, monospace', color: '#374151' }}>
                      {entry.budget ? `Rp ${Number(entry.budget).toLocaleString('id-ID')}` : '—'}
                    </td>
                    <td style={{ padding: '12px 16px' }}><span className={`badge ${STATUS_MAP[entry.status] || 'badge-gray'}`}>{entry.status}</span></td>
                    <td style={{ padding: '12px 16px', fontSize: 12, color: '#6b7280' }}>{entry.source || '—'}</td>
                    <td style={{ padding: '12px 16px', fontSize: 12, color: '#6b7280' }}>{new Date(entry.created_at).toLocaleDateString('id-ID')}</td>
                    <td style={{ padding: '12px 16px' }}>
                      <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
                        {entry.status === 'waiting' && (
                          <button onClick={() => updateStatus(entry.id, 'contacted')}
                            style={{ height: 26, padding: '0 8px', background: '#eff6ff', border: '1px solid #bfdbfe', borderRadius: 5, fontSize: 11, cursor: 'pointer', color: '#1d4ed8', fontWeight: 600 }}>
                            Hubungi
                          </button>
                        )}
                        {(entry.status === 'waiting' || entry.status === 'contacted') && (
                          <button onClick={() => convertToTenant(entry)}
                            style={{ height: 26, padding: '0 8px', background: '#f0fdf4', border: '1px solid #bbf7d0', borderRadius: 5, fontSize: 11, cursor: 'pointer', color: '#166534', fontWeight: 600, display: 'flex', alignItems: 'center', gap: 3 }}>
                            <UserCheck size={11} /> Konversi
                          </button>
                        )}
                        {entry.status !== 'cancelled' && entry.status !== 'converted' && (
                          <button onClick={() => updateStatus(entry.id, 'cancelled')}
                            style={{ height: 26, padding: '0 8px', background: '#fef2f2', border: '1px solid #fecaca', borderRadius: 5, fontSize: 11, cursor: 'pointer', color: '#dc2626', fontWeight: 600 }}>
                            Batal
                          </button>
                        )}
                      </div>
                    </td>
                  </tr>
                ))}
                {filtered.length === 0 && (
                  <tr>
                    <td colSpan={8} style={{ padding: '48px', textAlign: 'center', color: '#9ca3af', fontSize: 13 }}>
                      <ClipboardList size={32} color="#e5e7eb" style={{ margin: '0 auto 8px', display: 'block' }} />
                      Waitlist kosong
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
              <h2 style={{ fontFamily: 'DM Serif Display, serif', fontSize: 18, color: '#111827' }}>Tambah ke Waitlist</h2>
              <button onClick={() => setModal(null)} style={{ background: 'none', border: 'none', cursor: 'pointer', color: '#9ca3af', padding: 4 }}><X size={18} /></button>
            </div>
            {err && <div style={{ background: '#fef2f2', border: '1px solid #fecaca', padding: '8px 12px', borderRadius: 6, marginBottom: 16, fontSize: 13, color: '#dc2626' }}>{err}</div>}
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 14 }}>
              <div>
                <label style={labelStyle}>Nama *</label>
                <input value={form.name || ''} onChange={e => setForm(f => ({ ...f, name: e.target.value }))} placeholder="Nama lengkap" style={inputStyle} />
              </div>
              <div>
                <label style={labelStyle}>No. HP *</label>
                <input value={form.phone || ''} onChange={e => setForm(f => ({ ...f, phone: e.target.value }))} placeholder="08xx..." style={inputStyle} />
              </div>
              <div>
                <label style={labelStyle}>Email</label>
                <input type="email" value={form.email || ''} onChange={e => setForm(f => ({ ...f, email: e.target.value }))} placeholder="email@example.com" style={inputStyle} />
              </div>
              <div>
                <label style={labelStyle}>Tipe Kamar</label>
                <input value={form.preferred_room_type || ''} onChange={e => setForm(f => ({ ...f, preferred_room_type: e.target.value }))} placeholder="Standard, AC, Suite…" style={inputStyle} />
              </div>
              <div>
                <label style={labelStyle}>Budget (Rp)</label>
                <input type="number" value={form.budget ?? ''} onChange={e => setForm(f => ({ ...f, budget: Number(e.target.value) }))} placeholder="1500000" style={inputStyle} />
              </div>
              <div>
                <label style={labelStyle}>Sumber</label>
                <select value={form.source || ''} onChange={e => setForm(f => ({ ...f, source: e.target.value }))} style={{ ...inputStyle }}>
                  <option value="">Pilih sumber</option>
                  <option value="website">Website</option>
                  <option value="referral">Referral</option>
                  <option value="instagram">Instagram</option>
                  <option value="walk_in">Walk-in</option>
                  <option value="whatsapp">WhatsApp</option>
                  <option value="other">Lainnya</option>
                </select>
              </div>
              <div style={{ gridColumn: '1 / -1' }}>
                <label style={labelStyle}>Catatan</label>
                <textarea value={form.notes || ''} onChange={e => setForm(f => ({ ...f, notes: e.target.value }))} rows={2} placeholder="Preferensi, permintaan khusus…"
                  style={{ width: '100%', border: '1px solid #e5e7eb', borderRadius: 6, padding: '8px 12px', fontSize: 13, outline: 'none', resize: 'vertical' }} />
              </div>
            </div>
            <div style={{ display: 'flex', gap: 10, marginTop: 24, justifyContent: 'flex-end' }}>
              <button onClick={() => setModal(null)} style={{ height: 36, padding: '0 16px', background: 'transparent', border: '1px solid #e5e7eb', borderRadius: 6, fontSize: 13, fontWeight: 600, cursor: 'pointer', color: '#374151' }}>Batal</button>
              <button onClick={save} disabled={saving}
                style={{ height: 36, padding: '0 20px', background: saving ? '#d4a853' : '#C49A3C', color: '#fff', border: 'none', borderRadius: 6, fontSize: 12, fontWeight: 700, letterSpacing: '0.06em', textTransform: 'uppercase', cursor: saving ? 'not-allowed' : 'pointer' }}>
                {saving ? 'Menyimpan…' : 'Tambah'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
