import { useState } from 'react'
import { useStore } from '../store/useStore.js'
import { useToast } from '../components/Toast.jsx'
import { useAuth } from '../context/AuthContext.jsx'
import { supabase } from '../lib/supabase.js'
import ConfirmModal from '../components/ConfirmModal.jsx'

export default function Settings() {
  const store = useStore()
  const toast = useToast()
  const { profile, isAdmin, refreshProfile } = useAuth()
  const [confirm, setConfirm] = useState({ open:false })
  const [toggles, setToggles] = useState({ maintDue:true, overdue:true, statusChange:false, lowSupply:true })

  function fileImport() {
    const inp = document.createElement('input'); inp.type='file'; inp.accept='.json'
    inp.onchange = async e => {
      try { await store.importJSON(e.target.files[0]); toast('Data imported!','success') }
      catch { toast('Invalid JSON file','error') }
    }
    inp.click()
  }

  return (
    <div>
      <div style={{ fontFamily:"'Syne',sans-serif", fontSize:16, fontWeight:700, marginBottom:18 }}>Settings</div>
      <div className="settings-grid">

        <div className="settings-card">
          <h3>👤 My Account</h3>
          <AccountCard profile={profile} onSaved={refreshProfile} toast={toast} />
        </div>

        <div className="settings-card">
          <h3>⚠️ Maintenance Thresholds</h3>
          <div className="form-group" style={{ marginBottom:12 }}>
            <label className="form-label">Due-soon warning (days before)</label>
            <input className="form-input" type="number" min="1" defaultValue={store.settings?.dueDays ?? 7} onBlur={e=>store.updateSettings({dueDays:parseInt(e.target.value)||7})}/>
          </div>
          <div className="form-group">
            <label className="form-label">Hours warning before service</label>
            <input className="form-input" type="number" min="1" defaultValue={store.settings?.dueHours ?? 10} onBlur={e=>store.updateSettings({dueHours:parseInt(e.target.value)||10})}/>
          </div>
        </div>

        <div className="settings-card">
          <h3>🔔 Notifications</h3>
          <TogRow label="Maintenance due alerts"  on={toggles.maintDue}     tog={()=>setToggles(t=>({...t,maintDue:!t.maintDue}))} />
          <TogRow label="Overdue maintenance"      on={toggles.overdue}      tog={()=>setToggles(t=>({...t,overdue:!t.overdue}))} />
          <TogRow label="Equipment status changes" on={toggles.statusChange} tog={()=>setToggles(t=>({...t,statusChange:!t.statusChange}))} />
          <TogRow label="Low supply alerts"        on={toggles.lowSupply}    tog={()=>setToggles(t=>({...t,lowSupply:!t.lowSupply}))} />
        </div>

        <div className="settings-card">
          <h3>🗂️ Data Management</h3>
          <div style={{ display:'flex', flexDirection:'column', gap:9 }}>
            <button className="btn btn-ghost" style={{justifyContent:'flex-start'}} onClick={()=>{store.exportJSON();toast('Exported!','success')}}>⬇ Export JSON Backup</button>
            <button className="btn btn-ghost" style={{justifyContent:'flex-start'}} onClick={fileImport}>⬆ Import JSON</button>
            <button className="btn btn-ghost" style={{justifyContent:'flex-start'}} onClick={()=>{store.exportCSV();toast('CSV exported!','success')}}>📊 Export Fleet CSV</button>
            {isAdmin && <button className="btn btn-danger" style={{justifyContent:'flex-start',marginTop:4}} onClick={()=>setConfirm({open:true,title:'Clear All Data',message:'This will permanently delete ALL equipment, maintenance, and history. Cannot be undone.',onOk:()=>{store.clearAll();toast('All data cleared','info')}})}>🗑 Clear All Data</button>}
          </div>
        </div>

        <div className="settings-card">
          <h3>🔌 Webhook / Integration</h3>
          <div style={{ background:'var(--s1)', border:'1px solid var(--brd)', borderRadius:'var(--r)', padding:'12px 14px', fontFamily:"'DM Mono',monospace", fontSize:12, color:'var(--t1)', marginBottom:10 }}>
            POST /api/v1/deduct
          </div>
          <div style={{ fontSize:11, color:'var(--t2)', marginBottom:10 }}>
            Payload: <code style={{background:'var(--s2)',padding:'1px 5px',borderRadius:4}}>{'{ sku, qty, source }'}</code>
          </div>
          <div style={{ fontSize:12, color:'var(--t1)' }}>
            Connect Google Forms, Zapier, or any automation tool to auto-deduct supplies on form submission.
          </div>
        </div>

      </div>
      <ConfirmModal open={confirm.open} onClose={()=>setConfirm({open:false})} onConfirm={confirm.onOk} title={confirm.title} message={confirm.message}/>
    </div>
  )
}

function AccountCard({ profile, onSaved, toast }) {
  const [name,   setName]   = useState(profile?.full_name ?? '')
  const [saving, setSaving] = useState(false)

  async function save() {
    if (!name.trim()) return
    setSaving(true)
    const { error } = await supabase.from('profiles').update({ full_name: name.trim() }).eq('id', profile.id)
    if (error) toast('Failed to save', 'error')
    else { await onSaved(); toast('Name updated!', 'success') }
    setSaving(false)
  }

  return (
    <>
      <div className="form-group" style={{ marginBottom: 12 }}>
        <label className="form-label">Display Name</label>
        <input
          className="form-input" type="text" placeholder="Your name"
          value={name} onChange={e => setName(e.target.value)}
          onKeyDown={e => e.key === 'Enter' && save()}
        />
      </div>
      <div className="form-group" style={{ marginBottom: 14 }}>
        <label className="form-label">Email</label>
        <div style={{ fontSize: 13, color: 'var(--t1)', fontFamily: "'DM Mono',monospace", padding: '8px 0' }}>
          {profile?.email}
        </div>
      </div>
      <button className="btn btn-primary btn-sm" onClick={save} disabled={saving || !name.trim()}>
        {saving ? 'Saving…' : 'Save Name'}
      </button>
    </>
  )
}

function TogRow({ label, on, tog }) {
  return (
    <div className="toggle-row">
      <span className="toggle-label">{label}</span>
      <div className={`toggle-switch${on?' on':''}`} onClick={tog}/>
    </div>
  )
}
