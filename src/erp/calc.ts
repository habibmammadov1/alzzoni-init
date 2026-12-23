import type { Loc, Plan, ProductionOrder, PurchaseOrder, Requirement, SalesOrder, State, Transfer, WorkshopId } from './types'

export const round = (value: number) => Math.round(value * 1000) / 1000
export const sum = <T>(list: T[], fn: (item: T) => number) => round(list.reduce((total, item) => total + fn(item), 0))

const pad = (value: number) => String(value).padStart(2, '0')
/** ISO date, `offset` days from today, in local time. */
export function day(offset = 0) {
  const d = new Date()
  d.setDate(d.getDate() + offset)
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`
}
export function now() {
  const d = new Date()
  return `${day()}T${pad(d.getHours())}:${pad(d.getMinutes())}`
}

export const materialOf = (s: State, code: string) => s.materials.find((m) => m.code === code)
export const itemName = (s: State, code: string) => (materialOf(s, code) ?? s.products.find((p) => p.code === code))?.name ?? code
export const unitOf = (s: State, code: string) => (materialOf(s, code) ?? s.products.find((p) => p.code === code))?.unit ?? ''
export const locName = (s: State, loc: Loc) => s.warehouses.find((w) => w.code === loc)?.name ?? loc
export const workshopName = (s: State, id: WorkshopId) => `Sex ${id} · ${s.workshops.find((w) => w.code === id)?.name ?? ''}`

// ---------- Stock ----------
export const stock = (s: State, loc: Loc, code: string) => sum(s.movements.filter((x) => x.loc === loc && x.m === code), (x) => x.qty)
/** Promised to the workshops but still on the central shelf. */
export const centralReserved = (s: State, code: string) => sum(s.transfers.filter((t) => t.m === code), (t) => t.qty - t.sent)
export const centralFree = (s: State, code: string) => Math.max(0, round(stock(s, 'C', code) - centralReserved(s, code)))
/** Workshop stock that reports waiting for approval have already used. */
export const pendingUse = (s: State, workshop: WorkshopId, code: string, exceptReport?: string) =>
  sum(
    s.reports.filter((r) => r.status === 'pending' && r.no !== exceptReport && orderOf(s, r.po).workshop === workshop),
    (r) => r.materials.find((x) => x.m === code)?.actual ?? 0,
  )

// ---------- BOM ----------
export const versionsOf = (s: State, product: string) => s.boms.filter((b) => b.product === product).sort((a, b) => b.version - a.version)
/** The newest version already in force. */
export const currentBom = (s: State, product: string) => versionsOf(s, product).find((b) => b.from <= day())
export const bomLines = (s: State, product: string, version: number) =>
  s.boms.find((b) => b.product === product && b.version === version)?.lines ?? []
export const stagesOf = (s: State, product: string, version: number) => [...new Set(bomLines(s, product, version).map((l) => l.workshop))]
export const perUnit = (line: { qty: number; waste: number }) => line.qty * (1 + line.waste / 100)

// ---------- Orders ----------
export function orderOf(s: State, no: string) {
  const order = s.orders.find((o) => o.no === no)
  if (!order) throw new Error(`${no} istehsal əmri tapılmadı.`)
  return order
}
export const produced = (s: State, po: ProductionOrder) => sum(s.reports.filter((r) => r.po === po.no && r.status === 'approved'), (r) => r.qty)
export const reported = (s: State, po: ProductionOrder, exceptReport?: string) =>
  sum(s.reports.filter((r) => r.po === po.no && r.no !== exceptReport && (r.status === 'approved' || r.status === 'pending')), (r) => r.qty)
export const isOpen = (po: ProductionOrder) => po.status === 'planned' || po.status === 'running'
export const isLate = (po: ProductionOrder) => isOpen(po) && po.end < day()
export const orderMaterials = (s: State, po: ProductionOrder) => bomLines(s, po.product, po.bom).filter((l) => l.workshop === po.stage)
/** Consumption by the BOM for `qty` pieces, one row per material. */
export function normFor(s: State, po: ProductionOrder, qty: number) {
  const totals = new Map<string, number>()
  orderMaterials(s, po).forEach((l) => totals.set(l.m, (totals.get(l.m) ?? 0) + perUnit(l) * qty))
  return [...totals].map(([m, norm]) => ({ m, norm: round(norm) }))
}

export const planned = (s: State, order: string, product: string, exceptPlan?: string) =>
  sum(
    s.plans.filter((p) => p.status !== 'cancelled' && p.no !== exceptPlan).flatMap((p) => p.lines).filter((l) => l.order === order && l.product === product),
    (l) => l.qty,
  )
export const leftToPlan = (s: State, order: SalesOrder, product: string, exceptPlan?: string) =>
  round(sum(order.lines.filter((l) => l.product === product), (l) => l.qty) - planned(s, order.no, product, exceptPlan))

/** Share of a plan's work that is approved, 0-1. */
export function planProgress(s: State, plan: Plan) {
  const orders = s.orders.filter((o) => o.plan === plan.no && o.status !== 'cancelled')
  return orders.length ? sum(orders, (o) => produced(s, o)) / sum(orders, (o) => o.qty) : 0
}

// ---------- MRP ----------
export type Source = { ref: string; product: string; qty: number; per: number; waste: number; total: number }
export type MrpRow = {
  workshop: WorkshopId; m: string; gross: number; stock: number; reserved: number; free: number
  /** Already asked from the central warehouse for this plan and not yet received. */
  moving: number
  need: number; central: number; allocated: number
  /** Already asked from purchasing for this plan and not yet received. */
  buying: number
  purchase: number; sources: Source[]; holders: { ref: string; qty: number }[]
}

type Demand = Source & { workshop: WorkshopId; m: string }

function demandOf(s: State, plan: Plan): Demand[] {
  const work =
    plan.status === 'confirmed'
      ? s.orders.filter((o) => o.plan === plan.no && isOpen(o)).map((o) => ({ ref: o.no, product: o.product, bom: o.bom, from: o.stage, to: o.workshop, qty: round(o.qty - produced(s, o)) }))
      : plan.lines.flatMap((l) => l.stages.map((g) => ({ ref: l.order, product: l.product, bom: l.bom, from: g.from, to: g.to, qty: l.qty })))
  return work.flatMap((w) =>
    bomLines(s, w.product, w.bom).filter((l) => l.workshop === w.from)
      .map((l) => ({ ref: w.ref, product: w.product, qty: w.qty, per: l.qty, waste: l.waste, total: round(perUnit(l) * w.qty), workshop: w.to, m: l.m })),
  )
}

export const openTransfer = (t: Transfer) => round(t.qty - t.got)

/** Net requirement of one plan: workshop stock first, then the central warehouse, and only the rest is bought. */
export function mrp(s: State, plan: Plan): MrpRow[] {
  const earlier = s.plans.filter((p) => p.status === 'confirmed' && p.no !== plan.no && (plan.status === 'draft' || p.no < plan.no))
  const others = earlier.flatMap((p) => demandOf(s, p))
  const demand = demandOf(s, plan)
  const free = new Map<string, number>()
  const buying = new Map<string, number>()
  const keys = [...new Set(demand.map((d) => `${d.workshop}|${d.m}`))].sort()

  return keys.map((key) => {
    const [workshop, m] = key.split('|') as [WorkshopId, string]
    const same = (d: Demand) => d.workshop === workshop && d.m === m
    const sources = demand.filter(same)
    const whole = unitOf(s, m) === 'ədəd'
    const total = sum(sources, (d) => d.total)
    const gross = whole ? Math.ceil(total) : total
    const shelf = stock(s, workshop, m)
    const holders = others.filter(same).map((d) => ({ ref: d.ref, qty: d.total }))
    const reserved = Math.min(shelf, sum(holders, (h) => h.qty))
    const available = round(shelf - reserved)
    const moving = sum(s.transfers.filter((t) => t.plan === plan.no && t.workshop === workshop && t.m === m), openTransfer)
    const lack = Math.max(0, round(gross - available - moving))
    const need = whole ? Math.ceil(lack) : lack

    const central = free.get(m) ?? centralFree(s, m)
    const allocated = Math.min(need, whole ? Math.floor(central) : central)
    free.set(m, round(central - allocated))

    const ordered = buying.get(m) ?? sum(s.requirements.filter((r) => r.plan === plan.no && r.m === m), (r) => Math.max(0, r.qty - r.received))
    const covered = Math.min(ordered, round(need - allocated))
    buying.set(m, round(ordered - covered))

    return {
      workshop, m, gross, stock: shelf, reserved: round(reserved), free: available, moving, need, central, allocated,
      buying: covered, purchase: round(need - allocated - covered), sources, holders,
    }
  })
}

// ---------- Purchasing ----------
export const ordered = (s: State, req: Requirement) => sum(s.purchases.flatMap((p) => p.lines).filter((l) => l.req === req.no), (l) => l.qty)
export type RequirementStatus = 'open' | 'part' | 'ordered' | 'done'
export function requirementStatus(s: State, req: Requirement): RequirementStatus {
  if (req.received >= req.qty) return 'done'
  const qty = ordered(s, req)
  return qty >= req.qty ? 'ordered' : qty > 0 ? 'part' : 'open'
}
export const purchaseStatus = (p: PurchaseOrder) => (p.lines.every((l) => l.got >= l.qty) ? 'received' : p.lines.some((l) => l.got > 0) ? 'partial' : 'waiting')
export const purchaseTotal = (p: PurchaseOrder) => sum(p.lines, (l) => l.qty * l.price)

export function transferStatus(t: Transfer) {
  if (t.got >= t.qty) return 'done'
  if (t.sent > t.got) return 'transit'
  return t.got > 0 ? 'part' : 'asked'
}
export const stockStatus = (free: number, min: number) => (free <= 0 ? 'none' : free < min ? 'low' : 'ok')
