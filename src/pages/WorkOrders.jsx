import { useState, useMemo } from 'react'
import { useStore } from '../store/useStore.js'
import { useAuth } from '../context/AuthContext.jsx'
import { useToast } from '../components/Toast.jsx'

const STATUS_LABELS = { open:'Open', in_progress:'In Progress', completed:'Completed', cancelled:'Cancelled' }
const STATUS_COLOR  = { open:'#38bdf8', in_progress:'#fbbf24', completed:'#4ade80', cancelled:'#6b7280' }
const STATUS_BG     = { open:'rgba(56,189,248,.12)', in_progress:'rgba(251,191,36,.12)', completed:'rgba(74,222,128,.12)', cancelled:'rgba(107,114,128,.12)' }

const PRI_LABELS = { low:'Low', medium:'Medium', high:'High', urgent:'Urgent' }
const PRI_COLOR  = { low:'#6b7280', medium:'#38bdf8', high:'#f97316', urgent:'#f87171' }
const PRI_BG     = { low:'rgba(107,114,128,.12)', medium:'rgba(56,189,248,.12)', high:'rgba(249,115,22,.12)', urgent:'rgba(248,113,113,.12)' }

const TABS = ['open','in_progress','completed','all']
const TAB_LABEL = { open:'Open', in_progress:'In Progress', completed:'Completed', all:'All' }

const BLANK = { title:'', description:'', eqId:'', status:'open', priority:'medium', assignedTo:'', dueDate:'', cost:'', notes:'' }

const fmtDate = d => d ? new Date(d + 'T12:00:00').toLocaleDateString(undefined, { month:'short', day:'numeric', year:'numeric' }) : '—'
const isOverdue = wo => wo.dueDate && wo.status !== 'completed' && wo.status !== 'cancelled' && new Date(wo.dueDate + 'T23:59:59') < new Date()

export default function WorkOrders() {
  const { workOrders, equipment, addWorkOrder, updateWorkOrder, deleteWorkOrder } = useStore()
  const { isForeman, isAdmin, profile } = useAuth()
  const toast = useToast()

  const [tab,   setTab]   = useState('open')
  const [modal, setModal] = useState(null)
  const [form,  setForm]  = useState(BLANK)

  const setF = (k, v) => setForm(f => ({ ...f, [k]: v }))

  const filtered = useMemo(() => {
    const list = tab === 'all' ? workOrders : workOrders.filter(w => w.status === tab)
    const priOrder = { urgent:0, high:1, medium:2, low:3 }
    return [...list].sort((a, b) => {
      const aO = isOverdue(a) ? 0 : 1
      const bO = isOverdue(b) ? 0 : 1
      if (aO !== bO) return aO - bO
      return (priOrder[a.priority] ?? 2) - (priOrder[b.priority] ?? 2)
    })
  }, [workOrders, tab])

  const openCount    = workOrders.filter(w => w.status === 'open').length
  const inProgCount  = workOrders.filter(w => w.status === 'in_progress').length
  const overdueCount = workOrders.filter(isOverdue).length
  const doneCount    = workOrders.filter(w => w.status === 'completed').length

  function openNew() {
    setForm({ ...BLANK })
    setModal('new')
  }

  function openEdit(wo) {
    setForm({
      title:       wo.title,
      description: wo.description ?? '',
      eqId:        wo.eqId ?? '',
      status:      wo.status,
      priority:    wo.priority,
      assignedTo:  wo.assignedTo ?? '',
      dueDate:     wo.dueDate ?? '',
      cost:        wo.cost != null ? String(wo.cost) : '',
      notes:       wo.notes ?? '',
    })
    setModal(wo)
  }

  function save() {
    if (!form.title.trim()) { toast('Title is required', 'error'); return }
    const data = {
      title:       form.title.trim(),
      description: form.description.trim() || null,
      eqId:        form.eqId || null,
      status:      form.status,
      priority:    form.priority,
      assignedTo:  form.assignedTo.trim() || null,
      dueDate:     form.dueDate || null,
      cost:        form.cost !== '' ? Number(form.cost) : null,
      notes:       form.notes.trim() || null,
    }
    if (modal === 'new') {
      addWorkOrder({ ...data, createdBy: profile?.full_name || profile?.email || null })
    } else {
      updateWorkOrder(modal.id, data)
    }
    setModal(null)
  }

  return (
    <div>
      {/* Header */}
      <div style={{ display:'flex', alignItems:'center', gap:12, marginBottom:18 }}>
        <div style={{ fontFamily:"'Syne',sans-serif", fontSize:16, fontWeight:700 }}>Work Orders</div>
        <div style={{ fontFamily:"'DM Mono',monospace", fontSize:10, color:'var(--t2)', background:'var(--s1)', border:'1px solid var(--brd)', borderRadius:20, padding:'2px 9px' }}>
          {workOrders.length} total
        </div>
        <div style={{ flex:1 }} />
        {isForeman && (
          <button className="btn btn-primary" style={{ fontSize:12 }} onClick={openNew}>
            ＋ New Work Order
          </button>
        )}
      </div>

      {/* KPI strip */}
      <div style={{ display:'grid', gridTemplateColumns:'repeat(4,1fr)', gap:12, marginBottom:20 }}>
        <KpiCard label="Open"        value={openCount}    color="var(--blu)" />
        <KpiCard label="In Progress" value={inProgCount}  color="var(--yel)" />
        <KpiCard label="Overdue"     value={overdueCount} color="var(--red)" />
        <KpiCard label="Completed"   value={doneCount}    color="var(--grn)" />
      </div>

      {/* Status tabs */}
      <div style={{ display:'flex', gap:2, marginBottom:14, borderBottom:'1px solid var(--brd)' }}>
        {TABS.map(t => {
          const count = t === 'all' ? workOrders.length : workOrders.filter(w => w.status === t).length
          const active = tab === t
          return (
            <button key={t} onClick={() => setTab(t)} style={{ background:'none', border:'none', borderBottom: active ? '2px solid var(--grn)' : '2px solid transparent', padding:'8px 14px', cursor:'pointer', fontSize:12, color: active ? 'var(--grn)' : 'var(--t1)', fontFamily:"'DM Mono',monospace", fontWeight: active ? 600 : 400, marginBottom:-1, transition:'all .15s' }}>
              {TAB_LABEL[t]}{count > 0 ? ` (${count})` : ''}
            </button>
          )
        })}
      </div>

      {/* Table */}
      {filtered.length === 0 ? (
        <div style={{ textAlign:'center', padding:'60px 0', color:'var(--t2)', fontFamily:"'DM Mono',monospace", fontSize:12 }}>
          {tab === 'all' ? 'No work orders yet. Create one to get started.' : `No ${TAB_LABEL[tab].toLowerCase()} work orders.`}
        </div>
      ) : (
        <div className="table-wrap">
          <table>
            <thead>
              <tr>
                <th style={{width:86}}>Priority</th>
                <th>Title</th>
                <th>Equipment</th>
                <th>Assigned To</th>
                <th>Due Date</th>
                <th>Status</th>
                {isForeman && <th style={{width:72}}></th>}
              </tr>
            </thead>
            <tbody>
              {filtered.map(wo => {
                const eq      = equipment.find(e => e.id === wo.eqId)
                const overdue = isOverdue(wo)
                return (
                  <tr key={wo.id} style={overdue ? { background:'rgba(248,113,113,.03)' } : {}}>
                    <td>
                      <span style={{ fontSize:10, fontFamily:"'DM Mono',monospace", fontWeight:700, padding:'2px 8px', borderRadius:20, background:PRI_BG[wo.priority], color:PRI_COLOR[wo.priority], border:`1px solid ${PRI_COLOR[wo.priority]}33`, whiteSpace:'nowrap' }}>
                        {PRI_LABELS[wo.priority]}
                      </span>
                    </td>
                    <td style={{ maxWidth:260 }}>
                      <div style={{ fontWeight:500, fontSize:13, color:'var(--t0)' }}>{wo.title}</div>
                      {wo.description && (
                        <div style={{ fontSize:11, color:'var(--t2)', marginTop:2, overflow:'hidden', textOverflow:'ellipsis', whiteSpace:'nowrap' }}>{wo.description}</div>
                      )}
                    </td>
                    <td>
                      {eq
                        ? <div><div style={{fontSize:13,fontWeight:500,color:'var(--t0)'}}>{eq.name}</div><div style={{fontSize:10,color:'var(--t2)',fontFamily:"'DM Mono',monospace"}}>{eq.assetId}</div></div>
                        : <span style={{color:'var(--t2)',fontSize:12}}>—</span>
                      }
                    </td>
                    <td style={{ fontSize:12, color:'var(--t1)' }}>{wo.assignedTo || '—'}</td>
                    <td style={{ whiteSpace:'nowrap' }}>
                      <div style={{ fontSize:11, fontFamily:"'DM Mono',monospace", color: overdue ? 'var(--red)' : 'var(--t1)' }}>{fmtDate(wo.dueDate)}</div>
                      {overdue && <div style={{ fontSize:9, color:'var(--red)', fontFamily:"'DM Mono',monospace", fontWeight:700, letterSpacing:.5 }}>OVERDUE</div>}
                    </td>
                    <td>
                      <span style={{ fontSize:10, fontFamily:"'DM Mono',monospace", fontWeight:700, padding:'2px 8px', borderRadius:20, background:STATUS_BG[wo.status], color:STATUS_COLOR[wo.status], border:`1px solid ${STATUS_COLOR[wo.status]}33`, whiteSpace:'nowrap' }}>
                        {STATUS_LABELS[wo.status]}
                      </span>
                    </td>
                    {isForeman && (
                      <td>
                        <div style={{ display:'flex', gap:4 }}>
                          <button className="btn btn-ghost btn-sm" onClick={() => openEdit(wo)} title="Edit">✏️</button>
                          {isAdmin && (
                            <button className="btn btn-danger btn-sm" title="Delete" onClick={() => { if (confirm('Delete this work order?')) deleteWorkOrder(wo.id) }}>✕</button>
                          )}
                        </div>
                      </td>
                    )}
                  </tr>
                )
              })}
            </tbody>
          </table>
        </div>
      )}

      {/* Modal */}
      {modal && (
        <div className="modal-backdrop" onClick={() => setModal(null)}>
          <div className="modal" onClick={e => e.stopPropagation()} style={{ maxWidth:540 }}>
            <div className="modal-header">
              <div className="modal-title">{modal === 'new' ? 'New Work Order' : 'Edit Work Order'}</div>
              <button className="modal-close" onClick={() => setModal(null)}>✕</button>
            </div>
            <div className="modal-body" style={{ display:'flex', flexDirection:'column', gap:14 }}>

              <div className="form-group">
                <label className="form-label">Title *</label>
                <input className="form-input" value={form.title} onChange={e => setF('title', e.target.value)} placeholder="e.g. Oil change — Mower #3" />
              </div>

              <div className="form-group">
                <label className="form-label">Description</label>
                <textarea className="form-input" rows={2} value={form.description} onChange={e => setF('description', e.target.value)} placeholder="What needs to be done…" style={{resize:'vertical'}} />
              </div>

              <div style={{ display:'grid', gridTemplateColumns:'1fr 1fr', gap:10 }}>
                <div className="form-group">
                  <label className="form-label">Equipment</label>
                  <select className="form-select" value={form.eqId} onChange={e => setF('eqId', e.target.value)}>
                    <option value="">— None —</option>
                    {[...equipment].sort((a,b) => a.name.localeCompare(b.name)).map(e => (
                      <option key={e.id} value={e.id}>{e.name}{e.assetId ? ` (${e.assetId})` : ''}</option>
                    ))}
                  </select>
                </div>
                <div className="form-group">
                  <label className="form-label">Priority</label>
                  <select className="form-select" value={form.priority} onChange={e => setF('priority', e.target.value)}>
                    <option value="low">Low</option>
                    <option value="medium">Medium</option>
                    <option value="high">High</option>
                    <option value="urgent">Urgent</option>
                  </select>
                </div>
              </div>

              <div style={{ display:'grid', gridTemplateColumns:'1fr 1fr', gap:10 }}>
                {modal !== 'new' && (
                  <div className="form-group">
                    <label className="form-label">Status</label>
                    <select className="form-select" value={form.status} onChange={e => setF('status', e.target.value)}>
                      <option value="open">Open</option>
                      <option value="in_progress">In Progress</option>
                      <option value="completed">Completed</option>
                      <option value="cancelled">Cancelled</option>
                    </select>
                  </div>
                )}
                <div className="form-group">
                  <label className="form-label">Assigned To</label>
                  <input className="form-input" value={form.assignedTo} onChange={e => setF('assignedTo', e.target.value)} placeholder="Name or crew" />
                </div>
              </div>

              <div style={{ display:'grid', gridTemplateColumns:'1fr 1fr', gap:10 }}>
                <div className="form-group">
                  <label className="form-label">Due Date</label>
                  <input className="form-input" type="date" value={form.dueDate} onChange={e => setF('dueDate', e.target.value)} />
                </div>
                <div className="form-group">
                  <label className="form-label">Est. Cost ($)</label>
                  <input className="form-input" type="number" min="0" step="0.01" value={form.cost} onChange={e => setF('cost', e.target.value)} placeholder="0.00" />
                </div>
              </div>

              <div className="form-group">
                <label className="form-label">Notes</label>
                <textarea className="form-input" rows={2} value={form.notes} onChange={e => setF('notes', e.target.value)} placeholder="Additional notes…" style={{resize:'vertical'}} />
              </div>

            </div>
            <div className="modal-footer">
              <button className="btn btn-secondary" onClick={() => setModal(null)}>Cancel</button>
              <button className="btn btn-primary" onClick={save}>{modal === 'new' ? 'Create' : 'Save Changes'}</button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}

function KpiCard({ label, value, color }) {
  return (
    <div style={{ background:'var(--s1)', border:'1px solid var(--brd)', borderRadius:10, padding:'14px 18px' }}>
      <div style={{ fontSize:10, fontFamily:"'DM Mono',monospace", color:'var(--t2)', letterSpacing:1, textTransform:'uppercase', marginBottom:6 }}>{label}</div>
      <div style={{ fontSize:26, fontWeight:700, fontFamily:"'Syne',sans-serif", color: color ?? 'var(--t0)', letterSpacing:'-.5px' }}>{value}</div>
    </div>
  )
}
