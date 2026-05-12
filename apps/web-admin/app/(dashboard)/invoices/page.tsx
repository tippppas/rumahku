'use client'
import { useEffect, useState } from 'react'
import { createClient } from '@/lib/supabase'
import type { Invoice, Property, Room } from '@/types/database'

interface InvoiceRow extends Omit<Invoice, 'profiles'> {
  properties?: Property
  rooms?: Room
  profiles?: { full_name: string | null }
}

const STATUS_MAP: Record<string, string> = {
  unpaid: 'badge-amber',
  partial: 'badge-blue',
  paid: 'badge-green',
  overdue: 'badge-red',
  void: 'badge-gray',
}

export default function InvoicesPage() {
  const [invoices, setInvoices] = useState<InvoiceRow[]>([])
  const [properties, setProperties] = useState<Property[]>([])
  const [loading, setLoading] = useState(true)
  const [filterStatus, setFilterStatus] = useState('')
  const [filterProp, setFilterProp] = useState('')
  const [modal, setModal] = useState(false)
  const [form, setForm] = useState({ property_id: '', room_id: '', profile_id: '', invoice_no: '', period_month: '', due_date: '', amount: '', penalty_amount: '0', status: 'unpaid' })
  const [rooms, setRooms] = useState<Room[]>([])
  const [saving, setSaving] = useState(false)
  const [err, setErr] = useState('')

  async function load() {
    const supabase = createClient()
    const [{ data: inv }, { data: p }] = await Promise.all([
      supabase.from('invoices').select('*, properties(name), rooms(room_no), profiles(full_name)').order('created_at', { ascending: false }),
      supabase.from('properties').select('id, name').eq('status', 'active').order('name'),
    ])
    setInvoices((inv as InvoiceRow[]) || [])
    setProperties((p || []) as unknown as Property[])
    setLoading(false)
  }
  useEffect(() => { load() }, [])

  async function loadRooms(propertyId: string) {
    if (!propertyId) return
    const supabase = createClient()
    const { data } = await supabase.from('rooms').select('id, room_no, monthly_price').eq('property_id', propertyId).order('room_no')
    setRooms((data || []) as unknown as Room[])
  }

  async function save() {
    setSaving(true); setErr('')
    const supabase = createClient()
    const tenant = await supabase.from('tenants').select('profile_id').eq('room_id', form.room_id).eq('status', 'active').single()
    const profileId = tenant.data?.profile_id || form.profile_id
    if (!profileId) { setErr('Tidak ada penghuni aktif di kamar ini'); setSaving(false); return }
    const { error } = await supabase.from('invoices').insert({
      property_id: form.property_id,
      room_id: form.room_id || null,
      profile_id: profileId,
      invoice_no: form.invoice_no || `INV-${Date.now()}`,
      period_month: form.period_month,
      due_date: form.due_date,
      amount: Number(form.amount),
      penalty_amount: Number(form.penalty_amount || 0),
      status: 'unpaid',
    })
    if (error) { setErr(error.message) } else { setModal(false); await load() }
    setSaving(false)
  }

  async function updateStatus(id: string, status: string) {
    const supabase = createClient()
    await supabase.from('invoices').update({ status }).eq('id', id)
    await load()
  }

  const filtered = invoices.filter(i =>
    (!filterStatus || i.status === filterStatus) &&
    (!filterProp || i.property_id === filterProp)
  )

  return (
    <div>
      <div style={{ background: '#fff', borderBottom: '1px solid #e0e0e0', padding: '14px 32px', display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: 12, position: 'sticky', top: 0, zIndex: 20 }}>
        <div>
          <h1 style={{ fontFamily: 'DM Serif Display, serif', fontSize: 20, lineHeight: 1 }}>Invoice</h1>
          <p style={{ fontSize: 11, color: '#6b6b6b', marginTop: 4 }}>{filtered.length} invoice</p>
        </div>
        <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap' }}>
          <select value={filterProp} onChange={e => setFilterProp(e.target.value)} style={{ height: 36, border: '1px solid #e0e0e0', borderRadius: 4, padding: '0 12px', fontSize: 13, fontFamily: 'DM Sans, sans-serif', outline: 'none' }}>
            <option value="">Semua Properti</option>
            {properties.map(p => <option key={p.id} value={p.id}>{p.name}</option>)}
          </select>
          <select value={filterStatus} onChange={e => setFilterStatus(e.target.value)} style={{ height: 36, border: '1px solid #e0e0e0', borderRadius: 4, padding: '0 12px', fontSize: 13, fontFamily: 'DM Sans, sans-serif', outline: 'none' }}>
            <option value="">Semua Status</option>
            {['unpaid','partial','paid','overdue','void'].map(s => <option key={s} value={s}>{s}</option>)}
          </select>
          <button onClick={() => { setForm({ property_id: properties[0]?.id || '', room_id: '', profile_id: '', invoice_no: '', period_month: new Date().toISOString().split('T')[0].substring(0, 7) + '-01', due_date: '', amount: '', penalty_amount: '0', status: 'unpaid' }); setRooms([]); setErr(''); setModal(true) }}
            style={{ height: 36, padding: '0 16px', background: '#C49A3C', color: '#fff', border: 'none', borderRadius: 4, fontSize: 12, fontWeight: 700, letterSpacing: '0.06em', textTransform: 'uppercase', cursor: 'pointer' }}>
            + Invoice
          </button>
        </div>
      </div>

      <div style={{ padding: '28px 32px' }} className="animate-fadeIn">
        {loading ? <div style={{ textAlign: 'center', padding: 60, color: '#9a9a9a' }}>Memuat…</div> : (
          <div style={{ background: '#fff', border: '1px solid #e0e0e0', borderRadius: 8, overflow: 'hidden' }}>
            <table style={{ width: '100%', borderCollapse: 'collapse' }}>
              <thead>
                <tr style={{ background: '#f9f9f9', borderBottom: '1px solid #e0e0e0' }}>
                  {['No. Invoice', 'Penyewa', 'Properti', 'Kamar', 'Periode', 'Jatuh Tempo', 'Jumlah', 'Status', 'Aksi'].map(h => (
                    <th key={h} style={{ padding: '10px 14px', textAlign: 'left', fontSize: 10, fontWeight: 700, letterSpacing: '0.1em', textTransform: 'uppercase', color: '#6b6b6b' }}>{h}</th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {filtered.map(inv => (
                  <tr key={inv.id} style={{ borderBottom: '1px solid #f5f5f5' }}>
                    <td style={{ padding: '12px 14px', fontSize: 12, fontFamily: 'DM Mono, monospace', fontWeight: 600 }}>{inv.invoice_no}</td>
                    <td style={{ padding: '12px 14px', fontSize: 13 }}>{inv.profiles?.full_name || '—'}</td>
                    <td style={{ padding: '12px 14px', fontSize: 12, color: '#6b6b6b' }}>{(inv.properties as Property | undefined)?.name || '—'}</td>
                    <td style={{ padding: '12px 14px', fontSize: 13, fontFamily: 'DM Mono, monospace' }}>{(inv.rooms as Room | undefined)?.room_no || '—'}</td>
                    <td style={{ padding: '12px 14px', fontSize: 12, color: '#6b6b6b' }}>{inv.period_month ? new Date(inv.period_month).toLocaleDateString('id-ID', { month: 'long', year: 'numeric' }) : '—'}</td>
                    <td style={{ padding: '12px 14px', fontSize: 12, color: inv.status === 'overdue' ? '#c62828' : '#6b6b6b' }}>{new Date(inv.due_date).toLocaleDateString('id-ID')}</td>
                    <td style={{ padding: '12px 14px', fontSize: 13, fontFamily: 'DM Mono, monospace' }}>Rp {Number(inv.amount).toLocaleString('id-ID')}</td>
                    <td style={{ padding: '12px 14px' }}><span className={`badge ${STATUS_MAP[inv.status] || 'badge-gray'}`}>{inv.status}</span></td>
                    <td style={{ padding: '12px 14px' }}>
                      {inv.status === 'unpaid' && (
                        <button onClick={() => updateStatus(inv.id, 'paid')} style={{ height: 26, padding: '0 8px', background: '#e8f5e9', border: '1px solid #a5d6a7', borderRadius: 4, fontSize: 11, cursor: 'pointer', color: '#2e7d32', fontFamily: 'DM Sans, sans-serif' }}>
                          ✓ Lunas
                        </button>
                      )}
                    </td>
                  </tr>
                ))}
                {filtered.length === 0 && (
                  <tr><td colSpan={9} style={{ padding: '32px', textAlign: 'center', color: '#9a9a9a', fontSize: 13 }}>Tidak ada invoice</td></tr>
                )}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {modal && (
        <div style={{ position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.5)', display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 50 }} onClick={() => setModal(false)}>
          <div style={{ background: '#fff', borderRadius: 10, padding: '28px', width: 460 }} onClick={e => e.stopPropagation()}>
            <h2 style={{ fontFamily: 'DM Serif Display, serif', fontSize: 18, marginBottom: 20 }}>Buat Invoice</h2>
            {err && <div style={{ background: '#fdecea', padding: '8px 12px', borderRadius: 6, marginBottom: 16, fontSize: 13, color: '#c62828' }}>{err}</div>}
            <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
              <div>
                <label style={{ fontSize: 11, fontWeight: 600, letterSpacing: '0.08em', textTransform: 'uppercase', color: '#6b6b6b', display: 'block', marginBottom: 5 }}>Properti *</label>
                <select value={form.property_id} onChange={e => { setForm(f => ({ ...f, property_id: e.target.value })); loadRooms(e.target.value) }}
                  style={{ width: '100%', height: 38, border: '1px solid #e0e0e0', borderRadius: 6, padding: '0 12px', fontSize: 13, fontFamily: 'DM Sans, sans-serif', outline: 'none' }}>
                  <option value="">Pilih Properti</option>
                  {properties.map(p => <option key={p.id} value={p.id}>{p.name}</option>)}
                </select>
              </div>
              <div>
                <label style={{ fontSize: 11, fontWeight: 600, letterSpacing: '0.08em', textTransform: 'uppercase', color: '#6b6b6b', display: 'block', marginBottom: 5 }}>Kamar</label>
                <select value={form.room_id} onChange={e => { const r = rooms.find(r => r.id === e.target.value); setForm(f => ({ ...f, room_id: e.target.value, amount: r ? String(r.monthly_price) : f.amount })) }}
                  style={{ width: '100%', height: 38, border: '1px solid #e0e0e0', borderRadius: 6, padding: '0 12px', fontSize: 13, fontFamily: 'DM Sans, sans-serif', outline: 'none' }}>
                  <option value="">Pilih Kamar</option>
                  {rooms.map(r => <option key={r.id} value={r.id}>{r.room_no} — Rp {Number(r.monthly_price).toLocaleString('id-ID')}</option>)}
                </select>
              </div>
              {[
                { key: 'invoice_no', label: 'No. Invoice', placeholder: 'INV-001' },
                { key: 'period_month', label: 'Periode Bulan', type: 'date' },
                { key: 'due_date', label: 'Jatuh Tempo *', type: 'date' },
                { key: 'amount', label: 'Jumlah (Rp) *', type: 'number', placeholder: '1500000' },
              ].map(f => (
                <div key={f.key}>
                  <label style={{ fontSize: 11, fontWeight: 600, letterSpacing: '0.08em', textTransform: 'uppercase', color: '#6b6b6b', display: 'block', marginBottom: 5 }}>{f.label}</label>
                  <input type={f.type || 'text'} value={(form as Record<string, string>)[f.key]} onChange={e => setForm(p => ({ ...p, [f.key]: e.target.value }))} placeholder={f.placeholder}
                    style={{ width: '100%', height: 38, border: '1px solid #e0e0e0', borderRadius: 6, padding: '0 12px', fontSize: 13, fontFamily: 'DM Sans, sans-serif', outline: 'none' }} />
                </div>
              ))}
            </div>
            <div style={{ display: 'flex', gap: 10, marginTop: 24, justifyContent: 'flex-end' }}>
              <button onClick={() => setModal(false)} style={{ height: 36, padding: '0 16px', background: 'transparent', border: '1px solid #e0e0e0', borderRadius: 4, fontSize: 12, fontWeight: 600, cursor: 'pointer', fontFamily: 'DM Sans, sans-serif' }}>Batal</button>
              <button onClick={save} disabled={saving} style={{ height: 36, padding: '0 20px', background: '#C49A3C', color: '#fff', border: 'none', borderRadius: 4, fontSize: 12, fontWeight: 700, letterSpacing: '0.06em', textTransform: 'uppercase', cursor: saving ? 'not-allowed' : 'pointer', fontFamily: 'DM Sans, sans-serif' }}>
                {saving ? 'Menyimpan…' : 'Buat Invoice'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
