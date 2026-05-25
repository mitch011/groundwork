import { useStore } from '../store/useStore.js'
import { equipmentMaintStatus, getNextTask, calcNext, taskStatus, dueSummary, timeAgo, MAINT_ICONS } from '../utils/maintenance.js'

export default function Dashboard({ setPage, openDetail }) {
  const { equipment, maintenance, supplies, auditLog, settings } = useStore()

  const total   = equipment.length
  const op      = equipment.filter(e => e.status === 'operational').length
  const rep     = equipment.filter(e => e.status === 'repair').length
  let due = 0, over = 0
  equipment.forEach(eq => {
    const ms = equipmentMaintStatus(eq, maintenance, settings)
    if (ms === 'due') due++
    if (ms === 'overdue') over++
  })
  const fleetValue = equipment.reduce((s, e) => s + (e.value || 0), 0)
  const valStr = fleetValue >= 1000 ? '$' + (fleetValue / 1000).toFixed(0) + 'k' : '$' + fleetValue.toFixed(0)

  // Build upcoming sorted list
  const upcoming = []
  equipment.forEach(eq => {
    maintenance.filter(m => m.eqId === eq.id).forEach(m => {
      const n = calcNext(m, eq, settings)
      const st = taskStatus(m, eq, settings)
      if (st === 'manual') return
      let score = 9999
      if (st === 'overdue') score = -9999
      else if (n?.type === 'date') score = n.du
      else if (n?.type === 'hours') score = n.next - n.cur
      upcoming.push({ eq, m, n, st, score })
    })
  })
  upcoming.sort((a, b) => a.score - b.score)

  const recentActivity = [...auditLog].reverse().slice(0, 8)
  const actColor = { create:'var(--grn)', maint:'var(--orn)', hours:'var(--blu)', edit:'var(--yel)', delete:'var(--red)' }

  return (
    <div>
      {/* KPIs */}
      <div className="kpi-row">
        <KpiCard label="Total Equipment" value={total}   sub={`${op} operational`} subCls="badge-green"  kc="var(--grn)" onClick={() => setPage('equipment')} />
        <KpiCard label="Maint. Due Soon" value={due}     sub="tasks pending"       subCls="badge-yellow" kc="var(--yel)" onClick={() => setPage('maintenance')} />
        <KpiCard label="Overdue Maint."  value={over}    sub="action needed"       subCls="badge-red"    kc="var(--red)" onClick={() => setPage('alerts')} />
        <KpiCard label="In Repair"       value={rep}     sub="unavailable"         subCls="badge-red"    kc="var(--red)" />
        <KpiCard label="Fleet Value"     value={valStr}  sub="cost basis"          subCls="badge-orange" kc="var(--orn)" />
      </div>

      <div className="two-col">
        {/* Activity */}
        <div>
          <SectionHead>⚡ Recent Activity</SectionHead>
          <div style={{ background:'var(--s0)', border:'1px solid var(--brd)', borderRadius:'var(--rl)', padding:'6px 14px', minHeight:200 }}>
            {recentActivity.length === 0
              ? <EmptyMini icon="📋" text="No activity yet" />
              : <div className="activity-list">
                  {recentActivity.map(a => (
                    <div key={a.id} className="activity-item">
                      <div className="activity-dot" style={{ background: actColor[a.type] ?? 'var(--t2)' }} />
                      <div className="activity-text"><strong>{a.name}</strong> — {a.detail}</div>
                      <div className="activity-time">{timeAgo(a.ts)}</div>
                    </div>
                  ))}
                </div>
            }
          </div>
        </div>

        {/* Upcoming maintenance */}
        <div>
          <SectionHead>🔧 Upcoming Maintenance</SectionHead>
          <div style={{ background:'var(--s0)', border:'1px solid var(--brd)', borderRadius:'var(--rl)', padding:8, minHeight:200 }}>
            {upcoming.length === 0
              ? <EmptyMini icon="✅" text="All clear!" />
              : upcoming.slice(0, 7).map(({ eq, m, n, st }) => {
                  const { label, color } = dueSummary(n, st)
                  return (
                    <div key={m.id} onClick={() => openDetail(eq.id)}
                      style={{ display:'flex', alignItems:'center', gap:10, padding:'9px 10px', borderRadius:9, cursor:'pointer', marginBottom:3, transition:'all .15s' }}
                      onMouseEnter={e => { e.currentTarget.style.background = 'var(--s1)' }}
                      onMouseLeave={e => { e.currentTarget.style.background = 'transparent' }}
                    >
                      <span style={{ fontSize:18, flexShrink:0 }}>{MAINT_ICONS[m.type] ?? '🔧'}</span>
                      <div style={{ flex:1, minWidth:0 }}>
                        <div style={{ fontSize:12, fontWeight:500, whiteSpace:'nowrap', overflow:'hidden', textOverflow:'ellipsis' }}>{m.name}</div>
                        <div style={{ fontSize:11, color:'var(--t1)', fontFamily:"'DM Mono',monospace" }}>{eq.name}</div>
                      </div>
                      <div style={{ fontSize:12, fontFamily:"'DM Mono',monospace", fontWeight:600, color, flexShrink:0 }}>{label}</div>
                    </div>
                  )
                })
            }
          </div>
        </div>
      </div>
    </div>
  )
}

function KpiCard({ label, value, sub, subCls, kc, onClick }) {
  return (
    <div className="kpi-card" style={{ '--kc': kc, cursor: onClick ? 'pointer' : 'default' }} onClick={onClick}>
      <div className="kpi-label">{label}</div>
      <div className="kpi-value">{value}</div>
      <div className="kpi-sub"><span className={`badge ${subCls}`}>{sub}</span></div>
    </div>
  )
}

function SectionHead({ children }) {
  return <div style={{ fontFamily:"'Syne',sans-serif", fontSize:14, fontWeight:600, marginBottom:12 }}>{children}</div>
}

function EmptyMini({ icon, text }) {
  return (
    <div style={{ textAlign:'center', padding:'32px 0' }}>
      <div style={{ fontSize:28, marginBottom:8, opacity:.3 }}>{icon}</div>
      <div style={{ fontSize:13, color:'var(--t1)' }}>{text}</div>
    </div>
  )
}
