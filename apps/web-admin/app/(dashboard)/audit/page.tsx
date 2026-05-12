'use client'
import { useEffect, useState } from 'react'
import { createClient } from '@/lib/supabase'
import { ShieldCheck, ChevronDown, ChevronRight, Filter } from 'lucide-react'

interface AuditLog {
  id: string
  action: string
  entity_type: string
  entity_id: string
  actor_id: string | null
  status: 'success' | 'failed'
  changes: Record<string, unknown> | null
  created_at: string
  profiles?: { full_name?: string | null; email?: string | null }
}

const STATUS_MAP: Record<string, string> = {
  success: 'badge-green',
  failed: 'badge-red',
}

const ACTION_COLORS: Record<string, string> = {
  INSERT: '#10b981',
  UPDATE: '#3b82f6',
  DELETE: '#ef4444',
  LOGIN: '#8b5cf6',
  LOGOUT: '#6b7280',
}

export default function AuditPage() {
  const [logs, setLogs] = useState<AuditLog[]>([])
  const [loading, setLoading] = useState(true)
  const [filterStatus, setFilterStatus] = useState('')
  const [filterEntity, setFilterEntity] = useState('')
  const [dateFrom, setDateFrom] = useState('')
  const [dateTo, setDateTo] = useState('')
  const [expanded, setExpanded] = useState<Set<string>>(new Set())
  const [page, setPage] = useState(0)
  const PAGE_SIZE = 50

  async function load() {
    setLoading(true)
    const supabase = createClient()
    let query = supabase
      .from('audit_logs')
      .select('*, profiles(full_name, email)')
      .order('created_at', { ascending: false })
      .range(page * PAGE_SIZE, (page + 1) * PAGE_SIZE - 1)

    if (filterStatus) query = query.eq('status', filterStatus)
    if (filterEntity) query = query.eq('entity_type', filterEntity)
    if (dateFrom) query = query.gte('created_at', dateFrom)
    if (dateTo) query = query.lte('created_at', dateTo + 'T23:59:59')

    const { data } = await query
    setLogs((data || []) as unknown as AuditLog[])
    setLoading(false)
  }
  useEffect(() => { load() }, [filterStatus, filterEntity, dateFrom, dateTo, page])

  function toggleExpand(id: string) {
    setExpanded(prev => {
      const next = new Set(prev)
      next.has(id) ? next.delete(id) : next.add(id)
      return next
    })
  }

  // Get unique entity types for filter
  const entityTypes = Array.from(new Set(logs.map(l => l.entity_type).filter(Boolean)))

  return (
    <div style={{ background: '#f9fafb', minHeight: '100vh' }}>
      {/* Header */}
      <div style={{ background: '#fff', borderBottom: '1px solid #e5e7eb', padding: '14px 32px', display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: 12, position: 'sticky', top: 0, zIndex: 20 }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
          <ShieldCheck size={20} color="#C49A3C" />
          <div>
            <h1 style={{ fontFamily: 'DM Serif Display, serif', fontSize: 20, lineHeight: 1, color: '#111827' }}>Audit Log</h1>
            <p style={{ fontSize: 11, color: '#6b7280', marginTop: 3 }}>{logs.length} entri</p>
          </div>
        </div>
      </div>

      <div style={{ padding: '20px 32px 28px' }}>
        {/* Filters */}
        <div style={{ background: '#fff', border: '1px solid #e5e7eb', borderRadius: 8, padding: '14px 16px', marginBottom: 16, display: 'flex', gap: 12, flexWrap: 'wrap', alignItems: 'center' }}>
          <Filter size={14} color="#9ca3af" />
          <select value={filterStatus} onChange={e => { setFilterStatus(e.target.value); setPage(0) }}
            style={{ height: 34, border: '1px solid #e5e7eb', borderRadius: 6, padding: '0 10px', fontSize: 13, outline: 'none', background: '#fff' }}>
            <option value="">Semua Status</option>
            <option value="success">Success</option>
            <option value="failed">Failed</option>
          </select>
          <select value={filterEntity} onChange={e => { setFilterEntity(e.target.value); setPage(0) }}
            style={{ height: 34, border: '1px solid #e5e7eb', borderRadius: 6, padding: '0 10px', fontSize: 13, outline: 'none', background: '#fff' }}>
            <option value="">Semua Entity</option>
            {entityTypes.map(et => <option key={et} value={et}>{et}</option>)}
          </select>
          <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
            <span style={{ fontSize: 12, color: '#6b7280' }}>Dari</span>
            <input type="date" value={dateFrom} onChange={e => { setDateFrom(e.target.value); setPage(0) }}
              style={{ height: 34, border: '1px solid #e5e7eb', borderRadius: 6, padding: '0 10px', fontSize: 13, outline: 'none' }} />
          </div>
          <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
            <span style={{ fontSize: 12, color: '#6b7280' }}>Sampai</span>
            <input type="date" value={dateTo} onChange={e => { setDateTo(e.target.value); setPage(0) }}
              style={{ height: 34, border: '1px solid #e5e7eb', borderRadius: 6, padding: '0 10px', fontSize: 13, outline: 'none' }} />
          </div>
          {(filterStatus || filterEntity || dateFrom || dateTo) && (
            <button onClick={() => { setFilterStatus(''); setFilterEntity(''); setDateFrom(''); setDateTo(''); setPage(0) }}
              style={{ height: 34, padding: '0 12px', background: 'transparent', border: '1px solid #e5e7eb', borderRadius: 6, fontSize: 12, cursor: 'pointer', color: '#6b7280' }}>
              Reset Filter
            </button>
          )}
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
                  {['', 'Action', 'Entity Type', 'Entity ID', 'Actor', 'Status', 'Waktu'].map(h => (
                    <th key={h} style={{ padding: '10px 16px', textAlign: 'left', fontSize: 10, fontWeight: 700, letterSpacing: '0.1em', textTransform: 'uppercase', color: '#6b7280' }}>{h}</th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {logs.map(log => (
                  <>
                    <tr key={log.id} style={{ borderBottom: expanded.has(log.id) ? 'none' : '1px solid #f3f4f6', cursor: log.changes ? 'pointer' : 'default' }}
                      onMouseEnter={e => (e.currentTarget.style.background = '#fafafa')}
                      onMouseLeave={e => (e.currentTarget.style.background = '')}
                      onClick={() => log.changes && toggleExpand(log.id)}>
                      <td style={{ padding: '10px 8px 10px 16px', width: 28 }}>
                        {log.changes && (
                          <span style={{ color: '#9ca3af' }}>
                            {expanded.has(log.id) ? <ChevronDown size={14} /> : <ChevronRight size={14} />}
                          </span>
                        )}
                      </td>
                      <td style={{ padding: '10px 16px' }}>
                        <span style={{
                          display: 'inline-flex', alignItems: 'center', gap: 4, fontSize: 12, fontWeight: 700,
                          color: ACTION_COLORS[log.action] || '#6b7280',
                          background: (ACTION_COLORS[log.action] || '#6b7280') + '15',
                          padding: '2px 8px', borderRadius: 4,
                        }}>
                          {log.action}
                        </span>
                      </td>
                      <td style={{ padding: '10px 16px', fontSize: 12, color: '#374151', fontFamily: 'DM Mono, monospace' }}>{log.entity_type || '—'}</td>
                      <td style={{ padding: '10px 16px', fontSize: 11, color: '#9ca3af', fontFamily: 'DM Mono, monospace', maxWidth: 140, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{log.entity_id || '—'}</td>
                      <td style={{ padding: '10px 16px', fontSize: 13, color: '#374151' }}>{log.profiles?.full_name || log.profiles?.email || log.actor_id?.slice(0, 8) + '…' || '—'}</td>
                      <td style={{ padding: '10px 16px' }}><span className={`badge ${STATUS_MAP[log.status] || 'badge-gray'}`}>{log.status}</span></td>
                      <td style={{ padding: '10px 16px', fontSize: 12, color: '#6b7280', whiteSpace: 'nowrap' }}>
                        {new Date(log.created_at).toLocaleString('id-ID', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' })}
                      </td>
                    </tr>
                    {expanded.has(log.id) && log.changes && (
                      <tr key={log.id + '-expanded'} style={{ borderBottom: '1px solid #f3f4f6' }}>
                        <td colSpan={7} style={{ padding: '0 16px 12px 48px' }}>
                          <div style={{ background: '#f8fafc', border: '1px solid #e5e7eb', borderRadius: 6, padding: '10px 14px' }}>
                            <div style={{ fontSize: 10, fontWeight: 700, letterSpacing: '0.08em', textTransform: 'uppercase', color: '#9ca3af', marginBottom: 6 }}>Ringkasan Perubahan</div>
                            <pre style={{ fontSize: 12, color: '#374151', fontFamily: 'DM Mono, monospace', margin: 0, whiteSpace: 'pre-wrap', wordBreak: 'break-all' }}>
                              {JSON.stringify(log.changes, null, 2)}
                            </pre>
                          </div>
                        </td>
                      </tr>
                    )}
                  </>
                ))}
                {logs.length === 0 && (
                  <tr>
                    <td colSpan={7} style={{ padding: '48px', textAlign: 'center', color: '#9ca3af', fontSize: 13 }}>
                      <ShieldCheck size={32} color="#e5e7eb" style={{ margin: '0 auto 8px', display: 'block' }} />
                      Tidak ada log audit
                    </td>
                  </tr>
                )}
              </tbody>
            </table>

            {/* Pagination */}
            <div style={{ padding: '12px 16px', borderTop: '1px solid #f3f4f6', display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
              <span style={{ fontSize: 12, color: '#6b7280' }}>Halaman {page + 1} · {PAGE_SIZE} per halaman</span>
              <div style={{ display: 'flex', gap: 8 }}>
                <button onClick={() => setPage(p => Math.max(0, p - 1))} disabled={page === 0}
                  style={{ height: 30, padding: '0 12px', border: '1px solid #e5e7eb', borderRadius: 5, fontSize: 12, cursor: page === 0 ? 'not-allowed' : 'pointer', background: '#fff', color: page === 0 ? '#d1d5db' : '#374151' }}>
                  ← Sebelumnya
                </button>
                <button onClick={() => setPage(p => p + 1)} disabled={logs.length < PAGE_SIZE}
                  style={{ height: 30, padding: '0 12px', border: '1px solid #e5e7eb', borderRadius: 5, fontSize: 12, cursor: logs.length < PAGE_SIZE ? 'not-allowed' : 'pointer', background: '#fff', color: logs.length < PAGE_SIZE ? '#d1d5db' : '#374151' }}>
                  Berikutnya →
                </button>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  )
}
