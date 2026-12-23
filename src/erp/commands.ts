import {
  centralFree, day, isOpen, itemName, leftToPlan, locName, materialOf, mrp, normFor, now, ordered, orderOf, pendingUse, produced, reported, round,
  stagesOf, stock, sum, unitOf, versionsOf,
} from './calc'
import { seed } from './data'
import type { BomLine, Loc, Module, MovementType, Plan, PlanLine, Report, State, WorkshopId } from './types'

function nextNo(list: { no: string }[], prefix: string) {
  const last = Math.max(0, ...list.map((x) => Number(x.no.slice(-4))))
  return `${prefix}-${day().slice(0, 4)}-${String(last + 1).padStart(4, '0')}`
}
function find<T extends { no: string }>(list: T[], no: string): T {
  const item = list.find((x) => x.no === no)
  if (!item) throw new Error(`${no} tapılmadı.`)
  return item
}
function check(ok: unknown, message: string): asserts ok {
  if (!ok) throw new Error(message)
}
const positive = (qty: number) => check(Number.isFinite(qty) && qty > 0, 'Miqdar sıfırdan böyük olmalıdır.')
const move = (s: State, type: MovementType, m: string, qty: number, loc: Loc, ref: string, by: string) =>
  s.movements.push({ id: s.movements.length + 1, at: now(), type, m, qty: round(qty), loc, ref, by })
const log = (s: State, by: string, text: string) => s.log.unshift({ at: now(), by, text })

/**
 * Every change in the module, as the backend will do it later: each one gets a copy of the state, checks the input and edits the copy.
 * Throwing an Error with a readable message leaves the state as it was.
 */
export const commands = {
  // ---------- Planning ----------
  savePlan(s: State, i: { no?: string; start: string; end: string; lines: PlanLine[]; confirm: boolean }, by: string) {
    check(i.lines.length, 'Plana ən azı bir məhsul əlavə edin.')
    check(i.start && i.end && i.start <= i.end, 'Bitmə tarixi başlanğıcdan əvvəl ola bilməz.')
    i.lines.forEach((l) => {
      positive(l.qty)
      check(l.qty <= leftToPlan(s, find(s.sales, l.order), l.product, i.no), `${l.order}: miqdar planlaşdırılmamış qalıqdan çoxdur.`)
      check(l.stages.length, `${itemName(s, l.product)} üçün BOM yoxdur.`)
    })
    let plan: Plan
    if (i.no) {
      plan = find(s.plans, i.no)
      check(plan.status === 'draft', 'Yalnız qaralama dəyişdirilə bilər.')
      Object.assign(plan, { start: i.start, end: i.end, lines: i.lines })
    } else {
      plan = { no: nextNo(s.plans, 'PL'), created: day(), start: i.start, end: i.end, status: 'draft', lines: i.lines }
      s.plans.push(plan)
    }
    if (i.confirm) {
      plan.status = 'confirmed'
      plan.lines.forEach((l) =>
        l.stages.forEach((g, at) =>
          s.orders.push({
            no: nextNo(s.orders, 'IE'), plan: plan.no, order: l.order, product: l.product, bom: l.bom, stage: g.from, workshop: g.to,
            last: at === l.stages.length - 1, qty: l.qty, start: plan.start, end: plan.end, status: 'planned',
          }),
        ),
      )
    }
    log(s, by, `${plan.no} planı ${i.confirm ? 'təsdiqləndi, istehsal əmrləri yaradıldı' : 'qaralama kimi saxlanıldı'}`)
    return plan.no
  },
  duplicatePlan(s: State, i: { no: string }, by: string) {
    const source = find(s.plans, i.no)
    const lines = source.lines
      .map((l) => ({ ...structuredClone(l), qty: Math.min(l.qty, leftToPlan(s, find(s.sales, l.order), l.product)) }))
      .filter((l) => l.qty > 0)
    check(lines.length, 'Bu planın sifarişləri artıq tam planlaşdırılıb, kopyalanacaq qalıq yoxdur.')
    const plan: Plan = { ...source, no: nextNo(s.plans, 'PL'), created: day(), status: 'draft', lines }
    s.plans.push(plan)
    log(s, by, `${source.no} planından ${plan.no} qaralaması yaradıldı`)
    return plan.no
  },
  cancelPlan(s: State, i: { no: string }, by: string) {
    const plan = find(s.plans, i.no)
    const orders = s.orders.filter((o) => o.plan === plan.no)
    check(!orders.some((o) => reported(s, o) > 0), 'Bu plan üzrə istehsal başlayıb, ləğv etmək olmaz.')
    plan.status = 'cancelled'
    orders.forEach((o) => { o.status = 'cancelled' })
    // Nothing more is owed to a cancelled plan; what is already on the road still has to be received.
    s.transfers.filter((t) => t.plan === plan.no).forEach((t) => { t.qty = t.sent })
    s.transfers = s.transfers.filter((t) => t.qty > 0)
    log(s, by, `${plan.no} planı ləğv edildi`)
  },
  requestMaterials(s: State, i: { plan: string }, by: string) {
    const plan = find(s.plans, i.plan)
    check(plan.status === 'confirmed', 'Əvvəlcə planı təsdiqləyin.')
    const rows = mrp(s, plan)
    let transfers = 0
    const buy = new Map<string, number>()
    rows.forEach((r) => {
      if (r.allocated > 0) {
        transfers++
        s.transfers.push({ no: nextNo(s.transfers, 'TR'), date: day(), plan: plan.no, workshop: r.workshop, m: r.m, qty: r.allocated, sent: 0, got: 0, due: plan.start < day() ? day(1) : plan.start })
      }
      if (r.purchase > 0) buy.set(r.m, round((buy.get(r.m) ?? 0) + r.purchase))
    })
    buy.forEach((qty, m) => {
      const supplier = materialOf(s, m)?.supplier ?? ''
      const days = s.suppliers.find((x) => x.code === supplier)?.days ?? 7
      s.requirements.push({ no: nextNo(s.requirements, 'ST'), plan: plan.no, m, qty, received: 0, supplier, due: day(days), note: '', history: [{ at: now(), by, text: 'MRP hesablamasından yaradıldı' }] })
    })
    check(transfers || buy.size, 'Yeni tələbə ehtiyac yoxdur: hamısı anbardadır və ya artıq tələb olunub.')
    log(s, by, `${plan.no}: ${transfers} transfer və ${buy.size} satınalma tələbi yaradıldı`)
    return { transfers, purchases: buy.size }
  },
  saveBom(s: State, i: { product: string; name?: string; from: string; lines: BomLine[] }, by: string) {
    check(i.product, 'Məhsul kodunu yazın.')
    check(i.lines.length, 'Ən azı bir xammal əlavə edin.')
    i.lines.forEach((l) => {
      check(materialOf(s, l.m), 'Hər sətirdə xammal seçin.')
      positive(l.qty)
      check(l.waste >= 0 && l.waste < 100, 'İtki faizi 0 ilə 100 arasında olmalıdır.')
    })
    if (i.name !== undefined) {
      check(i.name.trim(), 'Məhsulun adını yazın.')
      check(!s.products.some((p) => p.code === i.product), `${i.product} kodu artıq var.`)
      s.products.push({ code: i.product, name: i.name.trim(), unit: 'ədəd' })
    }
    const version = (versionsOf(s, i.product)[0]?.version ?? 0) + 1
    s.boms.push({ product: i.product, version, from: i.from, lines: i.lines })
    log(s, by, `${itemName(s, i.product)} üçün BOM v${version} yaradıldı`)
    return version
  },

  // ---------- Purchasing ----------
  editRequirement(s: State, i: { no: string; due: string; supplier: string; note: string }, by: string) {
    const req = find(s.requirements, i.no)
    check(i.due, 'Gözlənilən tarixi seçin.')
    const changes = [
      req.due !== i.due && `gözlənilən tarix ${i.due.split('-').reverse().join('.')}`,
      req.supplier !== i.supplier && `təchizatçı ${s.suppliers.find((x) => x.code === i.supplier)?.name}`,
      req.note !== i.note && `qeyd: ${i.note || 'silindi'}`,
    ].filter(Boolean)
    check(changes.length, 'Heç nə dəyişməyib.')
    Object.assign(req, { due: i.due, supplier: i.supplier, note: i.note })
    req.history.push({ at: now(), by, text: `Dəyişdirildi: ${changes.join(', ')}` })
  },
  createPurchase(s: State, i: { supplier: string; due: string; lines: { req: string; qty: number; price: number }[] }, by: string) {
    check(i.lines.length, 'Ən azı bir tələb seçin.')
    check(i.supplier && i.due, 'Təchizatçı və tarixi seçin.')
    const no = nextNo(s.purchases, 'SS')
    const lines = i.lines.map((l) => {
      const req = find(s.requirements, l.req)
      positive(l.qty)
      check(l.price >= 0, 'Qiymət mənfi ola bilməz.')
      check(l.qty <= round(req.qty - ordered(s, req)), `${itemName(s, req.m)}: sifariş edilməmiş qalıqdan çox yazılıb.`)
      req.supplier = i.supplier
      req.due = i.due
      req.history.push({ at: now(), by, text: `${no}: ${l.qty} ${unitOf(s, req.m)} sifariş edildi` })
      return { req: req.no, m: req.m, qty: l.qty, price: l.price, got: 0 }
    })
    s.purchases.push({ no, date: day(), supplier: i.supplier, due: i.due, lines })
    log(s, by, `${no} satınalma sifarişi yaradıldı`)
    return no
  },

  // ---------- Warehouse ----------
  receive(s: State, i: { po: string; date: string; invoice: string; note: string; lines: { m: string; qty: number; price: number }[] }, by: string) {
    const po = find(s.purchases, i.po)
    const lines = i.lines.filter((l) => l.qty > 0)
    check(i.invoice.trim(), 'Qaimə nömrəsini yazın.')
    check(i.date && i.date <= day(), 'Qəbul tarixi gələcəkdə ola bilməz.')
    check(lines.length, 'Ən azı bir malın faktiki miqdarını yazın.')
    const no = nextNo(s.receipts, 'QB')
    lines.forEach((l) => {
      let rest = l.qty
      po.lines.filter((x) => x.m === l.m).forEach((x) => {
        const take = round(Math.min(rest, x.qty - x.got))
        if (take <= 0) return
        x.got = round(x.got + take)
        rest = round(rest - take)
        const req = find(s.requirements, x.req)
        req.received = round(req.received + take)
        req.history.push({ at: now(), by, text: `${no}: ${take} ${unitOf(s, l.m)} qəbul edildi` })
      })
      if (l.qty > rest) move(s, 'receipt', l.m, l.qty - rest, 'C', no, by)
      // More than ordered stays out of stock until the office decides.
      if (rest > 0) s.excess.push({ id: s.excess.length + 1, receipt: no, m: l.m, qty: rest, status: 'pending' })
    })
    s.receipts.push({ no, date: i.date, po: po.no, invoice: i.invoice.trim(), note: i.note.trim(), by, lines })
    log(s, by, `${no} mal qəbulu qeydə alındı`)
    return no
  },
  decideExcess(s: State, i: { id: number; accept: boolean }, by: string) {
    const item = s.excess.find((x) => x.id === i.id)
    check(item?.status === 'pending', 'Bu mal üzrə qərar artıq verilib.')
    item.status = i.accept ? 'accepted' : 'returned'
    if (i.accept) move(s, 'receipt', item.m, item.qty, 'C', item.receipt, by)
    log(s, by, `${item.receipt}: artıq mal ${i.accept ? 'anbara qəbul edildi' : 'təchizatçıya qaytarılır'}`)
  },
  adjust(s: State, i: { loc: Loc; m: string; actual: number; reason: string }, by: string) {
    check(i.actual >= 0, 'Faktiki qalıq mənfi ola bilməz.')
    check(i.reason.trim(), 'Səbəbi yazın.')
    const diff = round(i.actual - stock(s, i.loc, i.m))
    check(diff, 'Faktiki qalıq sistemdəki ilə eynidir.')
    move(s, 'adjust', i.m, diff, i.loc, i.reason.trim(), by)
    log(s, by, `${locName(s, i.loc)}: ${itemName(s, i.m)} qalığı düzəldildi`)
  },
  askTransfer(s: State, i: { workshop: WorkshopId; m: string; qty: number; due: string }, by: string) {
    positive(i.qty)
    check(i.m && i.due, 'Material və tarixi seçin.')
    check(i.qty <= centralFree(s, i.m), `Mərkəzi anbarda sərbəst qalıq ${centralFree(s, i.m)} ${unitOf(s, i.m)}.`)
    const no = nextNo(s.transfers, 'TR')
    s.transfers.push({ no, date: day(), plan: '', workshop: i.workshop, m: i.m, qty: i.qty, sent: 0, got: 0, due: i.due })
    log(s, by, `${no}: Sex ${i.workshop} material tələb etdi`)
  },
  dispatch(s: State, i: { no: string; qty: number }, by: string) {
    const t = find(s.transfers, i.no)
    positive(i.qty)
    check(i.qty <= round(t.qty - t.sent), 'Tələb olunan qalıqdan çox göndərmək olmaz.')
    check(i.qty <= stock(s, 'C', t.m), `Mərkəzi anbarda cəmi ${stock(s, 'C', t.m)} ${unitOf(s, t.m)} var.`)
    t.sent = round(t.sent + i.qty)
    move(s, 'out', t.m, -i.qty, 'C', t.no, by)
    log(s, by, `${t.no} üzrə mal sexə göndərildi`)
  },
  accept(s: State, i: { no: string; qty: number }, by: string) {
    const t = find(s.transfers, i.no)
    positive(i.qty)
    check(i.qty <= round(t.sent - t.got), 'Göndəriləndən çox qəbul etmək olmaz.')
    t.got = round(t.got + i.qty)
    move(s, 'in', t.m, i.qty, t.workshop, t.no, by)
    log(s, by, `${t.no} üzrə mal Sex ${t.workshop} anbarına qəbul edildi`)
  },

  // ---------- Production ----------
  submitReport(s: State, i: Omit<Report, 'no' | 'status' | 'submitted' | 'history'> & { no?: string }, by: string) {
    const po = orderOf(s, i.po)
    check(isOpen(po), 'Bu istehsal əmri bağlıdır.')
    positive(i.qty)
    check(i.qty <= round(po.qty - reported(s, po, i.no)), 'Miqdar əmrin qalığından çoxdur.')
    check(i.defect >= 0 && i.waste >= 0, 'Brak və tullantı mənfi ola bilməz.')
    check(i.operator.trim(), 'Operatorun adını yazın.')
    check(i.date && i.date <= day(), 'İstehsal tarixi gələcəkdə ola bilməz.')
    const norms = normFor(s, po, i.qty)
    const materials = norms.map(({ m, norm }) => {
      const actual = i.materials.find((x) => x.m === m)?.actual ?? norm
      check(Number.isFinite(actual) && actual >= 0, 'Sərfiyyatı düzgün yazın.')
      const free = round(stock(s, po.workshop, m) - pendingUse(s, po.workshop, m, i.no))
      check(actual <= free, `${itemName(s, m)}: sex anbarında cəmi ${free} ${unitOf(s, m)} var.`)
      return { m, norm, actual }
    })
    const data = { po: po.no, date: i.date, shift: i.shift, operator: i.operator.trim(), qty: i.qty, defect: i.defect, waste: i.waste, note: i.note.trim(), materials, status: 'pending' as const, submitted: now() }
    const event = { at: now(), by: i.operator.trim(), text: i.no ? 'Düzəldilib yenidən göndərildi' : 'Təsdiqə göndərildi' }
    let no = i.no
    if (no) {
      const report = find(s.reports, no)
      check(report.status === 'correction', 'Bu hesabat dəyişdirilə bilməz.')
      Object.assign(report, data)
      report.history.push(event)
    } else {
      no = nextNo(s.reports, 'IH')
      s.reports.push({ no, ...data, history: [event] })
    }
    if (po.status === 'planned') po.status = 'running'
    log(s, by, `${no} istehsal hesabatı təsdiqə göndərildi`)
    return no
  },
  decideReport(s: State, i: { no: string; decision: 'approved' | 'rejected' | 'correction'; comment: string }, by: string) {
    const report = find(s.reports, i.no)
    check(report.status === 'pending', 'Bu hesabat üzrə qərar artıq verilib.')
    check(i.decision === 'approved' || i.comment.trim(), 'Səbəbi yazın.')
    const po = orderOf(s, report.po)
    if (i.decision === 'approved') {
      report.materials.forEach((x) => {
        check(x.actual <= stock(s, po.workshop, x.m), `${itemName(s, x.m)}: sex anbarında kifayət qədər qalıq yoxdur.`)
        if (x.actual) move(s, 'use', x.m, -x.actual, po.workshop, report.no, by)
      })
      if (po.last) move(s, 'product', po.product, report.qty, 'F', report.no, by)
    }
    report.status = i.decision
    if (produced(s, po) >= po.qty) po.status = 'done'
    const text = { approved: 'Təsdiqləndi', rejected: 'İmtina edildi', correction: 'Düzəlişə qaytarıldı' }[i.decision]
    report.history.push({ at: now(), by, text: i.comment.trim() ? `${text}: ${i.comment.trim()}` : text })
    log(s, by, `${report.no}: ${text.toLocaleLowerCase('az')}`)
  },

  // ---------- Reference data ----------
  saveItem(s: State, i: { list: 'materials' | 'products' | 'suppliers' | 'workshops' | 'warehouses' | 'units'; code?: string; item: Record<string, string | number> }) {
    const list = s[i.list] as unknown as Record<string, string | number>[]
    check(String(i.item.code ?? '').trim() && String(i.item.name ?? '').trim(), 'Kod və adı yazın.')
    if (i.code) Object.assign(list.find((x) => x.code === i.code)!, i.item, { code: i.code })
    else {
      check(!list.some((x) => x.code === i.item.code), `${i.item.code} kodu artıq var.`)
      list.push(i.item)
    }
  },
  removeItem(s: State, i: { list: 'materials' | 'products' | 'suppliers' | 'units'; code: string }) {
    const used = {
      materials: () => s.boms.some((b) => b.lines.some((l) => l.m === i.code)) || s.movements.some((x) => x.m === i.code) || s.requirements.some((x) => x.m === i.code),
      products: () => s.boms.some((b) => b.product === i.code) || s.sales.some((o) => o.lines.some((l) => l.product === i.code)),
      suppliers: () => s.materials.some((m) => m.supplier === i.code) || s.purchases.some((p) => p.supplier === i.code) || s.requirements.some((r) => r.supplier === i.code),
      units: () => [...s.materials, ...s.products].some((x) => x.unit === i.code),
    }[i.list]()
    check(!used, 'Bu qeyd başqa sənədlərdə istifadə olunur, silmək olmaz.')
    Object.assign(s, { [i.list]: s[i.list].filter((x) => x.code !== i.code) })
  },
  setRole(s: State, i: { role: string; module: Module; on: boolean }) {
    check(!roleLocked(i.role, i.module), 'Bu icazə dəyişdirilə bilməz.')
    const role = s.roles.find((r) => r.name === i.role)!
    role.modules = i.on ? [...role.modules, i.module] : role.modules.filter((m) => m !== i.module)
  },
  savePrefs(s: State, i: State['prefs']) {
    check(i.pageSize >= 5 && i.pageSize <= 100, 'Səhifədə 5 ilə 100 arasında sətir ola bilər.')
    check(i.soonDays >= 0 && i.soonDays <= 30, 'Xəbərdarlıq müddəti 0 ilə 30 gün arasında olmalıdır.')
    s.prefs = i
  },
  reset(s: State) {
    Object.assign(s, seed())
  },
}

/** The administrator keeps every module. Warehouse staff count blind, so they never see ordered quantities. */
export const roleLocked = (role: string, module: Module) =>
  role === 'Administrator' || (role === 'Anbardar' && ['planning', 'mrp', 'procurement', 'reports', 'approval'].includes(module))

export const defaultStages = (s: State, product: string, version: number) => stagesOf(s, product, version).map((id) => ({ from: id, to: id }))
export const totalQty = (plan: Plan) => sum(plan.lines, (l) => l.qty)
