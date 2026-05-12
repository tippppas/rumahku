'use client'
import { useEffect, useState } from 'react'
import { createClient } from '@/lib/supabase'
import type { Property } from '@/types/database'

const EMPTY: Partial<Property> = { name: '', address: '', city: 'Bandung', owner_name: '', pic_phone: '', status: 'active', description: '' }

export default function PropertiesPage() {
  const [data, setData] = useState<Property[]>([])
  const [loading, setLoading] = useState(true)
  const [modal, setModal] = useState<'add' | 'edit' | null>(null)
  const [form, setForm] = useState<Partial<Property>>(EMPTY)
  const [saving, setSaving] = useState(false)
  const [err, setErr] = useState('')

  async function load() {
    const supabase = createClient()
    const { data: rows } = await supabase.from('properties').select('*').order('name')
    setData(rows || [])
    setLoading(false)
  }
  useEffect(() => { load() }, [])

  function openAdd() { setForm(EMPTY); setErr(''); setModal('add') }
  function openEdit(p: Property) { setForm(p); setErr(''); setModal('edit') }

  async function save() {
    setSaving(true); setErr('')
    const supabase = createClient()
    try {
      if (modal === 'add') {
        const { error } = await supabase.from('properties').insert({ name: form.name, address: form.address, city: form.city, owner_name: form.owner_name, pic_phone: form.pic_phone, status: form.status || 'active', description: form.description })
        if (error) throw error
      } else {
        const { error } = await supabase.from('properties').update({ name: form.name, address: form.address, city: form.city, owner_name: form.owner_name, pic_phone: form.pic_phone, status: form.status, description: form.description }).eq('id', form.id!)
        if (error) throw error
      }
      setModal(null); await load()
    } catch (e: unknown) { setErr(e instanceof Error ? e.message : 'Terjadi error') }
    setSaving(false)
  }

  async function del(id: string) {
    if (!confirm('Hapus properti ini?')) return
    const supabase = createClient()
    await supabase.from('properties').delete().eq('id', id)
    await load()
  }

  const statusBadge = (s: string) => s === 'active' ? 'badge-green' : s === 'inactive' ? 'badge-red' : 'badge-amber'

  return (
    <div>
      <div style={{ background: '#fff', borderBottom: '1px solid #e0e0e0', padding: '14px 32px', display: 'flex', alignItems: 'center', justifyContent: 'space-between', position: 'sticky', top: 0, zIndex: 20 }}>
        <div>
          <h1 style={{ fontFamily: 'DM Serif Display, serif', fontSize: 20, lineHeight: 1 }}>Properti</h1>
          <p style={{ fontSize: 11, color: '#6b6b6b', marginTop: 4 }}>{data.length} properti terdaftar</p>
        </div>
        <button onClick={openAdd} style={{ height: 36, padding: '0 16px', background: '#C49A3C', color: '#fff', border: 'none', borderRadius: 4, fontSize: 12, fontWeight: 700, letterSpacing: '0.06em', textTransform: 'uppercase', cursor: 'pointer' }}>
          + Tambah Properti
        </button>
      </div>

      <div style={{ padding: '28px 32px' }} className="animate-fadeIn">
        {loading ? (
          <div style={{ textAlign: 'center', padding: 60, color: '#9a9a9a' }}>Memuat…</div>
        ) : (
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(320px, 1fr))', gap: 20 }}>
            {data.map(p => (
              <div key={p.id} style={{ background: '#fff', border: '1px solid #e0e0e0', borderRadius: 8, padding: '20px 22px', boxShadow: '0 2px 8px rgba(0,0,0,0.04)' }}>
                <div style={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', marginBottom: 12 }}>
                  <div>
                    <div style={{ fontFamily: 'DM Serif Display, serif', fontSize: 17 }}>{p.name}</div>
                    <span className={`badge ${statusBadge(p.status)}`} style={{ marginTop: 4 }}>{p.status}</span>
                  </div>
                  <div style={{ display: 'flex', gap: 6 }}>
                    <button onClick={() => openEdit(p)} style={{ height: 28, padding: '0 10px', background: 'transparent', border: '1px solid #e0e0e0', borderRadius: 4, fontSize: 11, cursor: 'pointer', fontFamily: 'DM Sans, sans-serif' }}>Edit</button>
                    <button onClick={() => del(p.id)} style={{ height: 28, padding: '0 10px', background: 'transparent', border: '1px solid #ffcdd2', borderRadius: 4, fontSize: 11, cursor: 'pointer', color: '#c62828', fontFamily: 'DM Sans, sans-serif' }}>Hapus</button>
                  </div>
                </div>
                <div style={{ fontSize: 12, color: '#6b6b6b', lineHeight: 1.7 }}>
                  {p.address && <div>📍 {p.address}{p.city ? `, ${p.city}` : ''}</div>}
                  {p.owner_name && <div>👤 {p.owner_name}</div>}
                  {p.pic_phone && <div>📞 {p.pic_phone}</div>}
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {modal && (
        <div style={{ position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.5)', display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 50 }} onClick={() => setModal(null)}>
          <div style={{ background: '#fff', borderRadius: 10, padding: '28px 28px', width: 480, maxHeight: '90vh', overflow: 'auto' }} onClick={e => e.stopPropagation()}>
            <h2 style={{ fontFamily: 'DM Serif Display, serif', fontSize: 18, marginBottom: 20 }}>{modal === 'add' ? 'Tambah Properti' : 'Edit Properti'}</h2>
            {err && <div style={{ background: '#fdecea', border: '1px solid #ffcdd2', borderRadius: 6, padding: '8px 12px', marginBottom: 16, fontSize: 13, color: '#c62828' }}>{err}</div>}
            <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
              {[
                { key: 'name', label: 'Nama Properti *', placeholder: 'Kost Puragabaya' },
                { key: 'address', label: 'Alamat', placeholder: 'Jl. ...' },
                { key: 'city', label: 'Kota', placeholder: 'Bandung' },
                { key: 'owner_name', label: 'Nama Pemilik', placeholder: 'Budi Santoso' },
                { key: 'pic_phone', label: 'No. HP PIC', placeholder: '08xxx' },
              ].map(f => (
                <div key={f.key}>
                  <label style={{ fontSize: 11, fontWeight: 600, letterSpacing: '0.08em', textTransform: 'uppercase', color: '#6b6b6b', display: 'block', marginBottom: 5 }}>{f.label}</label>
                  <input
                    value={(form as Record<string, string>)[f.key] || ''}
                    onChange={e => setForm(p => ({ ...p, [f.key]: e.target.value }))}
                    placeholder={f.placeholder}
                    style={{ width: '100%', height: 38, border: '1px solid #e0e0e0', borderRadius: 6, padding: '0 12px', fontSize: 13, fontFamily: 'DM Sans, sans-serif', outline: 'none' }}
                  />
                </div>
              ))}
              <div>
                <label style={{ fontSize: 11, fontWeight: 600, letterSpacing: '0.08em', textTransform: 'uppercase', color: '#6b6b6b', display: 'block', marginBottom: 5 }}>Status</label>
                <select value={form.status || 'active'} onChange={e => setForm(p => ({ ...p, status: e.target.value as Property['status'] }))}
                  style={{ width: '100%', height: 38, border: '1px solid #e0e0e0', borderRadius: 6, padding: '0 12px', fontSize: 13, fontFamily: 'DM Sans, sans-serif', outline: 'none' }}>
                  <option value="active">Active</option>
                  <option value="inactive">Inactive</option>
                  <option value="setup">Setup</option>
                </select>
              </div>
            </div>
            <div style={{ display: 'flex', gap: 10, marginTop: 24, justifyContent: 'flex-end' }}>
              <button onClick={() => setModal(null)} style={{ height: 36, padding: '0 16px', background: 'transparent', border: '1px solid #e0e0e0', borderRadius: 4, fontSize: 12, fontWeight: 600, cursor: 'pointer', fontFamily: 'DM Sans, sans-serif' }}>Batal</button>
              <button onClick={save} disabled={saving} style={{ height: 36, padding: '0 20px', background: '#C49A3C', color: '#fff', border: 'none', borderRadius: 4, fontSize: 12, fontWeight: 700, letterSpacing: '0.06em', textTransform: 'uppercase', cursor: saving ? 'not-allowed' : 'pointer', fontFamily: 'DM Sans, sans-serif' }}>
                {saving ? 'Menyimpan…' : 'Simpan'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
