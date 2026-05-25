import { useStore } from '../store/useStore.js'
import { calcNext, taskStatus, dueSummary } from '../utils/maintenance.js'

export default function Alerts({ onOpenEq, onCompleteMaint }) {
  const { equipment, maintenance, supplies, settings } = useStore()

  const overdue = [], dueSoon = [], inRepair = []
  equipment.forEach(eq => {
    if (eq.status === 'repair') inRepair.push(eq)
    maintenance.filter(m => m.eqId === eq.id).forEach(m => {
      const n  = calcNext(m, eq, settings)
      const st = taskStatus(m, eq, settings)
      if (st === 'overdue') overdue.push({ eq, m, n })
      else if (st === 'due') dueSoon.push({ eq, m, n })
    })
  })
  const lowSup = supplies.filter(s => s.reorder && s.stock <= s.reorder)
  const total  = overdue.length + dueSoon.length + inRepair.length + lowSup.length

  if (total === 0) return (
    <div className="empty-state">
      <div className="empty-icon">✅</div>
      <div className="empty-title">All clear!</div>
      <div className="empty-sub">No alerts at this time. Fleet is in great shape.</div>
    </div>
  )

  return (
    <div>
      <div style={{ marginBottom:18 }}>
        <div style={{ fontFamily:"'Syne',sans-serif", fontSize:16, fontWeight:700, marginBottom:4 }}>Alerts</div>
        <div style={{ fontSize:12, color:'var(--t1)' }}>{total} item{total!==1?'s':''} requiring attention</div>
      </div>

      {overdue.length > 0 && <>
        <SectionLabel color="var(--red)">⛔ Overdue Maintenance ({overdue.length})</SectionLabel>
        {overdue.map(({ eq, m, n }) => {
          const { label } = dueSummary(n, 'overdue')
          return (
            <div key={m.id} className="alert-card alert-overdue" onClick={() => onOpenEq(eq.id)}>
              <div className="alert-icon">🔴</div>
              <div className="alert-body"><div className="alert-title">{eq.name} — {m.name}</div><div className="alert-sub">{eq.assetId} · {label}</div></div>
              <button className="btn btn-ghost btn-sm" onClick={e => { e.stopPropagation(); onCompleteMaint(m) }}>Mark Done</button>
            </div>
          )
        })}
      </>}

      {dueSoon.length > 0 && <>
        <SectionLabel color="var(--yel)" mt>⚠️ Due Soon ({dueSoon.length})</SectionLabel>
        {dueSoon.map(({ eq, m, n }) => {
          const { label } = dueSummary(n, 'due')
          return (
            <div key={m.id} className="alert-card alert-due" onClick={() => onOpenEq(eq.id)}>
              <div className="alert-icon">🟡</div>
              <div className="alert-body"><div className="alert-title">{eq.name} — {m.name}</div><div className="alert-sub">{eq.assetId} · {label}</div></div>
              <button className="btn btn-ghost btn-sm" onClick={e => { e.stopPropagation(); onCompleteMaint(m) }}>Mark Done</button>
            </div>
          )
        })}
      </>}

      {inRepair.length > 0 && <>
        <SectionLabel color="var(--red)" mt>🔴 In Repair / Unavailable ({inRepair.length})</SectionLabel>
        {inRepair.map(eq => (
          <div key={eq.id} className="alert-card alert-overdue" onClick={() => onOpenEq(eq.id)}>
            <div className="alert-icon">🔧</div>
            <div className="alert-body"><div className="alert-title">{eq.name}</div><div className="alert-sub">{eq.assetId}{eq.assigned?' · '+eq.assigned:''}{eq.notes?' — '+eq.notes.slice(0,60):''}</div></div>
          </div>
        ))}
      </>}

      {lowSup.length > 0 && <>
        <SectionLabel color="var(--blu)" mt>📦 Low Supplies ({lowSup.length})</SectionLabel>
        {lowSup.map(s => (
          <div key={s.id} className="alert-card alert-low">
            <div className="alert-icon">📦</div>
            <div className="alert-body"><div className="alert-title">{s.name}</div><div className="alert-sub">{s.stock} {s.unit} remaining · Reorder at {s.reorder}{s.supplier?' · '+s.supplier:''}</div></div>
          </div>
        ))}
      </>}
    </div>
  )
}

function SectionLabel({ children, color, mt }) {
  return (
    <div style={{ fontFamily:"'DM Mono',monospace", fontSize:11, color, textTransform:'uppercase', letterSpacing:1, marginBottom:8, marginTop: mt ? 24 : 0 }}>
      {children}
    </div>
  )
}
