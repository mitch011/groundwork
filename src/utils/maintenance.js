export function daysUntil(dateStr) {
  if (!dateStr) return null
  return Math.round(
    (new Date(dateStr).setHours(0,0,0,0) - new Date().setHours(0,0,0,0)) / 86400000
  )
}

export function addDays(dateStr, n) {
  const d = new Date(dateStr)
  d.setDate(d.getDate() + n)
  return d.toISOString().slice(0, 10)
}

export function freqToDays(freq) {
  const map = { daily:1, weekly:7, biweekly:14, monthly:30, quarterly:91, 'semi-annual':182, annual:365 }
  return map[freq] ?? null
}

export function fmtDate(d) {
  if (!d) return '—'
  return new Date(d).toLocaleDateString('en-US', { month:'short', day:'numeric', year:'numeric' })
}

export function timeAgo(ts) {
  const d = Date.now() - ts
  if (d < 60000) return 'just now'
  if (d < 3600000) return Math.floor(d / 60000) + 'm ago'
  if (d < 86400000) return Math.floor(d / 3600000) + 'h ago'
  if (d < 2592000000) return Math.floor(d / 86400000) + 'd ago'
  return new Date(ts).toLocaleDateString()
}

export function calcNext(task, equipment, settings = {}) {
  const { freq, lastDate, lastHours, intHours } = task
  if (freq === 'manual') return null

  if (freq === 'hours') {
    if (intHours == null || lastHours == null) return null
    const cur = equipment?.hours ?? 0
    const next = lastHours + intHours
    const threshold = settings.dueHours ?? 10
    return {
      type: 'hours', next, cur,
      over: cur >= next,
      soon: cur < next && cur >= next - threshold,
      progress: Math.min(100, ((cur - lastHours) / intHours) * 100),
    }
  }

  const days = freqToDays(freq)
  if (!days || !lastDate) return null
  const nextDate = addDays(lastDate, days)
  const du = daysUntil(nextDate)
  const threshold = settings.dueDays ?? 7
  const elapsed = days - (du ?? 0)
  return {
    type: 'date', nextDate, du,
    over: du < 0,
    soon: du >= 0 && du <= threshold,
    progress: Math.min(100, Math.max(0, (elapsed / days) * 100)),
  }
}

export function taskStatus(task, equipment, settings) {
  const n = calcNext(task, equipment, settings)
  if (!n) return 'manual'
  if (n.over) return 'overdue'
  if (n.soon) return 'due'
  return 'ok'
}

export function equipmentMaintStatus(equipment, tasks, settings) {
  const eqTasks = tasks.filter(t => t.eqId === equipment.id)
  if (!eqTasks.length) return 'none'
  const statuses = eqTasks.map(t => taskStatus(t, equipment, settings))
  if (statuses.includes('overdue')) return 'overdue'
  if (statuses.includes('due')) return 'due'
  return 'ok'
}

export function getNextTask(equipment, tasks, settings) {
  const eqTasks = tasks.filter(t => t.eqId === equipment.id)
  if (!eqTasks.length) return null
  return eqTasks.map(t => {
    const n = calcNext(t, equipment, settings)
    const st = taskStatus(t, equipment, settings)
    let score = 9999
    if (st === 'overdue') score = n?.type === 'date' ? (n.du ?? 0) : -(n?.cur - n?.next ?? 0)
    else if (st === 'due') score = n?.type === 'date' ? (n.du ?? 0) : (n?.next - n?.cur ?? 0)
    else if (st === 'ok') score = n?.type === 'date' ? (n.du ?? 0) + 1000 : (n?.next - n?.cur ?? 0) + 1000
    return { t, score }
  }).sort((a, b) => a.score - b.score)[0]?.t ?? null
}

export function dueSummary(n, st) {
  if (!n) return { label: 'Not scheduled', color: 'var(--t2)' }
  const color = st === 'overdue' ? 'var(--red)' : st === 'due' ? 'var(--yel)' : 'var(--grn)'
  let label = ''
  if (n.type === 'date') {
    if (st === 'overdue') label = `${Math.abs(n.du)}d overdue`
    else if (st === 'due') label = `in ${n.du}d`
    else label = fmtDate(n.nextDate)
  } else {
    if (st === 'overdue') label = `${n.cur - n.next}h over`
    else label = `${n.next - n.cur}h remain`
  }
  return { label, color }
}

export const MAINT_ICONS = {
  oil:'🛢️', filter:'🌀', blade:'⚔️', tire:'🔘', fluid:'💧',
  inspect:'🔍', belt:'〰️', battery:'🔋', wash:'🚿', grease:'🟡',
  tune:'⚙️', safety:'🦺', custom:'📋',
}

export const FREQ_LABELS = {
  daily:'DAILY', weekly:'WEEKLY', biweekly:'2-WEEK', monthly:'MONTHLY',
  quarterly:'QUARTERLY', 'semi-annual':'SEMI-ANN', annual:'ANNUAL',
  hours:'BY HOURS', manual:'AS NEEDED',
}

export const FREQ_COLORS = {
  daily:       { bg:'rgba(74,222,128,.12)',  color:'var(--grn)' },
  weekly:      { bg:'rgba(56,189,248,.12)',  color:'var(--blu)' },
  biweekly:    { bg:'rgba(56,189,248,.12)',  color:'var(--blu)' },
  monthly:     { bg:'rgba(249,115,22,.12)',  color:'var(--orn)' },
  quarterly:   { bg:'rgba(192,132,252,.12)', color:'var(--pur)' },
  'semi-annual':{ bg:'rgba(251,191,36,.12)', color:'var(--yel)' },
  annual:      { bg:'rgba(251,191,36,.12)',  color:'var(--yel)' },
  hours:       { bg:'rgba(248,113,113,.12)', color:'var(--red)' },
  manual:      { bg:'rgba(100,100,100,.12)', color:'#888' },
}

export const STATUS_LABELS = {
  operational:'OPERATIONAL', maintenance:'IN MAINT.',
  repair:'IN REPAIR', storage:'IN STORAGE', retired:'RETIRED',
}

export const STATUS_STYLES = {
  operational: { bg:'rgba(74,222,128,.18)',  color:'var(--grn)', border:'rgba(74,222,128,.3)' },
  maintenance: { bg:'rgba(251,191,36,.2)',   color:'var(--yel)', border:'rgba(251,191,36,.35)' },
  repair:      { bg:'rgba(248,113,113,.2)',  color:'var(--red)', border:'rgba(248,113,113,.35)' },
  storage:     { bg:'rgba(56,189,248,.18)',  color:'var(--blu)', border:'rgba(56,189,248,.3)' },
  retired:     { bg:'rgba(100,100,100,.15)', color:'#666',       border:'#333' },
}

export const SUPPLY_ICONS = {
  oil:'🛢️', filter:'🌀', blade:'⚔️', tire:'🔘', belt:'〰️',
  battery:'🔋', fastener:'🔩', safety:'🦺', fuel:'⛽', other:'📦',
}
