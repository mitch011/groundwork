import { useStore } from '../store/useStore.js'
import { useAuth } from '../context/AuthContext.jsx'
import { equipmentMaintStatus } from '../utils/maintenance.js'

const ROLE_COLOR = { admin: '#c084fc', foreman: '#38bdf8', crew: '#4ade80' }
const ROLE_LABEL = { admin: 'Admin', foreman: 'Foreman', crew: 'Crew' }

export default function Sidebar({ page, setPage }) {
  const { equipment, maintenance, supplies, settings, workOrders, dailyCheckouts } = useStore()
  const { profile, role, isAdmin, signOut } = useAuth()

  let maintDue = 0, maintOver = 0
  equipment.forEach(eq => {
    const ms = equipmentMaintStatus(eq, maintenance, settings)
    if (ms === 'due') maintDue++
    if (ms === 'overdue') maintOver++
  })
  const alertCount = maintDue + maintOver
  const lowSupplies = supplies.filter(s => s.reorder && s.stock <= s.reorder).length

  return (
    <aside style={{ width: 234, minWidth: 234, background: 'var(--s0)', borderRight: '1px solid var(--brd)', display: 'flex', flexDirection: 'column', overflowY: 'auto' }}>
      {/* Logo */}
      <div style={{ padding: '22px 18px 18px', borderBottom: '1px solid var(--brd)' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
          <div style={{ width: 36, height: 36, background: 'linear-gradient(135deg,#4ade80,#16a34a)', borderRadius: 10, display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 18 }}>🌿</div>
          <div>
            <div style={{ fontFamily: "'Syne',sans-serif", fontWeight: 800, fontSize: 17, letterSpacing: '-.5px' }}>
              Ground<span style={{ color: 'var(--grn)' }}>Work</span>
            </div>
            <div style={{ fontSize: 10, color: 'var(--t2)', fontFamily: "'DM Mono',monospace", letterSpacing: 1, textTransform: 'uppercase', marginTop: 2 }}>
              Landscape Fleet
            </div>
          </div>
        </div>
      </div>

      {/* Nav */}
      <nav style={{ padding: '14px 10px', flex: 1 }}>
        <NavLabel>Overview</NavLabel>
        <NavItem id="dashboard"   label="Dashboard"       icon="⊡" active={page} setPage={setPage} />
        <NavItem id="equipment"   label="Equipment"       icon="🚜" active={page} setPage={setPage} badge={equipment.length} badgeCls="nb-g" />
        <NavItem id="maintenance" label="Maintenance"     icon="🔧" active={page} setPage={setPage} badge={maintDue + maintOver} badgeCls="nb-y" />
        <NavItem id="alerts"      label="Alerts"          icon="◈"  active={page} setPage={setPage} badge={alertCount} badgeCls="nb-r" />

        <NavLabel>Manage</NavLabel>
        <NavItem id="daysheet"    label="Day Sheet"        icon="📋" active={page} setPage={setPage} badge={dailyCheckouts.filter(c => !c.returnedAt).length} badgeCls="nb-y" />
        <NavItem id="categories"  label="Categories"      icon="◧"  active={page} setPage={setPage} />
        <NavItem id="supplies"    label="Supplies & Parts" icon="📦" active={page} setPage={setPage} badge={lowSupplies} badgeCls="nb-r" />
        <NavItem id="fuellog"     label="Fuel Log"         icon="⛽" active={page} setPage={setPage} />
        <NavItem id="workorders"  label="Work Orders"      icon="📋" active={page} setPage={setPage} badge={workOrders.filter(w=>w.status==='open'||w.status==='in_progress').length} badgeCls="nb-y" />

        <NavLabel>System</NavLabel>
        <NavItem id="settings"    label="Settings"        icon="◎"  active={page} setPage={setPage} />
        <NavItem id="audit"       label="Audit Log"       icon="◐"  active={page} setPage={setPage} />
        {isAdmin && <NavItem id="users" label="Users & Roles" icon="👥" active={page} setPage={setPage} />}
      </nav>

      {/* User footer */}
      <div style={{ padding: '12px 10px', borderTop: '1px solid var(--brd)' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 9, padding: '9px 11px', background: 'var(--s1)', borderRadius: 9, border: '1px solid var(--brd)' }}>
          <div style={{ width: 30, height: 30, borderRadius: '50%', background: `${ROLE_COLOR[role]}22`, border: `1px solid ${ROLE_COLOR[role]}44`, display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 13, flexShrink: 0, color: ROLE_COLOR[role], fontWeight: 700 }}>
            {(profile?.full_name || profile?.email || '?')[0].toUpperCase()}
          </div>
          <div style={{ flex: 1, minWidth: 0 }}>
            <div style={{ fontSize: 12, fontWeight: 500, color: 'var(--t0)', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
              {profile?.full_name ?? profile?.email ?? 'User'}
            </div>
            <div style={{ fontSize: 10, fontFamily: "'DM Mono',monospace", color: ROLE_COLOR[role], marginTop: 1 }}>
              {ROLE_LABEL[role]}
            </div>
          </div>
          <button
            onClick={signOut}
            title="Sign out"
            style={{ background: 'none', border: 'none', color: 'var(--t2)', cursor: 'pointer', fontSize: 14, padding: '2px 4px', borderRadius: 5, lineHeight: 1 }}
            onMouseEnter={e => e.currentTarget.style.color = 'var(--red)'}
            onMouseLeave={e => e.currentTarget.style.color = 'var(--t2)'}
          >
            ⏻
          </button>
        </div>
      </div>
    </aside>
  )
}

function NavLabel({ children }) {
  return (
    <div style={{ fontFamily: "'DM Mono',monospace", fontSize: 9.5, fontWeight: 500, color: 'var(--t2)', letterSpacing: '1.5px', textTransform: 'uppercase', padding: '0 8px', marginBottom: 6, marginTop: 14 }}>
      {children}
    </div>
  )
}

function NavItem({ id, label, icon, active, setPage, badge, badgeCls }) {
  const isActive = active === id
  return (
    <div
      onClick={() => setPage(id)}
      style={{ display: 'flex', alignItems: 'center', gap: 9, padding: '8px 10px', borderRadius: 9, cursor: 'pointer', color: isActive ? 'var(--grn)' : 'var(--t1)', background: isActive ? 'var(--grnd)' : 'transparent', border: `1px solid ${isActive ? 'rgba(74,222,128,.2)' : 'transparent'}`, fontWeight: isActive ? 500 : 400, marginBottom: 1, fontSize: 13, userSelect: 'none', transition: 'all .15s' }}
      onMouseEnter={e => { if (!isActive) { e.currentTarget.style.background = 'var(--s1)'; e.currentTarget.style.color = 'var(--t0)' } }}
      onMouseLeave={e => { if (!isActive) { e.currentTarget.style.background = 'transparent'; e.currentTarget.style.color = 'var(--t1)' } }}
    >
      <span>{icon}</span>
      <span style={{ flex: 1 }}>{label}</span>
      {badge > 0 && (
        <span style={{ fontSize: 10, fontWeight: 700, padding: '1px 6px', borderRadius: 20, fontFamily: "'DM Mono',monospace", background: badgeCls === 'nb-r' ? 'var(--red)' : badgeCls === 'nb-y' ? 'var(--yel)' : 'var(--grn)', color: badgeCls === 'nb-g' ? '#000' : badgeCls === 'nb-y' ? '#000' : '#fff' }}>
          {badge}
        </span>
      )}
    </div>
  )
}
