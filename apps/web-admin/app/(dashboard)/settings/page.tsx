'use client'
import { useEffect, useState } from 'react'
import { createClient } from '@/lib/supabase'
import {
  Settings, Users, Building2, Bell, DollarSign, Database,
  Plus, X, Check, RefreshCw, Download, Upload, ChevronDown,
} from 'lucide-react'

// ─── Types ──────────────────────────────────────────────────────────────────
interface AdminUser { id: string; email: string; role: string; created_at: string }
interface Property { id: string; name: string; address: string; status: string; created_at: string }
interface Notification { id: string; title: string; body: string | null; type: string; is_read: boolean; created_at: string }
interface FinanceSettings { id?: string; maintenance_reserve_pct: number; zakat_pct: number; payment_grace_days: number }

const inputStyle: React.CSSProperties = {
  width: '100%', height: 38, border: '1px solid #e5e7eb', borderRadius: 6,
  padding: '0 12px', fontSize: 13, outline: 'none', background: '#fff', color: '#111827',
}
const labelStyle: React.CSSProperties = {
  fontSize: 11, fontWeight: 600, letterSpacing: '0.08em', textTransform: 'uppercase',
  color: '#6b7280', display: 'block', marginBottom: 5,
}

// ─── Tabs ────────────────────────────────────────────────────────────────────
const TABS = [
  { key: 'account', label: 'Akun & Kredensial', icon: Users },
  { key: 'property', label: 'Properti & Setup', icon: Building2 },
  { key: 'notifications', label: 'Notifikasi', icon: Bell },
  { key: 'finance', label: 'Finance', icon: DollarSign },
  { key: 'data', label: 'Data & Migrasi', icon: Database },
] as const

type TabKey = typeof TABS[number]['key']

// ═══════════════════════════════════════════════════════════════════════════
export default function SettingsPage() {
  const [tab, setTab] = useState<TabKey>('account')

  return (
    <div style={{ background: '#f9fafb', minHeight: '100vh' }}>
      {/* Header */}
      <div style={{ background: '#fff', borderBottom: '1px solid #e5e7eb', padding: '14px 32px', display: 'flex', alignItems: 'center', gap: 10, position: 'sticky', top: 0, zIndex: 20 }}>
        <Settings size={20} color="#C49A3C" />
        <div>
          <h1 style={{ fontFamily: 'DM Serif Display, serif', fontSize: 20, lineHeight: 1, color: '#111827' }}>Pengaturan</h1>
          <p style={{ fontSize: 11, color: '#6b7280', marginTop: 3 }}>Konfigurasi sistem</p>
        </div>
      </div>

      <div style={{ display: 'flex', padding: '24px 32px', gap: 24 }}>
        {/* Sidebar nav */}
        <div style={{ width: 220, flexShrink: 0 }}>
          <nav style={{ background: '#fff', border: '1px solid #e5e7eb', borderRadius: 10, overflow: 'hidden' }}>
            {TABS.map((t, i) => {
              const Icon = t.icon
              const active = tab === t.key
              return (
                <button key={t.key} onClick={() => setTab(t.key)}
                  style={{ display: 'flex', alignItems: 'center', gap: 10, width: '100%', padding: '12px 16px', background: active ? '#FBF4E3' : 'transparent', border: 'none', borderBottom: i < TABS.length - 1 ? '1px solid #f3f4f6' : 'none', textAlign: 'left', cursor: 'pointer', color: active ? '#C49A3C' : '#374151', fontSize: 13, fontWeight: active ? 700 : 500, borderLeft: active ? '3px solid #C49A3C' : '3px solid transparent' }}>
                  <Icon size={15} />
                  {t.label}
                </button>
              )
            })}
          </nav>
        </div>

        {/* Tab content */}
        <div style={{ flex: 1, minWidth: 0 }}>
          {tab === 'account' && <AccountTab />}
          {tab === 'property' && <PropertyTab />}
          {tab === 'notifications' && <NotificationsTab />}
          {tab === 'finance' && <FinanceTab />}
          {tab === 'data' && <DataTab />}
        </div>
      </div>
    </div>
  )
}

// ═══════════════════════════════════════════════════════════════════════════
// ACCOUNT TAB
// ═══════════════════════════════════════════════════════════════════════════
function AccountTab() {
  const [admins, setAdmins] = useState<AdminUser[]>([])
  const [properties, setProperties] = useState<Property[]>([])
  const [loading, setLoading] = useState(true)
  const [modal, setModal] = useState(false)
  const [form, setForm] = useState({ email: '', password: '', role: 'location_admin', property_id: '' })
  const [saving, setSaving] = useState(false)
  const [err, setErr] = useState('')
  const [success, setSuccess] = useState('')

  async function load() {
    const supabase = createClient()
    const [{ data: a }, { data: p }] = await Promise.all([
      supabase.from('profiles').select('id, email, role, created_at').order('created_at', { ascending: false }),
      supabase.from('properties').select('id, name').eq('status', 'active'),
    ])
    setAdmins((a || []) as AdminUser[])
    setProperties((p || []) as Property[])
    setLoading(false)
  }
  useEffect(() => { load() }, [])

  async function createAdmin() {
    setSaving(true); setErr(''); setSuccess('')
    const supabase = createClient()
    // Use admin API (service role needed in production; here we use signUp which is limited)
    const { error } = await supabase.auth.signUp({
      email: form.email,
      password: form.password,
      options: { data: { role: form.role } },
    })
    if (error) { setErr(error.message) } else {
      setSuccess('Akun berhasil dibuat. Email verifikasi dikirim.')
      setModal(false); await load()
    }
    setSaving(false)
  }

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 20 }}>
      <Card title="Daftar Admin" action={
        <button onClick={() => { setForm({ email: '', password: '', role: 'location_admin', property_id: properties[0]?.id || '' }); setErr(''); setSuccess(''); setModal(true) }}
          style={{ height: 34, padding: '0 14px', background: '#C49A3C', color: '#fff', border: 'none', borderRadius: 6, fontSize: 12, fontWeight: 700, cursor: 'pointer', display: 'flex', alignItems: 'center', gap: 6 }}>
          <Plus size={13} /> Buat Admin
        </button>
      }>
        {success && <div style={{ background: '#f0fdf4', border: '1px solid #bbf7d0', padding: '8px 12px', borderRadius: 6, marginBottom: 12, fontSize: 13, color: '#166534' }}>{success}</div>}
        {loading ? <Spinner /> : (
          <table style={{ width: '100%', borderCollapse: 'collapse' }}>
            <thead>
              <tr style={{ background: '#f9fafb', borderBottom: '1px solid #e5e7eb' }}>
                {['Email', 'Role', 'Terdaftar'].map(h => (
                  <th key={h} style={{ padding: '8px 14px', textAlign: 'left', fontSize: 10, fontWeight: 700, letterSpacing: '0.1em', textTransform: 'uppercase', color: '#6b7280' }}>{h}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {admins.map(a => (
                <tr key={a.id} style={{ borderBottom: '1px solid #f3f4f6' }}>
                  <td style={{ padding: '10px 14px', fontSize: 13, color: '#111827' }}>{a.email}</td>
                  <td style={{ padding: '10px 14px' }}><span className={`badge ${a.role === 'super_admin' ? 'badge-gold' : 'badge-blue'}`}>{a.role}</span></td>
                  <td style={{ padding: '10px 14px', fontSize: 12, color: '#6b7280' }}>{new Date(a.created_at).toLocaleDateString('id-ID')}</td>
                </tr>
              ))}
              {admins.length === 0 && <tr><td colSpan={3} style={{ padding: '24px', textAlign: 'center', color: '#9ca3af', fontSize: 13 }}>Tidak ada admin</td></tr>}
            </tbody>
          </table>
        )}
      </Card>

      {/* Create Admin Modal */}
      {modal && (
        <Modal title="Buat Akun Admin" onClose={() => setModal(false)}>
          {err && <ErrorBox msg={err} />}
          <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
            <div>
              <label style={labelStyle}>Email *</label>
              <input type="email" value={form.email} onChange={e => setForm(f => ({ ...f, email: e.target.value }))} placeholder="admin@example.com" style={inputStyle} />
            </div>
            <div>
              <label style={labelStyle}>Password *</label>
              <input type="password" value={form.password} onChange={e => setForm(f => ({ ...f, password: e.target.value }))} placeholder="Min 8 karakter" style={inputStyle} />
            </div>
            <div>
              <label style={labelStyle}>Role</label>
              <select value={form.role} onChange={e => setForm(f => ({ ...f, role: e.target.value }))} style={{ ...inputStyle }}>
                <option value="location_admin">Location Admin</option>
                <option value="super_admin">Super Admin</option>
                <option value="finance">Finance</option>
              </select>
            </div>
            <div>
              <label style={labelStyle}>Properti (opsional)</label>
              <select value={form.property_id} onChange={e => setForm(f => ({ ...f, property_id: e.target.value }))} style={{ ...inputStyle }}>
                <option value="">Semua Properti</option>
                {properties.map(p => <option key={p.id} value={p.id}>{p.name}</option>)}
              </select>
            </div>
          </div>
          <ModalActions onCancel={() => setModal(false)} onSave={createAdmin} saving={saving} saveLabel="Buat Akun" />
        </Modal>
      )}
    </div>
  )
}

// ═══════════════════════════════════════════════════════════════════════════
// PROPERTY TAB
// ═══════════════════════════════════════════════════════════════════════════
function PropertyTab() {
  const [properties, setProperties] = useState<Property[]>([])
  const [loading, setLoading] = useState(true)
  const [modal, setModal] = useState<'add' | 'edit' | 'rooms' | null>(null)
  const [selected, setSelected] = useState<Property | null>(null)
  const [form, setForm] = useState({ name: '', address: '', city: '', description: '' })
  const [roomGen, setRoomGen] = useState({ floors: '1', prefix: '', start: '1', end: '10', type: 'standard', price: '' })
  const [saving, setSaving] = useState(false)
  const [err, setErr] = useState('')
  const [genResult, setGenResult] = useState('')

  async function load() {
    const supabase = createClient()
    const { data } = await supabase.from('properties').select('*').order('name')
    setProperties((data || []) as Property[])
    setLoading(false)
  }
  useEffect(() => { load() }, [])

  async function saveProperty() {
    setSaving(true); setErr('')
    const supabase = createClient()
    const payload = { name: form.name, address: form.address, city: (form as Record<string, string>).city || null, description: (form as Record<string, string>).description || null, status: 'active' }
    const { error } = modal === 'add'
      ? await supabase.from('properties').insert(payload)
      : await supabase.from('properties').update(payload).eq('id', selected!.id)
    if (error) { setErr(error.message) } else { setModal(null); await load() }
    setSaving(false)
  }

  async function generateRooms() {
    if (!selected) return
    setSaving(true); setErr(''); setGenResult('')
    const supabase = createClient()
    const floors = roomGen.floors.split(',').map(f => f.trim()).filter(Boolean)
    const start = parseInt(roomGen.start)
    const end = parseInt(roomGen.end)
    const rooms = []
    for (const floor of floors) {
      for (let n = start; n <= end; n++) {
        const room_no = roomGen.prefix ? `${roomGen.prefix}${floor}${String(n).padStart(2, '0')}` : `${floor}${String(n).padStart(2, '0')}`
        rooms.push({ property_id: selected.id, room_no, floor: parseInt(floor), room_type: roomGen.type, monthly_price: Number(roomGen.price) || 0, deposit_amount: 0, status: 'available', capacity: 1 })
      }
    }
    const { error, data } = await supabase.from('rooms').insert(rooms).select()
    if (error) { setErr(error.message) } else { setGenResult(`${data?.length || 0} kamar berhasil dibuat!`) }
    setSaving(false)
  }

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 20 }}>
      <Card title="Properti" action={
        <button onClick={() => { setForm({ name: '', address: '', city: '', description: '' }); setErr(''); setModal('add') }}
          style={{ height: 34, padding: '0 14px', background: '#C49A3C', color: '#fff', border: 'none', borderRadius: 6, fontSize: 12, fontWeight: 700, cursor: 'pointer', display: 'flex', alignItems: 'center', gap: 6 }}>
          <Plus size={13} /> Properti
        </button>
      }>
        {loading ? <Spinner /> : (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
            {properties.map(p => (
              <div key={p.id} style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '12px 16px', background: '#f9fafb', border: '1px solid #e5e7eb', borderRadius: 8 }}>
                <div>
                  <div style={{ fontSize: 13, fontWeight: 600, color: '#111827' }}>{p.name}</div>
                  <div style={{ fontSize: 12, color: '#6b7280', marginTop: 2 }}>{p.address}</div>
                </div>
                <div style={{ display: 'flex', gap: 8 }}>
                  <button onClick={() => { setSelected(p); setForm({ name: p.name, address: p.address, city: '', description: '' }); setErr(''); setModal('edit') }}
                    style={{ height: 30, padding: '0 12px', background: '#fff', border: '1px solid #e5e7eb', borderRadius: 5, fontSize: 12, cursor: 'pointer', color: '#374151' }}>Edit</button>
                  <button onClick={() => { setSelected(p); setRoomGen({ floors: '1', prefix: '', start: '1', end: '10', type: 'standard', price: '' }); setGenResult(''); setErr(''); setModal('rooms') }}
                    style={{ height: 30, padding: '0 12px', background: '#eff6ff', border: '1px solid #bfdbfe', borderRadius: 5, fontSize: 12, cursor: 'pointer', color: '#1d4ed8', fontWeight: 600 }}>Generate Kamar</button>
                </div>
              </div>
            ))}
            {properties.length === 0 && <div style={{ padding: '24px', textAlign: 'center', color: '#9ca3af', fontSize: 13 }}>Belum ada properti</div>}
          </div>
        )}
      </Card>

      {/* Add/Edit Property Modal */}
      {(modal === 'add' || modal === 'edit') && (
        <Modal title={modal === 'add' ? 'Tambah Properti' : 'Edit Properti'} onClose={() => setModal(null)}>
          {err && <ErrorBox msg={err} />}
          <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
            {[
              { key: 'name', label: 'Nama Properti *', placeholder: 'Kost Rumahku Utama' },
              { key: 'address', label: 'Alamat *', placeholder: 'Jl. Example No. 1' },
              { key: 'city', label: 'Kota', placeholder: 'Jakarta' },
            ].map(f => (
              <div key={f.key}>
                <label style={labelStyle}>{f.label}</label>
                <input value={(form as Record<string, string>)[f.key] || ''} onChange={e => setForm(p => ({ ...p, [f.key]: e.target.value }))} placeholder={f.placeholder} style={inputStyle} />
              </div>
            ))}
            <div>
              <label style={labelStyle}>Deskripsi</label>
              <textarea value={form.description || ''} onChange={e => setForm(p => ({ ...p, description: e.target.value }))} rows={2}
                style={{ width: '100%', border: '1px solid #e5e7eb', borderRadius: 6, padding: '8px 12px', fontSize: 13, outline: 'none', resize: 'vertical' }} />
            </div>
          </div>
          <ModalActions onCancel={() => setModal(null)} onSave={saveProperty} saving={saving} />
        </Modal>
      )}

      {/* Generate Rooms Modal */}
      {modal === 'rooms' && selected && (
        <Modal title={`Generate Kamar — ${selected.name}`} onClose={() => setModal(null)} wide>
          {err && <ErrorBox msg={err} />}
          {genResult && <div style={{ background: '#f0fdf4', border: '1px solid #bbf7d0', padding: '8px 12px', borderRadius: 6, marginBottom: 12, fontSize: 13, color: '#166534' }}>{genResult}</div>}
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 14 }}>
            <div style={{ gridColumn: '1 / -1' }}>
              <label style={labelStyle}>Lantai (pisahkan koma)</label>
              <input value={roomGen.floors} onChange={e => setRoomGen(r => ({ ...r, floors: e.target.value }))} placeholder="1,2,3" style={inputStyle} />
            </div>
            <div>
              <label style={labelStyle}>Nomor Awal</label>
              <input type="number" value={roomGen.start} onChange={e => setRoomGen(r => ({ ...r, start: e.target.value }))} placeholder="1" style={inputStyle} />
            </div>
            <div>
              <label style={labelStyle}>Nomor Akhir</label>
              <input type="number" value={roomGen.end} onChange={e => setRoomGen(r => ({ ...r, end: e.target.value }))} placeholder="10" style={inputStyle} />
            </div>
            <div>
              <label style={labelStyle}>Prefix (opsional)</label>
              <input value={roomGen.prefix} onChange={e => setRoomGen(r => ({ ...r, prefix: e.target.value }))} placeholder="A, B, …" style={inputStyle} />
            </div>
            <div>
              <label style={labelStyle}>Tipe Kamar</label>
              <input value={roomGen.type} onChange={e => setRoomGen(r => ({ ...r, type: e.target.value }))} placeholder="standard" style={inputStyle} />
            </div>
            <div style={{ gridColumn: '1 / -1' }}>
              <label style={labelStyle}>Harga/Bulan (Rp)</label>
              <input type="number" value={roomGen.price} onChange={e => setRoomGen(r => ({ ...r, price: e.target.value }))} placeholder="1500000" style={inputStyle} />
            </div>
          </div>
          <div style={{ background: '#FBF4E3', border: '1px solid #C49A3C30', borderRadius: 6, padding: '10px 14px', marginTop: 12, fontSize: 12, color: '#92400e' }}>
            Preview: Lantai {roomGen.floors} × nomor {roomGen.start}–{roomGen.end} = <strong>{roomGen.floors.split(',').length * (parseInt(roomGen.end || '0') - parseInt(roomGen.start || '0') + 1)} kamar</strong>
          </div>
          <ModalActions onCancel={() => setModal(null)} onSave={generateRooms} saving={saving} saveLabel="Generate Kamar" />
        </Modal>
      )}
    </div>
  )
}

// ═══════════════════════════════════════════════════════════════════════════
// NOTIFICATIONS TAB
// ═══════════════════════════════════════════════════════════════════════════
function NotificationsTab() {
  const [notifs, setNotifs] = useState<Notification[]>([])
  const [loading, setLoading] = useState(true)
  const [filterRead, setFilterRead] = useState('')

  async function load() {
    const supabase = createClient()
    let q = supabase.from('notifications').select('*').order('created_at', { ascending: false }).limit(100)
    const { data } = await q
    setNotifs((data || []) as Notification[])
    setLoading(false)
  }
  useEffect(() => { load() }, [])

  async function markRead(id: string) {
    const supabase = createClient()
    await supabase.from('notifications').update({ is_read: true }).eq('id', id)
    await load()
  }

  async function markAllRead() {
    const supabase = createClient()
    await supabase.from('notifications').update({ is_read: true }).eq('is_read', false)
    await load()
  }

  const filtered = notifs.filter(n => !filterRead || (filterRead === 'unread' ? !n.is_read : n.is_read))
  const unreadCount = notifs.filter(n => !n.is_read).length

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 20 }}>
      <Card title="Notifikasi" action={
        <div style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
          <select value={filterRead} onChange={e => setFilterRead(e.target.value)}
            style={{ height: 32, border: '1px solid #e5e7eb', borderRadius: 5, padding: '0 10px', fontSize: 12, outline: 'none', background: '#fff' }}>
            <option value="">Semua</option>
            <option value="unread">Belum dibaca</option>
            <option value="read">Sudah dibaca</option>
          </select>
          {unreadCount > 0 && (
            <button onClick={markAllRead}
              style={{ height: 32, padding: '0 12px', background: '#f0fdf4', border: '1px solid #bbf7d0', borderRadius: 5, fontSize: 12, cursor: 'pointer', color: '#166534', fontWeight: 600, display: 'flex', alignItems: 'center', gap: 4 }}>
              <Check size={12} /> Tandai Semua Dibaca
            </button>
          )}
        </div>
      }>
        {loading ? <Spinner /> : (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
            {filtered.map(n => (
              <div key={n.id} style={{ display: 'flex', gap: 12, padding: '12px 14px', background: n.is_read ? '#f9fafb' : '#FBF4E3', border: `1px solid ${n.is_read ? '#e5e7eb' : '#C49A3C40'}`, borderRadius: 8, alignItems: 'flex-start' }}>
                <div style={{ width: 8, height: 8, borderRadius: '50%', background: n.is_read ? '#d1d5db' : '#C49A3C', flexShrink: 0, marginTop: 4 }} />
                <div style={{ flex: 1, minWidth: 0 }}>
                  <div style={{ fontSize: 13, fontWeight: n.is_read ? 500 : 700, color: '#111827' }}>{n.title}</div>
                  {n.body && <div style={{ fontSize: 12, color: '#6b7280', marginTop: 2 }}>{n.body}</div>}
                  <div style={{ fontSize: 11, color: '#9ca3af', marginTop: 4 }}>{new Date(n.created_at).toLocaleString('id-ID', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' })}</div>
                </div>
                {!n.is_read && (
                  <button onClick={() => markRead(n.id)}
                    style={{ height: 26, padding: '0 10px', background: '#fff', border: '1px solid #e5e7eb', borderRadius: 5, fontSize: 11, cursor: 'pointer', color: '#6b7280', flexShrink: 0 }}>
                    Dibaca
                  </button>
                )}
              </div>
            ))}
            {filtered.length === 0 && <div style={{ padding: '24px', textAlign: 'center', color: '#9ca3af', fontSize: 13 }}>Tidak ada notifikasi</div>}
          </div>
        )}
      </Card>
    </div>
  )
}

// ═══════════════════════════════════════════════════════════════════════════
// FINANCE TAB
// ═══════════════════════════════════════════════════════════════════════════
function FinanceTab() {
  const [cfg, setCfg] = useState<FinanceSettings>({ maintenance_reserve_pct: 5, zakat_pct: 2.5, payment_grace_days: 5 })
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [success, setSuccess] = useState('')
  const [err, setErr] = useState('')

  async function load() {
    const supabase = createClient()
    const { data } = await supabase.from('finance_settings').select('*').limit(1).maybeSingle()
    if (data) setCfg(data as FinanceSettings)
    setLoading(false)
  }
  useEffect(() => { load() }, [])

  async function save() {
    setSaving(true); setErr(''); setSuccess('')
    const supabase = createClient()
    const payload = { maintenance_reserve_pct: cfg.maintenance_reserve_pct, zakat_pct: cfg.zakat_pct, payment_grace_days: cfg.payment_grace_days }
    const { error } = cfg.id
      ? await supabase.from('finance_settings').update(payload).eq('id', cfg.id)
      : await supabase.from('finance_settings').insert(payload)
    if (error) { setErr(error.message) } else { setSuccess('Pengaturan finance disimpan!'); await load() }
    setSaving(false)
  }

  const fields: { key: keyof FinanceSettings; label: string; desc: string; suffix: string }[] = [
    { key: 'maintenance_reserve_pct', label: 'Maintenance Reserve', desc: 'Persentase pendapatan yang disisihkan untuk maintenance', suffix: '%' },
    { key: 'zakat_pct', label: 'Zakat', desc: 'Persentase untuk zakat usaha', suffix: '%' },
    { key: 'payment_grace_days', label: 'Grace Period Pembayaran', desc: 'Hari toleransi sebelum invoice ditandai overdue', suffix: 'hari' },
  ]

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 20 }}>
      <Card title="Aturan Keuangan">
        {loading ? <Spinner /> : (
          <>
            {err && <ErrorBox msg={err} />}
            {success && <div style={{ background: '#f0fdf4', border: '1px solid #bbf7d0', padding: '8px 12px', borderRadius: 6, marginBottom: 16, fontSize: 13, color: '#166534' }}>{success}</div>}
            <div style={{ display: 'flex', flexDirection: 'column', gap: 18 }}>
              {fields.map(f => (
                <div key={f.key}>
                  <label style={labelStyle}>{f.label}</label>
                  <p style={{ fontSize: 12, color: '#6b7280', marginBottom: 8, marginTop: 2 }}>{f.desc}</p>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                    <input
                      type="number"
                      step="0.1"
                      min={0}
                      value={cfg[f.key] as number}
                      onChange={e => setCfg(c => ({ ...c, [f.key]: parseFloat(e.target.value) || 0 }))}
                      style={{ width: 120, height: 38, border: '1px solid #e5e7eb', borderRadius: 6, padding: '0 12px', fontSize: 14, fontWeight: 700, outline: 'none', textAlign: 'center' }}
                    />
                    <span style={{ fontSize: 13, color: '#6b7280' }}>{f.suffix}</span>
                  </div>
                </div>
              ))}
            </div>
            <div style={{ marginTop: 24, display: 'flex', justifyContent: 'flex-end' }}>
              <button onClick={save} disabled={saving}
                style={{ height: 38, padding: '0 24px', background: saving ? '#d4a853' : '#C49A3C', color: '#fff', border: 'none', borderRadius: 6, fontSize: 13, fontWeight: 700, letterSpacing: '0.06em', textTransform: 'uppercase', cursor: saving ? 'not-allowed' : 'pointer' }}>
                {saving ? 'Menyimpan…' : 'Simpan Pengaturan'}
              </button>
            </div>
          </>
        )}
      </Card>

      {/* Promo rules section */}
      <Card title="Aturan Promo">
        <div style={{ color: '#6b7280', fontSize: 13, padding: '8px 0' }}>
          Fitur aturan promo (diskon, cicilan, dll) akan tersedia di versi selanjutnya.
        </div>
      </Card>
    </div>
  )
}

// ═══════════════════════════════════════════════════════════════════════════
// DATA TAB
// ═══════════════════════════════════════════════════════════════════════════
function DataTab() {
  const [exporting, setExporting] = useState<string | null>(null)

  async function exportTable(table: string) {
    setExporting(table)
    const supabase = createClient()
    const { data, error } = await supabase.from(table).select('*')
    if (error) { alert(error.message); setExporting(null); return }
    const json = JSON.stringify(data, null, 2)
    const blob = new Blob([json], { type: 'application/json' })
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url; a.download = `${table}_export_${new Date().toISOString().split('T')[0]}.json`
    a.click(); URL.revokeObjectURL(url)
    setExporting(null)
  }

  const exportables = [
    { key: 'rooms', label: 'Kamar', desc: 'Semua data kamar' },
    { key: 'tenants', label: 'Penghuni', desc: 'Data penghuni aktif & nonaktif' },
    { key: 'invoices', label: 'Invoice', desc: 'Riwayat invoice' },
    { key: 'payments', label: 'Pembayaran', desc: 'Riwayat pembayaran' },
    { key: 'maintenance_tickets', label: 'Maintenance', desc: 'Tiket maintenance' },
    { key: 'inventory_items', label: 'Inventaris', desc: 'Daftar item inventaris' },
  ]

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 20 }}>
      {/* Import info */}
      <Card title="Import Data">
        <div style={{ background: '#FBF4E3', border: '1px solid #C49A3C30', borderRadius: 8, padding: '14px 16px', marginBottom: 14 }}>
          <div style={{ fontSize: 13, fontWeight: 600, color: '#92400e', marginBottom: 6, display: 'flex', alignItems: 'center', gap: 6 }}>
            <Upload size={14} /> Format Import
          </div>
          <ul style={{ fontSize: 12, color: '#92400e', paddingLeft: 18, margin: 0, lineHeight: '1.8' }}>
            <li>File CSV atau XLSX dengan header di baris pertama</li>
            <li>Kolom wajib: <code style={{ background: '#fff', padding: '1px 4px', borderRadius: 3, fontSize: 11 }}>room_no</code>, <code style={{ background: '#fff', padding: '1px 4px', borderRadius: 3, fontSize: 11 }}>monthly_price</code>, <code style={{ background: '#fff', padding: '1px 4px', borderRadius: 3, fontSize: 11 }}>status</code></li>
            <li>Gunakan script seed di <code style={{ background: '#fff', padding: '1px 4px', borderRadius: 3, fontSize: 11 }}>scripts/seed.ts</code> untuk import massal</li>
          </ul>
        </div>
        <div style={{ display: 'flex', gap: 10 }}>
          <label style={{ height: 36, padding: '0 16px', background: '#fff', border: '2px dashed #e5e7eb', borderRadius: 6, fontSize: 12, cursor: 'pointer', color: '#6b7280', display: 'flex', alignItems: 'center', gap: 6 }}>
            <Upload size={14} /> Pilih File CSV/XLSX
            <input type="file" accept=".csv,.xlsx" style={{ display: 'none' }} onChange={e => { if (e.target.files?.[0]) alert('Import manual belum tersedia di UI. Gunakan scripts/seed.ts di server.') }} />
          </label>
        </div>
      </Card>

      {/* Export */}
      <Card title="Export Data">
        <p style={{ fontSize: 13, color: '#6b7280', marginBottom: 16 }}>Export data ke format JSON untuk backup atau migrasi.</p>
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10 }}>
          {exportables.map(e => (
            <div key={e.key} style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '12px 14px', background: '#f9fafb', border: '1px solid #e5e7eb', borderRadius: 8 }}>
              <div>
                <div style={{ fontSize: 13, fontWeight: 600, color: '#111827' }}>{e.label}</div>
                <div style={{ fontSize: 11, color: '#9ca3af', marginTop: 2 }}>{e.desc}</div>
              </div>
              <button onClick={() => exportTable(e.key)} disabled={exporting === e.key}
                style={{ height: 30, padding: '0 12px', background: '#fff', border: '1px solid #e5e7eb', borderRadius: 5, fontSize: 12, cursor: 'pointer', color: '#374151', display: 'flex', alignItems: 'center', gap: 5 }}>
                {exporting === e.key ? <RefreshCw size={12} style={{ animation: 'spin 0.8s linear infinite' }} /> : <Download size={12} />}
                Export
              </button>
            </div>
          ))}
        </div>
      </Card>

      {/* Danger zone */}
      <Card title="Zona Berbahaya">
        <div style={{ background: '#fef2f2', border: '1px solid #fecaca', borderRadius: 8, padding: '14px 16px' }}>
          <p style={{ fontSize: 13, color: '#7f1d1d', marginBottom: 12 }}>Tindakan berikut bersifat permanen dan tidak dapat dibatalkan.</p>
          <div style={{ display: 'flex', gap: 10 }}>
            <button onClick={() => alert('Fitur ini dinonaktifkan demi keamanan. Hubungi super admin.')}
              style={{ height: 34, padding: '0 14px', background: 'transparent', border: '1px solid #fca5a5', borderRadius: 6, fontSize: 12, cursor: 'pointer', color: '#dc2626', fontWeight: 600 }}>
              Reset Semua Data
            </button>
          </div>
        </div>
      </Card>
    </div>
  )
}

// ═══════════════════════════════════════════════════════════════════════════
// SHARED COMPONENTS
// ═══════════════════════════════════════════════════════════════════════════
function Card({ title, children, action }: { title: string; children: React.ReactNode; action?: React.ReactNode }) {
  return (
    <div style={{ background: '#fff', border: '1px solid #e5e7eb', borderRadius: 10, overflow: 'hidden' }}>
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '14px 20px', borderBottom: '1px solid #f3f4f6' }}>
        <h2 style={{ fontSize: 14, fontWeight: 700, color: '#111827' }}>{title}</h2>
        {action}
      </div>
      <div style={{ padding: '16px 20px' }}>{children}</div>
    </div>
  )
}

function Modal({ title, children, onClose, wide }: { title: string; children: React.ReactNode; onClose: () => void; wide?: boolean }) {
  return (
    <div style={{ position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.4)', display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 50 }} onClick={onClose}>
      <div style={{ background: '#fff', borderRadius: 12, padding: '28px', width: wide ? 560 : 460, maxHeight: '90vh', overflow: 'auto', boxShadow: '0 20px 60px rgba(0,0,0,0.15)' }} onClick={e => e.stopPropagation()}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 20 }}>
          <h2 style={{ fontFamily: 'DM Serif Display, serif', fontSize: 18, color: '#111827' }}>{title}</h2>
          <button onClick={onClose} style={{ background: 'none', border: 'none', cursor: 'pointer', color: '#9ca3af', padding: 4 }}><X size={18} /></button>
        </div>
        {children}
      </div>
    </div>
  )
}

function ModalActions({ onCancel, onSave, saving, saveLabel = 'Simpan' }: { onCancel: () => void; onSave: () => void; saving: boolean; saveLabel?: string }) {
  return (
    <div style={{ display: 'flex', gap: 10, marginTop: 24, justifyContent: 'flex-end' }}>
      <button onClick={onCancel} style={{ height: 36, padding: '0 16px', background: 'transparent', border: '1px solid #e5e7eb', borderRadius: 6, fontSize: 13, fontWeight: 600, cursor: 'pointer', color: '#374151' }}>Batal</button>
      <button onClick={onSave} disabled={saving}
        style={{ height: 36, padding: '0 20px', background: saving ? '#d4a853' : '#C49A3C', color: '#fff', border: 'none', borderRadius: 6, fontSize: 12, fontWeight: 700, letterSpacing: '0.06em', textTransform: 'uppercase', cursor: saving ? 'not-allowed' : 'pointer' }}>
        {saving ? 'Menyimpan…' : saveLabel}
      </button>
    </div>
  )
}

function Spinner() {
  return (
    <div style={{ textAlign: 'center', padding: 40, color: '#9ca3af' }}>
      <div style={{ width: 28, height: 28, border: '3px solid #e5e7eb', borderTopColor: '#C49A3C', borderRadius: '50%', animation: 'spin 0.8s linear infinite', margin: '0 auto 8px' }} />
      Memuat…
    </div>
  )
}

function ErrorBox({ msg }: { msg: string }) {
  return <div style={{ background: '#fef2f2', border: '1px solid #fecaca', padding: '8px 12px', borderRadius: 6, marginBottom: 16, fontSize: 13, color: '#dc2626' }}>{msg}</div>
}
