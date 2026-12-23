import { useRef, useState } from 'react'
import { useSearchParams } from 'react-router'
import { centralFree, day, isLate, isOpen, itemName, locName, normFor, ordered, orderOf, produced, requirementStatus, round, sum, unitOf, workshopName } from '../calc'
import { MOVEMENT, ORDER, REQUIREMENT } from '../labels'
import { useErp } from '../service'
import type { State } from '../types'
import { Bars, Card, DataTable, date, exportExcel, num, Page, percent, toast } from '../ui'

type Cell = string | number
/** `keys` is what the filters compare with; an empty key means the filter does not apply to the row. */
type Row = { id: string; cells: Cell[]; date?: string; workshop?: string; product?: string; m?: string; plan?: string }
type Bar = { label: string; value: number; of?: number; bad?: boolean }
type FilterName = 'date' | 'workshop' | 'product' | 'm' | 'plan'
type Report = { title: string; hint: string; head: string[]; filters: FilterName[]; chart: string; rows: (s: State) => Row[]; bars: (rows: Row[]) => Bar[] }

const group = (rows: Row[], label: number, value: number, of?: number): Bar[] =>
  [...new Set(rows.map((r) => String(r.cells[label])))].map((name) => {
    const same = rows.filter((r) => r.cells[label] === name)
    return { label: name, value: sum(same, (r) => Number(r.cells[value])), of: of === undefined ? undefined : sum(same, (r) => Number(r.cells[of])) }
  })
const live = (s: State) => s.orders.filter((o) => o.status !== 'cancelled')

const REPORTS: Record<string, Report> = {
  performance: {
    title: 'İstehsal göstəriciləri', hint: 'Təsdiqlənmiş istehsal hesabatları.', chart: 'Məhsul üzrə istehsal', filters: ['date', 'workshop', 'product', 'plan'],
    head: ['Hesabat', 'Tarix', 'Sex', 'Məhsul', 'Miqdar', 'Brak', 'Tullantı, kq', 'Operator'],
    rows: (s) => s.reports.filter((r) => r.status === 'approved').map((r) => { const o = orderOf(s, r.po); return { id: r.no, date: r.date, workshop: o.workshop, product: o.product, plan: o.plan, cells: [r.no, date(r.date), workshopName(s, o.workshop), itemName(s, o.product), r.qty, r.defect, r.waste, r.operator] } }),
    bars: (rows) => group(rows, 3, 4),
  },
  orders: {
    title: 'İstehsal əmrləri', hint: 'Hər əmrin planı və icrası. Tarix filtri son tarixə baxır.', chart: 'Hazır və planlaşdırılan', filters: ['date', 'workshop', 'product', 'plan'],
    head: ['Əmr', 'Plan', 'Məhsul', 'Sex', 'Planlaşdırılıb', 'İstehsal edilib', 'Son tarix', 'Status'],
    rows: (s) => s.orders.map((o) => ({ id: o.no, date: o.end, workshop: o.workshop, product: o.product, plan: o.plan, cells: [o.no, o.plan, itemName(s, o.product), workshopName(s, o.workshop), o.qty, produced(s, o), date(o.end), ORDER[o.status][0]] })),
    bars: (rows) => group(rows, 0, 5, 4),
  },
  workshops: {
    title: 'Sexlərin göstəriciləri', hint: 'Sex və məhsul üzrə icra.', chart: 'Hazır və planlaşdırılan', filters: ['workshop', 'product', 'plan'],
    head: ['Sex', 'Əmr', 'Məhsul', 'Planlaşdırılıb', 'İstehsal edilib', 'İcra', 'Brak'],
    rows: (s) => live(s).map((o) => ({ id: o.no, workshop: o.workshop, product: o.product, plan: o.plan, cells: [workshopName(s, o.workshop), o.no, itemName(s, o.product), o.qty, produced(s, o), percent(produced(s, o) / o.qty), sum(s.reports.filter((r) => r.po === o.no && r.status === 'approved'), (r) => r.defect)] })),
    bars: (rows) => group(rows, 0, 4, 3),
  },
  consumption: {
    title: 'Xammal sərfiyyatı', hint: 'Norma ilə faktiki sərfiyyatın müqayisəsi, təsdiqlənmiş hesabatlar üzrə.', chart: 'Faktiki sərfiyyat və norma', filters: ['date', 'workshop', 'product', 'm', 'plan'],
    head: ['Tarix', 'Hesabat', 'Sex', 'Xammal', 'Vahid', 'Norma', 'Faktiki', 'Fərq'],
    rows: (s) => s.reports.filter((r) => r.status === 'approved').flatMap((r) => { const o = orderOf(s, r.po); return r.materials.map((x) => ({ id: r.no + x.m, date: r.date, workshop: o.workshop, product: o.product, m: x.m, plan: o.plan, cells: [date(r.date), r.no, workshopName(s, o.workshop), itemName(s, x.m), unitOf(s, x.m), x.norm, x.actual, round(x.actual - x.norm)] })) }),
    bars: (rows) => group(rows, 3, 6, 5),
  },
  procurement: {
    title: 'Satınalma tələbləri', hint: 'Lazım olan, sifariş edilən və gələn xammal. Tarix filtri gözlənilən tarixə baxır.', chart: 'Qəbul edilən və lazım olan', filters: ['date', 'm', 'plan'],
    head: ['Tələb', 'Plan', 'Xammal', 'Lazımdır', 'Sifariş edilib', 'Qəbul edilib', 'Gözlənilir', 'Status'],
    rows: (s) => s.requirements.map((r) => ({ id: r.no, date: r.due, m: r.m, plan: r.plan, cells: [r.no, r.plan, itemName(s, r.m), r.qty, ordered(s, r), r.received, date(r.due), REQUIREMENT[requirementStatus(s, r)][0]] })),
    bars: (rows) => group(rows, 2, 5, 3),
  },
  movements: {
    title: 'Anbar hərəkətləri', hint: 'Seçilmiş dövrün bütün hərəkətləri.', chart: 'Növ üzrə hərəkət sayı', filters: ['date', 'workshop', 'm'],
    head: ['Tarix', 'Növ', 'Ad', 'Miqdar', 'Vahid', 'Anbar', 'Sənəd'],
    rows: (s) => s.movements.map((x) => ({ id: String(x.id), date: x.at.slice(0, 10), workshop: x.loc, m: x.m, cells: [date(x.at), MOVEMENT[x.type][0], itemName(s, x.m), x.qty, unitOf(s, x.m), locName(s, x.loc), x.ref] })),
    bars: (rows) => [...new Set(rows.map((r) => String(r.cells[1])))].map((label) => ({ label, value: rows.filter((r) => r.cells[1] === label).length })),
  },
  shortages: {
    title: 'Xammal çatışmazlıqları', hint: 'Bütün açıq əmrlərin qalan tələbi və anbarlardakı cəmi qalıq (yolda olan daxil).', chart: 'Çatmayan miqdar', filters: ['m'],
    head: ['Kod', 'Xammal', 'Vahid', 'Qalan tələb', 'Anbarlarda və yolda', 'Çatmır', 'Mərkəzi sərbəst', 'Minimum'],
    rows: (s) => s.materials.map((m) => {
      const need = sum(s.orders.filter(isOpen), (o) => normFor(s, o, round(o.qty - produced(s, o))).find((x) => x.m === m.code)?.norm ?? 0)
      const have = round(sum(s.movements.filter((x) => x.m === m.code), (x) => x.qty) + sum(s.transfers.filter((t) => t.m === m.code), (t) => t.sent - t.got))
      return { id: m.code, m: m.code, cells: [m.code, m.name, m.unit, need, have, Math.max(0, round(need - have)), centralFree(s, m.code), m.min] }
    }),
    bars: (rows) => group(rows, 1, 5).filter((b) => b.value > 0).map((b) => ({ ...b, bad: true })),
  },
  deadlines: {
    title: 'Son tarixlərin icrası', hint: 'Vaxtında bitən, davam edən və gecikən əmrlər.', chart: 'Əmr sayı', filters: ['date', 'workshop', 'product', 'plan'],
    head: ['Əmr', 'Sifariş', 'Məhsul', 'Sex', 'Son tarix', 'Son hesabat', 'Nəticə'],
    rows: (s) => live(s).map((o) => {
      const last = s.reports.filter((r) => r.po === o.no && r.status === 'approved').map((r) => r.date).sort().at(-1) ?? ''
      const result = o.status === 'done' ? (last <= o.end ? 'Vaxtında bitib' : 'Gec bitib') : isLate(o) ? 'Gecikir' : 'Davam edir'
      return { id: o.no, date: o.end, workshop: o.workshop, product: o.product, plan: o.plan, cells: [o.no, o.order, itemName(s, o.product), workshopName(s, o.workshop), date(o.end), date(last), result] }
    }),
    bars: (rows) => ['Vaxtında bitib', 'Davam edir', 'Gec bitib', 'Gecikir'].map((label) => ({ label, value: rows.filter((r) => r.cells[6] === label).length, bad: label.startsWith('Gec') })),
  },
}

export function ReportCenter() {
  const s = useErp()
  const [params, setParams] = useSearchParams()
  const [f, setF] = useState({ from: '', to: '', workshop: '', product: '', m: '', plan: '' })
  const [busy, setBusy] = useState(false)
  const sheet = useRef<HTMLDivElement>(null)
  const key = params.get('type') ?? ''
  const report = Object.hasOwn(REPORTS, key) ? REPORTS[key] : REPORTS.performance
  const has = (name: FilterName) => report.filters.includes(name)
  const rows = report.rows(s).filter((r) =>
    (!has('date') || ((!f.from || (r.date ?? '') >= f.from) && (!f.to || (r.date ?? '') <= f.to))) &&
    (['workshop', 'product', 'm', 'plan'] as const).every((name) => !has(name) || !f[name] || r[name] === f[name]))
  const pick = (label: string, name: 'workshop' | 'product' | 'm' | 'plan', options: [string, string][]) => has(name) && (
    <label>{label}<select value={f[name]} onChange={(e) => setF({ ...f, [name]: e.target.value })}><option value="">Hamısı</option>{options.map(([v, t]) => <option key={v} value={v}>{t}</option>)}</select></label>
  )
  const pdf = async () => {
    if (!sheet.current) return
    setBusy(true)
    try {
      const { default: html2pdf } = await import('html2pdf.js')
      const copy = sheet.current.cloneNode(true) as HTMLElement
      copy.classList.add('erp-print')
      const title = document.createElement('h1')
      title.textContent = `ALZZONI · ${report.title} · ${date(day())}`
      copy.prepend(title)
      await html2pdf().set({
        margin: 10, filename: `Alzzoni_${report.title.replace(/\s+/g, '_')}.pdf`, image: { type: 'jpeg', quality: 0.96 },
        html2canvas: { scale: 2, backgroundColor: '#ffffff', scrollX: 0, scrollY: 0 }, jsPDF: { unit: 'mm', format: 'a4', orientation: 'landscape' },
      }).from(copy).save()
    } catch {
      toast('PDF faylı hazırlanmadı.', true)
    } finally {
      setBusy(false)
    }
  }
  return (
    <Page title="Hesabat mərkəzi" hint={report.hint} actions={<>
      <button className="btn" type="button" disabled={!rows.length} onClick={() => void exportExcel(report.title, report.head, rows.map((r) => r.cells))}>Excel</button>
      <button className="btn" type="button" disabled={!rows.length || busy} onClick={() => void pdf()}>{busy ? 'Hazırlanır…' : 'PDF'}</button>
    </>}>
      <Card><div className="toolbar">
        <label className="grow">Hesabat<select value={Object.hasOwn(REPORTS, key) ? key : 'performance'} onChange={(e) => setParams({ type: e.target.value })}>{Object.entries(REPORTS).map(([k, r]) => <option key={k} value={k}>{r.title}</option>)}</select></label>
        {has('date') && <><label>Tarixdən<input type="date" value={f.from} onChange={(e) => setF({ ...f, from: e.target.value })} /></label><label>Tarixədək<input type="date" value={f.to} onChange={(e) => setF({ ...f, to: e.target.value })} /></label></>}
        {pick('Sex', 'workshop', s.workshops.map((w) => [w.code, workshopName(s, w.code)]))}
        {pick('Məhsul', 'product', s.products.map((p) => [p.code, p.name]))}
        {pick('Xammal', 'm', s.materials.map((m) => [m.code, m.name]))}
        {pick('Plan', 'plan', s.plans.map((p) => [p.no, p.no]))}
      </div></Card>
      <div className="stack" ref={sheet}>
        <Card title={report.chart} pad><Bars items={report.bars(rows)} /></Card>
        <Card title={`${report.title} (${rows.length})`}>
          <DataTable key={report.title} plain rows={rows} id={(r) => r.id} empty="Bu filtrlə məlumat yoxdur." columns={report.head.map((label, i) => ({
            label, value: (r: Row) => r.cells[i], num: typeof rows[0]?.cells[i] === 'number', render: (r: Row) => (typeof r.cells[i] === 'number' ? num(r.cells[i]) : r.cells[i]),
          }))} />
        </Card>
      </div>
    </Page>
  )
}
