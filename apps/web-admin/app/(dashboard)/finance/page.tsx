'use client'
import { useEffect, useState } from 'react'
import { createClient } from '@/lib/supabase'
import { Wallet, Plus, X, CheckCircle, XCircle, FileText, CreditCard, ExternalLink } from 'lucide-react'

interface Invoice {
  id: string
  invoice_no: string
  tenant_id: string
  room_id: string
  period_start: string
  period_end: string
  amount: number
  status: 'draft' | 'sent' | 'paid' | 'overdue' | 'cancelled'
  due_date: string
  created_at: string
  tenants?: { profiles?: { full_name?: string | null }; rooms?: { room_no?: string } }
}

interface Payment {
  id: string
  invoice_id: string
  tenant_id: string
  amount: number
  method: string
  status: 'pending' | 'verified' | 'rejected'
  proof_url: string | null
  paid_at: string | null
  created_at: string
  tenants?: { profiles?: { full_name?: string | null }; rooms?: { room_no?: string } }
  invoices?: { invoice_no?: string }
}

const INVOICE_STATUS: Record<string, string> = {
  draft: 'badge-gray', sent: 'badge-blue', paid: 'badge-green', overdue: 'badge-red', cancelled: 'badge-gray',
}
const PAYMENT_STATUS: Record<string, string> = {
  pending: 'badge-amber', verified: 'badge-green', rejected: 'badge-red',
}

const inputStyle: React.CSSProperties = {
  width: '100%', height: 38, border: '1px solid #e5e7eb', borderRadius: 6,
  padding: '0 12px', fontSize: 13, outline: 'none', background: '#fff', color: '#111827',
}
const labelStyle: React.CSSProperties = {
  fontSize: 11, fontWeight: 600, letterSpacing: '0.08em', textTransform: 'uppercase',
  color: '#6b7280', display: 'block', marginBottom: 5,
}

export default function FinancePage() {
  const [tab, setTab] = useState<'invoices' | 'payments'>('invoices')
  const [invoices, setInvoices] = useState<Invoice[]>([])
  const [payments, setPayments] = useState<Payment[]>([])
  const [tenants, setTenants] = useState<{ id: string; profiles?: { full_name?: string | null }; rooms?: { room_no?: string }; room_id?: string }[]>([])
  const [loading, setLoading] = useState(true)
  const [modal, setModal] = useState<'add_invoice' | 'proof' | null>(null)
  const [proofUrl, setProofUrl] = useState<string | null>(null)
  const [saving, setSaving] = useState(false)
  const [err, setErr] = useState('')
  const [form, setForm] = useState({
    tenant_id: '', room_id: '', period_start: '', period_end: '', amount: '', due_date: '',
  })

  async function load() {
    const supabase = createClient()
    const [{ data: inv }, { data: pay }, { data: ten }] = await Promise.all([
      supabase.from('invoices').select('*, tenants(profiles(full_name), rooms(room_no))').order('created_at', { ascending: false }),
      supabase.from('payments').select('*, tenants(profiles(full_name), rooms(room_no)), invoices(invoice_no)').order('created_at', { ascending: false }),
      supabase.from('tenants').select('id, room_id, profiles(full_name), rooms(room_no)').eq('status', 'active'),
    ])
    setInvoices((inv || []) as unknown as Invoice[])
    setPayments((pay || []) as unknown as Payment[])
    setTenants((ten || []) as unknown as typeof tenants)
    setLoading(false)
  }
  useEffect(() => { load() }, [])

  async function createInvoice() {
    setSaving(true); setErr('')
    const supabase = createClient()
    const tenant = tenants.find(t => t.id === form.tenant_id)
    const { error } = await supabase.from('invoices').insert({
      tenant_id: form.tenant_id,
      room_id: tenant?.room_id || form.room_id,
      period_start: form.period_start,
      period_end: form.period_end,
      amount: Number(form.amount),
      due_date: form.due_date,
      status: 'sent',
    })
    if (error) { setErr(error.message) } else { setModal(null); await load() }
    setSaving(false)
  }

  async function markPaid(invoiceId: string) {
    if (!confirm('Tandai invoice ini sebagai PAID?')) return
    const supabase = createClient()
    const { error } = await supabase.from('invoices').update({ status: 'paid' }).eq('id', invoiceId)
    if (error) alert(error.message); else await load()
  }

  async function verifyPayment(paymentId: string) {
    if (!confirm('Verifikasi pembayaran ini?')) return
    const supabase = createClient()
    const { error } = await supabase.from('payments').update({ status: 'verified' }).eq('id', paymentId)
    if (error) alert(error.message); else await load()
  }

  async function rejectPayment(paymentId: string) {
    if (!confirm('Tolak pembayaran ini?')) return
    const supabase = createClient()
    const { error } = await supabase.from('payments').update({ status: 'rejected' }).eq('id', paymentId)
    if (error) alert(error.message); else await load()
  }

  // Summary stats
  const totalPaid = invoices.filter(i => i.status === 'paid').reduce((a, b) => a + Number(b.amount), 0)
  const totalPending = payments.filter(p => p.status === 'pending').length

  return (
    <div style={{ background: '#f9fafb', minHeight: '100vh' }}>
      {/* Header */}
      <div style={{ background: '#fff', borderBottom: '1px solid #e5e7eb', padding: '14px 32px', display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: 12, position: 'sticky', top: 0, zIndex: 20 }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
          <Wallet size={20} color="#C49A3C" />
          <div>
            <h1 style={{ fontFamily: 'DM Serif Display, serif', fontSize: 20, lineHeight: 1, color: '#111827' }}>Keuangan</h1>
            <p style={{ fontSize: 11, color: '#6b7280', marginTop: 3 }}>Invoice & Pembayaran</p>
          </div>
        </div>
        {tab === 'invoices' && (
          <button onClick={() => { setForm({ tenant_id: '', room_id: '', period_start: '', period_end: '', amount: '', due_date: '' }); setErr(''); setModal('add_invoice') }}
            style={{ height: 36, padding: '0 16px', background: '#C49A3C', color: '#fff', border: 'none', borderRadius: 6, fontSize: 12, fontWeight: 700, letterSpacing: '0.06em', textTransform: 'uppercase', cursor: 'pointer', display: 'flex', alignItems: 'center', gap: 6 }}>
            <Plus size={14} /> Invoice
          </button>
        )}
      </div>

      <div style={{ padding: '20px 32px 28px' }}>
        {/* Summary cards */}
        <div style={{ display: 'flex', gap: 14, marginBottom: 20 }}>
          <div style={{ background: '#fff', border: '1px solid #e5e7eb', borderRadius: 8, padding: '16px 20px', flex: 1 }}>
            <div style={{ fontSize: 11, color: '#6b7280', textTransform: 'uppercase', letterSpacing: '0.06em', marginBottom: 6 }}>Total Terbayar (Bulan Ini)</div>
            <div style={{ fontSize: 22, fontWeight: 700, color: '#111827', fontFamily: 'DM Mono, monospace' }}>Rp {totalPaid.toLocaleString('id-ID')}</div>
          </div>
          <div style={{ background: '#fff', border: '1px solid #e5e7eb', borderRadius: 8, padding: '16px 20px', flex: 1 }}>
            <div style={{ fontSize: 11, color: '#6b7280', textTransform: 'uppercase', letterSpacing: '0.06em', marginBottom: 6 }}>Invoice Belum Bayar</div>
            <div style={{ fontSize: 22, fontWeight: 700, color: '#f59e0b' }}>{invoices.filter(i => i.status === 'sent' || i.status === 'overdue').length}</div>
          </div>
          <div style={{ background: '#fff', border: '1px solid #e5e7eb', borderRadius: 8, padding: '16px 20px', flex: 1 }}>
            <div style={{ fontSize: 11, color: '#6b7280', textTransform: 'uppercase', letterSpacing: '0.06em', marginBottom: 6 }}>Pembayaran Pending</div>
            <div style={{ fontSize: 22, fontWeight: 700, color: '#ef4444' }}>{totalPending}</div>
          </div>
        </div>

        {/* Tabs */}
        <div style={{ display: 'flex', gap: 0, marginBottom: 16, borderBottom: '1px solid #e5e7eb' }}>
          {(['invoices', 'payments'] as const).map(t => (
            <button key={t} onClick={() => setTab(t)}
              style={{ padding: '10px 20px', background: 'none', border: 'none', borderBottom: tab === t ? '2px solid #C49A3C' : '2px solid transparent', fontSize: 13, fontWeight: tab === t ? 700 : 500, color: tab === t ? '#C49A3C' : '#6b7280', cursor: 'pointer', marginBottom: -1, display: 'flex', alignItems: 'center', gap: 6 }}>
              {t === 'invoices' ? <><FileText size={14} /> Invoices</> : <><CreditCard size={14} /> Pembayaran</>}
            </button>
          ))}
        </div>

        {loading ? (
          <div style={{ textAlign: 'center', padding: 80, color: '#9ca3af' }}>
            <div style={{ width: 32, height: 32, border: '3px solid #e5e7eb', borderTopColor: '#C49A3C', borderRadius: '50%', animation: 'spin 0.8s linear infinite', margin: '0 auto 12px' }} />
            Memuat data…
          </div>
        ) : tab === 'invoices' ? (
          <div style={{ background: '#fff', border: '1px solid #e5e7eb', borderRadius: 10, overflow: 'hidden' }}>
            <table style={{ width: '100%', borderCollapse: 'collapse' }}>
              <thead>
                <tr style={{ background: '#f9fafb', borderBottom: '1px solid #e5e7eb' }}>
                  {['Invoice No', 'Penghuni', 'Kamar', 'Periode', 'Jumlah', 'Due Date', 'Status', 'Aksi'].map(h => (
                    <th key={h} style={{ padding: '10px 16px', textAlign: 'left', fontSize: 10, fontWeight: 700, letterSpacing: '0.1em', textTransform: 'uppercase', color: '#6b7280' }}>{h}</th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {invoices.map(inv => (
                  <tr key={inv.id} style={{ borderBottom: '1px solid #f3f4f6' }}
                    onMouseEnter={e => (e.currentTarget.style.background = '#fafafa')}
                    onMouseLeave={e => (e.currentTarget.style.background = '')}>
                    <td style={{ padding: '12px 16px', fontSize: 12, fontFamily: 'DM Mono, monospace', fontWeight: 700, color: '#111827' }}>{inv.invoice_no}</td>
                    <td style={{ padding: '12px 16px', fontSize: 13, color: '#374151' }}>{inv.tenants?.profiles?.full_name || '—'}</td>
                    <td style={{ padding: '12px 16px', fontSize: 13, fontFamily: 'DM Mono, monospace', color: '#C49A3C', fontWeight: 600 }}>{inv.tenants?.rooms?.room_no || '—'}</td>
                    <td style={{ padding: '12px 16px', fontSize: 12, color: '#6b7280' }}>
                      {inv.period_start ? new Date(inv.period_start).toLocaleDateString('id-ID', { month: 'short', year: 'numeric' }) : '—'}
                    </td>
                    <td style={{ padding: '12px 16px', fontSize: 13, fontFamily: 'DM Mono, monospace', fontWeight: 600, color: '#111827' }}>Rp {Number(inv.amount).toLocaleString('id-ID')}</td>
                    <td style={{ padding: '12px 16px', fontSize: 12, color: inv.status === 'overdue' ? '#ef4444' : '#6b7280' }}>
                      {inv.due_date ? new Date(inv.due_date).toLocaleDateString('id-ID') : '—'}
                    </td>
                    <td style={{ padding: '12px 16px' }}><span className={`badge ${INVOICE_STATUS[inv.status] || 'badge-gray'}`}>{inv.status}</span></td>
                    <td style={{ padding: '12px 16px' }}>
                      {(inv.status === 'sent' || inv.status === 'overdue') && (
                        <button onClick={() => markPaid(inv.id)}
                          style={{ height: 26, padding: '0 10px', background: '#f0fdf4', border: '1px solid #bbf7d0', borderRadius: 5, fontSize: 11, cursor: 'pointer', color: '#166534', fontWeight: 600, display: 'flex', alignItems: 'center', gap: 4 }}>
                          <CheckCircle size={11} /> Paid
                        </button>
                      )}
                    </td>
                  </tr>
                ))}
                {invoices.length === 0 && (
                  <tr><td colSpan={8} style={{ padding: '48px', textAlign: 'center', color: '#9ca3af', fontSize: 13 }}>
                    <FileText size={32} color="#e5e7eb" style={{ margin: '0 auto 8px', display: 'block' }} />
                    Belum ada invoice
                  </td></tr>
                )}
              </tbody>
            </table>
          </div>
        ) : (
          <div style={{ background: '#fff', border: '1px solid #e5e7eb', borderRadius: 10, overflow: 'hidden' }}>
            <table style={{ width: '100%', borderCollapse: 'collapse' }}>
              <thead>
                <tr style={{ background: '#f9fafb', borderBottom: '1px solid #e5e7eb' }}>
                  {['Invoice', 'Penghuni', 'Kamar', 'Jumlah', 'Metode', 'Tanggal', 'Status', 'Aksi'].map(h => (
                    <th key={h} style={{ padding: '10px 16px', textAlign: 'left', fontSize: 10, fontWeight: 700, letterSpacing: '0.1em', textTransform: 'uppercase', color: '#6b7280' }}>{h}</th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {payments.map(pay => (
                  <tr key={pay.id} style={{ borderBottom: '1px solid #f3f4f6' }}
                    onMouseEnter={e => (e.currentTarget.style.background = '#fafafa')}
                    onMouseLeave={e => (e.currentTarget.style.background = '')}>
                    <td style={{ padding: '12px 16px', fontSize: 12, fontFamily: 'DM Mono, monospace', color: '#6b7280' }}>{pay.invoices?.invoice_no || '—'}</td>
                    <td style={{ padding: '12px 16px', fontSize: 13, color: '#374151' }}>{pay.tenants?.profiles?.full_name || '—'}</td>
                    <td style={{ padding: '12px 16px', fontSize: 13, fontFamily: 'DM Mono, monospace', color: '#C49A3C', fontWeight: 600 }}>{pay.tenants?.rooms?.room_no || '—'}</td>
                    <td style={{ padding: '12px 16px', fontSize: 13, fontFamily: 'DM Mono, monospace', fontWeight: 600, color: '#111827' }}>Rp {Number(pay.amount).toLocaleString('id-ID')}</td>
                    <td style={{ padding: '12px 16px', fontSize: 13, color: '#374151', textTransform: 'capitalize' }}>{pay.method || '—'}</td>
                    <td style={{ padding: '12px 16px', fontSize: 12, color: '#6b7280' }}>{pay.paid_at ? new Date(pay.paid_at).toLocaleDateString('id-ID') : '—'}</td>
                    <td style={{ padding: '12px 16px' }}><span className={`badge ${PAYMENT_STATUS[pay.status] || 'badge-gray'}`}>{pay.status}</span></td>
                    <td style={{ padding: '12px 16px' }}>
                      <div style={{ display: 'flex', gap: 6, alignItems: 'center' }}>
                        {pay.proof_url && (
                          <button onClick={() => { setProofUrl(pay.proof_url); setModal('proof') }}
                            style={{ width: 26, height: 26, display: 'flex', alignItems: 'center', justifyContent: 'center', background: 'transparent', border: '1px solid #e5e7eb', borderRadius: 5, cursor: 'pointer', color: '#6b7280' }}>
                            <ExternalLink size={12} />
                          </button>
                        )}
                        {pay.status === 'pending' && (
                          <>
                            <button onClick={() => verifyPayment(pay.id)}
                              style={{ height: 26, padding: '0 8px', background: '#f0fdf4', border: '1px solid #bbf7d0', borderRadius: 5, fontSize: 11, cursor: 'pointer', color: '#166534', fontWeight: 600, display: 'flex', alignItems: 'center', gap: 3 }}>
                              <CheckCircle size={11} /> Verif
                            </button>
                            <button onClick={() => rejectPayment(pay.id)}
                              style={{ height: 26, padding: '0 8px', background: '#fef2f2', border: '1px solid #fecaca', borderRadius: 5, fontSize: 11, cursor: 'pointer', color: '#dc2626', fontWeight: 600, display: 'flex', alignItems: 'center', gap: 3 }}>
                              <XCircle size={11} /> Tolak
                            </button>
                          </>
                        )}
                      </div>
                    </td>
                  </tr>
                ))}
                {payments.length === 0 && (
                  <tr><td colSpan={8} style={{ padding: '48px', textAlign: 'center', color: '#9ca3af', fontSize: 13 }}>
                    <CreditCard size={32} color="#e5e7eb" style={{ margin: '0 auto 8px', display: 'block' }} />
                    Belum ada pembayaran
                  </td></tr>
                )}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Create Invoice Modal */}
      {modal === 'add_invoice' && (
        <div style={{ position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.4)', display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 50 }} onClick={() => setModal(null)}>
          <div style={{ background: '#fff', borderRadius: 12, padding: '28px', width: 480, boxShadow: '0 20px 60px rgba(0,0,0,0.15)' }} onClick={e => e.stopPropagation()}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 20 }}>
              <h2 style={{ fontFamily: 'DM Serif Display, serif', fontSize: 18, color: '#111827' }}>Buat Invoice</h2>
              <button onClick={() => setModal(null)} style={{ background: 'none', border: 'none', cursor: 'pointer', color: '#9ca3af', padding: 4 }}><X size={18} /></button>
            </div>
            {err && <div style={{ background: '#fef2f2', border: '1px solid #fecaca', padding: '8px 12px', borderRadius: 6, marginBottom: 16, fontSize: 13, color: '#dc2626' }}>{err}</div>}
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 14 }}>
              <div style={{ gridColumn: '1 / -1' }}>
                <label style={labelStyle}>Penghuni *</label>
                <select value={form.tenant_id} onChange={e => setForm(f => ({ ...f, tenant_id: e.target.value }))} style={{ ...inputStyle }}>
                  <option value="">Pilih Penghuni</option>
                  {tenants.map(t => <option key={t.id} value={t.id}>{t.profiles?.full_name} — {t.rooms?.room_no}</option>)}
                </select>
              </div>
              <div>
                <label style={labelStyle}>Periode Mulai</label>
                <input type="date" value={form.period_start} onChange={e => setForm(f => ({ ...f, period_start: e.target.value }))} style={inputStyle} />
              </div>
              <div>
                <label style={labelStyle}>Periode Selesai</label>
                <input type="date" value={form.period_end} onChange={e => setForm(f => ({ ...f, period_end: e.target.value }))} style={inputStyle} />
              </div>
              <div>
                <label style={labelStyle}>Jumlah (Rp)</label>
                <input type="number" value={form.amount} onChange={e => setForm(f => ({ ...f, amount: e.target.value }))} placeholder="1500000" style={inputStyle} />
              </div>
              <div>
                <label style={labelStyle}>Jatuh Tempo</label>
                <input type="date" value={form.due_date} onChange={e => setForm(f => ({ ...f, due_date: e.target.value }))} style={inputStyle} />
              </div>
            </div>
            <div style={{ display: 'flex', gap: 10, marginTop: 24, justifyContent: 'flex-end' }}>
              <button onClick={() => setModal(null)} style={{ height: 36, padding: '0 16px', background: 'transparent', border: '1px solid #e5e7eb', borderRadius: 6, fontSize: 13, fontWeight: 600, cursor: 'pointer', color: '#374151' }}>Batal</button>
              <button onClick={createInvoice} disabled={saving}
                style={{ height: 36, padding: '0 20px', background: saving ? '#d4a853' : '#C49A3C', color: '#fff', border: 'none', borderRadius: 6, fontSize: 12, fontWeight: 700, letterSpacing: '0.06em', textTransform: 'uppercase', cursor: saving ? 'not-allowed' : 'pointer' }}>
                {saving ? 'Menyimpan…' : 'Buat Invoice'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Proof of Payment Modal */}
      {modal === 'proof' && proofUrl && (
        <div style={{ position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.7)', display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 50 }} onClick={() => setModal(null)}>
          <div style={{ background: '#fff', borderRadius: 12, padding: '20px', maxWidth: '90vw', maxHeight: '90vh', overflow: 'auto', boxShadow: '0 20px 60px rgba(0,0,0,0.3)' }} onClick={e => e.stopPropagation()}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12 }}>
              <h3 style={{ fontFamily: 'DM Serif Display, serif', fontSize: 16, color: '#111827' }}>Bukti Pembayaran</h3>
              <button onClick={() => setModal(null)} style={{ background: 'none', border: 'none', cursor: 'pointer', color: '#9ca3af' }}><X size={18} /></button>
            </div>
            <img src={proofUrl} alt="Bukti pembayaran" style={{ maxWidth: '100%', maxHeight: '70vh', objectFit: 'contain', borderRadius: 6 }} />
            <div style={{ marginTop: 12, textAlign: 'center' }}>
              <a href={proofUrl} target="_blank" rel="noreferrer" style={{ fontSize: 12, color: '#C49A3C', textDecoration: 'none' }}>Buka di tab baru</a>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
