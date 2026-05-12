'use client'
import { useEffect, useState } from 'react'
import { createClient } from '@/lib/supabase'
import type { RentalApplication, Property, Room } from '@/types/database'

interface AppRow extends RentalApplication {
  properties?: Property
  rooms?: Room
}

const STATUS_MAP: Record<string, string> = {
  draft: 'badge-gray',
  submitted: 'badge-blue',
  review: 'badge-amber',
  approved: 'badge-green',
  rejected: 'badge-red',
  cancelled: 'badge-gray',
}

export default function ApplicationsPage() {
  const [apps, setApps] = useState<AppRow[]>([])
  const [properties, setProperties] = useState<Property[]>([])
  const [loading, setLoading] = useState(true)
  const [filterStatus, setFilterStatus] = useState('')
  const [filterProp, setFilterProp] = useState('')
  const [selected, setSelected] = useState<AppRow | null>(null)
  const [updatingId, setUpdatingId] = useState('')

  async function load() {
    const supabase = createClient()
    const [{ data: a }, { data: p }] = await Promise.all([
      supabase.from('rental_applications').select('*, properties(name), rooms(room_no, room_type, monthly_price)').order('created_at', { ascending: false }),
      supabase.from('properties').select('id, name').eq('status', 'active').order('name'),
    ])
    setApps((a as AppRow[]) || [])
    setProperties((p || []) as unknown as Property[])
    setLoading(false)
  }
  useEffect(() => { load() }, [])

  async function updateStatus(id: string, status: string) {
    setUpdatingId(id)
    const supabase = createClient()
    const { error } = await supabase.from('rental_applications').update({ status }).eq('id', id)
    if (error) alert(error.message); else { if (selected?.id === id) setSelected(s => s ? { ...s, status: status as RentalApplication['status'] } : null); await load() }
    setUpdatingId('')
  }

  const filtered = apps.filter(a =>
    (!filterStatus || a.status === filterStatus) &&
    (!filterProp || a.property_id === filterProp)
  )

  return (
    <div>
      <div style={{ background: '#fff', borderBottom: '1px solid #e0e0e0', padding: '14px 32px', display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: 12, position: 'sticky', top: 0, zIndex: 20 }}>
        <div>
          <h1 style={{ fontFamily: 'DM Serif Display, serif', fontSize: 20, lineHeight: 1 }}>Pengajuan Sewa</h1>
          <p style={{ fontSize: 11, color: '#6b6b6b', marginTop: 4 }}>{filtered.length} pengajuan</p>
        </div>
        <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap' }}>
          <select value={filterProp} onChange={e => setFilterProp(e.target.value)} style={{ height: 36, border: '1px solid #e0e0e0', borderRadius: 4, padding: '0 12px', fontSize: 13, fontFamily: 'DM Sans, sans-serif', outline: 'none' }}>
            <option value="">Semua Properti</option>
            {properties.map(p => <option key={p.id} value={p.id}>{p.name}</option>)}
          </select>
          <select value={filterStatus} onChange={e => setFilterStatus(e.target.value)} style={{ height: 36, border: '1px solid #e0e0e0', borderRadius: 4, padding: '0 12px', fontSize: 13, fontFamily: 'DM Sans, sans-serif', outline: 'none' }}>
            <option value="">Semua Status</option>
            {['draft','submitted','review','approved','rejected','cancelled'].map(s => <option key={s} value={s}>{s}</option>)}
          </select>
        </div>
      </div>

      <div style={{ padding: '28px 32px' }} className="animate-fadeIn">
        {loading ? <div style={{ textAlign: 'center', padding: 60, color: '#9a9a9a' }}>Memuat…</div> : (
          <div style={{ background: '#fff', border: '1px solid #e0e0e0', borderRadius: 8, overflow: 'hidden' }}>
            <table style={{ width: '100%', borderCollapse: 'collapse' }}>
              <thead>
                <tr style={{ background: '#f9f9f9', borderBottom: '1px solid #e0e0e0' }}>
                  {['Pemohon', 'No. HP', 'Properti', 'Kamar', 'Tanggal Masuk', 'Durasi', 'Status', 'Aksi'].map(h => (
                    <th key={h} style={{ padding: '10px 16px', textAlign: 'left', fontSize: 10, fontWeight: 700, letterSpacing: '0.1em', textTransform: 'uppercase', color: '#6b6b6b' }}>{h}</th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {filtered.map(a => (
                  <tr key={a.id} style={{ borderBottom: '1px solid #f5f5f5', cursor: 'pointer' }} onClick={() => setSelected(a)}>
                    <td style={{ padding: '12px 16px', fontSize: 13, fontWeight: 500 }}>{a.applicant_name}</td>
                    <td style={{ padding: '12px 16px', fontSize: 13, fontFamily: 'DM Mono, monospace' }}>{a.phone || '—'}</td>
                    <td style={{ padding: '12px 16px', fontSize: 13, color: '#6b6b6b' }}>{(a.properties as Property | undefined)?.name || '—'}</td>
                    <td style={{ padding: '12px 16px', fontSize: 13, fontFamily: 'DM Mono, monospace' }}>{(a.rooms as Room | undefined)?.room_no || '—'}</td>
                    <td style={{ padding: '12px 16px', fontSize: 12, color: '#6b6b6b' }}>{a.desired_start_date ? new Date(a.desired_start_date).toLocaleDateString('id-ID') : '—'}</td>
                    <td style={{ padding: '12px 16px', fontSize: 13 }}>{a.duration_months ? `${a.duration_months} bln` : '—'}</td>
                    <td style={{ padding: '12px 16px' }}><span className={`badge ${STATUS_MAP[a.status] || 'badge-gray'}`}>{a.status}</span></td>
                    <td style={{ padding: '12px 16px' }}>
                      {(a.status === 'submitted' || a.status === 'review') && (
                        <div style={{ display: 'flex', gap: 4 }}>
                          <button disabled={!!updatingId} onClick={e => { e.stopPropagation(); updateStatus(a.id, 'approved') }} style={{ height: 26, padding: '0 8px', background: '#e8f5e9', border: '1px solid #a5d6a7', borderRadius: 4, fontSize: 11, cursor: 'pointer', color: '#2e7d32', fontFamily: 'DM Sans, sans-serif' }}>✓ Setuju</button>
                          <button disabled={!!updatingId} onClick={e => { e.stopPropagation(); updateStatus(a.id, 'rejected') }} style={{ height: 26, padding: '0 8px', background: 'transparent', border: '1px solid #ffcdd2', borderRadius: 4, fontSize: 11, cursor: 'pointer', color: '#c62828', fontFamily: 'DM Sans, sans-serif' }}>✗ Tolak</button>
                        </div>
                      )}
                    </td>
                  </tr>
                ))}
                {filtered.length === 0 && (
                  <tr><td colSpan={8} style={{ padding: '32px', textAlign: 'center', color: '#9a9a9a', fontSize: 13 }}>Tidak ada pengajuan</td></tr>
                )}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {selected && (
        <div style={{ position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.5)', display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 50 }} onClick={() => setSelected(null)}>
          <div style={{ background: '#fff', borderRadius: 10, padding: '28px', width: 460 }} onClick={e => e.stopPropagation()}>
            <h2 style={{ fontFamily: 'DM Serif Display, serif', fontSize: 18, marginBottom: 20 }}>Detail Pengajuan</h2>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 12, fontSize: 13 }}>
              {[
                ['Pemohon', selected.applicant_name],
                ['No. HP', selected.phone || '—'],
                ['Properti', (selected.properties as Property | undefined)?.name || '—'],
                ['Kamar', (selected.rooms as Room | undefined)?.room_no || '—'],
                ['Tipe', (selected.rooms as Room | undefined)?.room_type || '—'],
                ['Harga/Bulan', `Rp ${Number((selected.rooms as Room | undefined)?.monthly_price || 0).toLocaleString('id-ID')}`],
                ['Tanggal Masuk', selected.desired_start_date ? new Date(selected.desired_start_date).toLocaleDateString('id-ID', { day: 'numeric', month: 'long', year: 'numeric' }) : '—'],
                ['Durasi', selected.duration_months ? `${selected.duration_months} bulan` : '—'],
                ['Sumber', selected.source || '—'],
                ['Catatan', selected.notes || '—'],
                ['Status', selected.status],
                ['Dibuat', new Date(selected.created_at).toLocaleDateString('id-ID', { day: 'numeric', month: 'long', year: 'numeric' })],
              ].map(([k, v]) => (
                <div key={k} style={{ display: 'flex', justifyContent: 'space-between', borderBottom: '1px solid #f5f5f5', paddingBottom: 10 }}>
                  <span style={{ color: '#6b6b6b', fontSize: 11, fontWeight: 600, letterSpacing: '0.06em', textTransform: 'uppercase' }}>{k}</span>
                  <span style={{ fontWeight: 500, maxWidth: '60%', textAlign: 'right' }}>{v}</span>
                </div>
              ))}
            </div>
            <div style={{ display: 'flex', gap: 10, marginTop: 24, justifyContent: 'flex-end', flexWrap: 'wrap' }}>
              <button onClick={() => setSelected(null)} style={{ height: 36, padding: '0 16px', background: 'transparent', border: '1px solid #e0e0e0', borderRadius: 4, fontSize: 12, fontWeight: 600, cursor: 'pointer', fontFamily: 'DM Sans, sans-serif' }}>Tutup</button>
              {(selected.status === 'submitted' || selected.status === 'review') && (
                <>
                  <button onClick={() => { updateStatus(selected.id, 'approved'); setSelected(null) }} style={{ height: 36, padding: '0 16px', background: '#2e7d32', color: '#fff', border: 'none', borderRadius: 4, fontSize: 12, fontWeight: 700, letterSpacing: '0.06em', textTransform: 'uppercase', cursor: 'pointer', fontFamily: 'DM Sans, sans-serif' }}>Setujui</button>
                  <button onClick={() => { updateStatus(selected.id, 'rejected'); setSelected(null) }} style={{ height: 36, padding: '0 16px', background: '#c62828', color: '#fff', border: 'none', borderRadius: 4, fontSize: 12, fontWeight: 700, letterSpacing: '0.06em', textTransform: 'uppercase', cursor: 'pointer', fontFamily: 'DM Sans, sans-serif' }}>Tolak</button>
                </>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
