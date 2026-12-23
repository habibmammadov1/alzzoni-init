import { useEffect, useState } from 'react'
import { Link, useSearchParams } from 'react-router'
import { day, isLate, isOpen, itemName, normFor, pendingUse, produced, reported, round, stock, unitOf, workshopName } from '../calc'
import { ORDER, REPORT } from '../labels'
import { useErp } from '../service'
import type { ProductionOrder, WorkshopId } from '../types'
import { Badge, Confirm, date, Empty, num, toast, useAct } from '../ui'

const SHIFTS = ['1-ci növbə', '2-ci növbə', 'Gecə növbəsi']

/** The factory floor screen: no sidebar, large targets. The address keeps the workshop, so a tablet can be bookmarked to it. */
export function Tablet() {
  const s = useErp()
  const [params, setParams] = useSearchParams()
  const workshop = s.workshops.find((w) => w.code === params.get('sex'))
  const order = s.orders.find((o) => o.no === params.get('order') && o.workshop === workshop?.code)
  const [sent, setSent] = useState<string | null>(null)
  useEffect(() => { document.title = 'Planşet · Alzzoni ERP' }, [])
  const go = (next: Record<string, string>) => { setSent(null); setParams(next); window.scrollTo(0, 0) }

  return (
    <div className="tab-app">
      <header className="tab-head">
        <h1>{workshop ? workshopName(s, workshop.code) : 'Sexi seçin'}</h1>
        {order ? <button className="btn" type="button" onClick={() => go({ sex: workshop!.code })}>← Əmrlər</button>
          : workshop && <button className="btn" type="button" onClick={() => go({})}>Sexi dəyiş</button>}
        <Link className="btn" to="/erp/orders">Çıxış</Link>
      </header>
      <main className="tab-main">
        {!workshop ? <div className="tab-pick">{s.workshops.map((w) => <button key={w.code} type="button" onClick={() => go({ sex: w.code })}>{workshopName(s, w.code)}</button>)}</div>
          : sent ? <div className="card tab-done"><b aria-hidden="true">✓</b><h2>Hesabat göndərildi</h2><p>{sent} ofis təsdiqini gözləyir.</p><button className="btn btn-primary" type="button" onClick={() => go({ sex: workshop.code })}>Əmrlərə qayıt</button></div>
          : order ? <OrderForm key={order.no} order={order} onSent={setSent} />
          : <OrderList workshop={workshop.code} onOpen={(no) => go({ sex: workshop.code, order: no })} />}
      </main>
    </div>
  )
}

function Numbers({ order }: { order: ProductionOrder }) {
  const s = useErp()
  const done = produced(s, order)
  return <div className="tab-nums"><span>Plan<b>{num(order.qty)}</b></span><span>Hazır<b>{num(done)}</b></span><span>Qalıq<b>{num(round(order.qty - done))}</b></span></div>
}

function OrderList({ workshop, onOpen }: { workshop: WorkshopId; onOpen: (no: string) => void }) {
  const s = useErp()
  const orders = s.orders.filter((o) => o.workshop === workshop && isOpen(o)).sort((a, b) => a.end.localeCompare(b.end))
  if (!orders.length) return <div className="card"><Empty>Bu sexdə açıq istehsal əmri yoxdur.</Empty></div>
  return <div className="tab-orders">{orders.map((o) => {
    const fix = s.reports.some((r) => r.po === o.no && r.status === 'correction')
    return <button key={o.no} className="tab-order" type="button" onClick={() => onOpen(o.no)}>
      <span className="muted">{o.no}</span>
      <strong>{itemName(s, o.product)}</strong>
      <Numbers order={o} />
      <span className={isLate(o) ? 'text-red' : undefined}>Son tarix: {date(o.end)}{isLate(o) && ' · gecikir'}</span>
      <Badge of={fix ? REPORT.correction : ORDER[o.status]} />
    </button>
  })}</div>
}

function Stepper({ value, onChange, max, step = 1, label }: { value: number; onChange: (value: number) => void; max?: number; step?: number; label: string }) {
  const set = (next: number) => onChange(round(Math.max(0, max === undefined ? next : Math.min(max, next))))
  return (
    <div className="tab-step">
      <button type="button" aria-label={`${label}: azalt`} onClick={() => set(value - step)}>−</button>
      <input type="number" inputMode="decimal" min="0" step="any" aria-label={label} value={value} onFocus={(e) => e.target.select()} onChange={(e) => onChange(Number(e.target.value))} />
      <button type="button" aria-label={`${label}: artır`} onClick={() => set(value + step)}>+</button>
    </div>
  )
}

function OrderForm({ order, onSent }: { order: ProductionOrder; onSent: (no: string) => void }) {
  const s = useErp()
  const act = useAct()
  const fix = s.reports.find((r) => r.po === order.no && r.status === 'correction')
  const left = round(order.qty - reported(s, order, fix?.no))
  const [qty, setQty] = useState(fix?.qty ?? Math.min(1, left))
  /** Only what the worker changed by hand; everything else follows the norm. */
  const [actual, setActual] = useState<Record<string, number>>(() => Object.fromEntries((fix?.materials ?? []).filter((x) => x.actual !== x.norm).map((x) => [x.m, x.actual])))
  const [form, setForm] = useState({ defect: fix?.defect ?? 0, waste: fix?.waste ?? 0, shift: fix?.shift ?? SHIFTS[0], operator: fix?.operator ?? s.workshops.find((w) => w.code === order.workshop)!.head, date: fix?.date ?? day(), note: fix?.note ?? '' })
  const [ask, setAsk] = useState(false)
  const materials = normFor(s, order, qty).map((x) => ({ ...x, actual: actual[x.m] ?? x.norm, free: round(stock(s, order.workshop, x.m) - pendingUse(s, order.workshop, x.m)) }))
  const batches = s.reports.filter((r) => r.po === order.no && r !== fix).reverse()

  const check = () => {
    if (!(qty > 0) || qty > left) return toast(`Miqdar 1 ilə ${num(left)} arasında olmalıdır.`, true)
    const short = materials.find((x) => x.actual > x.free)
    if (short) return toast(`${itemName(s, short.m)}: sexdə cəmi ${num(short.free)} ${unitOf(s, short.m)} var.`, true)
    if (!form.operator.trim()) return toast('Operatorun adını yazın.', true)
    setAsk(true)
  }
  const send = async () => {
    const done = await act('submitReport', { no: fix?.no, po: order.no, qty, ...form, materials })
    if (done) { onSent(done.result); window.scrollTo(0, 0) }
  }

  return <>
    <section className="card erp-pad stack">
      <div><span className="muted">{order.no} · {order.order}</span><h2 style={{ fontSize: 26 }}>{itemName(s, order.product)}</h2></div>
      <Numbers order={order} />
      <p className={isLate(order) ? 'text-red' : undefined}>Son tarix: {date(order.end)}</p>
      {fix && <p className="flash flash-info" style={{ width: 'auto', margin: 0 }}>{fix.no}: {fix.history.at(-1)?.text}</p>}
    </section>

    {!isOpen(order) || left <= 0 ? <section className="card"><Empty>{isOpen(order) ? 'Bütün miqdar göndərilib və təsdiq gözləyir.' : 'Bu əmr bağlıdır.'}</Empty></section> : <>
      <section className="card erp-pad stack">
        <label>İstehsal edilən miqdar (ən çoxu {num(left)})<Stepper label="İstehsal edilən miqdar" value={qty} max={left} onChange={setQty} /></label>
        <div className="form-grid">
          <label>Brak, ədəd<Stepper label="Brak" value={form.defect} onChange={(defect) => setForm({ ...form, defect })} /></label>
          <label>Tullantı, kq<Stepper label="Tullantı" step={0.5} value={form.waste} onChange={(waste) => setForm({ ...form, waste })} /></label>
        </div>
      </section>
      <section className="card erp-pad">
        <h2>Xammal sərfiyyatı</h2>
        <p className="muted">Norma avtomatik hesablanır. Faktiki sərfiyyat fərqlidirsə, dəyişin.</p>
        {materials.map((x) => <div className="tab-mat" key={x.m}>
          <div><strong>{itemName(s, x.m)}</strong><small>Norma: {num(x.norm)} {unitOf(s, x.m)} · <span className={x.actual > x.free ? 'text-red' : undefined}>sexdə var: {num(x.free)}</span></small></div>
          <Stepper label={`${itemName(s, x.m)} sərfiyyatı`} value={x.actual} onChange={(value) => setActual({ ...actual, [x.m]: value })} />
        </div>)}
        {!materials.length && <Empty>Bu mərhələdə xammal yoxdur.</Empty>}
      </section>
      <section className="card erp-pad stack">
        <div className="form-grid">
          <label>Növbə<select value={form.shift} onChange={(e) => setForm({ ...form, shift: e.target.value })}>{SHIFTS.map((x) => <option key={x}>{x}</option>)}</select></label>
          <label>Operator<input value={form.operator} onChange={(e) => setForm({ ...form, operator: e.target.value })} /></label>
          <label>İstehsal tarixi<input type="date" max={day()} value={form.date} onChange={(e) => setForm({ ...form, date: e.target.value })} /></label>
        </div>
        <label>Qeyd<textarea rows={2} value={form.note} onChange={(e) => setForm({ ...form, note: e.target.value })} /></label>
        <button className="btn btn-primary" type="button" onClick={check}>Təsdiqə göndər</button>
      </section>
    </>}

    {batches.length > 0 && <section className="card erp-pad"><h2>Əvvəlki partiyalar</h2>
      {batches.map((r) => <div className="tab-mat" key={r.no}><div><strong>{num(r.qty)} ədəd</strong><small>{date(r.date)} · {r.shift} · {r.operator}</small></div><span><Badge of={REPORT[r.status]} /></span></div>)}
    </section>}
    {ask && <Confirm title="Hesabat göndərilsin?" action="Göndər" onClose={() => setAsk(false)} onYes={() => void send()}
      text={<ul className="erp-lines"><li><span>{itemName(s, order.product)}</span><span>{num(qty)} ədəd</span></li>{materials.map((x) => <li key={x.m}><span>{itemName(s, x.m)}</span><span>{num(x.actual)} {unitOf(s, x.m)}</span></li>)}</ul>} />}
  </>
}
