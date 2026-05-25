import { useState } from 'react'
import { useStore } from '../store/useStore.js'
import { useToast } from '../components/Toast.jsx'
import { useAuth } from '../context/AuthContext.jsx'
import Modal from '../components/Modal.jsx'
import ConfirmModal from '../components/ConfirmModal.jsx'
import { SUPPLY_ICONS } from '../utils/maintenance.js'

const BLANK = { name:'', cat:'oil', unit:'each', stock:'', reorder:'', cost:'', supplier:'', compat:'', location:'' }

export default function Supplies() {
  const store = useStore()
  const toast = useToast()
  const { isAdmin, isForeman } = useAuth()
  const [open,    setOpen]    = useState(false)
  const [editId,  setEditId]  = useState(null)
  const [form,    setForm]    = useState(BLANK)
  const [confirm, setConfirm] = useState({ open:false })

  const { supplies } = store
  const setF = (k, v) => setForm(f => ({ ...f, [k]:v }))

  function openAdd()  { setEditId(null); setForm(BLANK); setOpen(true) }
  function openEdit(s){ setEditId(s.id); setForm({ name:s.name, cat:s.cat, unit:s.unit, stock:s.stock, reorder:s.reorder||'', cost:s.cost||'', supplier:s.supplier||'', compat:s.compat||'', location:s.location||'' }); setOpen(true) }

  function save() {
    if (!form.name.trim()) { toast('Name required','error'); return }
    const p = { ...form, stock:parseInt(form.stock)||0, reorder:parseInt(form.reorder)||0, cost:parseFloat(form.cost)||0 }
    if (editId) { store.updateSupply(editId, p); toast('Supply updated','success') }
    else { store.addSupply(p); toast('Supply added!','success') }
    setOpen(false)
  }

  return (
    <div>
      <div style={{ display:'flex', alignItems:'center', justifyContent:'space-between', marginBottom:18 }}>
        <div>
          <div style={{ fontFamily:"'Syne',sans-serif", fontSize:16, fontWeight:700, marginBottom:3 }}>Supplies &amp; Parts</div>
          <div style={{ fontSize:12, color:'var(--t1)' }}>Consumables, fluids, filters, blades, spare parts</div>
        </div>
        {isForeman && <button className="btn btn-primary" onClick={openAdd}>＋ Add Supply</button>}
      </div>

      {supplies.length === 0
        ? <div className="empty-state"><div className="empty-icon">📦</div><div className="empty-title">No supplies tracked</div><div className="empty-sub">Add consumables and parts to track stock</div>{isForeman && <button className="btn btn-primary" onClick={openAdd}>＋ Add Supply</button>}</div>
        : <div className="table-wrap table-scroll">
            <table>
              <thead><tr><th>Type</th><th>Item</th><th>In Stock</th><th>Reorder</th><th>Unit Cost</th><th>Supplier</th><th>Compatible</th><th>Location</th><th></th></tr></thead>
              <tbody>
                {supplies.map(s => {
                  const out = s.stock === 0
                  const low = s.reorder && s.stock <= s.reorder
                  const color = out ? 'var(--red)' : low ? 'var(--yel)' : 'var(--grn)'
                  return (
                    <tr key={s.id} onClick={() => openEdit(s)}>
                      <td><span className="chip" style={{ background:'var(--s2)', color:'var(--t1)' }}>{SUPPLY_ICONS[s.cat]??'📦'} {s.cat}</span></td>
                      <td style={{ fontWeight:500 }}>{s.name}</td>
                      <td className="td-mono" style={{ color, fontWeight:600 }}>
                        {s.stock} <span style={{ color:'var(--t2)', fontWeight:400, fontSize:11 }}>{s.unit}</span>
                        {low&&<span style={{ fontSize:10, marginLeft:6, padding:'1px 5px', borderRadius:4, background:out?'var(--redd)':'var(--yeld)', color }}>{out?'OUT':'LOW'}</span>}
                      </td>
                      <td className="td-mono">{s.reorder||'—'}</td>
                      <td className="td-mono" style={{ color:'var(--orn)' }}>{s.cost?'$'+s.cost.toFixed(2):'—'}</td>
                      <td style={{ fontSize:12, color:'var(--t1)' }}>{s.supplier||'—'}</td>
                      <td style={{ fontSize:12, color:'var(--t1)' }}>{s.compat||'—'}</td>
                      <td style={{ fontSize:12, color:'var(--t1)' }}>{s.location||'—'}</td>
                      <td onClick={e=>e.stopPropagation()}>
                        <div style={{ display:'flex', gap:4 }}>
                          <button className="btn btn-ghost btn-sm" title="Use one"  onClick={()=>store.adjustSupply(s.id,-1)}>−</button>
                          <button className="btn btn-ghost btn-sm" title="Add one"  onClick={()=>store.adjustSupply(s.id,1)}>＋</button>
                          {isForeman && <button className="btn btn-ghost btn-sm" onClick={()=>openEdit(s)}>✏️</button>}
                          {isAdmin && <button className="btn btn-danger btn-sm" onClick={()=>setConfirm({open:true,title:'Delete Supply',message:`Remove "${s.name}"?`,onOk:()=>{store.deleteSupply(s.id);toast('Removed','info')}})}>✕</button>}
                        </div>
                      </td>
                    </tr>
                  )
                })}
              </tbody>
            </table>
          </div>
      }

      <Modal open={open} onClose={()=>setOpen(false)} title={editId?'✏️ Edit Supply':'📦 Add Supply / Part'} size="sm"
        footer={<><button className="btn btn-ghost" onClick={()=>setOpen(false)}>Cancel</button><button className="btn btn-primary" onClick={save}>Save</button></>}
      >
        <div className="form-grid">
          <div className="form-group full"><label className="form-label">Item Name *</label><input className="form-input" type="text" placeholder="e.g. 10W-30 Oil Quart, Air Filter…" value={form.name} onChange={e=>setF('name',e.target.value)}/></div>
          <div className="form-group"><label className="form-label">Category</label><select className="form-select" value={form.cat} onChange={e=>setF('cat',e.target.value)}>{[['oil','🛢️ Oil/Fluids'],['filter','🌀 Filters'],['blade','⚔️ Blades'],['tire','🔘 Tires'],['belt','〰️ Belts'],['battery','🔋 Batteries'],['fastener','🔩 Fasteners'],['safety','🦺 Safety/PPE'],['fuel','⛽ Fuel'],['other','📦 Other']].map(([v,l])=><option key={v} value={v}>{l}</option>)}</select></div>
          <div className="form-group"><label className="form-label">Unit</label><input className="form-input" type="text" placeholder="each, quarts, ft…" value={form.unit} onChange={e=>setF('unit',e.target.value)}/></div>
          <div className="form-group"><label className="form-label">In Stock *</label><input className="form-input" type="number" min="0" value={form.stock} onChange={e=>setF('stock',e.target.value)}/></div>
          <div className="form-group"><label className="form-label">Reorder Level</label><input className="form-input" type="number" min="0" value={form.reorder} onChange={e=>setF('reorder',e.target.value)}/></div>
          <div className="form-group"><label className="form-label">Unit Cost ($)</label><div className="input-prefix"><span className="prefix-symbol">$</span><input className="form-input" type="number" min="0" step="0.01" value={form.cost} onChange={e=>setF('cost',e.target.value)}/></div></div>
          <div className="form-group full"><label className="form-label">Supplier</label><input className="form-input" type="text" placeholder="Home Depot, NAPA…" value={form.supplier} onChange={e=>setF('supplier',e.target.value)}/></div>
          <div className="form-group full"><label className="form-label">Compatible Equipment</label><input className="form-input" type="text" placeholder="All small engines, Bobcat S650…" value={form.compat} onChange={e=>setF('compat',e.target.value)}/></div>
          <div className="form-group full"><label className="form-label">Location / Storage</label><input className="form-input" type="text" placeholder="Shop Shelf B, Tool Trailer…" value={form.location} onChange={e=>setF('location',e.target.value)}/></div>
        </div>
      </Modal>

      <ConfirmModal open={confirm.open} onClose={()=>setConfirm({open:false})} onConfirm={confirm.onOk} title={confirm.title} message={confirm.message}/>
    </div>
  )
}
