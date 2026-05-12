'use client'
import { useEffect, useState } from 'react'
import { createClient } from '@/lib/supabase'
import { CalendarDays, ChevronLeft, ChevronRight, X } from 'lucide-react'

interface Room {
  id: string
  room_no: string
  floor: number | null
  room_type: string | null
  status: string
  property_id: string
  properties?: { name: string }
}

interface Booking {
  room_id: string
  date: string
  type: 'occupied' | 'maintenance' | 'blocked' | 'available'
  label?: string
}

interface Property {
  id: string
  name: string
}

const CELL_COLORS: Record<string, { bg: string; text: string; border: string }> = {
  occupied:    { bg: '#dbeafe', text: '#1e40af', border: '#93c5fd' },
  maintenance: { bg: '#fef3c7', text: '#92400e', border: '#fcd34d' },
  blocked:     { bg: '#f3f4f6', text: '#6b7280', border: '#d1d5db' },
  available:   { bg: '#dcfce7', text: '#166534', border: '#86efac' },
}

function formatDate(d: Date) {
  return d.toISOString().split('T')[0]
}
function addDays(d: Date, n: number) {
  const result = new Date(d)
  result.setDate(result.getDate() + n)
  return result
}

export default function SchedulePage() {
  const [rooms, setRooms] = useState<Room[]>([])
  const [properties, setProperties] = useState<Property[]>([])
  const [bookings, setBookings] = useState<Booking[]>([])
  const [loading, setLoading] = useState(true)
  const [filterProp, setFilterProp] = useState('')
  const [startDate, setStartDate] = useState(() => {
    const d = new Date()
    d.setDate(d.getDate() - d.getDay() + 1) // Monday
    return d
  })
  const [rangeSize] = useState(14) // 14-day grid
  const [modal, setModal] = useState<{ room: Room; date: string } | null>(null)
  const [blockType, setBlockType] = useState<'blocked' | 'maintenance' | 'available'>('blocked')
  const [blockNote, setBlockNote] = useState('')
  const [saving, setSaving] = useState(false)

  const dates = Array.from({ length: rangeSize }, (_, i) => addDays(startDate, i))

  async function load() {
    setLoading(true)
    const supabase = createClient()
    const fromDate = formatDate(startDate)
    const toDate = formatDate(addDays(startDate, rangeSize - 1))

    const [{ data: r }, { data: p }, { data: ten }, { data: maint }] = await Promise.all([
      supabase.from('rooms').select('*, properties(name)').order('room_no'),
      supabase.from('properties').select('id, name').eq('status', 'active'),
      supabase.from('tenants').select('room_id, start_date, end_date').eq('status', 'active'),
      supabase.from('maintenance_tickets').select('room_id, created_at, status').in('status', ['open', 'in_progress']),
    ])

    setRooms((r || []) as unknown as Room[])
    setProperties((p || []) as Property[])

    // Build booking map
    const bMap: Booking[] = []

    // Occupied from active tenants
    ;(ten || []).forEach((t: { room_id: string; start_date: string; end_date: string | null }) => {
      dates.forEach(d => {
        const ds = formatDate(d)
        const start = t.start_date
        const end = t.end_date || '2099-12-31'
        if (ds >= start && ds <= end) {
          bMap.push({ room_id: t.room_id, date: ds, type: 'occupied' })
        }
      })
    })

    // Maintenance rooms
    ;(maint || []).forEach((m: { room_id: string | null; created_at: string; status: string }) => {
      if (!m.room_id) return
      dates.forEach(d => {
        bMap.push({ room_id: m.room_id!, date: formatDate(d), type: 'maintenance' })
      })
    })

    // Blocked rooms (status=blocked in rooms table)
    ;(r || []).forEach((room: Room) => {
      if (room.status === 'blocked') {
        dates.forEach(d => {
          bMap.push({ room_id: room.id, date: formatDate(d), type: 'blocked' })
        })
      }
    })

    setBookings(bMap)
    setLoading(false)
  }

  useEffect(() => { load() }, [startDate])

  function getCellType(roomId: string, date: string): Booking['type'] {
    const b = bookings.filter(b => b.room_id === roomId && b.date === date)
    if (b.some(x => x.type === 'occupied')) return 'occupied'
    if (b.some(x => x.type === 'maintenance')) return 'maintenance'
    if (b.some(x => x.type === 'blocked')) return 'blocked'
    return 'available'
  }

  async function handleCellClick(room: Room, date: string) {
    const type = getCellType(room.id, date)
    if (type === 'occupied') return // Can't modify occupied
    setBlockType('blocked')
    setBlockNote('')
    setModal({ room, date })
  }

  async function applyBlock() {
    if (!modal) return
    setSaving(true)
    const supabase = createClient()
    // Update room status
    await supabase.from('rooms').update({ status: blockType }).eq('id', modal.room.id)
    setSaving(false)
    setModal(null)
    await load()
  }

  async function clearBlock() {
    if (!modal) return
    setSaving(true)
    const supabase = createClient()
    await supabase.from('rooms').update({ status: 'available' }).eq('id', modal.room.id)
    setSaving(false)
    setModal(null)
    await load()
  }

  const filteredRooms = rooms.filter(r => !filterProp || r.property_id === filterProp)

  const today = formatDate(new Date())

  return (
    <div style={{ background: '#f9fafb', minHeight: '100vh' }}>
      {/* Header */}
      <div style={{ background: '#fff', borderBottom: '1px solid #e5e7eb', padding: '14px 32px', display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: 12, position: 'sticky', top: 0, zIndex: 20 }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
          <CalendarDays size={20} color="#C49A3C" />
          <div>
            <h1 style={{ fontFamily: 'DM Serif Display, serif', fontSize: 20, lineHeight: 1, color: '#111827' }}>Jadwal Kamar</h1>
            <p style={{ fontSize: 11, color: '#6b7280', marginTop: 3 }}>Grid 14 hari</p>
          </div>
        </div>
        <div style={{ display: 'flex', gap: 10, alignItems: 'center' }}>
          <select value={filterProp} onChange={e => setFilterProp(e.target.value)}
            style={{ height: 36, border: '1px solid #e5e7eb', borderRadius: 6, padding: '0 12px', fontSize: 13, outline: 'none', background: '#fff' }}>
            <option value="">Semua Properti</option>
            {properties.map(p => <option key={p.id} value={p.id}>{p.name}</option>)}
          </select>
          <div style={{ display: 'flex', border: '1px solid #e5e7eb', borderRadius: 6, overflow: 'hidden' }}>
            <button onClick={() => setStartDate(d => addDays(d, -7))}
              style={{ width: 32, height: 36, display: 'flex', alignItems: 'center', justifyContent: 'center', background: '#fff', border: 'none', borderRight: '1px solid #e5e7eb', cursor: 'pointer', color: '#374151' }}>
              <ChevronLeft size={16} />
            </button>
            <div style={{ padding: '0 14px', height: 36, display: 'flex', alignItems: 'center', fontSize: 12, color: '#374151', background: '#fff', whiteSpace: 'nowrap' }}>
              {startDate.toLocaleDateString('id-ID', { day: 'numeric', month: 'short' })} — {addDays(startDate, rangeSize - 1).toLocaleDateString('id-ID', { day: 'numeric', month: 'short', year: 'numeric' })}
            </div>
            <button onClick={() => setStartDate(d => addDays(d, 7))}
              style={{ width: 32, height: 36, display: 'flex', alignItems: 'center', justifyContent: 'center', background: '#fff', border: 'none', borderLeft: '1px solid #e5e7eb', cursor: 'pointer', color: '#374151' }}>
              <ChevronRight size={16} />
            </button>
          </div>
          <button onClick={() => setStartDate(() => { const d = new Date(); d.setDate(d.getDate() - d.getDay() + 1); return d })}
            style={{ height: 36, padding: '0 14px', background: 'transparent', border: '1px solid #e5e7eb', borderRadius: 6, fontSize: 12, cursor: 'pointer', color: '#374151', fontWeight: 600 }}>
            Hari Ini
          </button>
        </div>
      </div>

      <div style={{ padding: '20px 32px 28px' }}>
        {/* Legend */}
        <div style={{ display: 'flex', gap: 16, marginBottom: 16, flexWrap: 'wrap' }}>
          {Object.entries(CELL_COLORS).map(([type, colors]) => (
            <div key={type} style={{ display: 'flex', alignItems: 'center', gap: 6, fontSize: 12, color: '#6b7280' }}>
              <div style={{ width: 16, height: 16, borderRadius: 4, background: colors.bg, border: `1px solid ${colors.border}` }} />
              <span style={{ textTransform: 'capitalize' }}>{type}</span>
            </div>
          ))}
          <div style={{ fontSize: 12, color: '#9ca3af', marginLeft: 8 }}>Klik sel tersedia/blocked untuk ubah status</div>
        </div>

        {loading ? (
          <div style={{ textAlign: 'center', padding: 80, color: '#9ca3af' }}>
            <div style={{ width: 32, height: 32, border: '3px solid #e5e7eb', borderTopColor: '#C49A3C', borderRadius: '50%', animation: 'spin 0.8s linear infinite', margin: '0 auto 12px' }} />
            Memuat data…
          </div>
        ) : (
          <div style={{ background: '#fff', border: '1px solid #e5e7eb', borderRadius: 10, overflow: 'auto' }}>
            <table style={{ width: '100%', borderCollapse: 'collapse', minWidth: 900 }}>
              <thead>
                <tr style={{ background: '#f9fafb', borderBottom: '2px solid #e5e7eb' }}>
                  <th style={{ padding: '10px 16px', textAlign: 'left', fontSize: 10, fontWeight: 700, letterSpacing: '0.1em', textTransform: 'uppercase', color: '#6b7280', minWidth: 100, position: 'sticky', left: 0, background: '#f9fafb', zIndex: 2, borderRight: '1px solid #e5e7eb' }}>
                    Kamar
                  </th>
                  {dates.map(d => {
                    const ds = formatDate(d)
                    const isToday = ds === today
                    const dow = d.toLocaleDateString('id-ID', { weekday: 'short' })
                    const dom = d.getDate()
                    const mon = d.toLocaleDateString('id-ID', { month: 'short' })
                    return (
                      <th key={ds} style={{ padding: '8px 4px', textAlign: 'center', minWidth: 52, background: isToday ? '#FBF4E3' : '#f9fafb', borderLeft: '1px solid #f3f4f6' }}>
                        <div style={{ fontSize: 9, color: isToday ? '#C49A3C' : '#9ca3af', fontWeight: 600, textTransform: 'uppercase' }}>{dow}</div>
                        <div style={{ fontSize: 14, fontWeight: isToday ? 800 : 600, color: isToday ? '#C49A3C' : '#374151', lineHeight: 1.2 }}>{dom}</div>
                        <div style={{ fontSize: 9, color: '#9ca3af' }}>{mon}</div>
                      </th>
                    )
                  })}
                </tr>
              </thead>
              <tbody>
                {filteredRooms.map(room => (
                  <tr key={room.id} style={{ borderBottom: '1px solid #f3f4f6' }}>
                    <td style={{ padding: '6px 16px', position: 'sticky', left: 0, background: '#fff', zIndex: 1, borderRight: '1px solid #e5e7eb' }}>
                      <div style={{ fontSize: 13, fontWeight: 700, color: '#111827', fontFamily: 'DM Mono, monospace' }}>{room.room_no}</div>
                      <div style={{ fontSize: 10, color: '#9ca3af', marginTop: 1 }}>{room.room_type}</div>
                    </td>
                    {dates.map(d => {
                      const ds = formatDate(d)
                      const cellType = getCellType(room.id, ds)
                      const colors = CELL_COLORS[cellType]
                      const isToday = ds === today
                      const clickable = cellType !== 'occupied'
                      return (
                        <td key={ds} style={{ padding: '4px', textAlign: 'center', borderLeft: `1px solid ${isToday ? '#fcd34d40' : '#f3f4f6'}`, background: isToday ? '#fffbf0' : 'transparent' }}>
                          <div
                            onClick={() => clickable && handleCellClick(room, ds)}
                            style={{
                              width: 40, height: 30, borderRadius: 5, margin: '0 auto',
                              background: colors.bg, border: `1px solid ${colors.border}`,
                              cursor: clickable ? 'pointer' : 'default',
                              display: 'flex', alignItems: 'center', justifyContent: 'center',
                              fontSize: 9, fontWeight: 600, color: colors.text,
                              transition: 'opacity 0.1s',
                            }}
                            onMouseEnter={e => { if (clickable) (e.currentTarget as HTMLElement).style.opacity = '0.75' }}
                            onMouseLeave={e => { (e.currentTarget as HTMLElement).style.opacity = '1' }}
                            title={`${room.room_no} · ${ds} · ${cellType}`}
                          />
                        </td>
                      )
                    })}
                  </tr>
                ))}
                {filteredRooms.length === 0 && (
                  <tr>
                    <td colSpan={rangeSize + 1} style={{ padding: '48px', textAlign: 'center', color: '#9ca3af', fontSize: 13 }}>
                      Tidak ada kamar untuk ditampilkan
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Block/Unblock Modal */}
      {modal && (
        <div style={{ position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.4)', display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 50 }} onClick={() => setModal(null)}>
          <div style={{ background: '#fff', borderRadius: 12, padding: '28px', width: 380, boxShadow: '0 20px 60px rgba(0,0,0,0.15)' }} onClick={e => e.stopPropagation()}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 16 }}>
              <h2 style={{ fontFamily: 'DM Serif Display, serif', fontSize: 17, color: '#111827' }}>Atur Status Kamar</h2>
              <button onClick={() => setModal(null)} style={{ background: 'none', border: 'none', cursor: 'pointer', color: '#9ca3af', padding: 4 }}><X size={18} /></button>
            </div>
            <div style={{ background: '#f9fafb', border: '1px solid #e5e7eb', borderRadius: 8, padding: '10px 14px', marginBottom: 16 }}>
              <div style={{ fontSize: 13, fontWeight: 700, color: '#111827' }}>Kamar {modal.room.room_no}</div>
              <div style={{ fontSize: 12, color: '#6b7280', marginTop: 2 }}>
                {new Date(modal.date).toLocaleDateString('id-ID', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' })}
              </div>
            </div>
            <div style={{ marginBottom: 14 }}>
              <div style={{ fontSize: 11, fontWeight: 600, letterSpacing: '0.08em', textTransform: 'uppercase', color: '#6b7280', marginBottom: 8 }}>Set Status</div>
              <div style={{ display: 'flex', gap: 8 }}>
                {(['blocked', 'maintenance', 'available'] as const).map(t => (
                  <button key={t} onClick={() => setBlockType(t)}
                    style={{ flex: 1, height: 34, border: `2px solid ${blockType === t ? '#C49A3C' : '#e5e7eb'}`, borderRadius: 6, background: blockType === t ? '#FBF4E3' : '#fff', color: blockType === t ? '#C49A3C' : '#6b7280', fontSize: 12, fontWeight: 600, cursor: 'pointer', textTransform: 'capitalize' }}>
                    {t}
                  </button>
                ))}
              </div>
            </div>
            <div style={{ marginBottom: 20 }}>
              <label style={{ fontSize: 11, fontWeight: 600, letterSpacing: '0.08em', textTransform: 'uppercase', color: '#6b7280', display: 'block', marginBottom: 5 }}>Keterangan</label>
              <input value={blockNote} onChange={e => setBlockNote(e.target.value)} placeholder="Alasan (opsional)"
                style={{ width: '100%', height: 38, border: '1px solid #e5e7eb', borderRadius: 6, padding: '0 12px', fontSize: 13, outline: 'none' }} />
            </div>
            <div style={{ display: 'flex', gap: 10, justifyContent: 'flex-end' }}>
              <button onClick={() => setModal(null)} style={{ height: 36, padding: '0 16px', background: 'transparent', border: '1px solid #e5e7eb', borderRadius: 6, fontSize: 13, fontWeight: 600, cursor: 'pointer', color: '#374151' }}>Batal</button>
              <button onClick={blockType === 'available' ? clearBlock : applyBlock} disabled={saving}
                style={{ height: 36, padding: '0 20px', background: saving ? '#d4a853' : '#C49A3C', color: '#fff', border: 'none', borderRadius: 6, fontSize: 12, fontWeight: 700, letterSpacing: '0.06em', textTransform: 'uppercase', cursor: saving ? 'not-allowed' : 'pointer' }}>
                {saving ? 'Menyimpan…' : 'Terapkan'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
