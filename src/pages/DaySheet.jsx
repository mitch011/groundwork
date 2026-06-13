import { useState } from 'react'
import { useStore } from '../store/useStore.js'
import { useToast } from '../components/Toast.jsx'
import { useAuth } from '../context/AuthContext.jsx'
import Modal from '../components/Modal.jsx'
import ConfirmModal from '../components/ConfirmModal.jsx'

const BLANK = { itemName: '', takenBy: '', quantity: 1, notes: '' }

export default function DaySheet() {
  const { dailyCheckouts, equipment, addCheckout, returnCheckout, deleteCheckout } = useStore()
  const toast    = useToast()
  const { isForeman, isAdmin } = useAuth()

  const [open,    setOpen]    = useState(false)
  const [form,    setForm]    = useState(BLANK)
  const [confirm, setConfirm] = useState({ open: false })

  const inUse    = dailyCheckouts.filter(c => !c.returnedAt)
  const returned = dailyCheckouts.filter(c =>  c.returnedAt)

  const today = new Date().toLocaleDateString('en-US', { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' })

  function setF(k, v) { setForm(f => ({ ...f, [k]: v })) }

  function handleCheckout() {
    if (!form.itemName.trim()) { toast('Item name required', 'error'); return }
    const eq = equipment.find(e => e.name.toLowerCase() === form.itemName.toLowerCase().trim())
    addCheckout({
      itemName: form.itemName.trim(),
      takenBy:  form.takenBy.trim() || null,
      quantity: parseInt(form.quantity) || 1,
      notes:    form.notes.trim()    || null,
      eqId:     eq?.id ?? null,
    })
    setForm(BLANK)
    setOpen(false)
    toast('Checked out!', 'success')
  }

  function handleReturn(c) {
    returnCheckout(c.id)
    toast(`${c.itemName} returned`, 'success')
  }

  function handleEndOfDay() {
    if (inUse.length === 0) {
      toast('All items returned — good day!', 'success')
      return
    }
    setConfirm({
      open: true,
      title: 'End of Day',
      message: `${inUse.length} item${inUse.length > 1 ? 's are' : ' is'} still out. Mark all as returned and close the day?`,
      onOk: () => {
        inUse.forEach(c => returnCheckout(c.id))
        toast('Day closed — all items returned', 'success')
      },
    })
  }

  const fmtTime = ts => ts
    ? new Date(ts).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
    : ''

  return (
    <div>
      {/* Header */}
      <div style={{ display: 'flex', alignItems: 'center', gap: 16, marginBottom: 24, flexWrap: 'wrap' }}>
        <div>
          <div style={{ fontFamily: "'Syne',sans-serif", fontSize: 22, fontWeight: 700 }}>Day Sheet</div>
          <div style={{ fontSize: 12, color: 'var(--t2)', fontFamily: "'DM Mono',monospace", marginTop: 3 }}>{today}</div>
        </div>
        <div style={{ flex: 1 }} />
        <div style={{ display: 'flex', gap: 8, alignItems: 'center', flexWrap: 'wrap' }}>
          <StatPill label="Out"      value={inUse.length}    color="var(--yel)" />
          <StatPill label="Returned" value={returned.length} color="var(--grn)" />
          <StatPill label="Total"    value={dailyCheckouts.length} color="var(--t1)" />
          <button className="btn btn-ghost" onClick={handleEndOfDay} style={{ marginLeft: 4 }}>🏁 End of Day</button>
          {isForeman && (
            <button className="btn btn-primary" onClick={() => { setForm(BLANK); setOpen(true) }}>＋ Check Out</button>
          )}
        </div>
      </div>

      {/* In Use */}
      <Section
        title="In Use"
        count={inUse.length}
        color="var(--yel)"
        empty="Nothing checked out yet — use the Check Out button to log items taken."
      >
        {inUse.map(c => (
          <CheckoutRow
            key={c.id} c={c} fmtTime={fmtTime}
            isForeman={isForeman} isAdmin={isAdmin}
            onReturn={() => handleReturn(c)}
            onDelete={() => setConfirm({
              open: true, title: 'Remove Entry',
              message: `Remove "${c.itemName}" from today's log?`,
              onOk: () => { deleteCheckout(c.id); toast('Entry removed', 'info') },
            })}
          />
        ))}
      </Section>

      {/* Returned Today */}
      {returned.length > 0 && (
        <Section title="Returned Today" count={returned.length} color="var(--grn)">
          {returned.map(c => (
            <CheckoutRow
              key={c.id} c={c} fmtTime={fmtTime} returned
              isForeman={isForeman} isAdmin={isAdmin}
              onDelete={() => setConfirm({
                open: true, title: 'Remove Entry',
                message: `Remove "${c.itemName}" from today's log?`,
                onOk: () => { deleteCheckout(c.id); toast('Entry removed', 'info') },
              })}
            />
          ))}
        </Section>
      )}

      {/* Check Out Modal */}
      <Modal
        open={open} onClose={() => setOpen(false)}
        title="Check Out Item" size="sm"
        footer={
          <>
            <button className="btn btn-ghost" onClick={() => setOpen(false)}>Cancel</button>
            <button className="btn btn-primary" onClick={handleCheckout}>Check Out</button>
          </>
        }
      >
        <div className="form-grid">
          <div className="form-group full">
            <label className="form-label">Item *</label>
            <input
              className="form-input" type="text" list="eq-suggestions"
              placeholder="Type name or pick from equipment list…"
              value={form.itemName} onChange={e => setF('itemName', e.target.value)}
              autoFocus
            />
            <datalist id="eq-suggestions">
              {equipment.map(e => <option key={e.id} value={e.name} />)}
            </datalist>
          </div>
          <div className="form-group">
            <label className="form-label">Taken By</label>
            <input
              className="form-input" type="text" placeholder="Name or crew"
              value={form.takenBy} onChange={e => setF('takenBy', e.target.value)}
            />
          </div>
          <div className="form-group">
            <label className="form-label">Quantity</label>
            <input
              className="form-input" type="number" min="1"
              value={form.quantity} onChange={e => setF('quantity', e.target.value)}
            />
          </div>
          <div className="form-group full">
            <label className="form-label">Notes</label>
            <input
              className="form-input" type="text" placeholder="Job site, purpose, notes…"
              value={form.notes} onChange={e => setF('notes', e.target.value)}
            />
          </div>
        </div>
      </Modal>

      <ConfirmModal
        open={confirm.open} onClose={() => setConfirm({ open: false })}
        onConfirm={confirm.onOk} title={confirm.title} message={confirm.message}
      />
    </div>
  )
}

function StatPill({ label, value, color }) {
  return (
    <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', padding: '6px 14px', background: 'var(--s1)', border: '1px solid var(--brd)', borderRadius: 'var(--r)' }}>
      <div style={{ fontFamily: "'DM Mono',monospace", fontSize: 18, fontWeight: 700, color }}>{value}</div>
      <div style={{ fontSize: 10, color: 'var(--t2)', fontFamily: "'DM Mono',monospace", textTransform: 'uppercase', letterSpacing: 1 }}>{label}</div>
    </div>
  )
}

function Section({ title, count, color, children, empty }) {
  return (
    <div style={{ marginBottom: 28 }}>
      <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 12 }}>
        <div style={{ fontFamily: "'Syne',sans-serif", fontSize: 15, fontWeight: 600 }}>{title}</div>
        <span style={{ fontSize: 11, fontFamily: "'DM Mono',monospace", fontWeight: 700, padding: '1px 7px', borderRadius: 20, background: color + '22', color }}>{count}</span>
      </div>
      {count === 0
        ? <div style={{ padding: 24, textAlign: 'center', background: 'var(--s1)', borderRadius: 'var(--r)', border: '1px dashed var(--brd2)', fontSize: 13, color: 'var(--t2)' }}>{empty}</div>
        : <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>{children}</div>
      }
    </div>
  )
}

function CheckoutRow({ c, fmtTime, returned, onReturn, onDelete, isForeman, isAdmin }) {
  return (
    <div style={{
      display: 'flex', alignItems: 'center', gap: 12,
      padding: '12px 16px', background: 'var(--s1)',
      border: `1px solid ${returned ? 'var(--brd)' : 'rgba(251,191,36,.25)'}`,
      borderRadius: 'var(--r)',
      borderLeft: `3px solid ${returned ? 'var(--grn)' : 'var(--yel)'}`,
    }}>
      <div style={{ flex: 1, minWidth: 0 }}>
        <div style={{ fontWeight: 500, fontSize: 14, color: 'var(--t0)', display: 'flex', alignItems: 'center', gap: 8 }}>
          {c.itemName}
          {c.quantity > 1 && (
            <span style={{ fontSize: 11, fontFamily: "'DM Mono',monospace", color: 'var(--t2)', background: 'var(--s2)', padding: '1px 6px', borderRadius: 10 }}>
              ×{c.quantity}
            </span>
          )}
        </div>
        <div style={{ fontSize: 12, color: 'var(--t2)', marginTop: 3, display: 'flex', gap: 14, flexWrap: 'wrap' }}>
          {c.takenBy  && <span>👤 {c.takenBy}</span>}
          <span>⏱ Out {fmtTime(c.checkedOutAt)}</span>
          {returned && c.returnedAt && <span style={{ color: 'var(--grn)' }}>✓ In {fmtTime(c.returnedAt)}</span>}
          {c.notes    && <span>📝 {c.notes}</span>}
        </div>
      </div>
      <div style={{ display: 'flex', gap: 6, flexShrink: 0 }}>
        {!returned && isForeman && (
          <button className="btn btn-primary btn-sm" onClick={onReturn}>✓ Return</button>
        )}
        {isAdmin && (
          <button className="btn btn-danger btn-sm" onClick={onDelete}>✕</button>
        )}
      </div>
    </div>
  )
}
