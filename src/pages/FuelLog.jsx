import { useState, useMemo } from 'react'
import { useStore } from '../store/useStore.js'
import { useAuth } from '../context/AuthContext.jsx'

const fmt = (n, dec = 2) => n == null ? '—' : Number(n).toFixed(dec)
const fmtDate = d => d ? new Date(d + 'T12:00:00').toLocaleDateString(undefined, { month: 'short', day: 'numeric', year: 'numeric' }) : '—'

const FUEL_LABEL = { gasoline: 'Gasoline', diesel: 'Diesel', propane: 'Propane', electric: 'Electric', '2-cycle': '2-Cycle', manual: 'Manual' }
const FUEL_COLOR = { gasoline: '#f97316', diesel: '#facc15', propane: '#60a5fa', electric: '#4ade80', '2-cycle': '#c084fc', manual: '#94a3b8' }

function fuelType(eqId, equipment) {
  return equipment.find(e => e.id === eqId)?.fuel ?? null
}

export default function FuelLog() {
  const { fuelLog, equipment, deleteFuelEntry } = useStore()
  const { isForeman } = useAuth()

  const [filterEq,   setFilterEq]   = useState('all')
  const [filterFuel, setFilterFuel] = useState('all')
  const [sortDir,    setSortDir]    = useState('desc')

  // Attach fuel type from equipment to each log entry
  const enriched = useMemo(() =>
    fuelLog.map(f => ({ ...f, fuelType: fuelType(f.eqId, equipment) })),
    [fuelLog, equipment]
  )

  const filtered = useMemo(() => {
    let rows = enriched
    if (filterEq   !== 'all') rows = rows.filter(f => f.eqId === filterEq)
    if (filterFuel !== 'all') rows = rows.filter(f => f.fuelType === filterFuel)
    return [...rows].sort((a, b) => {
      const cmp = a.date < b.date ? -1 : a.date > b.date ? 1 : 0
      return sortDir === 'desc' ? -cmp : cmp
    })
  }, [enriched, filterEq, filterFuel, sortDir])

  const totalGal    = filtered.reduce((s, f) => s + (Number(f.gallons) || 0), 0)
  const totalSpend  = filtered.reduce((s, f) => s + (Number(f.total)   || 0), 0)
  const avgPpg      = totalGal > 0 && totalSpend > 0 ? totalSpend / totalGal : null

  const gasGal      = enriched.filter(f => f.fuelType === 'gasoline').reduce((s, f) => s + (Number(f.gallons) || 0), 0)
  const dieselGal   = enriched.filter(f => f.fuelType === 'diesel').reduce((s, f) => s + (Number(f.gallons) || 0), 0)
  const gasSpend    = enriched.filter(f => f.fuelType === 'gasoline').reduce((s, f) => s + (Number(f.total) || 0), 0)
  const dieselSpend = enriched.filter(f => f.fuelType === 'diesel').reduce((s, f) => s + (Number(f.total) || 0), 0)

  const eqOptions = useMemo(() => {
    const ids = [...new Set(fuelLog.map(f => f.eqId))]
    return ids.map(id => {
      const e = equipment.find(x => x.id === id)
      return { id, label: e?.name ?? id }
    }).sort((a, b) => a.label.localeCompare(b.label))
  }, [fuelLog, equipment])

  const fuelTypes = useMemo(() => {
    const types = [...new Set(enriched.map(f => f.fuelType).filter(Boolean))]
    return types.sort()
  }, [enriched])

  return (
    <div>
      {/* Header */}
      <div style={{ display: 'flex', alignItems: 'baseline', gap: 12, marginBottom: 18 }}>
        <div style={{ fontFamily: "'Syne',sans-serif", fontSize: 16, fontWeight: 700 }}>Fuel Log</div>
        <div style={{ fontFamily: "'DM Mono',monospace", fontSize: 10, color: 'var(--t2)', background: 'var(--s1)', border: '1px solid var(--brd)', borderRadius: 20, padding: '2px 9px' }}>
          {filtered.length} entr{filtered.length !== 1 ? 'ies' : 'y'}
        </div>
      </div>

      {/* KPI strip — overall + gas/diesel breakdown */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3,1fr)', gap: 12, marginBottom: 12 }}>
        <KpiCard label="Total Gallons" value={fmt(totalGal, 1)} unit="gal" color="var(--grn)" />
        <KpiCard label="Total Spend"   value={`$${fmt(totalSpend, 2)}`}      color="var(--blu)" />
        <KpiCard label="Avg $/Gallon"  value={avgPpg != null ? `$${fmt(avgPpg, 3)}` : '—'} color="var(--yel)" />
      </div>
      {(gasGal > 0 || dieselGal > 0) && (
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(2,1fr)', gap: 12, marginBottom: 20 }}>
          <KpiCard
            label="Gasoline"
            value={fmt(gasGal, 1)} unit="gal"
            sub={gasSpend > 0 ? `$${fmt(gasSpend, 2)} spent` : null}
            color={FUEL_COLOR.gasoline}
            dot={FUEL_COLOR.gasoline}
          />
          <KpiCard
            label="Diesel"
            value={fmt(dieselGal, 1)} unit="gal"
            sub={dieselSpend > 0 ? `$${fmt(dieselSpend, 2)} spent` : null}
            color={FUEL_COLOR.diesel}
            dot={FUEL_COLOR.diesel}
          />
        </div>
      )}

      {/* Filters */}
      <div style={{ display: 'flex', gap: 10, marginBottom: 14, flexWrap: 'wrap' }}>
        <select className="form-select" style={{ fontSize: 12, minWidth: 180 }} value={filterEq} onChange={e => setFilterEq(e.target.value)}>
          <option value="all">All Equipment</option>
          {eqOptions.map(o => <option key={o.id} value={o.id}>{o.label}</option>)}
        </select>

        {fuelTypes.length > 1 && (
          <select className="form-select" style={{ fontSize: 12, minWidth: 130 }} value={filterFuel} onChange={e => setFilterFuel(e.target.value)}>
            <option value="all">All Fuel Types</option>
            {fuelTypes.map(t => <option key={t} value={t}>{FUEL_LABEL[t] ?? t}</option>)}
          </select>
        )}

        <button className="btn btn-secondary" style={{ fontSize: 12 }} onClick={() => setSortDir(d => d === 'desc' ? 'asc' : 'desc')}>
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
                <th>Fuel Type</th>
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
                  <td>
                    {f.fuelType && (
                      <span style={{ fontSize: 10, fontFamily: "'DM Mono',monospace", fontWeight: 700, padding: '2px 7px', borderRadius: 20, background: (FUEL_COLOR[f.fuelType] ?? '#555') + '28', color: FUEL_COLOR[f.fuelType] ?? 'var(--t1)', whiteSpace: 'nowrap' }}>
                        {FUEL_LABEL[f.fuelType] ?? f.fuelType}
                      </span>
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

function KpiCard({ label, value, unit, sub, color, dot }) {
  return (
    <div style={{ background: 'var(--s1)', border: '1px solid var(--brd)', borderRadius: 10, padding: '14px 18px' }}>
      <div style={{ display: 'flex', alignItems: 'center', gap: 6, marginBottom: 6 }}>
        {dot && <span style={{ width: 8, height: 8, borderRadius: '50%', background: dot, flexShrink: 0, display: 'inline-block' }} />}
        <div style={{ fontSize: 10, fontFamily: "'DM Mono',monospace", color: 'var(--t2)', letterSpacing: 1, textTransform: 'uppercase' }}>{label}</div>
      </div>
      <div style={{ fontSize: 22, fontWeight: 700, fontFamily: "'Syne',sans-serif", color: color ?? 'var(--t0)', letterSpacing: '-.5px' }}>
        {value}{unit && <span style={{ fontSize: 12, fontWeight: 400, color: 'var(--t2)', marginLeft: 4 }}>{unit}</span>}
      </div>
      {sub && <div style={{ fontSize: 11, color: 'var(--t2)', fontFamily: "'DM Mono',monospace", marginTop: 4 }}>{sub}</div>}
    </div>
  )
}
