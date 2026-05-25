import { useState } from 'react'
import { useStore } from '../store/useStore.js'
import { useToast } from '../components/Toast.jsx'
import { useAuth } from '../context/AuthContext.jsx'
import Modal from '../components/Modal.jsx'
import ConfirmModal from '../components/ConfirmModal.jsx'

const COLORS = ['#4ade80','#38bdf8','#fbbf24','#c084fc','#f87171','#f97316','#ec4899','#64748b']

export default function Categories() {
  const store = useStore()
  const toast = useToast()
  const { isAdmin, isForeman } = useAuth()
  const [open,    setOpen]    = useState(false)
  const [editId,  setEditId]  = useState(null)
  const [form,    setForm]    = useState({ name:'', emoji:'', color:'#4ade80' })
  const [confirm, setConfirm] = useState({ open:false })

  const { categories, equipment } = store

  function openAdd()  { setEditId(null); setForm({ name:'', emoji:'', color:'#4ade80' }); setOpen(true) }
  function openEdit(c){ setEditId(c.id); setForm({ name:c.name, emoji:c.emoji, color:c.color }); setOpen(true) }

  function save() {
    if (!form.name.trim()) { toast('Name required','error'); return }
    const payload = { name:form.name.trim(), emoji:form.emoji.trim()||'🔧', color:form.color }
    if (editId) { store.updateCategory(editId, payload); toast('Category updated','success') }
    else { store.addCategory(payload); toast('Category created','success') }
    setOpen(false)
  }

  return (
    <div>
      <div style={{ display:'flex', alignItems:'center', justifyContent:'space-between', marginBottom:18 }}>
        <div style={{ fontFamily:"'Syne',sans-serif", fontSize:16, fontWeight:700 }}>Equipment Categories</div>
        {isForeman && <button className="btn btn-primary" onClick={openAdd}>＋ New Category</button>}
      </div>

      {categories.length === 0
        ? <div className="empty-state"><div className="empty-icon">◧</div><div className="empty-title">No categories</div><div className="empty-sub">Create categories to organise your fleet</div>{isForeman && <button className="btn btn-primary" onClick={openAdd}>＋ New Category</button>}</div>
        : <div style={{ display:'grid', gridTemplateColumns:'repeat(auto-fill,minmax(180px,1fr))', gap:12 }}>
            {categories.map(c => {
              const cnt = equipment.filter(e => e.category === c.id).length
              return (
                <div key={c.id} onClick={() => openEdit(c)}
                  style={{ background:'var(--s0)', border:'1px solid var(--brd)', borderTop:`3px solid ${c.color}`, borderRadius:'var(--rl)', padding:18, cursor:'pointer', transition:'all .2s' }}
                  onMouseEnter={e => e.currentTarget.style.transform='translateY(-2px)'}
                  onMouseLeave={e => e.currentTarget.style.transform=''}
                >
                  <div style={{ fontSize:28, marginBottom:8 }}>{c.emoji}</div>
                  <div style={{ fontFamily:"'Syne',sans-serif", fontWeight:600, fontSize:14, marginBottom:3 }}>{c.name}</div>
                  <div style={{ fontSize:11, color:'var(--t1)', marginBottom:10 }}>{cnt} item{cnt!==1?'s':''}</div>
                  <div style={{ display:'flex', gap:6 }}>
                    {isForeman && <button className="btn btn-ghost btn-sm" onClick={e=>{e.stopPropagation();openEdit(c)}}>Edit</button>}
                    {isAdmin && <button className="btn btn-danger btn-sm" onClick={e=>{e.stopPropagation();setConfirm({open:true,title:'Delete Category',message:`Delete "${c.name}"? ${cnt} item(s) will become uncategorised.`,onOk:()=>{store.deleteCategory(c.id);toast('Category deleted','info')}})}}>Delete</button>}
                  </div>
                </div>
              )
            })}
          </div>
      }

      <Modal open={open} onClose={() => setOpen(false)} title="◧ Category" size="sm"
        footer={<><button className="btn btn-ghost" onClick={()=>setOpen(false)}>Cancel</button><button className="btn btn-primary" onClick={save}>Save</button></>}
      >
        <div className="form-grid">
          <div className="form-group full"><label className="form-label">Name *</label><input className="form-input" type="text" placeholder="e.g. Heavy Equipment" value={form.name} onChange={e=>setForm(f=>({...f,name:e.target.value}))}/></div>
          <div className="form-group full"><label className="form-label">Emoji Icon</label><input className="form-input" type="text" placeholder="🚜" maxLength={4} value={form.emoji} onChange={e=>setForm(f=>({...f,emoji:e.target.value}))}/></div>
          <div className="form-group full"><label className="form-label">Color</label>
            <div className="color-opts">
              {COLORS.map(c=><div key={c} className={`color-opt${form.color===c?' selected':''}`} style={{background:c}} onClick={()=>setForm(f=>({...f,color:c}))}/>)}
            </div>
          </div>
        </div>
      </Modal>

      <ConfirmModal open={confirm.open} onClose={()=>setConfirm({open:false})} onConfirm={confirm.onOk} title={confirm.title} message={confirm.message}/>
    </div>
  )
}
