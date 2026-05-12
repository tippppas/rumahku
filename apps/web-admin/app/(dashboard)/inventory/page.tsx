'use client'
import { useEffect, useState } from 'react'
import { createClient } from '@/lib/supabase'
import { Package, Plus, X, ArrowUp, ArrowDown, AlertTriangle } from 'lucide-react'

interface InventoryItem {
  id: string
  name: string
  category: string
  stock: number
  min_qty: number
  unit: string
  status: 'ok' | 'low' | 'critical'
  last_updated: string
  notes: string | null
  created_at: string
}

const ITEM_EMPTY: Partial<InventoryItem> = {
  name: '', category: '', stock: 0, min_qty: 0, unit: 'pcs', notes: '',
}

const STATUS_MAP: Record<string, string> = {
  ok: 'badge-green', low: 'badge-amber', critical: 'badge-red',
}

function computeStatus(stock: number, min_qty: number): InventoryItem['status'] {
  if (stock <= 0) return 'critical'
  if (stock <= min_qty) return 'low'
  return 'ok'
}

const inputStyle: React.CSSProperties = {
  width: '100%', height: 38, border: '1px solid #e5e7eb', borderRadius: 6,
  padding: '0 12px', fontSize: 13, outline: 'none', background: '#fff', color: '#111827',
}
const labelStyle: React.CSSProperties = {
  fontSize: 11, fontWeight: 600, letterSpacing: '0.08em', textTransform: 'uppercase',
  color: '#6b7280', display: 'block', marginBottom: 5,
}

export default function InventoryPage() {
  const [items, setItems] = useState<InventoryItem[]>([])
  const [loading, setLoading] = useState(true)
  const [filterCategory, setFilterCategory] = useState('')
  const [filterStatus, setFilterStatus] = useState('')
  const [modal, setModal] = useState<'add' | 'adjust' | null>(null)
  const [selectedItem, setSelectedItem] = useState<InventoryItem | null>(null)
  const [form, setForm] = useState<Partial<InventoryItem>>(ITEM_EMPTY)
  const [adjustQty, setAdjustQty] = useState('')
  const [adjustType, setAdjustType] = useState<'in' | 'out'>('in')
  const [adjustNote, setAdjustNote] = useState('')
  const [saving, setSaving] = useState(false)
  const [err, setErr] = useState('')

  async function load() {
    const supabase = createClient()
    const { data } = await supabase.from('inventory_items').select('*').order('name')
    const mapped = (data || []).map((item: InventoryItem) => ({
      ...item,
      status: computeStatus(item.stock, item.min_qty),
    }))
    setItems(mapped as InventoryItem[])
    setLoading(false)
  }
  useEffect(() => { load() }, [])

  async function saveItem() {
    setSaving(true); setErr('')
    const supabase = createClient()
    const payload = {
      name: form.name, category: form.category, stock: Number(form.stock),
      min_qty: Number(form.min_qty), unit: form.unit, notes: form.notes || null,
      last_updated: new Date().toISOString(),
    }
    const { error } = await supabase.from('inventory_items').insert(payload)
    if (error) { setErr(error.message) } else { setModal(null); await load() }
    setSaving(false)
  }

  async function adjustStock() {
    if (!selectedItem) return
    setSaving(true); setErr('')
    const supabase = createClient()
    const qty = Number(adjustQty)
    const newStock = adjustType === 'in' ? selectedItem.stock + qty : selectedItem.stock - qty
    if (newStock < 0) { setErr('Stok tidak bisa negatif'); setSaving(false); return }

    const { error: itemErr } = await supabase.from('inventory_items')
      .update({ stock: newStock, last_updated: new Date().toISOString() })
      .eq('id', selectedItem.id)

    if (!itemErr) {
      // Log movement
      await supabase.from('inventory_movements').insert({
        item_id: selectedItem.id,
        type: adjustType,
        qty,
        note: adjustNote || null,
        created_at: new Date().toISOString(),
      })
      setModal(null); setAdjustQty(''); setAdjustNote(''); await load()
    } else {
      setErr(itemErr.message)
    }
    setSaving(false)
  }

  const categories = Array.from(new Set(items.map(i => i.category).filter(Boolean)))
  const filtered = items.filter(i =>
    (!filterCategory || i.category === filterCategory) &&
    (!filterStatus || i.status === filterStatus)
  )

  const criticalCount = items.filter(i => i.status === 'critical').length
  const lowCount = items.filter(i => i.status === 'low').length

  return (
    <div style={{ background: '#f9fafb', minHeight: '100vh' }}>
      {/* Header */}
      <div style={{ background: '#fff', borderBottom: '1px solid #e5e7eb', padding: '14px 32px', display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: 12, position: 'sticky', top: 0, zIndex: 20 }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
          <Package size={20} color="#C49A3C" />
          <div>
            <h1 style={{ fontFamily: 'DM Serif Display, serif', fontSize: 20, lineHeight: 1, color: '#111827' }}>Inventaris</h1>
            <p style={{ fontSize: 11, color: '#6b7280', marginTop: 3 }}>{filtered.length} item</p>
          </div>
        </div>
        <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap', alignItems: 'center' }}>
          <select value={filterCategory} onChange={e => setFilterCategory(e.target.value)}
            style={{ height: 36, border: '1px solid #e5e7eb', borderRadius: 6, padding: '0 12px', fontSize: 13, outline: 'none', background: '#fff' }}>
            <option value="">Semua Kategori</option>
            {categories.map(c => <option key={c} value={c}>{c}</option>)}
          </select>
          <select value={filterStatus} onChange={e => setFilterStatus(e.target.value)}
            style={{ height: 36, border: '1px solid #e5e7eb', borderRadius: 6, padding: '0 12px', fontSize: 13, outline: 'none', background: '#fff' }}>
            <option value="">Semua Status</option>
            <option value="ok">OK</option>
            <option value="low">Low</option>
            <option value="critical">Critical</option>
          </select>
          <button onClick={() => { setForm(ITEM_EMPTY); setErr(''); setModal('add') }}
            style={{ height: 36, padding: '0 16px', background: '#C49A3C', color: '#fff', border: 'none', borderRadius: 6, fontSize: 12, fontWeight: 700, letterSpacing: '0.06em', textTransform: 'uppercase', cursor: 'pointer', display: 'flex', alignItems: 'center', gap: 6 }}>
            <Plus size={14} /> Item
          </button>
        </div>
      </div>

      <div style={{ padding: '20px 32px 28px' }}>
        {/* Alert banner */}
        {(criticalCount > 0 || lowCount > 0) && (
          <div style={{ background: '#fef3c7', border: '1px solid #fcd34d', borderRadius: 8, padding: '12px 16px', marginBottom: 16, display: 'flex', alignItems: 'center', gap: 10 }}>
            <AlertTriangle size={16} color="#d97706" />
            <span style={{ fontSize: 13, color: '#92400e' }}>
              {criticalCount > 0 && <strong>{criticalCount} item kritis</strong>}
              {criticalCount > 0 && lowCount > 0 && ', '}
              {lowCount > 0 && <><strong>{lowCount} item stok rendah</strong></>}
              {' — perlu segera diisi ulang.'}
            </span>
          </div>
        )}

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
                  {['Nama Item', 'Kategori', 'Stok', 'Min. Stok', 'Satuan', 'Status', 'Terakhir Update', 'Aksi'].map(h => (
                    <th key={h} style={{ padding: '10px 16px', textAlign: 'left', fontSize: 10, fontWeight: 700, letterSpacing: '0.1em', textTransform: 'uppercase', color: '#6b7280' }}>{h}</th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {filtered.map(item => (
                  <tr key={item.id} style={{ borderBottom: '1px solid #f3f4f6' }}
                    onMouseEnter={e => (e.currentTarget.style.background = '#fafafa')}
                    onMouseLeave={e => (e.currentTarget.style.background = '')}>
                    <td style={{ padding: '12px 16px', fontSize: 13, fontWeight: 600, color: '#111827' }}>
                      {item.status === 'critical' && <AlertTriangle size={12} color="#ef4444" style={{ display: 'inline', marginRight: 5, verticalAlign: 'middle' }} />}
                      {item.name}
                    </td>
                    <td style={{ padding: '12px 16px', fontSize: 12, color: '#6b7280' }}>{item.category || '—'}</td>
                    <td style={{ padding: '12px 16px', fontSize: 14, fontWeight: 700, fontFamily: 'DM Mono, monospace', color: item.status === 'critical' ? '#ef4444' : item.status === 'low' ? '#f59e0b' : '#111827' }}>
                      {item.stock}
                    </td>
                    <td style={{ padding: '12px 16px', fontSize: 13, fontFamily: 'DM Mono, monospace', color: '#6b7280' }}>{item.min_qty}</td>
                    <td style={{ padding: '12px 16px', fontSize: 12, color: '#6b7280' }}>{item.unit}</td>
                    <td style={{ padding: '12px 16px' }}><span className={`badge ${STATUS_MAP[item.status] || 'badge-gray'}`}>{item.status}</span></td>
                    <td style={{ padding: '12px 16px', fontSize: 12, color: '#6b7280' }}>
                      {item.last_updated ? new Date(item.last_updated).toLocaleDateString('id-ID') : '—'}
                    </td>
                    <td style={{ padding: '12px 16px' }}>
                      <div style={{ display: 'flex', gap: 6 }}>
                        <button onClick={() => { setSelectedItem(item); setAdjustType('in'); setAdjustQty(''); setAdjustNote(''); setErr(''); setModal('adjust') }}
                          style={{ height: 26, padding: '0 8px', background: '#f0fdf4', border: '1px solid #bbf7d0', borderRadius: 5, fontSize: 11, cursor: 'pointer', color: '#166534', fontWeight: 600, display: 'flex', alignItems: 'center', gap: 3 }}>
                          <ArrowUp size={11} /> Masuk
                        </button>
                        <button onClick={() => { setSelectedItem(item); setAdjustType('out'); setAdjustQty(''); setAdjustNote(''); setErr(''); setModal('adjust') }}
                          style={{ height: 26, padding: '0 8px', background: '#fef2f2', border: '1px solid #fecaca', borderRadius: 5, fontSize: 11, cursor: 'pointer', color: '#dc2626', fontWeight: 600, display: 'flex', alignItems: 'center', gap: 3 }}>
                          <ArrowDown size={11} /> Keluar
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
                {filtered.length === 0 && (
                  <tr>
                    <td colSpan={8} style={{ padding: '48px', textAlign: 'center', color: '#9ca3af', fontSize: 13 }}>
                      <Package size={32} color="#e5e7eb" style={{ margin: '0 auto 8px', display: 'block' }} />
                      Tidak ada item inventaris
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Add Item Modal */}
      {modal === 'add' && (
        <div style={{ position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.4)', display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 50 }} onClick={() => setModal(null)}>
          <div style={{ background: '#fff', borderRadius: 12, padding: '28px', width: 480, boxShadow: '0 20px 60px rgba(0,0,0,0.15)' }} onClick={e => e.stopPropagation()}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 20 }}>
              <h2 style={{ fontFamily: 'DM Serif Display, serif', fontSize: 18, color: '#111827' }}>Tambah Item</h2>
              <button onClick={() => setModal(null)} style={{ background: 'none', border: 'none', cursor: 'pointer', color: '#9ca3af', padding: 4 }}><X size={18} /></button>
            </div>
            {err && <div style={{ background: '#fef2f2', border: '1px solid #fecaca', padding: '8px 12px', borderRadius: 6, marginBottom: 16, fontSize: 13, color: '#dc2626' }}>{err}</div>}
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 14 }}>
              <div style={{ gridColumn: '1 / -1' }}>
                <label style={labelStyle}>Nama Item *</label>
                <input value={form.name || ''} onChange={e => setForm(f => ({ ...f, name: e.target.value }))} placeholder="Nama item" style={inputStyle} />
              </div>
              <div>
                <label style={labelStyle}>Kategori</label>
                <input value={form.category || ''} onChange={e => setForm(f => ({ ...f, category: e.target.value }))} placeholder="Elektronik, Furniture…" style={inputStyle} />
              </div>
              <div>
                <label style={labelStyle}>Satuan</label>
                <input value={form.unit || ''} onChange={e => setForm(f => ({ ...f, unit: e.target.value }))} placeholder="pcs, kg, liter…" style={inputStyle} />
              </div>
              <div>
                <label style={labelStyle}>Stok Awal</label>
                <input type="number" value={form.stock ?? ''} onChange={e => setForm(f => ({ ...f, stock: Number(e.target.value) }))} placeholder="0" style={inputStyle} />
              </div>
              <div>
                <label style={labelStyle}>Min. Stok</label>
                <input type="number" value={form.min_qty ?? ''} onChange={e => setForm(f => ({ ...f, min_qty: Number(e.target.value) }))} placeholder="5" style={inputStyle} />
              </div>
              <div style={{ gridColumn: '1 / -1' }}>
                <label style={labelStyle}>Catatan</label>
                <textarea value={form.notes || ''} onChange={e => setForm(f => ({ ...f, notes: e.target.value }))} rows={2}
                  style={{ width: '100%', border: '1px solid #e5e7eb', borderRadius: 6, padding: '8px 12px', fontSize: 13, outline: 'none', resize: 'vertical' }} />
              </div>
            </div>
            <div style={{ display: 'flex', gap: 10, marginTop: 24, justifyContent: 'flex-end' }}>
              <button onClick={() => setModal(null)} style={{ height: 36, padding: '0 16px', background: 'transparent', border: '1px solid #e5e7eb', borderRadius: 6, fontSize: 13, fontWeight: 600, cursor: 'pointer', color: '#374151' }}>Batal</button>
              <button onClick={saveItem} disabled={saving}
                style={{ height: 36, padding: '0 20px', background: saving ? '#d4a853' : '#C49A3C', color: '#fff', border: 'none', borderRadius: 6, fontSize: 12, fontWeight: 700, letterSpacing: '0.06em', textTransform: 'uppercase', cursor: saving ? 'not-allowed' : 'pointer' }}>
                {saving ? 'Menyimpan…' : 'Tambah Item'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Adjust Stock Modal */}
      {modal === 'adjust' && selectedItem && (
        <div style={{ position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.4)', display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 50 }} onClick={() => setModal(null)}>
          <div style={{ background: '#fff', borderRadius: 12, padding: '28px', width: 400, boxShadow: '0 20px 60px rgba(0,0,0,0.15)' }} onClick={e => e.stopPropagation()}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 20 }}>
              <h2 style={{ fontFamily: 'DM Serif Display, serif', fontSize: 18, color: '#111827' }}>Penyesuaian Stok</h2>
              <button onClick={() => setModal(null)} style={{ background: 'none', border: 'none', cursor: 'pointer', color: '#9ca3af', padding: 4 }}><X size={18} /></button>
            </div>
            <div style={{ background: '#f9fafb', border: '1px solid #e5e7eb', borderRadius: 8, padding: '12px 16px', marginBottom: 16 }}>
              <div style={{ fontSize: 13, fontWeight: 600, color: '#111827' }}>{selectedItem.name}</div>
              <div style={{ fontSize: 12, color: '#6b7280', marginTop: 2 }}>Stok saat ini: <strong>{selectedItem.stock} {selectedItem.unit}</strong></div>
            </div>
            {err && <div style={{ background: '#fef2f2', border: '1px solid #fecaca', padding: '8px 12px', borderRadius: 6, marginBottom: 16, fontSize: 13, color: '#dc2626' }}>{err}</div>}
            <div style={{ display: 'flex', gap: 10, marginBottom: 14 }}>
              {(['in', 'out'] as const).map(type => (
                <button key={type} onClick={() => setAdjustType(type)}
                  style={{ flex: 1, height: 38, border: `2px solid ${adjustType === type ? (type === 'in' ? '#16a34a' : '#dc2626') : '#e5e7eb'}`, borderRadius: 8, background: adjustType === type ? (type === 'in' ? '#f0fdf4' : '#fef2f2') : '#fff', color: adjustType === type ? (type === 'in' ? '#166534' : '#dc2626') : '#6b7280', fontSize: 13, fontWeight: 600, cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 6 }}>
                  {type === 'in' ? <ArrowUp size={14} /> : <ArrowDown size={14} />}
                  {type === 'in' ? 'Barang Masuk' : 'Barang Keluar'}
                </button>
              ))}
            </div>
            <div style={{ marginBottom: 14 }}>
              <label style={labelStyle}>Jumlah</label>
              <input type="number" value={adjustQty} onChange={e => setAdjustQty(e.target.value)} placeholder="0" min={1} style={inputStyle} />
            </div>
            <div style={{ marginBottom: 14 }}>
              <label style={labelStyle}>Keterangan</label>
              <input value={adjustNote} onChange={e => setAdjustNote(e.target.value)} placeholder="Alasan penyesuaian…" style={inputStyle} />
            </div>
            {adjustQty && (
              <div style={{ background: '#FBF4E3', border: '1px solid #C49A3C30', borderRadius: 6, padding: '8px 12px', marginBottom: 14, fontSize: 13, color: '#92400e' }}>
                Stok setelah: <strong>{adjustType === 'in' ? selectedItem.stock + Number(adjustQty) : selectedItem.stock - Number(adjustQty)} {selectedItem.unit}</strong>
              </div>
            )}
            <div style={{ display: 'flex', gap: 10, justifyContent: 'flex-end' }}>
              <button onClick={() => setModal(null)} style={{ height: 36, padding: '0 16px', background: 'transparent', border: '1px solid #e5e7eb', borderRadius: 6, fontSize: 13, fontWeight: 600, cursor: 'pointer', color: '#374151' }}>Batal</button>
              <button onClick={adjustStock} disabled={saving || !adjustQty}
                style={{ height: 36, padding: '0 20px', background: saving ? '#9ca3af' : '#C49A3C', color: '#fff', border: 'none', borderRadius: 6, fontSize: 12, fontWeight: 700, letterSpacing: '0.06em', textTransform: 'uppercase', cursor: saving || !adjustQty ? 'not-allowed' : 'pointer' }}>
                {saving ? 'Menyimpan…' : 'Simpan'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
