import { useState, useRef } from 'react'
import { supabase } from '../lib/supabase.js'
import { useStore } from '../store/useStore.js'
import { useToast } from '../components/Toast.jsx'
import { useAuth } from '../context/AuthContext.jsx'
import Modal from '../components/Modal.jsx'
import ConfirmModal from '../components/ConfirmModal.jsx'
import {
  equipmentMaintStatus, getNextTask, calcNext, taskStatus, dueSummary,
  fmtDate, MAINT_ICONS, FREQ_LABELS, FREQ_COLORS, STATUS_LABELS, STATUS_STYLES,
} from '../utils/maintenance.js'

const BLANK_EQ = { name:'',assetId:'',category:'',status:'operational',make:'',model:'',year:'',serial:'',plate:'',color:'',value:'',purchDate:'',insurance:'',warranty:'',hours:'',fuel:'',assigned:'',location:'',notes:'',tags:'' }
const BLANK_MT = { name:'',type:'oil',freq:'monthly',lastDate:'',lastHours:'',intHours:'',notes:'',estCost:'' }
const BLANK_HR = { val:'', note:'' }
const BLANK_CM = { date: new Date().toISOString().slice(0,10), hours:'', cost:'', tech:'', notes:'' }
const BLANK_FL = { date: new Date().toISOString().slice(0,10), gallons:'', priceGal:'', total:'', hours:'', filledBy:'', notes:'' }

export default function Equipment({ search, openId, startAdd }) {
  const store  = useStore()
  const toast  = useToast()
  const imgRef = useRef()
  const { isAdmin, isForeman } = useAuth()

  const [view,         setView]         = useState('grid')
  const [catFilter,    setCatFilter]    = useState('all')
  const [statusFilter, setStatusFilter] = useState('all')
  const [sort,         setSort]         = useState('name')
  const [detailId,     setDetailId]     = useState(openId ?? null)
  const [eqOpen,       setEqOpen]       = useState(startAdd ?? false)
  const [editId,       setEditId]       = useState(null)
  const [imgData,      setImgData]      = useState(null)
  const [imgUploading, setImgUploading] = useState(false)
  const [eqForm,       setEqForm]       = useState(BLANK_EQ)
  const [mtOpen,       setMtOpen]       = useState(false)
  const [mtEditId,     setMtEditId]     = useState(null)
  const [mtEqId,       setMtEqId]       = useState(null)
  const [mtForm,       setMtForm]       = useState(BLANK_MT)
  const [hrOpen,       setHrOpen]       = useState(false)
  const [hrForm,       setHrForm]       = useState(BLANK_HR)
  const [cmOpen,       setCmOpen]       = useState(false)
  const [cmMaintId,    setCmMaintId]    = useState(null)
  const [cmForm,       setCmForm]       = useState(BLANK_CM)
  const [flOpen,       setFlOpen]       = useState(false)
  const [flForm,       setFlForm]       = useState(BLANK_FL)
  const [confirm,      setConfirm]      = useState({ open:false })

  const { equipment, maintenance, categories, settings, fuelLog, addFuelEntry, deleteFuelEntry } = store
  const catMap = Object.fromEntries(categories.map(c => [c.id, c]))
  const getCat = id => catMap[id] ?? { name:'Uncategorized', emoji:'🔧', color:'#555' }
  const usedCats = [...new Set(equipment.map(e => e.category).filter(Boolean))]

  // ── Filter / sort ──
  let list = [...equipment]
  if (search) {
    const q = search.toLowerCase()
    list = list.filter(e =>
      e.name.toLowerCase().includes(q) ||
      (e.assetId ?? '').toLowerCase().includes(q) ||
      (e.make ?? '').toLowerCase().includes(q) ||
      (e.model ?? '').toLowerCase().includes(q) ||
      (e.serial ?? '').toLowerCase().includes(q)
    )
  }
  if (catFilter !== 'all') list = list.filter(e => e.category === catFilter)
  if (statusFilter !== 'all') list = list.filter(e => e.status === statusFilter)
  list.sort((a, b) => {
    if (sort === 'id') return (a.assetId ?? '').localeCompare(b.assetId ?? '')
    if (sort === 'maint') {
      const o = { overdue:0, due:1, ok:2, none:3 }
      return (o[equipmentMaintStatus(a, maintenance, settings)] ?? 3) - (o[equipmentMaintStatus(b, maintenance, settings)] ?? 3)
    }
    if (sort === 'value') return (b.value ?? 0) - (a.value ?? 0)
    if (sort === 'hours') return (b.hours ?? 0) - (a.hours ?? 0)
    return a.name.localeCompare(b.name)
  })

  // ── Equipment CRUD ──
  function openAdd() {
    setEditId(null); setEqForm(BLANK_EQ); setImgData(null); setEqOpen(true)
  }
  function openEdit(eq) {
    setEditId(eq.id)
    setEqForm({ name:eq.name, assetId:eq.assetId??'', category:eq.category??'', status:eq.status??'operational', make:eq.make??'', model:eq.model??'', year:eq.year??'', serial:eq.serial??'', plate:eq.plate??'', color:eq.color??'', value:eq.value??'', purchDate:eq.purchDate??'', insurance:eq.insurance??'', warranty:eq.warranty??'', hours:eq.hours??'', fuel:eq.fuel??'', assigned:eq.assigned??'', location:eq.location??'', notes:eq.notes??'', tags:(eq.tags??[]).join(', ') })
    setImgData(eq.img ?? null)
    setEqOpen(true)
  }
  function saveEq() {
    if (!eqForm.name.trim()) { toast('Equipment name required', 'error'); return }
    const payload = { ...eqForm, year:eqForm.year?parseInt(eqForm.year):null, value:parseFloat(eqForm.value)||0, hours:eqForm.hours!==''?parseFloat(eqForm.hours):null, tags:eqForm.tags.split(',').map(t=>t.trim()).filter(Boolean), img:imgData, assetId:eqForm.assetId.trim()||`EQ-${1000+equipment.length+1}` }
    if (editId) { store.updateEquipment(editId, payload); toast('Equipment updated','success') }
    else { store.addEquipment(payload); toast('Equipment added!','success') }
    setEqOpen(false)
  }

  // ── Maintenance CRUD ──
  function openAddMaint(eqId) {
    setMtEditId(null); setMtEqId(eqId); setMtForm(BLANK_MT); setMtOpen(true)
  }
  function openEditMaint(m) {
    setMtEditId(m.id); setMtEqId(m.eqId)
    setMtForm({ name:m.name, type:m.type??'oil', freq:m.freq??'monthly', lastDate:m.lastDate??'', lastHours:m.lastHours??'', intHours:m.intHours??'', notes:m.notes??'', estCost:m.estCost??'' })
    setMtOpen(true)
  }
  function saveMaint() {
    if (!mtForm.name.trim()) { toast('Task name required','error'); return }
    const payload = { eqId:mtEqId, name:mtForm.name.trim(), type:mtForm.type, freq:mtForm.freq, lastDate:mtForm.lastDate||null, lastHours:mtForm.lastHours?parseFloat(mtForm.lastHours):null, intHours:mtForm.freq==='hours'?(parseInt(mtForm.intHours)||null):null, notes:mtForm.notes.trim(), estCost:mtForm.estCost?parseFloat(mtForm.estCost):null }
    if (mtEditId) { store.updateMaintTask(mtEditId, payload); toast('Task updated','success') }
    else { store.addMaintTask(payload); toast('Task added!','success') }
    setMtOpen(false)
  }

  // ── Hours ──
  function openHours(eq) {
    setHrForm({ val:eq.hours??'', note:'' }); setHrOpen(true)
  }
  function saveHours() {
    const eq = equipment.find(e => e.id === detailId)
    const n = parseFloat(hrForm.val)
    if (isNaN(n)) { toast('Enter valid hours','error'); return }
    if (n < (eq?.hours??0)) { toast('Cannot be less than current hours','error'); return }
    store.logHours(detailId, n, hrForm.note)
    setHrOpen(false); toast(`Hours updated: ${n}h`,'success')
  }

  // ── Complete maintenance ──
  function openComplete(m) {
    const eq = equipment.find(e => e.id === m.eqId)
    setCmMaintId(m.id); setCmForm({ date:new Date().toISOString().slice(0,10), hours:eq?.hours??'', cost:m.estCost??'', tech:'', notes:'' }); setCmOpen(true)
  }
  function completeTask() {
    store.completeMaintTask(cmMaintId, { ...cmForm, hours:cmForm.hours?parseFloat(cmForm.hours):null, cost:cmForm.cost?parseFloat(cmForm.cost):null })
    setCmOpen(false); toast('✅ Marked complete!','success')
  }

  // ── Fuel ──
  function openFuel(eq) {
    setFlForm({ ...BLANK_FL, hours: eq.hours ?? '', date: new Date().toISOString().slice(0,10) })
    setFlOpen(true)
  }
  function saveFuel() {
    if (!flForm.gallons || isNaN(parseFloat(flForm.gallons))) { toast('Gallons required', 'error'); return }
    const total = flForm.total
      ? parseFloat(flForm.total)
      : (flForm.priceGal && flForm.gallons ? parseFloat(flForm.priceGal) * parseFloat(flForm.gallons) : null)
    addFuelEntry({
      eqId:     detailId,
      date:     flForm.date,
      gallons:  parseFloat(flForm.gallons),
      priceGal: flForm.priceGal ? parseFloat(flForm.priceGal) : null,
      total,
      hours:    flForm.hours    ? parseFloat(flForm.hours)    : null,
      filledBy: flForm.filledBy || null,
      notes:    flForm.notes    || null,
    })
    setFlOpen(false)
    toast('Fuel logged', 'success')
  }

  // ── Image ──
  async function handleImg(e) {
    const file = e.target.files[0]
    if (!file) return
    setImgUploading(true)
    try {
      const ext  = file.name.split('.').pop().toLowerCase()
      const path = `${crypto.randomUUID()}.${ext}`
      const { error } = await supabase.storage.from('equipment-photos').upload(path, file)
      if (error) throw error
      const { data: { publicUrl } } = supabase.storage.from('equipment-photos').getPublicUrl(path)
      setImgData(publicUrl)
    } catch {
      toast('Photo upload failed', 'error')
    } finally {
      setImgUploading(false)
    }
  }

  const detailEq    = equipment.find(e => e.id === detailId)
  const detailTasks = detailEq ? maintenance.filter(m => m.eqId === detailEq.id) : []

  return (
    <div>
      {/* Toolbar */}
      <div className="toolbar">
        <div className="filter-group">
          <button className={`filter-btn${catFilter==='all'?' active':''}`} onClick={() => setCatFilter('all')}>All</button>
          {categories.filter(c => usedCats.includes(c.id)).map(c => (
            <button key={c.id} className={`filter-btn${catFilter===c.id?' active':''}`} onClick={() => setCatFilter(c.id)}>{c.emoji} {c.name}</button>
          ))}
        </div>
        <div className="filter-group">
          {['all','operational','maintenance','repair','storage'].map(s => (
            <button key={s} className={`filter-btn${statusFilter===s?' active':''}`} onClick={() => setStatusFilter(s)}>
              {s === 'all' ? 'All Status' : STATUS_LABELS[s]}
            </button>
          ))}
        </div>
        <div className="spacer" />
        <select className="sort-select" value={sort} onChange={e => setSort(e.target.value)}>
          <option value="name">Sort: Name</option>
          <option value="id">Asset ID</option>
          <option value="maint">Maintenance Due</option>
          <option value="value">Value: High→Low</option>
          <option value="hours">Hours</option>
        </select>
        <div className="view-toggle">
          <button className={`view-btn${view==='grid'?' active':''}`} onClick={() => setView('grid')}>⊞</button>
          <button className={`view-btn${view==='list'?' active':''}`} onClick={() => setView('list')}>≡</button>
        </div>
      </div>

      {/* Content */}
      {list.length === 0
        ? <div className="empty-state"><div className="empty-icon">🚜</div><div className="empty-title">No equipment found</div><div className="empty-sub">Add your first piece of equipment to get started</div><button className="btn btn-primary" onClick={openAdd}>＋ Add Equipment</button></div>
        : view === 'grid'
          ? <div className="eq-grid">{list.map(eq => <EqCard key={eq.id} eq={eq} cat={getCat(eq.category)} maintenance={maintenance} settings={settings} onClick={() => setDetailId(eq.id)} />)}</div>
          : <EqTable list={list} getCat={getCat} maintenance={maintenance} settings={settings} onOpen={id => setDetailId(id)} />
      }

      {/* ── DETAIL MODAL ── */}
      <Modal open={!!detailEq} onClose={() => setDetailId(null)} title={detailEq ? `${getCat(detailEq.category).emoji} ${detailEq.name}` : ''} size="lg"
        footer={isAdmin && <button className="btn btn-danger btn-sm" onClick={() => setConfirm({ open:true, title:'Delete Equipment', message:`Delete "${detailEq?.name}"? All maintenance tasks will also be removed.`, onOk:() => { store.deleteEquipment(detailEq.id); setDetailId(null); toast('Equipment deleted','info') } })}>🗑 Delete Equipment</button>}
      >
        {detailEq && <>
          <div style={{ display:'flex', gap:8, marginBottom:16, flexWrap:'wrap' }}>
            {isForeman && <button className="btn btn-ghost btn-sm" onClick={() => { setDetailId(null); openEdit(detailEq) }}>✏️ Edit</button>}
            {isForeman && <button className="btn btn-orange btn-sm" onClick={() => openAddMaint(detailEq.id)}>＋ Task</button>}
            <button className="btn btn-blue btn-sm" onClick={() => openHours(detailEq)}>⏱ Hours</button>
            {detailEq.fuel && detailEq.fuel !== 'manual' && detailEq.fuel !== 'electric' && (
              <button className="btn btn-ghost btn-sm" onClick={() => openFuel(detailEq)}>⛽ Log Fuel</button>
            )}
          </div>
          <DetailBody eq={detailEq} cat={getCat(detailEq.category)} tasks={detailTasks} settings={settings}
            fuelLog={fuelLog.filter(f => f.eqId === detailEq.id)}
            onEditMaint={openEditMaint}
            onDeleteMaint={m => setConfirm({ open:true, title:'Delete Task', message:`Remove "${m.name}"?`, onOk:() => { store.deleteMaintTask(m.id); toast('Task removed','info') } })}
            onDeleteFuel={id => setConfirm({ open:true, title:'Delete Fuel Entry', message:'Remove this fuel log entry?', onOk:() => deleteFuelEntry(id) })}
            onComplete={openComplete}
            isAdmin={isAdmin} isForeman={isForeman}
          />
        </>}
      </Modal>

      {/* ── ADD/EDIT EQUIPMENT ── */}
      <Modal open={eqOpen} onClose={() => setEqOpen(false)} title={editId ? '✏️ Edit Equipment' : '🚜 Add Equipment'} size="lg"
        footer={<><button className="btn btn-ghost" onClick={() => setEqOpen(false)}>Cancel</button><button className="btn btn-primary" onClick={saveEq}>Save Equipment</button></>}
      >
        <EqForm form={eqForm} setF={(k,v) => setEqForm(f=>({...f,[k]:v}))} imgData={imgData} setImgData={setImgData} imgRef={imgRef} handleImg={handleImg} categories={categories} imgUploading={imgUploading} />
      </Modal>

      {/* ── MAINTENANCE TASK ── */}
      <Modal open={mtOpen} onClose={() => setMtOpen(false)} title={mtEditId ? '✏️ Edit Task' : '🔧 Add Maintenance Task'} size="sm"
        footer={<><button className="btn btn-ghost" onClick={() => setMtOpen(false)}>Cancel</button><button className="btn btn-primary" onClick={saveMaint}>Save Task</button></>}
      >
        {mtEqId && <div style={{ fontSize:12, color:'var(--grn)', fontFamily:"'DM Mono',monospace", marginBottom:14 }}>For: {equipment.find(e=>e.id===mtEqId)?.name}</div>}
        <MaintForm form={mtForm} setF={(k,v) => setMtForm(f=>({...f,[k]:v}))} />
      </Modal>

      {/* ── LOG HOURS ── */}
      <Modal open={hrOpen} onClose={() => setHrOpen(false)} title="⏱ Log Hours" size="sm"
        footer={<><button className="btn btn-ghost" onClick={() => setHrOpen(false)}>Cancel</button><button className="btn btn-primary" onClick={saveHours}>Update Hours</button></>}
      >
        {detailEq && <>
          <div className="hours-display">
            <div style={{ fontSize:12, color:'var(--t1)', marginBottom:6 }}>{detailEq.name}</div>
            <div className="hours-big">{detailEq.hours ?? 0}</div>
            <div className="hours-label">current hours</div>
          </div>
          <div className="form-grid">
            <FG label="New Total Hours *" full><input className="form-input" type="number" min="0" placeholder="Updated reading" value={hrForm.val} onChange={e => setHrForm(f=>({...f,val:e.target.value}))} /></FG>
            <FG label="Notes" full><input className="form-input" type="text" placeholder="End of day, Job Site A…" value={hrForm.note} onChange={e => setHrForm(f=>({...f,note:e.target.value}))} /></FG>
          </div>
        </>}
      </Modal>

      {/* ── COMPLETE MAINT ── */}
      <Modal open={cmOpen} onClose={() => setCmOpen(false)} title="✅ Complete Maintenance" size="sm"
        footer={<><button className="btn btn-ghost" onClick={() => setCmOpen(false)}>Cancel</button><button className="btn btn-primary" onClick={completeTask}>Mark Complete</button></>}
      >
        {cmMaintId && <div style={{ padding:'10px 12px', background:'var(--s1)', borderRadius:'var(--r)', marginBottom:16, fontSize:13, color:'var(--t1)' }}>{maintenance.find(m=>m.id===cmMaintId)?.name}</div>}
        <div className="form-grid">
          <FG label="Completed Date"><input className="form-input" type="date" value={cmForm.date} onChange={e => setCmForm(f=>({...f,date:e.target.value}))} /></FG>
          <FG label="Hours at Completion"><input className="form-input" type="number" min="0" value={cmForm.hours} onChange={e => setCmForm(f=>({...f,hours:e.target.value}))} /></FG>
          <FG label="Actual Cost ($)" full><div className="input-prefix"><span className="prefix-symbol">$</span><input className="form-input" type="number" min="0" step="0.01" value={cmForm.cost} onChange={e => setCmForm(f=>({...f,cost:e.target.value}))} /></div></FG>
          <FG label="Done By" full><input className="form-input" type="text" placeholder="Name or shop" value={cmForm.tech} onChange={e => setCmForm(f=>({...f,tech:e.target.value}))} /></FG>
          <FG label="Notes / Parts Used" full><textarea className="form-textarea" value={cmForm.notes} onChange={e => setCmForm(f=>({...f,notes:e.target.value}))} /></FG>
        </div>
      </Modal>

      {/* ── LOG FUEL ── */}
      <Modal open={flOpen} onClose={() => setFlOpen(false)} title="⛽ Log Fuel" size="sm"
        footer={<><button className="btn btn-ghost" onClick={() => setFlOpen(false)}>Cancel</button><button className="btn btn-primary" onClick={saveFuel}>Save Entry</button></>}
      >
        {detailEq && <div style={{ fontSize:12, color:'var(--grn)', fontFamily:"'DM Mono',monospace", marginBottom:14 }}>{detailEq.name} · {detailEq.fuel}</div>}
        <div className="form-grid">
          <FG label="Date"><input className="form-input" type="date" value={flForm.date} onChange={e=>setFlForm(f=>({...f,date:e.target.value}))}/></FG>
          <FG label="Gallons *"><input className="form-input" type="number" min="0" step="0.01" placeholder="0.00" value={flForm.gallons} onChange={e=>setFlForm(f=>({...f,gallons:e.target.value}))}/></FG>
          <FG label="Price / Gallon ($)"><div className="input-prefix"><span className="prefix-symbol">$</span><input className="form-input" type="number" min="0" step="0.01" placeholder="0.00" value={flForm.priceGal} onChange={e=>setFlForm(f=>({...f,priceGal:e.target.value}))}/></div></FG>
          <FG label="Total Cost ($)"><div className="input-prefix"><span className="prefix-symbol">$</span><input className="form-input" type="number" min="0" step="0.01" placeholder="Auto from price×gal" value={flForm.total} onChange={e=>setFlForm(f=>({...f,total:e.target.value}))}/></div></FG>
          <FG label="Hours at Fill"><input className="form-input" type="number" min="0" placeholder="Current hours" value={flForm.hours} onChange={e=>setFlForm(f=>({...f,hours:e.target.value}))}/></FG>
          <FG label="Filled By"><input className="form-input" type="text" placeholder="Name" value={flForm.filledBy} onChange={e=>setFlForm(f=>({...f,filledBy:e.target.value}))}/></FG>
          <FG label="Notes" full><input className="form-input" type="text" placeholder="Station, card, notes…" value={flForm.notes} onChange={e=>setFlForm(f=>({...f,notes:e.target.value}))}/></FG>
        </div>
      </Modal>

      <ConfirmModal open={confirm.open} onClose={() => setConfirm({open:false})} onConfirm={confirm.onOk} title={confirm.title} message={confirm.message} />
    </div>
  )
}

// ── Card ──
function EqCard({ eq, cat, maintenance, settings, onClick }) {
  const ms = equipmentMaintStatus(eq, maintenance, settings)
  const nt = getNextTask(eq, maintenance, settings)
  let nextLabel = 'No tasks', nextColor = 'var(--t2)'
  if (nt) {
    const n = calcNext(nt, eq, settings)
    const st = taskStatus(nt, eq, settings)
    const { label, color } = dueSummary(n, st)
    nextLabel = '🔧 ' + label; nextColor = color
  }
  const ss = STATUS_STYLES[eq.status] ?? STATUS_STYLES.operational

  return (
    <div className={`eq-card${ms==='overdue'?' maint-overdue':ms==='due'?' maint-due':''}${eq.status==='storage'||eq.status==='retired'?' offline':''}`} onClick={onClick}>
      <div className="card-photo">
        {eq.img ? <img src={eq.img} alt={eq.name} /> : <span className="placeholder">{cat.emoji}</span>}
        <span className="status-pill" style={{ background:ss.bg, color:ss.color, border:`1px solid ${ss.border}` }}>{STATUS_LABELS[eq.status]}</span>
        {(ms==='overdue'||ms==='due') && (
          <span className="maint-pill" style={{ background:ms==='overdue'?'rgba(248,113,113,.28)':'rgba(251,191,36,.28)', color:ms==='overdue'?'var(--red)':'var(--yel)', border:`1px solid ${ms==='overdue'?'rgba(248,113,113,.4)':'rgba(251,191,36,.4)'}` }}>
            {ms==='overdue'?'⚠ OVERDUE':'🔧 DUE'}
          </span>
        )}
      </div>
      <div className="card-body">
        <div className="card-category" style={{ color:cat.color }}>{cat.name}</div>
        <div className="card-name" title={eq.name}>{eq.name}</div>
        {(eq.make||eq.model) && <div className="card-row"><span className="card-row-label">Make/Model</span><span className="card-row-val">{[eq.make,eq.model].filter(Boolean).join(' ')}</span></div>}
        {eq.year && <div className="card-row"><span className="card-row-label">Year</span><span className="card-row-val">{eq.year}</span></div>}
        {eq.hours!=null && <div className="card-row"><span className="card-row-label">Hours</span><span className="hours-badge">⏱ {eq.hours}h</span></div>}
        {eq.assigned && <div className="card-row"><span className="card-row-label">Assigned</span><span className="card-row-val">{eq.assigned}</span></div>}
      </div>
      <div className="card-footer">
        <span className="card-asset-id">{eq.assetId}</span>
        <span className="card-next-maint" style={{ color:nextColor }}>{nextLabel}</span>
      </div>
    </div>
  )
}

// ── Table ──
function EqTable({ list, getCat, maintenance, settings, onOpen }) {
  return (
    <div className="table-wrap table-scroll">
      <table>
        <thead><tr>
          <th style={{width:44}}></th><th>Name / Asset ID</th><th>Make / Model</th>
          <th>Category</th><th>Status</th><th>Hours</th>
          <th>Next Maint.</th><th>Location</th><th>Value</th>
        </tr></thead>
        <tbody>
          {list.map(eq => {
            const cat = getCat(eq.category)
            const nt  = getNextTask(eq, maintenance, settings)
            let nextLabel='—', nextColor='var(--t2)'
            if (nt) { const n=calcNext(nt,eq,settings); const st=taskStatus(nt,eq,settings); const {label,color}=dueSummary(n,st); nextLabel=label; nextColor=color }
            const ss = STATUS_STYLES[eq.status] ?? STATUS_STYLES.operational
            return (
              <tr key={eq.id} onClick={() => onOpen(eq.id)}>
                <td><div className="td-thumb">{eq.img?<img src={eq.img} alt=""/>:cat.emoji}</div></td>
                <td><div style={{fontWeight:500}}>{eq.name}</div><div className="td-mono" style={{color:'var(--t2)',fontSize:10}}>{eq.assetId}</div></td>
                <td className="td-mono">{[eq.make,eq.model].filter(Boolean).join(' ')||'—'}</td>
                <td><span className="chip" style={{background:cat.color+'22',color:cat.color}}>{cat.emoji} {cat.name}</span></td>
                <td><span style={{...pillStyle(ss),fontSize:10,fontFamily:"'DM Mono',monospace",fontWeight:700,padding:'2px 8px',borderRadius:20}}>{STATUS_LABELS[eq.status]}</span></td>
                <td>{eq.hours!=null?<span className="hours-badge">⏱ {eq.hours}h</span>:'—'}</td>
                <td className="td-mono" style={{color:nextColor}}>{nextLabel}</td>
                <td style={{fontSize:12,color:'var(--t1)'}}>{eq.location||'—'}</td>
                <td className="td-mono" style={{color:'var(--orn)'}}>{eq.value?'$'+eq.value.toLocaleString():'—'}</td>
              </tr>
            )
          })}
        </tbody>
      </table>
    </div>
  )
}

function pillStyle(ss) { return { background:ss.bg, color:ss.color, border:`1px solid ${ss.border}` } }

// ── Detail body ──
function DetailBody({ eq, cat, tasks, settings, fuelLog, onEditMaint, onDeleteMaint, onDeleteFuel, onComplete, isAdmin, isForeman }) {
  const ss = STATUS_STYLES[eq.status] ?? STATUS_STYLES.operational
  return (
    <>
      <div className="detail-hero">
        <div className="detail-photo">{eq.img?<img src={eq.img} alt={eq.name}/>:<span style={{opacity:.25,fontSize:48}}>{cat.emoji}</span>}</div>
        <div>
          <div style={{fontSize:10,fontFamily:"'DM Mono',monospace",color:cat.color,textTransform:'uppercase',letterSpacing:1}}>{cat.name}</div>
          <div style={{fontFamily:"'Syne',sans-serif",fontSize:20,fontWeight:700,margin:'4px 0 8px'}}>{eq.name}</div>
          <div style={{display:'flex',flexWrap:'wrap',gap:7,marginBottom:10}}>
            <span style={{...pillStyle(ss),fontSize:10,fontFamily:"'DM Mono',monospace",fontWeight:700,padding:'2px 8px',borderRadius:20}}>{STATUS_LABELS[eq.status]}</span>
            {eq.fuel&&<span className="chip" style={{background:'var(--ornd)',color:'var(--orn)',border:'1px solid rgba(249,115,22,.2)'}}>⛽ {eq.fuel}</span>}
            {(eq.tags??[]).map(t=><span key={t} className="chip" style={{background:'var(--s2)',color:'var(--t1)'}}>{t}</span>)}
          </div>
          {eq.hours!=null&&<div className="hours-badge" style={{marginBottom:8,display:'inline-flex'}}>⏱ {eq.hours} hours</div>}
          {eq.assigned&&<div style={{fontSize:12,color:'var(--t1)',marginBottom:3}}>👤 Assigned: <strong style={{color:'var(--t0)'}}>{eq.assigned}</strong></div>}
          {eq.location&&<div style={{fontSize:12,color:'var(--t1)',marginBottom:3}}>📍 Location: <strong style={{color:'var(--t0)'}}>{eq.location}</strong></div>}
          {eq.notes&&<div style={{fontSize:12,color:'var(--t1)',marginTop:8,lineHeight:1.5}}>{eq.notes}</div>}
        </div>
      </div>

      <div className="detail-meta-grid">
        {eq.assetId&&<MetaBox label="Asset ID" value={eq.assetId}/>}
        {(eq.make||eq.model)&&<MetaBox label="Make / Model" value={[eq.make,eq.model].filter(Boolean).join(' ')} sub={eq.year}/>}
        {eq.serial&&<MetaBox label="Serial / VIN" value={eq.serial} small/>}
        {eq.plate&&<MetaBox label="License Plate" value={eq.plate}/>}
        {eq.value>0&&<MetaBox label="Value" value={'$'+eq.value.toLocaleString()} color="var(--orn)"/>}
        {eq.purchDate&&<MetaBox label="Purchased" value={fmtDate(eq.purchDate)} small/>}
        {eq.warranty&&<MetaBox label="Warranty" value={fmtDate(eq.warranty)} small color={new Date(eq.warranty)<new Date()?'var(--red)':'var(--grn)'} sub={new Date(eq.warranty)<new Date()?'Expired':'Active'}/>}
        {eq.insurance&&<MetaBox label="Insurance" value={eq.insurance} small/>}
      </div>

      <div>
        <div style={{fontFamily:"'Syne',sans-serif",fontSize:14,fontWeight:600,marginBottom:12,display:'flex',alignItems:'center',gap:8}}>
          🔧 Maintenance Schedule
          <span style={{fontSize:12,color:'var(--t2)',fontWeight:400,fontFamily:"'DM Mono',monospace"}}>({tasks.length} tasks)</span>
        </div>
        {tasks.length===0
          ? <div style={{textAlign:'center',padding:24,background:'var(--s1)',borderRadius:'var(--r)',border:'1px dashed var(--brd2)'}}><div style={{fontSize:26,marginBottom:8}}>🔧</div><div style={{fontSize:13,color:'var(--t1)'}}>No maintenance tasks yet</div><div style={{fontSize:12,color:'var(--t2)',marginTop:4}}>Click "+ Task" above to add routines</div></div>
          : <div className="maint-list">
              {tasks.map(m => {
                const n  = calcNext(m, eq, settings)
                const st = taskStatus(m, eq, settings)
                const { label, color } = dueSummary(n, st)
                const fc = FREQ_COLORS[m.freq] ?? { bg:'#222', color:'#888' }
                return (
                  <div key={m.id} className={`maint-item${st==='overdue'?' is-overdue':st==='due'?' is-due':''}`}>
                    <span className="maint-icon">{MAINT_ICONS[m.type]??'🔧'}</span>
                    <div className="maint-info">
                      <div className="maint-name">{m.name}</div>
                      <div className="maint-detail">
                        <span className="freq-badge" style={{background:fc.bg,color:fc.color,marginRight:6}}>{FREQ_LABELS[m.freq]}</span>
                        Last: {m.lastDate?fmtDate(m.lastDate):'Never'}
                        {m.estCost?` · Est. $${m.estCost}`:''}
                      </div>
                      {n&&<div className="prog-track" style={{maxWidth:180}}><div className="prog-fill" style={{width:`${n.progress}%`,background:color}}/></div>}
                    </div>
                    <div className="maint-due-label" style={{color}}>{label}</div>
                    <div className="maint-actions">
                      <button className="btn btn-primary btn-sm" onClick={()=>onComplete(m)}>✓ Done</button>
                      {isForeman && <button className="btn btn-ghost btn-sm" onClick={()=>onEditMaint(m)}>✏️</button>}
                      {isForeman && <button className="btn btn-danger btn-sm" onClick={()=>onDeleteMaint(m)}>✕</button>}
                    </div>
                  </div>
                )
              })}
            </div>
        }
      </div>

      {fuelLog.length > 0 && (
        <div style={{ marginTop:24 }}>
          <div style={{ fontFamily:"'Syne',sans-serif", fontSize:14, fontWeight:600, marginBottom:12, display:'flex', alignItems:'center', gap:8 }}>
            ⛽ Fuel History
            <span style={{ fontSize:12, color:'var(--t2)', fontWeight:400, fontFamily:"'DM Mono',monospace" }}>
              ({fuelLog.length} fills · {fuelLog.reduce((s,f)=>s+(f.gallons??0),0).toFixed(1)} gal total
              {fuelLog.some(f=>f.total) ? ` · $${fuelLog.reduce((s,f)=>s+(f.total??0),0).toFixed(2)} spent` : ''})
            </span>
          </div>
          <div className="table-wrap">
            <table>
              <thead><tr><th>Date</th><th>Gallons</th><th>$/Gal</th><th>Total</th><th>Hours</th><th>Filled By</th>{isForeman&&<th></th>}</tr></thead>
              <tbody>
                {fuelLog.map(f => (
                  <tr key={f.id}>
                    <td className="td-mono" style={{fontSize:12}}>{f.date}</td>
                    <td className="td-mono">{f.gallons} gal</td>
                    <td className="td-mono" style={{color:'var(--t1)'}}>{f.priceGal ? '$'+Number(f.priceGal).toFixed(3) : '—'}</td>
                    <td className="td-mono" style={{color:'var(--orn)'}}>{f.total ? '$'+Number(f.total).toFixed(2) : '—'}</td>
                    <td className="td-mono" style={{color:'var(--t1)'}}>{f.hours ?? '—'}</td>
                    <td style={{fontSize:12,color:'var(--t1)'}}>{f.filledBy || '—'}</td>
                    {isForeman && <td><button className="btn btn-danger btn-sm" style={{padding:'2px 8px',fontSize:11}} onClick={()=>onDeleteFuel(f.id)}>✕</button></td>}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </>
  )
}

function MetaBox({ label, value, sub, small, color }) {
  return (
    <div className="dmb">
      <div className="dmb-label">{label}</div>
      <div className="dmb-value" style={{fontSize:small?12:15,color:color??'var(--t0)'}}>{value}</div>
      {sub&&<div className="dmb-sub">{sub}</div>}
    </div>
  )
}

// ── Eq Form ──
function EqForm({ form, setF, imgData, setImgData, imgRef, handleImg, categories, imgUploading }) {
  return (
    <div className="form-grid">
      <div className="form-section full">Photo</div>
      <div className="form-group full">
        {imgData
          ? <div className="img-preview"><img src={imgData} alt="preview"/><div className="img-preview-overlay"><button className="btn btn-ghost btn-sm" onClick={()=>imgRef.current?.click()}>Change</button><button className="btn btn-danger btn-sm" onClick={()=>setImgData(null)}>Remove</button></div></div>
          : <div className="upload-zone" onClick={()=>!imgUploading&&imgRef.current?.click()} style={{opacity:imgUploading?.6:1,cursor:imgUploading?'wait':'pointer'}}>
              <div className="upload-icon">{imgUploading?'⏳':'📷'}</div>
              <p>{imgUploading?'Uploading…':'Click to upload photo'}</p>
              <small>PNG, JPG, WEBP</small>
            </div>
        }
        <input ref={imgRef} type="file" accept="image/*" style={{display:'none'}} onChange={handleImg}/>
      </div>
      <div className="form-section full">Identification</div>
      <FG label="Equipment Name *"><input className="form-input" type="text" placeholder="e.g. Bobcat S650 Skid Steer" value={form.name} onChange={e=>setF('name',e.target.value)}/></FG>
      <FG label="Asset ID"><input className="form-input" type="text" placeholder="Auto-generated" value={form.assetId} onChange={e=>setF('assetId',e.target.value)}/></FG>
      <FG label="Category"><select className="form-select" value={form.category} onChange={e=>setF('category',e.target.value)}><option value="">No Category</option>{categories.map(c=><option key={c.id} value={c.id}>{c.emoji} {c.name}</option>)}</select></FG>
      <FG label="Status"><select className="form-select" value={form.status} onChange={e=>setF('status',e.target.value)}><option value="operational">✅ Operational</option><option value="maintenance">🔧 In Maintenance</option><option value="repair">🔴 In Repair</option><option value="storage">📦 In Storage</option><option value="retired">⬛ Retired</option></select></FG>
      <div className="form-section full">Equipment Details</div>
      <FG label="Make / Brand"><input className="form-input" type="text" placeholder="Bobcat, Ford, Stihl…" value={form.make} onChange={e=>setF('make',e.target.value)}/></FG>
      <FG label="Model"><input className="form-input" type="text" placeholder="S650, F-150…" value={form.model} onChange={e=>setF('model',e.target.value)}/></FG>
      <FG label="Year"><input className="form-input" type="number" placeholder="2022" min="1990" max="2030" value={form.year} onChange={e=>setF('year',e.target.value)}/></FG>
      <FG label="Serial / VIN"><input className="form-input" type="text" placeholder="Serial or VIN" value={form.serial} onChange={e=>setF('serial',e.target.value)}/></FG>
      <FG label="License Plate"><input className="form-input" type="text" placeholder="If vehicle/trailer" value={form.plate} onChange={e=>setF('plate',e.target.value)}/></FG>
      <FG label="Color"><input className="form-input" type="text" placeholder="Orange, White…" value={form.color} onChange={e=>setF('color',e.target.value)}/></FG>
      <div className="form-section full">Financial &amp; Legal</div>
      <FG label="Purchase Value ($)"><div className="input-prefix"><span className="prefix-symbol">$</span><input className="form-input" type="number" min="0" step="0.01" value={form.value} onChange={e=>setF('value',e.target.value)}/></div></FG>
      <FG label="Purchase Date"><input className="form-input" type="date" value={form.purchDate} onChange={e=>setF('purchDate',e.target.value)}/></FG>
      <FG label="Insurance Policy #"><input className="form-input" type="text" value={form.insurance} onChange={e=>setF('insurance',e.target.value)}/></FG>
      <FG label="Warranty Expiry"><input className="form-input" type="date" value={form.warranty} onChange={e=>setF('warranty',e.target.value)}/></FG>
      <div className="form-section full">Operation</div>
      <FG label="Current Hours"><input className="form-input" type="number" min="0" placeholder="0" value={form.hours} onChange={e=>setF('hours',e.target.value)}/></FG>
      <FG label="Fuel Type"><select className="form-select" value={form.fuel} onChange={e=>setF('fuel',e.target.value)}><option value="">N/A</option><option value="gasoline">Gasoline</option><option value="diesel">Diesel</option><option value="propane">Propane</option><option value="electric">Electric</option><option value="2-cycle">2-Cycle Mix</option><option value="manual">Manual / No Fuel</option></select></FG>
      <FG label="Assigned To"><input className="form-input" type="text" placeholder="Crew or operator" value={form.assigned} onChange={e=>setF('assigned',e.target.value)}/></FG>
      <FG label="Location / Yard"><input className="form-input" type="text" placeholder="Main Yard, Tool Trailer…" value={form.location} onChange={e=>setF('location',e.target.value)}/></FG>
      <FG label="Notes" full><textarea className="form-textarea" placeholder="Additional notes…" value={form.notes} onChange={e=>setF('notes',e.target.value)}/></FG>
      <FG label="Tags" full><input className="form-input" type="text" placeholder="trimmer, small-engine, crew-a…" value={form.tags} onChange={e=>setF('tags',e.target.value)}/></FG>
    </div>
  )
}

// ── Maint Form ──
function MaintForm({ form, setF }) {
  return (
    <div className="form-grid">
      <FG label="Task Name *" full><input className="form-input" type="text" placeholder="e.g. Oil Change, Blade Sharpening…" value={form.name} onChange={e=>setF('name',e.target.value)}/></FG>
      <FG label="Task Type" full>
        <select className="form-select" value={form.type} onChange={e=>setF('type',e.target.value)}>
          {[['oil','🛢️ Oil Change'],['filter','🌀 Filter'],['blade','⚔️ Blade Service'],['tire','🔘 Tire Service'],['fluid','💧 Fluid Check'],['inspect','🔍 Inspection'],['belt','〰️ Belt/Chain'],['battery','🔋 Battery'],['wash','🚿 Wash/Clean'],['grease','🟡 Grease/Lube'],['tune','⚙️ Tune-Up'],['safety','🦺 Safety Check'],['custom','📋 Custom']].map(([v,l])=><option key={v} value={v}>{l}</option>)}
        </select>
      </FG>
      <FG label="Frequency" full>
        <select className="form-select" value={form.freq} onChange={e=>setF('freq',e.target.value)}>
          {[['daily','Daily'],['weekly','Weekly'],['biweekly','Every 2 Weeks'],['monthly','Monthly'],['quarterly','Quarterly'],['semi-annual','Semi-Annual'],['annual','Annual'],['hours','By Hours'],['manual','Manual / As Needed']].map(([v,l])=><option key={v} value={v}>{l}</option>)}
        </select>
      </FG>
      {form.freq==='hours'&&<FG label="Service Interval (hours)" full><input className="form-input" type="number" min="1" placeholder="e.g. 50, 100, 250" value={form.intHours} onChange={e=>setF('intHours',e.target.value)}/></FG>}
      <FG label="Last Performed"><input className="form-input" type="date" value={form.lastDate} onChange={e=>setF('lastDate',e.target.value)}/></FG>
      <FG label="Last Hours"><input className="form-input" type="number" min="0" placeholder="Hours at last service" value={form.lastHours} onChange={e=>setF('lastHours',e.target.value)}/></FG>
      <FG label="Notes / Instructions" full><textarea className="form-textarea" placeholder="Parts needed, procedure…" value={form.notes} onChange={e=>setF('notes',e.target.value)}/></FG>
      <FG label="Estimated Cost ($)" full><div className="input-prefix"><span className="prefix-symbol">$</span><input className="form-input" type="number" min="0" step="0.01" value={form.estCost} onChange={e=>setF('estCost',e.target.value)}/></div></FG>
    </div>
  )
}

function FG({ label, children, full }) {
  return (
    <div className={`form-group${full?' full':''}`}>
      <label className="form-label">{label}</label>
      {children}
    </div>
  )
}
