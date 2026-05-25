import { createClient } from '@supabase/supabase-js'
import { createHash } from 'crypto'
import { getSeedData } from '../src/data/seed.js'

const supabase = createClient(
  process.env.VITE_SUPABASE_URL,
  process.env.VITE_SUPABASE_ANON_KEY
)

// Convert old string IDs (c1, e1, m1…) to deterministic UUIDs so that
// foreign key references stay consistent across runs.
function toUUID(str) {
  const h = createHash('md5').update(str).digest('hex')
  return `${h.slice(0,8)}-${h.slice(8,12)}-4${h.slice(13,16)}-${h.slice(16,20)}-${h.slice(20,32)}`
}

async function seed() {
  const { categories, equipment, maintenance, supplies } = getSeedData()

  const catRows = categories.map(c => ({
    id: toUUID(c.id), name: c.name, emoji: c.emoji, color: c.color,
  }))
  const { error: catErr } = await supabase.from('categories').upsert(catRows, { onConflict: 'id' })
  if (catErr) throw catErr
  console.log(`✓ ${catRows.length} categories`)

  const eqRows = equipment.map(e => ({
    id: toUUID(e.id), name: e.name, asset_id: e.assetId,
    category_id: e.category ? toUUID(e.category) : null,
    status: e.status, make: e.make || null, model: e.model || null,
    year: e.year || null, serial: e.serial || null,
    plate: e.plate || null, color: e.color || null,
    value: e.value || null, purch_date: e.purchDate || null,
    insurance: e.insurance || null, warranty: e.warranty || null,
    hours: e.hours ?? null, fuel: e.fuel || null,
    assigned: e.assigned || null, location: e.location || null,
    notes: e.notes || null, tags: e.tags ?? [], img: null,
    created_at: new Date(e.createdAt).toISOString(),
    updated_at: new Date(e.updatedAt).toISOString(),
  }))
  const { error: eqErr } = await supabase.from('equipment').upsert(eqRows, { onConflict: 'id' })
  if (eqErr) throw eqErr
  console.log(`✓ ${eqRows.length} equipment`)

  const taskRows = maintenance.map(m => ({
    id: toUUID(m.id), eq_id: toUUID(m.eqId), name: m.name,
    type: m.type || null, freq: m.freq || null,
    last_date: m.lastDate || null, last_hours: m.lastHours ?? null,
    int_hours: m.intHours ?? null, notes: m.notes || null,
    est_cost: m.estCost ?? null,
  }))
  const { error: taskErr } = await supabase.from('maintenance_tasks').upsert(taskRows, { onConflict: 'id' })
  if (taskErr) throw taskErr
  console.log(`✓ ${taskRows.length} maintenance tasks`)

  const completions = maintenance.flatMap(m =>
    (m.completions ?? []).map((c, i) => ({
      id: toUUID(`${m.id}-c${i}`),
      task_id: toUUID(m.id),
      date: c.date, hours: c.hours ?? null, cost: c.cost ?? null,
      tech: c.tech || null, notes: c.notes || null,
      ts: c.ts ? new Date(c.ts).toISOString() : new Date().toISOString(),
    }))
  )
  if (completions.length) {
    const { error: cErr } = await supabase.from('maintenance_completions').upsert(completions, { onConflict: 'id' })
    if (cErr) throw cErr
  }
  console.log(`✓ ${completions.length} completions`)

  const supRows = supplies.map(s => ({
    id: toUUID(s.id), name: s.name, cat: s.cat || null,
    unit: s.unit || null, stock: s.stock ?? 0,
    reorder: s.reorder ?? null, cost: s.cost ?? null,
    supplier: s.supplier || null, compat: s.compat || null,
    location: s.location || null,
  }))
  const { error: supErr } = await supabase.from('supplies').upsert(supRows, { onConflict: 'id' })
  if (supErr) throw supErr
  console.log(`✓ ${supRows.length} supplies`)

  const { error: alogErr } = await supabase.from('audit_log').upsert(
    [{ id: toUUID('a0'), type: 'create', name: 'System', detail: 'Demo fleet data loaded', src: 'seed' }],
    { onConflict: 'id' }
  )
  if (alogErr) throw alogErr
  console.log('✓ audit log entry')

  const { error: settingsErr } = await supabase
    .from('settings').upsert({ id: 1, due_days: 7, due_hours: 10 })
  if (settingsErr) throw settingsErr
  console.log('✓ settings')

  console.log('\nSeed complete.')
}

seed().catch(err => {
  console.error('Seed failed:', err.message)
  process.exit(1)
})
