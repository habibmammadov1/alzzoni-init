import { useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router'
import { centralFree, day, isLate, isOpen, itemName, normFor, pendingUse, produced, round, stock, sum, transferStatus, unitOf, workshopName } from '../calc'
import { ORDER, REPORT } from '../labels'
import { useErp } from '../service'
import type { ProductionOrder, Report, WorkshopId } from '../types'
import { Badge, Card, DataTable, date, dateTime, Dialog, Empty, Facts, Form, History, Meter, num, Page, Tabs, useAct } from '../ui'
import { AdjustDialog, TransferTable } from './Warehouse'

function OrderFacts({ order }: { order: ProductionOrder }) {
  const s = useErp()
  const done = produced(s, order)
  return <Facts items={[
    ['Məhsul', itemName(s, order.product)], ['Satış sifarişi', order.order], ['Müştəri', s.sales.find((o) => o.no === order.order)?.customer ?? '—'],
    ['Plan', order.plan], ['Sex', workshopName(s, order.workshop)], ['Mərhələ', order.last ? 'Son mərhələ' : 'Aralıq mərhələ'],
    ['Planlaşdırılıb', num(order.qty)], ['İstehsal edilib', num(done)], ['Qalıq', num(round(order.qty - done))],
    ['Başlanğıc', date(order.start)], ['Son tarix', <span className={isLate(order) ? 'text-red' : undefined}>{date(order.end)}</span>], ['Status', <Badge of={ORDER[order.status]} />],
    ['İcra', <Meter share={done / order.qty} />],
  ]} />
}

function OrderMaterials({ order }: { order: ProductionOrder }) {
  const s = useErp()
  const used = (m: string) => sum(s.reports.filter((r) => r.po === order.no && r.status === 'approved'), (r) => r.materials.find((x) => x.m === m)?.actual ?? 0)
  const rest = new Map(normFor(s, order, round(order.qty - produced(s, order))).map((x) => [x.m, x.norm]))
  const shelf = (m: string) => stock(s, order.workshop, m)
  return <DataTable plain rows={normFor(s, order, order.qty)} id={(x) => x.m} empty="Bu mərhələdə xammal istifadə olunmur." columns={[
    { label: 'Xammal', value: (x) => itemName(s, x.m) },
    { label: 'Norma', value: (x) => x.norm, num: true, render: (x) => `${num(x.norm)} ${unitOf(s, x.m)}` },
    { label: 'Sərf edilib', value: (x) => used(x.m), num: true },
    { label: 'Hələ lazımdır', value: (x) => rest.get(x.m) ?? 0, num: true },
    { label: 'Sexdə var', value: (x) => shelf(x.m), num: true, render: (x) => <span className={isOpen(order) && shelf(x.m) < (rest.get(x.m) ?? 0) ? 'text-red' : undefined}>{num(shelf(x.m))}</span> },
  ]} />
}

export function ReportTable({ rows, onOpen }: { rows: Report[]; onOpen?: (r: Report) => void }) {
  const s = useErp()
  return <DataTable rows={rows} id={(r) => r.no} date={(r) => r.date} onOpen={onOpen} empty="İstehsal hesabatı yoxdur." excel="İstehsal hesabatları"
    filters={[{ label: 'Status', value: (r) => REPORT[r.status][0] }]}
    columns={[
      { label: 'Hesabat №', value: (r) => r.no },
      { label: 'Tarix', value: (r) => r.date, render: (r) => date(r.date) },
      { label: 'Əmr', value: (r) => r.po },
      { label: 'Məhsul', value: (r) => itemName(s, s.orders.find((o) => o.no === r.po)?.product ?? '') },
      { label: 'Növbə', value: (r) => r.shift },
      { label: 'Operator', value: (r) => r.operator },
      { label: 'Miqdar', value: (r) => r.qty, num: true },
      { label: 'Brak', value: (r) => r.defect, num: true },
      { label: 'Status', value: (r) => REPORT[r.status][0], render: (r) => <Badge of={REPORT[r.status]} /> },
    ]} />
}

function OrderTable({ rows, excel }: { rows: ProductionOrder[]; excel?: string }) {
  const s = useErp()
  const [open, setOpen] = useState<ProductionOrder | null>(null)
  return <>
    <DataTable rows={rows} id={(o) => o.no} excel={excel} date={(o) => o.end} onOpen={setOpen} empty="İstehsal əmri yoxdur."
      filters={[{ label: 'Status', value: (o) => ORDER[o.status][0] }, { label: 'Sex', value: (o) => `Sex ${o.workshop}` }, { label: 'Məhsul', value: (o) => itemName(s, o.product) }]}
      columns={[
        { label: 'Əmr №', value: (o) => o.no },
        { label: 'Məhsul', value: (o) => itemName(s, o.product) },
        { label: 'Sifariş', value: (o) => o.order },
        { label: 'Sex', value: (o) => `Sex ${o.workshop}` },
        { label: 'Plan', value: (o) => o.qty, num: true },
        { label: 'İstehsal', value: (o) => produced(s, o), num: true },
        { label: 'Qalıq', value: (o) => round(o.qty - produced(s, o)), num: true },
        { label: 'Başlanğıc', value: (o) => o.start, render: (o) => date(o.start) },
        { label: 'Son tarix', value: (o) => o.end, render: (o) => <span className={isLate(o) ? 'text-red' : undefined}>{date(o.end)}</span> },
        { label: 'Status', value: (o) => ORDER[o.status][0], render: (o) => <Badge of={ORDER[o.status]} /> },
      ]}
      actions={(o) => <Link className="btn btn-small" to={`/erp/orders/${o.no}`}>Aç</Link>} />
    {open && <Dialog kind="drawer" title={open.no} onClose={() => setOpen(null)}>
      <OrderFacts order={open} />
      <h2>Xammal tələbi</h2>
      <OrderMaterials order={open} />
      <Link className="btn btn-primary" to={`/erp/orders/${open.no}`}>Tam səhifəni aç</Link>
    </Dialog>}
  </>
}

export function Orders() {
  const s = useErp()
  return (
    <Page title="İstehsal əmrləri" hint="Təsdiqlənmiş planların hər sex mərhələsi üçün bir əmr." actions={<Link className="btn" to="/tablet">Planşet ekranı</Link>}>
      <Card><OrderTable rows={[...s.orders].reverse()} excel="İstehsal əmrləri" /></Card>
    </Page>
  )
}

export function OrderDetails() {
  const s = useErp()
  const { no } = useParams()
  const [tab, setTab] = useState<'info' | 'materials' | 'reports' | 'history'>('info')
  const [report, setReport] = useState<Report | null>(null)
  const order = s.orders.find((o) => o.no === no)
  if (!order) return <Page title="Əmr tapılmadı"><Card><Empty>{no} nömrəli istehsal əmri yoxdur.</Empty></Card></Page>
  const reports = s.reports.filter((r) => r.po === order.no)
  const history = reports.flatMap((r) => r.history.map((h) => ({ ...h, text: `${r.no} · ${h.text}` }))).sort((a, b) => b.at.localeCompare(a.at))
  return (
    <Page title={order.no} hint={`${itemName(s, order.product)} · ${workshopName(s, order.workshop)}`} actions={isOpen(order) && <Link className="btn btn-primary" to={`/tablet?sex=${order.workshop}&order=${order.no}`}>Hesabat yaz</Link>}>
      <Card>
        <Tabs value={tab} onChange={setTab} tabs={[['info', 'Ümumi'], ['materials', 'Xammallar'], ['reports', `İstehsal hesabatları (${reports.length})`], ['history', 'Tarixçə']]} />
        {tab === 'info' && <div className="erp-gap"><OrderFacts order={order} /></div>}
        {tab === 'materials' && <OrderMaterials order={order} />}
        {tab === 'reports' && <ReportTable rows={reports} onOpen={setReport} />}
        {tab === 'history' && (history.length ? <div className="erp-gap"><History items={history} /></div> : <Empty>Bu əmr üzrə hələ əməliyyat yoxdur.</Empty>)}
      </Card>
      {report && <ReportDrawer report={report} onClose={() => setReport(null)} />}
    </Page>
  )
}

export function ReportDrawer({ report, onClose, children }: { report: Report; onClose: () => void; children?: React.ReactNode }) {
  const s = useErp()
  const order = s.orders.find((o) => o.no === report.po)!
  return (
    <Dialog kind="drawer" title={report.no} onClose={onClose}>
      <Facts items={[
        ['Əmr', order.no], ['Məhsul', itemName(s, order.product)], ['Sex', workshopName(s, order.workshop)], ['Planlaşdırılıb', num(order.qty)],
        ['Bu hesabatda', num(report.qty)], ['Brak', num(report.defect)], ['Tullantı', `${num(report.waste)} kq`], ['Növbə', report.shift],
        ['Operator', report.operator], ['Göndərilib', dateTime(report.submitted)], ['Status', <Badge of={REPORT[report.status]} />],
      ]} />
      <DataTable plain rows={report.materials} id={(x) => x.m} columns={[
        { label: 'Xammal', value: (x) => itemName(s, x.m) },
        { label: 'Norma', value: (x) => x.norm, num: true },
        { label: 'Faktiki', value: (x) => x.actual, num: true, render: (x) => `${num(x.actual)} ${unitOf(s, x.m)}` },
        { label: 'Fərq', value: (x) => round(x.actual - x.norm), num: true, render: (x) => <Deviation norm={x.norm} actual={x.actual} /> },
      ]} />
      {report.note && <p className="note">Operatorun qeydi: {report.note}</p>}
      {children}
      <h2>Tarixçə</h2>
      <History items={[...report.history].reverse()} />
    </Dialog>
  )
}

export function Deviation({ norm, actual }: { norm: number; actual: number }) {
  const diff = round(actual - norm)
  const share = norm ? (diff / norm) * 100 : 0
  return <span className={share > 5 ? 'text-red' : share > 0 ? 'text-yellow' : 'muted'}>{diff > 0 ? '+' : ''}{num(diff)} ({num(share, 1)}%)</span>
}

export function Workshops() {
  const s = useErp()
  const act = useAct()
  const navigate = useNavigate()
  const { id } = useParams()
  const [tab, setTab] = useState<'info' | 'stock' | 'requests' | 'orders' | 'history'>('info')
  const [asking, setAsking] = useState(false)
  const [adjust, setAdjust] = useState<string | null>(null)
  const [report, setReport] = useState<Report | null>(null)
  const workshop = s.workshops.find((w) => w.code === id) ?? s.workshops[0]
  const code: WorkshopId = workshop.code
  const orders = s.orders.filter((o) => o.workshop === code)
  const open = orders.filter(isOpen)
  const transfers = s.transfers.filter((t) => t.workshop === code)
  const reports = s.reports.filter((r) => orders.some((o) => o.no === r.po))
  const shelf = s.materials.map((m) => ({ ...m, qty: stock(s, code, m.code), used: pendingUse(s, code, m.code) })).filter((m) => m.qty)
  return (
    <Page title={workshopName(s, code)} hint={`Sex rəhbəri: ${workshop.head}`} actions={<>
      <select aria-label="Sex seçin" value={code} onChange={(e) => navigate(`/erp/workshops/${e.target.value}`)}>{s.workshops.map((w) => <option key={w.code} value={w.code}>{workshopName(s, w.code)}</option>)}</select>
      <button className="btn" type="button" onClick={() => setAsking(true)}>Material tələb et</button>
      <Link className="btn btn-primary" to={`/tablet?sex=${code}`}>Planşet ekranı</Link>
    </>}>
      <Card>
        <Tabs value={tab} onChange={setTab} tabs={[['info', 'Ümumi'], ['stock', 'Sex anbarı'], ['requests', 'Material tələbləri'], ['orders', 'İstehsal əmrləri'], ['history', 'İstehsal tarixçəsi']]} />
        {tab === 'info' && <div className="erp-gap"><Facts items={[
          ['Açıq əmr', open.length], ['Gecikən əmr', <span className={open.some(isLate) ? 'text-red' : undefined}>{open.filter(isLate).length}</span>],
          ['İstehsal ediləcək', `${num(sum(open, (o) => o.qty - produced(s, o)))} ədəd`], ['Yolda olan transfer', transfers.filter((t) => transferStatus(t) === 'transit').length],
          ['Təsdiq gözləyən hesabat', reports.filter((r) => r.status === 'pending').length], ['Düzəliş tələb olunan', reports.filter((r) => r.status === 'correction').length],
        ]} /></div>}
        {tab === 'info' && <DataTable plain rows={open} id={(o) => o.no} onOpen={(o) => navigate(`/erp/orders/${o.no}`)} empty="Açıq əmr yoxdur." columns={[
          { label: 'Əmr №', value: (o) => o.no }, { label: 'Məhsul', value: (o) => itemName(s, o.product) },
          { label: 'İcra', value: (o) => produced(s, o) / o.qty, render: (o) => <Meter share={produced(s, o) / o.qty} /> },
          { label: 'Son tarix', value: (o) => o.end, render: (o) => <span className={isLate(o) ? 'text-red' : undefined}>{date(o.end)}</span> },
        ]} />}
        {tab === 'stock' && <DataTable rows={shelf} id={(m) => m.code} excel={`Sex ${code} anbarı`} empty="Sex anbarı boşdur." columns={[
          { label: 'Kod', value: (m) => m.code }, { label: 'Xammal', value: (m) => m.name }, { label: 'Vahid', value: (m) => m.unit },
          { label: 'Qalıq', value: (m) => m.qty, num: true }, { label: 'Təsdiq gözləyən sərfiyyat', value: (m) => m.used, num: true }, { label: 'Sərbəst', value: (m) => round(m.qty - m.used), num: true },
        ]} actions={(m) => <button className="btn btn-small" type="button" onClick={() => setAdjust(m.code)}>Düzəliş</button>} />}
        {tab === 'requests' && <TransferTable key={code} rows={[...transfers].reverse()} />}
        {tab === 'orders' && <OrderTable key={code} rows={[...orders].reverse()} />}
        {tab === 'history' && <ReportTable key={code} rows={[...reports].reverse()} onOpen={setReport} />}
      </Card>
      {asking && <Dialog title="Material tələbi" onClose={() => setAsking(false)}>
        <Form action="Tələb göndər" onSubmit={(d) => void act('askTransfer', { workshop: code, m: d.m, qty: Number(d.qty), due: d.due }, 'Tələb mərkəzi anbara göndərildi.').then((done) => { if (done) { setAsking(false); setTab('requests') } })}>
          <label>Xammal<select name="m">{s.materials.map((m) => <option key={m.code} value={m.code}>{m.name} · sərbəst {num(centralFree(s, m.code))} {m.unit}</option>)}</select></label>
          <div className="form-grid">
            <label>Miqdar<input type="number" name="qty" min="0.001" step="any" required /></label>
            <label>Nə vaxta lazımdır<input type="date" name="due" min={day()} defaultValue={day(1)} required /></label>
          </div>
        </Form>
      </Dialog>}
      {adjust && <AdjustDialog loc={code} m={adjust} onClose={() => setAdjust(null)} />}
      {report && <ReportDrawer report={report} onClose={() => setReport(null)} />}
    </Page>
  )
}
