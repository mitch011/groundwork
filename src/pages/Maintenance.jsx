import { useState } from 'react'
import { useStore } from '../store/useStore.js'
import { calcNext, taskStatus, dueSummary, fmtDate, MAINT_ICONS, FREQ_LABELS, FREQ_COLORS } from '../utils/maintenance.js'

export default function Maintenance({ onOpenEq }) {
  const { equipment, maintenance, settings } = useStore()
  const [filter, setFilter] = useState('all')

  let tasks = []
  equipment.forEach(eq => {
    maintenance.filter(m => m.eqId === eq.id).forEach(m => {
      const n  = calcNext(m, eq, settings)
      const st = taskStatus(m, eq, settings)
      tasks.push({ eq, m, n, st })
    })
  })

  if (filter === 'overdue') tasks = tasks.filter(x => x.st === 'overdue')
  else if (filter === 'due') tasks = tasks.filter(x => x.st === 'due')
  else if (filter === 'ok') tasks = tasks.filter(x => x.st === 'ok' || x.st === 'manual')

  tasks.sort((a, b) => {
    const o = { overdue:0, due:1, ok:2, manual:3 }
    return (o[a.st] ?? 3) - (o[b.st] ?? 3)
  })

  return (
    <div>
      <div style={{ display:'flex', alignItems:'center', justifyContent:'space-between', marginBottom:20 }}>
        <div>
          <div style={{ fontFamily:"'Syne',sans-serif", fontSize:16, fontWeight:700, marginBottom:4 }}>Maintenance Schedules</div>
          <div style={{ fontSize:12, color:'var(--t1)' }}>All routine tasks across your fleet — {tasks.length} shown</div>
        </div>
        <div style={{ display:'flex', gap:5 }}>
          {['all','overdue','due','ok'].map(f => (
            <button key={f} className={`filter-btn${filter===f?' active':''}`} onClick={() => setFilter(f)}>
              {f==='all'?'All':f==='overdue'?'🔴 Overdue':f==='due'?'🟡 Due Soon':'🟢 OK'}
            </button>
          ))}
        </div>
      </div>

      {tasks.length === 0
        ? <div className="empty-state"><div className="empty-icon">✅</div><div className="empty-title">All clear!</div><div className="empty-sub">No tasks match this filter</div></div>
        : <div className="maint-card-grid">
            {tasks.map(({ eq, m, n, st }) => {
              const { label, color } = dueSummary(n, st)
              const fc = FREQ_COLORS[m.freq] ?? { bg:'#222', color:'#888' }
              return (
                <div key={m.id} className={`maint-card${st==='overdue'?' card-overdue':st==='due'?' card-due':''}`} onClick={() => onOpenEq(eq.id)}>
                  <div style={{ display:'flex', alignItems:'flex-start', justifyContent:'space-between', marginBottom:10 }}>
                    <div>
                      <div style={{ fontSize:12, color:'var(--t1)', marginBottom:2 }}>{eq.name} · {eq.assetId}</div>
                      <div style={{ fontFamily:"'Syne',sans-serif", fontSize:14, fontWeight:600 }}>{MAINT_ICONS[m.type]??'🔧'} {m.name}</div>
                    </div>
                    <span className="freq-badge" style={{ background:fc.bg, color:fc.color }}>{FREQ_LABELS[m.freq]}</span>
                  </div>
                  <div className="prog-track"><div className="prog-fill" style={{ width:`${n?.progress??50}%`, background:color }}/></div>
                  <div style={{ marginTop:10, display:'flex', alignItems:'center', justifyContent:'space-between' }}>
                    <div>
                      <div style={{ fontFamily:"'DM Mono',monospace", fontSize:12, fontWeight:600, color }}>{label}</div>
                      <div style={{ fontSize:11, color:'var(--t2)' }}>Last: {m.lastDate?fmtDate(m.lastDate):'Never'}</div>
                    </div>
                  </div>
                </div>
              )
            })}
          </div>
      }
    </div>
  )
}
