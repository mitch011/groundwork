import { useState } from 'react'
import { useStore } from '../store/useStore.js'
import { useToast } from '../components/Toast.jsx'
import ConfirmModal from '../components/ConfirmModal.jsx'

const TYPE_COLORS = {
  create: 'var(--grn)', maint: 'var(--orn)', hours: 'var(--blu)',
  edit: 'var(--yel)', delete: 'var(--red)',
}

export default function AuditLog() {
  const store = useStore()
  const toast = useToast()
  const [confirm, setConfirm] = useState({ open:false })

  return (
    <div>
      <div style={{ display:'flex', alignItems:'center', justifyContent:'space-between', marginBottom:18 }}>
        <div>
          <div style={{ fontFamily:"'Syne',sans-serif", fontSize:16, fontWeight:700, marginBottom:3 }}>Audit Log</div>
          <div style={{ fontSize:12, color:'var(--t1)' }}>All changes and maintenance events</div>
        </div>
        <button className="btn btn-ghost btn-sm" onClick={()=>setConfirm({open:true,title:'Clear Audit Log',message:'Delete all history? Cannot be undone.',onOk:()=>{store.clearAuditLog();toast('Log cleared','info')}})}>Clear Log</button>
      </div>

      {store.auditLog.length === 0
        ? <div className="empty-state"><div className="empty-icon">◐</div><div className="empty-title">No entries yet</div></div>
        : <div className="table-wrap table-scroll">
            <table>
              <thead><tr><th>Time</th><th>Type</th><th>Equipment / Item</th><th>Detail</th><th>Source</th></tr></thead>
              <tbody>
                {[...store.auditLog].reverse().map(a => {
                  const c = TYPE_COLORS[a.type] ?? 'var(--t2)'
                  return (
                    <tr key={a.id}>
                      <td className="td-mono" style={{color:'var(--t2)',fontSize:11}}>{new Date(a.ts).toLocaleString()}</td>
                      <td><span style={{fontFamily:"'DM Mono',monospace",fontSize:10,padding:'2px 7px',borderRadius:5,background:c+'22',color:c}}>{a.type.toUpperCase()}</span></td>
                      <td style={{fontWeight:500}}>{a.name}</td>
                      <td style={{fontSize:12,color:'var(--t1)'}}>{a.detail}</td>
                      <td style={{fontSize:11,color:'var(--t2)'}}>{a.src??'user'}</td>
                    </tr>
                  )
                })}
              </tbody>
            </table>
          </div>
      }

      <ConfirmModal open={confirm.open} onClose={()=>setConfirm({open:false})} onConfirm={confirm.onOk} title={confirm.title} message={confirm.message}/>
    </div>
  )
}
