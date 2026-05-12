'use client'
import { useEffect, useState } from 'react'
import { createClient } from '@/lib/supabase'
import type { Payment } from '@/types/database'

interface PaymentRow extends Omit<Payment, 'profiles' | 'invoices'> {
  profiles?: { full_name: string | null }
  invoices?: { invoice_no: string; amount: number; rooms?: { room_no: string } }
}

const STATUS_MAP: Record<string, string> = {
  submitted: 'badge-amber',
  verified: 'badge-green',
  rejected: 'badge-red',
  cancelled: 'badge-gray',
}

export default function PaymentsPage() {
  const [payments, setPayments] = useState<PaymentRow[]>([])
  const [loading, setLoading] = useState(true)
  const [filterStatus, setFilterStatus] = useState('')
  const [selected, setSelected] = useState<PaymentRow | null>(null)
  const [updatingId, setUpdatingId] = useState('')

  async function load() {
    const supabase = createClient()
    const { data } = await supabase.from('payments')
      .select('*, profiles(full_name), invoices(invoice_no, amount, rooms(room_no))')
      .order('created_at', { ascending: false })
    setPayments((data as PaymentRow[]) || [])
    setLoading(false)
  }
  useEffect(() => { load() }, [])

  async function updateStatus(id: string, status: string) {
    setUpdatingId(id)
    const supabase = createClient()
    await supabase.from('payments').update({ status }).eq('id', id)
    if (selected?.id === id) setSelected(s => s ? { ...s, status: status as Payment['status'] } : null)
    await load()
    setUpdatingId('')
  }

  const filtered = payments.filter(p => !filterStatus || p.status === filterStatus)

  return (
    <div>
      <div style={{ background: '#fff', borderBottom: '1px solid #e0e0e0', padding: '14px 32px', display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: 12, position: 'sticky', top: 0, zIndex: 20 }}>
        <div>
          <h1 style={{ fontFamily: 'DM Serif Display, serif', fontSize: 20, lineHeight: 1 }}>Pembayaran</h1>
          <p style={{ fontSize: 11, color: '#6b6b6b', marginTop: 4 }}>{filtered.length} transaksi</p>
        </div>
        <select value={filterStatus} onChange={e => setFilterStatus(e.target.value)} style={{ height: 36, border: '1px solid #e0e0e0', borderRadius: 4, padding: '0 12px', fontSize: 13, fontFamily: 'DM Sans, sans-serif', outline: 'none' }}>
          <option value="">Semua Status</option>
          {['submitted','verified','rejected','cancelled'].map(s => <option key={s} value={s}>{s}</option>)}
        </select>
      </div>

      <div style={{ padding: '28px 32px' }} className="animate-fadeIn">
        {loading ? <div style={{ textAlign: 'center', padding: 60, color: '#9a9a9a' }}>Memuat…</div> : (
          <div style={{ background: '#fff', border: '1px solid #e0e0e0', borderRadius: 8, overflow: 'hidden' }}>
            <table style={{ width: '100%', borderCollapse: 'collapse' }}>
              <thead>
                <tr style={{ background: '#f9f9f9', borderBottom: '1px solid #e0e0e0' }}>
                  {['Penyewa', 'No. Invoice', 'Kamar', 'Jumlah', 'Metode', 'Tanggal', 'Status', 'Aksi'].map(h => (
                    <th key={h} style={{ padding: '10px 16px', textAlign: 'left', fontSize: 10, fontWeight: 700, letterSpacing: '0.1em', textTransform: 'uppercase', color: '#6b6b6b' }}>{h}</th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {filtered.map(p => (
                  <tr key={p.id} style={{ borderBottom: '1px solid #f5f5f5', cursor: 'pointer' }} onClick={() => setSelected(p)}>
                    <td style={{ padding: '12px 16px', fontSize: 13, fontWeight: 500 }}>{p.profiles?.full_name || '—'}</td>
                    <td style={{ padding: '12px 16px', fontSize: 12, fontFamily: 'DM Mono, monospace' }}>{p.invoices?.invoice_no || '—'}</td>
                    <td style={{ padding: '12px 16px', fontSize: 13, fontFamily: 'DM Mono, monospace' }}>{(p.invoices?.rooms as { room_no: string } | undefined)?.room_no || '—'}</td>
                    <td style={{ padding: '12px 16px', fontSize: 13, fontFamily: 'DM Mono, monospace', fontWeight: 600 }}>Rp {Number(p.amount).toLocaleString('id-ID')}</td>
                    <td style={{ padding: '12px 16px', fontSize: 12, color: '#6b6b6b', textTransform: 'capitalize' }}>{p.payment_method || '—'}</td>
                    <td style={{ padding: '12px 16px', fontSize: 12, color: '#6b6b6b' }}>{new Date(p.created_at).toLocaleDateString('id-ID')}</td>
                    <td style={{ padding: '12px 16px' }}><span className={`badge ${STATUS_MAP[p.status] || 'badge-gray'}`}>{p.status}</span></td>
                    <td style={{ padding: '12px 16px' }}>
                      {p.status === 'submitted' && (
                        <div style={{ display: 'flex', gap: 4 }}>
                          <button disabled={!!updatingId} onClick={e => { e.stopPropagation(); updateStatus(p.id, 'verified') }} style={{ height: 26, padding: '0 8px', background: '#e8f5e9', border: '1px solid #a5d6a7', borderRadius: 4, fontSize: 11, cursor: 'pointer', color: '#2e7d32', fontFamily: 'DM Sans, sans-serif' }}>✓ Verif</button>
                          <button disabled={!!updatingId} onClick={e => { e.stopPropagation(); updateStatus(p.id, 'rejected') }} style={{ height: 26, padding: '0 8px', background: 'transparent', border: '1px solid #ffcdd2', borderRadius: 4, fontSize: 11, cursor: 'pointer', color: '#c62828', fontFamily: 'DM Sans, sans-serif' }}>✗ Tolak</button>
                        </div>
                      )}
                    </td>
                  </tr>
                ))}
                {filtered.length === 0 && (
                  <tr><td colSpan={8} style={{ padding: '32px', textAlign: 'center', color: '#9a9a9a', fontSize: 13 }}>Tidak ada pembayaran</td></tr>
                )}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {selected && (
        <div style={{ position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.5)', display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 50 }} onClick={() => setSelected(null)}>
          <div style={{ background: '#fff', borderRadius: 10, padding: '28px', width: 460 }} onClick={e => e.stopPropagation()}>
            <h2 style={{ fontFamily: 'DM Serif Display, serif', fontSize: 18, marginBottom: 20 }}>Detail Pembayaran</h2>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 12, fontSize: 13 }}>
              {[
                ['Penyewa', selected.profiles?.full_name || '—'],
                ['No. Invoice', selected.invoices?.invoice_no || '—'],
                ['Kamar', (selected.invoices?.rooms as { room_no: string } | undefined)?.room_no || '—'],
                ['Jumlah', `Rp ${Number(selected.amount).toLocaleString('id-ID')}`],
                ['Metode', selected.payment_method || '—'],
                ['Catatan', selected.notes || '—'],
                ['Tanggal', new Date(selected.created_at).toLocaleDateString('id-ID', { day: 'numeric', month: 'long', year: 'numeric' })],
                ['Status', selected.status],
              ].map(([k, v]) => (
                <div key={k} style={{ display: 'flex', justifyContent: 'space-between', borderBottom: '1px solid #f5f5f5', paddingBottom: 10 }}>
                  <span style={{ color: '#6b6b6b', fontSize: 11, fontWeight: 600, letterSpacing: '0.06em', textTransform: 'uppercase' }}>{k}</span>
                  <span style={{ fontWeight: 500 }}>{v}</span>
                </div>
              ))}
            </div>
            {selected.proof_url && (
              <div style={{ marginTop: 16 }}>
                <div style={{ fontSize: 11, fontWeight: 600, letterSpacing: '0.08em', textTransform: 'uppercase', color: '#6b6b6b', marginBottom: 8 }}>Bukti Bayar</div>
                <img src={selected.proof_url} alt="Bukti" style={{ maxWidth: '100%', borderRadius: 6, border: '1px solid #e0e0e0' }} />
              </div>
            )}
            <div style={{ display: 'flex', gap: 10, marginTop: 24, justifyContent: 'flex-end' }}>
              <button onClick={() => setSelected(null)} style={{ height: 36, padding: '0 16px', background: 'transparent', border: '1px solid #e0e0e0', borderRadius: 4, fontSize: 12, fontWeight: 600, cursor: 'pointer', fontFamily: 'DM Sans, sans-serif' }}>Tutup</button>
              {selected.status === 'submitted' && (
                <>
                  <button onClick={() => { updateStatus(selected.id, 'verified'); setSelected(null) }} style={{ height: 36, padding: '0 16px', background: '#2e7d32', color: '#fff', border: 'none', borderRadius: 4, fontSize: 12, fontWeight: 700, letterSpacing: '0.06em', textTransform: 'uppercase', cursor: 'pointer', fontFamily: 'DM Sans, sans-serif' }}>Verifikasi</button>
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
