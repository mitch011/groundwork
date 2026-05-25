import { useState, useMemo } from 'react'
import { useStore } from '../store/useStore.js'
import { useAuth } from '../context/AuthContext.jsx'

const fmt = (n, dec = 2) => n == null ? '—' : Number(n).toFixed(dec)
const fmtDate = d => d ? new Date(d + 'T12:00:00').toLocaleDateString(undefined, { month: 'short', day: 'numeric', year: 'numeric' }) : '—'

export default function FuelLog() {
  const { fuelLog, equipment, deleteFuelEntry } = useStore()
  const { isForeman } = useAuth()

  const [filterEq, setFilterEq] = useState('all')
  const [sortDir,  setSortDir]  = useState('desc')

  const filtered = useMemo(() => {
    let rows = filterEq === 'all' ? fuelLog : fuelLog.filter(f => f.eqId === filterEq)
    return [...rows].sort((a, b) => {
      const cmp = a.date < b.date ? -1 : a.date > b.date ? 1 : 0
      return sortDir === 'desc' ? -cmp : cmp
    })
  }, [fuelLog, filterEq, sortDir])

  const totalGal   = filtered.reduce((s, f) => s + (Number(f.gallons)  || 0), 0)
  const totalSpend = filtered.reduce((s, f) => s + (Number(f.total)    || 0), 0)
  const avgPpg     = totalGal > 0 && totalSpend > 0 ? totalSpend / totalGal : null

  const eqOptions = useMemo(() => {
    const ids = [...new Set(fuelLog.map(f => f.eqId))]
    return ids.map(id => {
      const e = equipment.find(x => x.id === id)
      return { id, label: e?.name ?? id }
    }).sort((a, b) => a.label.localeCompare(b.label))
  }, [fuelLog, equipment])

  return (
    <div>
      {/* Header */}
      <div style={{ display: 'flex', alignItems: 'baseline', gap: 12, marginBottom: 18 }}>
        <div style={{ fontFamily: "'Syne',sans-serif", fontSize: 16, fontWeight: 700 }}>Fuel Log</div>
        <div style={{ fontFamily: "'DM Mono',monospace", fontSize: 10, color: 'var(--t2)', background: 'var(--s1)', border: '1px solid var(--brd)', borderRadius: 20, padding: '2px 9px' }}>
          {filtered.length} entr{filtered.length !== 1 ? 'ies' : 'y'}
        </div>
      </div>

      {/* KPI strip */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3,1fr)', gap: 12, marginBottom: 20 }}>
        <KpiCard label="Total Gallons" value={fmt(totalGal, 1)} unit="gal" color="var(--grn)" />
        <KpiCard label="Total Spend"   value={`$${fmt(totalSpend, 2)}`} color="var(--blu)" />
        <KpiCard label="Avg $/Gallon"  value={avgPpg != null ? `$${fmt(avgPpg, 3)}` : '—'} color="var(--yel)" />
      </div>

      {/* Filters */}
      <div style={{ display: 'flex', gap: 10, marginBottom: 14, flexWrap: 'wrap' }}>
        <select
          className="form-select"
          style={{ fontSize: 12, minWidth: 180 }}
          value={filterEq}
          onChange={e => setFilterEq(e.target.value)}
        >
          <option value="all">All Equipment</option>
          {eqOptions.map(o => <option key={o.id} value={o.id}>{o.label}</option>)}
        </select>

        <button
          className="btn btn-secondary"
          style={{ fontSize: 12 }}
          onClick={() => setSortDir(d => d === 'desc' ? 'asc' : 'desc')}
        >
          Date {sortDir === 'desc' ? '↓' : '↑'}
        </button>
      </div>

      {fuelLog.length === 0 ? (
        <div style={{ textAlign: 'center', padding: '60px 0', color: 'var(--t2)', fontFamily: "'DM Mono',monospace", fontSize: 12 }}>
          No fuel entries yet. Log fuel from the Equipment detail panel.
        </div>
      ) : filtered.length === 0 ? (
        <div style={{ textAlign: 'center', padding: '40px 0', color: 'var(--t2)', fontFamily: "'DM Mono',monospace", fontSize: 12 }}>
          No entries match the current filter.
        </div>
      ) : (
        <div className="table-wrap">
          <table>
            <thead>
              <tr>
                <th>Date</th>
                <th>Equipment</th>
                <th style={{ textAlign: 'right' }}>Gallons</th>
                <th style={{ textAlign: 'right' }}>$/Gal</th>
                <th style={{ textAlign: 'right' }}>Total</th>
                <th style={{ textAlign: 'right' }}>Hours</th>
                <th>Filled By</th>
                <th>Notes</th>
                {isForeman && <th></th>}
              </tr>
            </thead>
            <tbody>
              {filtered.map(f => (
                <tr key={f.id}>
                  <td style={{ fontFamily: "'DM Mono',monospace", fontSize: 11, whiteSpace: 'nowrap' }}>
                    {fmtDate(f.date)}
                  </td>
                  <td>
                    <div style={{ fontSize: 13, fontWeight: 500, color: 'var(--t0)' }}>{f.eqName || '—'}</div>
                    {f.assetId && (
                      <div style={{ fontSize: 10, color: 'var(--t2)', fontFamily: "'DM Mono',monospace" }}>{f.assetId}</div>
                    )}
                  </td>
                  <td style={{ textAlign: 'right', fontFamily: "'DM Mono',monospace", fontSize: 12 }}>
                    {fmt(f.gallons, 1)}
                  </td>
                  <td style={{ textAlign: 'right', fontFamily: "'DM Mono',monospace", fontSize: 12, color: 'var(--t1)' }}>
                    {f.priceGal ? `$${fmt(f.priceGal, 3)}` : '—'}
                  </td>
                  <td style={{ textAlign: 'right', fontFamily: "'DM Mono',monospace", fontSize: 12, color: 'var(--grn)', fontWeight: 600 }}>
                    {f.total ? `$${fmt(f.total, 2)}` : '—'}
                  </td>
                  <td style={{ textAlign: 'right', fontFamily: "'DM Mono',monospace", fontSize: 12, color: 'var(--t1)' }}>
                    {f.hours ? `${fmt(f.hours, 0)}h` : '—'}
                  </td>
                  <td style={{ fontSize: 12, color: 'var(--t1)' }}>{f.filledBy || '—'}</td>
                  <td style={{ fontSize: 11, color: 'var(--t2)', maxWidth: 180 }}>
                    <div style={{ overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{f.notes || ''}</div>
                  </td>
                  {isForeman && (
                    <td>
                      <button
                        onClick={() => { if (confirm('Delete this fuel entry?')) deleteFuelEntry(f.id) }}
                        title="Delete entry"
                        style={{ background: 'none', border: 'none', color: 'var(--t2)', cursor: 'pointer', fontSize: 14, padding: '2px 6px', borderRadius: 4 }}
                        onMouseEnter={e => e.currentTarget.style.color = 'var(--red)'}
                        onMouseLeave={e => e.currentTarget.style.color = 'var(--t2)'}
                      >
                        ✕
                      </button>
                    </td>
                  )}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  )
}

function KpiCard({ label, value, unit, color }) {
  return (
    <div style={{ background: 'var(--s1)', border: '1px solid var(--brd)', borderRadius: 10, padding: '14px 18px' }}>
      <div style={{ fontSize: 10, fontFamily: "'DM Mono',monospace", color: 'var(--t2)', letterSpacing: 1, textTransform: 'uppercase', marginBottom: 6 }}>{label}</div>
      <div style={{ fontSize: 22, fontWeight: 700, fontFamily: "'Syne',sans-serif", color: color ?? 'var(--t0)', letterSpacing: '-.5px' }}>
        {value}{unit && <span style={{ fontSize: 12, fontWeight: 400, color: 'var(--t2)', marginLeft: 4 }}>{unit}</span>}
      </div>
    </div>
  )
}
