import { useCallback } from 'react'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { supabase } from '../lib/supabase.js'
import { useToast } from '../components/Toast.jsx'

// ─── uid ─────────────────────────────────────────────────────────
const uid = () => crypto.randomUUID()

const defaultSettings = { dueDays: 7, dueHours: 10 }

// ─── Mappers: DB row (snake_case) → JS shape (camelCase) ─────────

function mapEquipment(row) {
  return {
    id:        row.id,
    name:      row.name,
    assetId:   row.asset_id,
    category:  row.category_id,
    status:    row.status,
    make:      row.make,
    model:     row.model,
    year:      row.year,
    serial:    row.serial,
    plate:     row.plate,
    color:     row.color,
    value:     row.value,
    purchDate: row.purch_date,
    insurance: row.insurance,
    warranty:  row.warranty,
    hours:     row.hours,
    fuel:      row.fuel,
    assigned:  row.assigned,
    location:  row.location,
    notes:     row.notes,
    tags:      row.tags ?? [],
    img:       row.img,
    createdAt: row.created_at ? new Date(row.created_at).getTime() : Date.now(),
    updatedAt: row.updated_at ? new Date(row.updated_at).getTime() : Date.now(),
  }
}

function mapMaintTask(row) {
  return {
    id:          row.id,
    eqId:        row.eq_id,
    name:        row.name,
    type:        row.type,
    freq:        row.freq,
    lastDate:    row.last_date,
    lastHours:   row.last_hours,
    intHours:    row.int_hours,
    notes:       row.notes,
    estCost:     row.est_cost,
    completions: (row.maintenance_completions ?? []).map(mapCompletion),
  }
}

function mapCompletion(row) {
  return {
    id:    row.id,
    date:  row.date,
    hours: row.hours,
    cost:  row.cost,
    tech:  row.tech,
    notes: row.notes,
    ts:    row.ts ? new Date(row.ts).getTime() : Date.now(),
  }
}

function mapSupply(row) {
  return {
    id:       row.id,
    name:     row.name,
    cat:      row.cat,
    unit:     row.unit,
    stock:    row.stock,
    reorder:  row.reorder,
    cost:     row.cost,
    supplier: row.supplier,
    compat:   row.compat,
    location: row.location,
  }
}

function mapAuditLog(row) {
  return {
    id:     row.id,
    type:   row.type,
    name:   row.name,
    detail: row.detail,
    ts:     row.ts ? new Date(row.ts).getTime() : Date.now(),
    src:    row.src,
  }
}

// ─── Mappers: JS shape → DB row (handles partial patches safely) ──
// Uses conditional assignment so undefined fields are omitted from
// the object — Supabase then ignores them on UPDATE (no accidental nulls).

function eqToRow(eq) {
  const row = {}
  if (eq.name      !== undefined) row.name        = eq.name
  if (eq.assetId   !== undefined) row.asset_id    = eq.assetId
  if (eq.category  !== undefined) row.category_id = eq.category || null
  if (eq.status    !== undefined) row.status      = eq.status
  if (eq.make      !== undefined) row.make        = eq.make     || null
  if (eq.model     !== undefined) row.model       = eq.model    || null
  if (eq.year      !== undefined) row.year        = eq.year     || null
  if (eq.serial    !== undefined) row.serial      = eq.serial   || null
  if (eq.plate     !== undefined) row.plate       = eq.plate    || null
  if (eq.color     !== undefined) row.color       = eq.color    || null
  if (eq.value     !== undefined) row.value       = eq.value    || null
  if (eq.purchDate !== undefined) row.purch_date  = eq.purchDate  || null
  if (eq.insurance !== undefined) row.insurance   = eq.insurance  || null
  if (eq.warranty  !== undefined) row.warranty    = eq.warranty   || null
  if (eq.hours     !== undefined) row.hours       = eq.hours    ?? null
  if (eq.fuel      !== undefined) row.fuel        = eq.fuel     || null
  if (eq.assigned  !== undefined) row.assigned    = eq.assigned || null
  if (eq.location  !== undefined) row.location    = eq.location || null
  if (eq.notes     !== undefined) row.notes       = eq.notes    || null
  if (eq.tags      !== undefined) row.tags        = eq.tags     ?? []
  if (eq.img       !== undefined) row.img         = eq.img      || null
  return row
}

function taskToRow(task) {
  const row = {}
  if (task.eqId      !== undefined) row.eq_id      = task.eqId
  if (task.name      !== undefined) row.name       = task.name
  if (task.type      !== undefined) row.type       = task.type      || null
  if (task.freq      !== undefined) row.freq       = task.freq      || null
  if (task.lastDate  !== undefined) row.last_date  = task.lastDate  || null
  if (task.lastHours !== undefined) row.last_hours = task.lastHours ?? null
  if (task.intHours  !== undefined) row.int_hours  = task.intHours  ?? null
  if (task.notes     !== undefined) row.notes      = task.notes     || null
  if (task.estCost   !== undefined) row.est_cost   = task.estCost   ?? null
  return row
}

function supplyToRow(sup) {
  const row = {}
  if (sup.name     !== undefined) row.name     = sup.name
  if (sup.cat      !== undefined) row.cat      = sup.cat      || null
  if (sup.unit     !== undefined) row.unit     = sup.unit     || null
  if (sup.stock    !== undefined) row.stock    = sup.stock    ?? 0
  if (sup.reorder  !== undefined) row.reorder  = sup.reorder  ?? null
  if (sup.cost     !== undefined) row.cost     = sup.cost     ?? null
  if (sup.supplier !== undefined) row.supplier = sup.supplier || null
  if (sup.compat   !== undefined) row.compat   = sup.compat   || null
  if (sup.location !== undefined) row.location = sup.location || null
  return row
}

// ─── Query functions ──────────────────────────────────────────────

async function fetchEquipment() {
  const { data, error } = await supabase
    .from('equipment')
    .select('*')
    .order('created_at', { ascending: true })
  if (error) throw error
  return data.map(mapEquipment)
}

async function fetchMaintenance() {
  const { data, error } = await supabase
    .from('maintenance_tasks')
    .select('*, maintenance_completions(*)')
    .order('id', { ascending: true })
  if (error) throw error
  return data.map(mapMaintTask)
}

async function fetchCategories() {
  const { data, error } = await supabase
    .from('categories')
    .select('*')
    .order('name', { ascending: true })
  if (error) throw error
  return data
}

async function fetchSupplies() {
  const { data, error } = await supabase
    .from('supplies')
    .select('*')
    .order('name', { ascending: true })
  if (error) throw error
  return data.map(mapSupply)
}

async function fetchAuditLog() {
  const { data, error } = await supabase
    .from('audit_log')
    .select('*')
    .order('ts', { ascending: false })
    .limit(300)
  if (error) throw error
  return data.map(mapAuditLog)
}

function mapWorkOrder(row) {
  return {
    id:          row.id,
    title:       row.title,
    description: row.description,
    eqId:        row.eq_id,
    status:      row.status,
    priority:    row.priority,
    assignedTo:  row.assigned_to,
    dueDate:     row.due_date,
    cost:        row.cost,
    notes:       row.notes,
    createdBy:   row.created_by,
    createdAt:   row.created_at ? new Date(row.created_at).getTime() : Date.now(),
    updatedAt:   row.updated_at ? new Date(row.updated_at).getTime() : Date.now(),
  }
}

function woToRow(wo) {
  const row = {}
  if (wo.title       !== undefined) row.title       = wo.title
  if (wo.description !== undefined) row.description = wo.description ?? null
  if (wo.eqId        !== undefined) row.eq_id       = wo.eqId ?? null
  if (wo.status      !== undefined) row.status      = wo.status
  if (wo.priority    !== undefined) row.priority    = wo.priority
  if (wo.assignedTo  !== undefined) row.assigned_to = wo.assignedTo ?? null
  if (wo.dueDate     !== undefined) row.due_date    = wo.dueDate ?? null
  if (wo.cost        !== undefined) row.cost        = wo.cost ?? null
  if (wo.notes       !== undefined) row.notes       = wo.notes ?? null
  if (wo.createdBy   !== undefined) row.created_by  = wo.createdBy ?? null
  return row
}

async function fetchWorkOrders() {
  const { data, error } = await supabase
    .from('work_orders')
    .select('*')
    .order('created_at', { ascending: false })
  if (error) throw error
  return data.map(mapWorkOrder)
}

async function fetchFuelLog() {
  const { data, error } = await supabase
    .from('fuel_log')
    .select('*, equipment(name, asset_id)')
    .order('date', { ascending: false })
    .order('ts',   { ascending: false })
  if (error) throw error
  return data.map(row => ({
    id:       row.id,
    eqId:     row.eq_id,
    eqName:   row.equipment?.name     ?? '',
    assetId:  row.equipment?.asset_id ?? '',
    date:     row.date,
    gallons:  row.gallons,
    priceGal: row.price_gal,
    total:    row.total,
    hours:    row.hours,
    filledBy: row.filled_by,
    notes:    row.notes,
    ts:       row.ts ? new Date(row.ts).getTime() : Date.now(),
  }))
}

async function fetchDailyCheckouts() {
  const today = new Date().toISOString().slice(0, 10)
  const { data, error } = await supabase
    .from('daily_checkouts')
    .select('*')
    .eq('date', today)
    .order('checked_out_at', { ascending: true })
  if (error) throw error
  return data.map(row => ({
    id:           row.id,
    date:         row.date,
    itemName:     row.item_name,
    eqId:         row.eq_id,
    quantity:     row.quantity,
    takenBy:      row.taken_by,
    notes:        row.notes,
    checkedOutAt: row.checked_out_at,
    returnedAt:   row.returned_at,
  }))
}

async function fetchSettings() {
  const { data, error } = await supabase
    .from('settings')
    .select('*')
    .eq('id', 1)
    .single()
  if (error) {
    if (error.code === 'PGRST116') return defaultSettings // no row yet
    throw error
  }
  return { dueDays: data.due_days, dueHours: data.due_hours }
}

// ─── Hook ─────────────────────────────────────────────────────────

export function useStore() {
  const queryClient = useQueryClient()
  const toast = useToast()

  // ── Queries ──────────────────────────────────────────────────
  const { data: equipment   = [] } = useQuery({ queryKey: ['equipment'],   queryFn: fetchEquipment   })
  const { data: maintenance = [] } = useQuery({ queryKey: ['maintenance'], queryFn: fetchMaintenance })
  const { data: categories  = [] } = useQuery({ queryKey: ['categories'],  queryFn: fetchCategories  })
  const { data: supplies    = [] } = useQuery({ queryKey: ['supplies'],    queryFn: fetchSupplies    })
  const { data: auditLog    = [] } = useQuery({ queryKey: ['auditLog'],    queryFn: fetchAuditLog    })
  const { data: settings  = defaultSettings } = useQuery({ queryKey: ['settings'],  queryFn: fetchSettings  })
  const { data: fuelLog     = [] } = useQuery({ queryKey: ['fuelLog'],     queryFn: fetchFuelLog     })
  const { data: workOrders       = [] } = useQuery({ queryKey: ['workOrders'],     queryFn: fetchWorkOrders     })
  const { data: dailyCheckouts   = [] } = useQuery({ queryKey: ['dailyCheckouts'], queryFn: fetchDailyCheckouts })

  // ── Daily Checkouts ───────────────────────────────────────────
  const addCheckoutMut = useMutation({
    mutationFn: async (entry) => {
      const { error } = await supabase.from('daily_checkouts').insert({
        id:       uid(),
        date:     new Date().toISOString().slice(0, 10),
        item_name: entry.itemName,
        eq_id:    entry.eqId    ?? null,
        quantity:  entry.quantity ?? 1,
        taken_by:  entry.takenBy  ?? null,
        notes:     entry.notes    ?? null,
      })
      if (error) throw error
    },
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['dailyCheckouts'] }),
    onError: () => toast('Failed to check out item', 'error'),
  })
  const addCheckout = useCallback((entry) => addCheckoutMut.mutate(entry), [addCheckoutMut])

  const returnCheckoutMut = useMutation({
    mutationFn: async (id) => {
      const { error } = await supabase
        .from('daily_checkouts')
        .update({ returned_at: new Date().toISOString() })
        .eq('id', id)
      if (error) throw error
    },
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['dailyCheckouts'] }),
    onError: () => toast('Failed to return item', 'error'),
  })
  const returnCheckout = useCallback((id) => returnCheckoutMut.mutate(id), [returnCheckoutMut])

  const deleteCheckoutMut = useMutation({
    mutationFn: async (id) => {
      const { error } = await supabase.from('daily_checkouts').delete().eq('id', id)
      if (error) throw error
    },
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['dailyCheckouts'] }),
    onError: () => toast('Failed to remove entry', 'error'),
  })
  const deleteCheckout = useCallback((id) => deleteCheckoutMut.mutate(id), [deleteCheckoutMut])

  // ── Audit log (exported for external callers) ─────────────────
  const alog = useCallback(async (type, name, detail, src = 'user') => {
    await supabase.from('audit_log').insert({ id: uid(), type, name, detail, src })
    queryClient.invalidateQueries({ queryKey: ['auditLog'] })
  }, [queryClient])

  // ── Equipment ─────────────────────────────────────────────────
  const addEquipmentMut = useMutation({
    mutationFn: async (eq) => {
      const id = uid()
      const { error } = await supabase.from('equipment').insert({ id, ...eqToRow(eq) })
      if (error) throw error
      await supabase.from('audit_log').insert({
        id: uid(), type: 'create', name: eq.name,
        detail: `Added — ${eq.assetId}`, src: 'user',
      })
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['equipment'] })
      queryClient.invalidateQueries({ queryKey: ['auditLog'] })
    },
    onError: () => toast('Failed to add equipment', 'error'),
  })
  const addEquipment = useCallback((eq) => addEquipmentMut.mutate(eq), [addEquipmentMut])

  const updateEquipmentMut = useMutation({
    mutationFn: async ({ id, patch, name }) => {
      const { error } = await supabase
        .from('equipment')
        .update({ ...eqToRow(patch), updated_at: new Date().toISOString() })
        .eq('id', id)
      if (error) throw error
      await supabase.from('audit_log').insert({
        id: uid(), type: 'edit', name, detail: 'Equipment updated', src: 'user',
      })
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['equipment'] })
      queryClient.invalidateQueries({ queryKey: ['auditLog'] })
    },
    onError: () => toast('Failed to update equipment', 'error'),
  })
  const updateEquipment = useCallback((id, patch) => {
    const eq = equipment.find(e => e.id === id)
    updateEquipmentMut.mutate({ id, patch, name: eq?.name ?? id })
  }, [updateEquipmentMut, equipment])

  const deleteEquipmentMut = useMutation({
    mutationFn: async ({ id, name }) => {
      const { error } = await supabase.from('equipment').delete().eq('id', id)
      if (error) throw error
      await supabase.from('audit_log').insert({
        id: uid(), type: 'delete', name, detail: 'Equipment deleted', src: 'user',
      })
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['equipment'] })
      queryClient.invalidateQueries({ queryKey: ['maintenance'] })
      queryClient.invalidateQueries({ queryKey: ['auditLog'] })
    },
    onError: () => toast('Failed to delete equipment', 'error'),
  })
  const deleteEquipment = useCallback((id) => {
    const eq = equipment.find(e => e.id === id)
    deleteEquipmentMut.mutate({ id, name: eq?.name ?? id })
  }, [deleteEquipmentMut, equipment])

  const logHoursMut = useMutation({
    mutationFn: async ({ id, newHours, note, oldHours, name }) => {
      const { error } = await supabase
        .from('equipment')
        .update({ hours: newHours, updated_at: new Date().toISOString() })
        .eq('id', id)
      if (error) throw error
      await supabase.from('audit_log').insert({
        id: uid(), type: 'hours', name,
        detail: `Hours: ${oldHours}h → ${newHours}h${note ? ' (' + note + ')' : ''}`,
        src: 'user',
      })
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['equipment'] })
      queryClient.invalidateQueries({ queryKey: ['auditLog'] })
    },
    onError: () => toast('Failed to log hours', 'error'),
  })
  const logHours = useCallback((id, newHours, note) => {
    const eq = equipment.find(e => e.id === id)
    logHoursMut.mutate({ id, newHours, note, oldHours: eq?.hours ?? 0, name: eq?.name ?? id })
  }, [logHoursMut, equipment])

  // ── Maintenance ───────────────────────────────────────────────
  const addMaintTaskMut = useMutation({
    mutationFn: async (task) => {
      const id = uid()
      const { error } = await supabase.from('maintenance_tasks').insert({ id, ...taskToRow(task) })
      if (error) throw error
      const eq = equipment.find(e => e.id === task.eqId)
      await supabase.from('audit_log').insert({
        id: uid(), type: 'maint', name: eq?.name ?? task.eqId,
        detail: `Task added: ${task.name}`, src: 'user',
      })
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['maintenance'] })
      queryClient.invalidateQueries({ queryKey: ['auditLog'] })
    },
    onError: () => toast('Failed to add task', 'error'),
  })
  const addMaintTask = useCallback((task) => addMaintTaskMut.mutate(task), [addMaintTaskMut])

  const updateMaintTaskMut = useMutation({
    mutationFn: async ({ id, patch }) => {
      const { error } = await supabase.from('maintenance_tasks').update(taskToRow(patch)).eq('id', id)
      if (error) throw error
    },
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['maintenance'] }),
    onError: () => toast('Failed to update task', 'error'),
  })
  const updateMaintTask = useCallback((id, patch) => updateMaintTaskMut.mutate({ id, patch }), [updateMaintTaskMut])

  const deleteMaintTaskMut = useMutation({
    mutationFn: async ({ id, taskName, eqName }) => {
      const { error } = await supabase.from('maintenance_tasks').delete().eq('id', id)
      if (error) throw error
      await supabase.from('audit_log').insert({
        id: uid(), type: 'delete', name: eqName,
        detail: `Task removed: ${taskName}`, src: 'user',
      })
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['maintenance'] })
      queryClient.invalidateQueries({ queryKey: ['auditLog'] })
    },
    onError: () => toast('Failed to delete task', 'error'),
  })
  const deleteMaintTask = useCallback((id) => {
    const task = maintenance.find(m => m.id === id)
    const eq   = equipment.find(e => e.id === task?.eqId)
    deleteMaintTaskMut.mutate({ id, taskName: task?.name, eqName: eq?.name ?? '' })
  }, [deleteMaintTaskMut, maintenance, equipment])

  const completeMaintTaskMut = useMutation({
    mutationFn: async ({ id, completion, taskName, eqName }) => {
      const { error: compErr } = await supabase.from('maintenance_completions').insert({
        id:      uid(),
        task_id: id,
        date:    completion.date,
        hours:   completion.hours ?? null,
        cost:    completion.cost  ?? null,
        tech:    completion.tech  || null,
        notes:   completion.notes || null,
      })
      if (compErr) throw compErr

      const taskPatch = { last_date: completion.date }
      if (completion.hours != null) taskPatch.last_hours = completion.hours
      const { error: taskErr } = await supabase
        .from('maintenance_tasks').update(taskPatch).eq('id', id)
      if (taskErr) throw taskErr

      const detail = `${taskName} completed${completion.tech ? ' by ' + completion.tech : ''}${completion.cost ? ' ($' + completion.cost + ')' : ''}`
      await supabase.from('audit_log').insert({
        id: uid(), type: 'maint', name: eqName, detail, src: 'user',
      })
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['maintenance'] })
      queryClient.invalidateQueries({ queryKey: ['auditLog'] })
    },
    onError: () => toast('Failed to record completion', 'error'),
  })
  const completeMaintTask = useCallback((id, completion) => {
    const task = maintenance.find(m => m.id === id)
    const eq   = equipment.find(e => e.id === task?.eqId)
    completeMaintTaskMut.mutate({ id, completion, taskName: task?.name, eqName: eq?.name ?? '' })
  }, [completeMaintTaskMut, maintenance, equipment])

  // ── Categories ────────────────────────────────────────────────
  const addCategoryMut = useMutation({
    mutationFn: async (cat) => {
      const { error } = await supabase.from('categories').insert({ id: uid(), ...cat })
      if (error) throw error
    },
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['categories'] }),
    onError: () => toast('Failed to add category', 'error'),
  })
  const addCategory = useCallback((cat) => addCategoryMut.mutate(cat), [addCategoryMut])

  const updateCategoryMut = useMutation({
    mutationFn: async ({ id, patch }) => {
      const { error } = await supabase.from('categories').update(patch).eq('id', id)
      if (error) throw error
    },
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['categories'] }),
    onError: () => toast('Failed to update category', 'error'),
  })
  const updateCategory = useCallback((id, patch) => updateCategoryMut.mutate({ id, patch }), [updateCategoryMut])

  const deleteCategoryMut = useMutation({
    mutationFn: async (id) => {
      const { error } = await supabase.from('categories').delete().eq('id', id)
      if (error) throw error
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['categories'] })
      queryClient.invalidateQueries({ queryKey: ['equipment'] }) // category_id → null via cascade
    },
    onError: () => toast('Failed to delete category', 'error'),
  })
  const deleteCategory = useCallback((id) => deleteCategoryMut.mutate(id), [deleteCategoryMut])

  // ── Supplies ──────────────────────────────────────────────────
  const addSupplyMut = useMutation({
    mutationFn: async (sup) => {
      const { error } = await supabase.from('supplies').insert({ id: uid(), ...supplyToRow(sup) })
      if (error) throw error
      await supabase.from('audit_log').insert({
        id: uid(), type: 'create', name: sup.name, detail: 'Supply added', src: 'user',
      })
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['supplies'] })
      queryClient.invalidateQueries({ queryKey: ['auditLog'] })
    },
    onError: () => toast('Failed to add supply', 'error'),
  })
  const addSupply = useCallback((sup) => addSupplyMut.mutate(sup), [addSupplyMut])

  const updateSupplyMut = useMutation({
    mutationFn: async ({ id, patch }) => {
      const { error } = await supabase.from('supplies').update(supplyToRow(patch)).eq('id', id)
      if (error) throw error
    },
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['supplies'] }),
    onError: () => toast('Failed to update supply', 'error'),
  })
  const updateSupply = useCallback((id, patch) => updateSupplyMut.mutate({ id, patch }), [updateSupplyMut])

  const deleteSupplyMut = useMutation({
    mutationFn: async (id) => {
      const { error } = await supabase.from('supplies').delete().eq('id', id)
      if (error) throw error
    },
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['supplies'] }),
    onError: () => toast('Failed to delete supply', 'error'),
  })
  const deleteSupply = useCallback((id) => deleteSupplyMut.mutate(id), [deleteSupplyMut])

  const adjustSupplyMut = useMutation({
    mutationFn: async ({ id, delta, sup }) => {
      const newStock = Math.max(0, (sup?.stock ?? 0) + delta)
      const { error } = await supabase.from('supplies').update({ stock: newStock }).eq('id', id)
      if (error) throw error
      await supabase.from('audit_log').insert({
        id: uid(), type: 'edit', name: sup?.name ?? id,
        detail: `Stock: ${delta > 0 ? '+' : ''}${delta} → ${newStock} ${sup?.unit ?? ''}`,
        src: 'user',
      })
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['supplies'] })
      queryClient.invalidateQueries({ queryKey: ['auditLog'] })
    },
    onError: () => toast('Failed to adjust stock', 'error'),
  })
  const adjustSupply = useCallback((id, delta) => {
    const sup = supplies.find(x => x.id === id)
    adjustSupplyMut.mutate({ id, delta, sup })
  }, [adjustSupplyMut, supplies])

  // ── Fuel log ──────────────────────────────────────────────────
  const addFuelEntryMut = useMutation({
    mutationFn: async (entry) => {
      const { error } = await supabase.from('fuel_log').insert({
        id:        uid(),
        eq_id:     entry.eqId,
        date:      entry.date,
        gallons:   entry.gallons,
        price_gal: entry.priceGal  || null,
        total:     entry.total     || null,
        hours:     entry.hours     || null,
        filled_by: entry.filledBy  || null,
        notes:     entry.notes     || null,
      })
      if (error) throw error
      const eq = equipment.find(e => e.id === entry.eqId)
      await supabase.from('audit_log').insert({
        id: uid(), type: 'fuel', name: eq?.name ?? entry.eqId,
        detail: `${entry.gallons}gal fueled${entry.total ? ' ($' + entry.total + ')' : ''}`, src: 'user',
      })
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['fuelLog'] })
      queryClient.invalidateQueries({ queryKey: ['auditLog'] })
    },
    onError: () => toast('Failed to log fuel', 'error'),
  })
  const addFuelEntry = useCallback((entry) => addFuelEntryMut.mutate(entry), [addFuelEntryMut])

  const deleteFuelEntryMut = useMutation({
    mutationFn: async (id) => {
      const { error } = await supabase.from('fuel_log').delete().eq('id', id)
      if (error) throw error
    },
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['fuelLog'] }),
    onError: () => toast('Failed to delete entry', 'error'),
  })
  const deleteFuelEntry = useCallback((id) => deleteFuelEntryMut.mutate(id), [deleteFuelEntryMut])

  // ── Work orders ───────────────────────────────────────────────
  const addWorkOrderMut = useMutation({
    mutationFn: async (wo) => {
      const id = uid()
      const { error } = await supabase.from('work_orders').insert({ id, ...woToRow(wo) })
      if (error) throw error
      await supabase.from('audit_log').insert({
        id: uid(), type: 'workorder', name: wo.title,
        detail: `Work order created — ${wo.priority} priority`, src: 'user',
      })
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['workOrders'] })
      queryClient.invalidateQueries({ queryKey: ['auditLog'] })
      toast('Work order created', 'success')
    },
    onError: () => toast('Failed to create work order', 'error'),
  })
  const addWorkOrder = useCallback((wo) => addWorkOrderMut.mutate(wo), [addWorkOrderMut])

  const updateWorkOrderMut = useMutation({
    mutationFn: async ({ id, patch }) => {
      const { error } = await supabase
        .from('work_orders')
        .update({ ...woToRow(patch), updated_at: new Date().toISOString() })
        .eq('id', id)
      if (error) throw error
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['workOrders'] })
      toast('Work order updated', 'success')
    },
    onError: () => toast('Failed to update work order', 'error'),
  })
  const updateWorkOrder = useCallback((id, patch) => updateWorkOrderMut.mutate({ id, patch }), [updateWorkOrderMut])

  const deleteWorkOrderMut = useMutation({
    mutationFn: async (id) => {
      const { error } = await supabase.from('work_orders').delete().eq('id', id)
      if (error) throw error
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['workOrders'] })
      toast('Work order deleted', 'success')
    },
    onError: () => toast('Failed to delete work order', 'error'),
  })
  const deleteWorkOrder = useCallback((id) => deleteWorkOrderMut.mutate(id), [deleteWorkOrderMut])

  // ── Settings ──────────────────────────────────────────────────
  const updateSettingsMut = useMutation({
    mutationFn: async (patch) => {
      const { error } = await supabase.from('settings').upsert({
        id:        1,
        due_days:  patch.dueDays  ?? settings.dueDays,
        due_hours: patch.dueHours ?? settings.dueHours,
      })
      if (error) throw error
    },
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['settings'] }),
    onError: () => toast('Failed to save settings', 'error'),
  })
  const updateSettings = useCallback((patch) => updateSettingsMut.mutate(patch), [updateSettingsMut])

  // ── Audit log ─────────────────────────────────────────────────
  const clearAuditLogMut = useMutation({
    mutationFn: async () => {
      const { error } = await supabase.from('audit_log').delete().gte('id', '')
      if (error) throw error
    },
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['auditLog'] }),
    onError: () => toast('Failed to clear log', 'error'),
  })
  const clearAuditLog = useCallback(() => clearAuditLogMut.mutate(), [clearAuditLogMut])

  // ── Data management ───────────────────────────────────────────
  const exportJSON = useCallback(() => {
    const state = { equipment, maintenance, categories, supplies, auditLog, settings }
    const blob = new Blob([JSON.stringify(state, null, 2)], { type: 'application/json' })
    const a = document.createElement('a')
    a.href = URL.createObjectURL(blob)
    a.download = `groundwork-${new Date().toISOString().slice(0, 10)}.json`
    a.click()
  }, [equipment, maintenance, categories, supplies, auditLog, settings])

  const exportCSV = useCallback(() => {
    const headers = ['AssetID','Name','Category','Make','Model','Year','Status','Hours','Value','Assigned','Location','Serial','Fuel','Tags']
    const rows = equipment.map(e => [
      e.assetId, e.name,
      categories.find(c => c.id === e.category)?.name ?? '',
      e.make ?? '', e.model ?? '', e.year ?? '', e.status ?? '',
      e.hours ?? '', e.value ?? '', e.assigned ?? '', e.location ?? '',
      e.serial ?? '', e.fuel ?? '', (e.tags ?? []).join(';'),
    ])
    const csv = [headers, ...rows]
      .map(r => r.map(c => `"${String(c ?? '').replace(/"/g, '""')}"`).join(','))
      .join('\n')
    const blob = new Blob([csv], { type: 'text/csv' })
    const a = document.createElement('a')
    a.href = URL.createObjectURL(blob)
    a.download = `fleet-${new Date().toISOString().slice(0, 10)}.csv`
    a.click()
  }, [equipment, categories])

  const importJSON = useCallback(async (file) => {
    const text = await file.text()
    const data = JSON.parse(text)

    // Insert in FK dependency order: categories → equipment → tasks → completions → supplies → log
    if (data.categories?.length) {
      const { error } = await supabase.from('categories')
        .upsert(data.categories, { onConflict: 'id' })
      if (error) throw error
    }
    if (data.equipment?.length) {
      const rows = data.equipment.map(e => ({ id: e.id, ...eqToRow(e) }))
      const { error } = await supabase.from('equipment')
        .upsert(rows, { onConflict: 'id' })
      if (error) throw error
    }
    if (data.maintenance?.length) {
      const tasks = data.maintenance.map(m => ({ id: m.id, ...taskToRow(m) }))
      const { error } = await supabase.from('maintenance_tasks')
        .upsert(tasks, { onConflict: 'id' })
      if (error) throw error

      const completions = data.maintenance.flatMap(m =>
        (m.completions ?? []).map(c => ({
          id:      c.id ?? uid(),
          task_id: m.id,
          date:    c.date,
          hours:   c.hours   ?? null,
          cost:    c.cost    ?? null,
          tech:    c.tech    || null,
          notes:   c.notes   || null,
          ts:      c.ts ? new Date(c.ts).toISOString() : new Date().toISOString(),
        }))
      )
      if (completions.length) {
        const { error: cErr } = await supabase.from('maintenance_completions')
          .upsert(completions, { onConflict: 'id' })
        if (cErr) throw cErr
      }
    }
    if (data.supplies?.length) {
      const rows = data.supplies.map(s => ({ id: s.id, ...supplyToRow(s) }))
      const { error } = await supabase.from('supplies')
        .upsert(rows, { onConflict: 'id' })
      if (error) throw error
    }
    if (data.auditLog?.length) {
      const rows = data.auditLog.map(a => ({
        id:     a.id,
        type:   a.type,
        name:   a.name,
        detail: a.detail,
        ts:     a.ts ? new Date(a.ts).toISOString() : new Date().toISOString(),
        src:    a.src ?? 'user',
      }))
      const { error } = await supabase.from('audit_log')
        .upsert(rows, { onConflict: 'id' })
      if (error) throw error
    }

    await queryClient.invalidateQueries()
  }, [queryClient])

  const clearAll = useCallback(async () => {
    // Delete in reverse FK dependency order
    await supabase.from('maintenance_completions').delete().gte('id', '')
    await supabase.from('maintenance_tasks').delete().gte('id', '')
    await supabase.from('equipment').delete().gte('id', '')
    await supabase.from('categories').delete().gte('id', '')
    await supabase.from('supplies').delete().gte('id', '')
    await supabase.from('audit_log').delete().gte('id', '')
    await supabase.from('settings').upsert({ id: 1, due_days: 7, due_hours: 10 })
    await queryClient.invalidateQueries()
  }, [queryClient])

  return {
    equipment, maintenance, categories, supplies, auditLog, settings, fuelLog, workOrders, dailyCheckouts,
    addEquipment, updateEquipment, deleteEquipment, logHours,
    addMaintTask, updateMaintTask, deleteMaintTask, completeMaintTask,
    addCategory, updateCategory, deleteCategory,
    addSupply, updateSupply, deleteSupply, adjustSupply,
    addFuelEntry, deleteFuelEntry,
    addCheckout, returnCheckout, deleteCheckout,
    addWorkOrder, updateWorkOrder, deleteWorkOrder,
    updateSettings, exportJSON, importJSON, exportCSV,
    clearAll, clearAuditLog, alog,
  }
}
