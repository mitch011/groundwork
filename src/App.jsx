import { useState } from 'react'
import { ToastProvider } from './components/Toast.jsx'
import { useAuth } from './context/AuthContext.jsx'
import Sidebar from './components/Sidebar.jsx'
import Dashboard from './pages/Dashboard.jsx'
import Equipment from './pages/Equipment.jsx'
import Maintenance from './pages/Maintenance.jsx'
import Alerts from './pages/Alerts.jsx'
import Categories from './pages/Categories.jsx'
import Supplies from './pages/Supplies.jsx'
import Settings from './pages/Settings.jsx'
import AuditLog from './pages/AuditLog.jsx'
import Users from './pages/Users.jsx'
import FuelLog from './pages/FuelLog.jsx'
import WorkOrders from './pages/WorkOrders.jsx'
import DaySheet from './pages/DaySheet.jsx'
import Login from './pages/Login.jsx'

const PAGE_TITLES = {
  dashboard:   'Dashboard',
  equipment:   'Equipment Fleet',
  maintenance: 'Maintenance',
  alerts:      'Alerts',
  categories:  'Categories',
  supplies:    'Supplies & Parts',
  fuellog:     'Fuel Log',
  workorders:  'Work Orders',
  daysheet:    'Day Sheet',
  settings:    'Settings',
  audit:       'Audit Log',
  users:       'Users & Roles',
}

export default function App() {
  const { user, loading, isForeman } = useAuth()
  const [page,   setPage]   = useState('dashboard')
  const [search, setSearch] = useState('')
  const [openId, setOpenId] = useState(null)

  if (loading) return (
    <div style={{ minHeight: '100vh', display: 'flex', alignItems: 'center', justifyContent: 'center', background: 'var(--bg)', color: 'var(--t1)', fontFamily: "'DM Mono',monospace", fontSize: 13 }}>
      Loading…
    </div>
  )

  if (!user) return <ToastProvider><Login /></ToastProvider>

  function goTo(p) {
    if (p !== 'equipment') setOpenId(null)
    setPage(p)
    setSearch('')
  }

  function openDetail(eqId) {
    setOpenId(eqId)
    setPage('equipment')
  }

  return (
    <ToastProvider>
      <div className="app">
        <Sidebar page={page} setPage={goTo} />

        <div className="main">
          {/* Topbar */}
          <div className="topbar">
            <div className="page-title">{PAGE_TITLES[page] ?? page}</div>
            <div className="spacer" />
            {page === 'equipment' && (
              <div className="search-wrap">
                <span className="search-icon">🔍</span>
                <input
                  type="text"
                  className="search-input"
                  placeholder="Search equipment, ID…"
                  value={search}
                  onChange={e => setSearch(e.target.value)}
                />
              </div>
            )}
            {isForeman && (
              <button className="btn btn-primary" onClick={() => { setOpenId('__new__'); setPage('equipment') }}>
                ＋ Add Equipment
              </button>
            )}
          </div>

          {/* Pages */}
          <div className="content">
            {page === 'dashboard'   && <Dashboard   setPage={goTo} openDetail={openDetail} />}
            {page === 'equipment'   && (
              <Equipment
                key={openId ?? 'eq'}
                search={search}
                openId={openId !== '__new__' ? openId : null}
                startAdd={openId === '__new__'}
              />
            )}
            {page === 'maintenance' && <Maintenance onOpenEq={openDetail} />}
            {page === 'alerts'      && <Alerts      onOpenEq={openDetail} onCompleteMaint={() => {}} />}
            {page === 'categories'  && <Categories />}
            {page === 'supplies'    && <Supplies />}
            {page === 'fuellog'     && <FuelLog />}
            {page === 'workorders'  && <WorkOrders />}
            {page === 'daysheet'    && <DaySheet />}
            {page === 'settings'    && <Settings />}
            {page === 'audit'       && <AuditLog />}
            {page === 'users'       && <Users />}
          </div>
        </div>
      </div>
    </ToastProvider>
  )
}
