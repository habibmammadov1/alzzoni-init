import { Link, useNavigate } from 'react-router'
import { centralFree, day, isLate, isOpen, itemName, mrp, produced, requirementStatus, stockStatus, sum, transferStatus, workshopName } from '../calc'
import { REQUIREMENT } from '../labels'
import { allowed, useErp } from '../service'
import type { State } from '../types'
import { Bars, Card, DataTable, date, Empty, History, num, Page } from '../ui'

export type Task = { text: string; hint: string; to: string }

/** What somebody has to act on now. Each role only gets the tasks it may open. */
export function urgentTasks(s: State, role: string): Task[] {
  const soon = day(s.prefs.soonDays)
  const can = (module: Parameters<typeof allowed>[2]) => allowed(s, role, module)
  return [
    ...(can('approval') ? [
      ...s.reports.filter((r) => r.status === 'pending').map((r) => ({ text: `${r.no} təsdiq gözləyir`, hint: `${r.operator} · ${num(r.qty)} ədəd`, to: '/erp/approval' })),
      ...s.excess.filter((x) => x.status === 'pending').map((x) => ({ text: `Artıq mal üzrə qərar: ${itemName(s, x.m)}`, hint: x.receipt, to: '/erp/approval' })),
    ] : []),
    ...(can('workshops') ? [
      ...s.orders.filter(isLate).map((o) => ({ text: `${o.no} gecikir`, hint: `Son tarix ${date(o.end)} · Sex ${o.workshop}`, to: `/erp/orders/${o.no}` })),
      ...s.reports.filter((r) => r.status === 'correction').map((r) => ({ text: `${r.no} düzəliş tələb edir`, hint: r.operator, to: `/erp/orders/${r.po}` })),
    ] : []),
    ...(can('procurement') ? s.requirements.filter((r) => r.received < r.qty && r.due <= soon).map((r) => ({ text: `${itemName(s, r.m)}: ${REQUIREMENT[requirementStatus(s, r)][0].toLocaleLowerCase('az')}`, hint: `${r.no} · gözlənilir ${date(r.due)}`, to: '/erp/requirements' })) : []),
    ...(can('warehouse') ? s.transfers.filter((t) => t.sent < t.qty && t.due <= soon).map((t) => ({ text: `${t.no} göndərilməlidir`, hint: `${itemName(s, t.m)} · Sex ${t.workshop}`, to: '/erp/transfers' })) : []),
  ]
}

export function Dashboard() {
  const s = useErp()
  const navigate = useNavigate()
  const active = s.plans.filter((p) => p.status === 'confirmed' && s.orders.some((o) => o.plan === p.no && isOpen(o)))
  const open = s.orders.filter(isOpen)
  const late = s.orders.filter(isLate)
  const pending = s.reports.filter((r) => r.status === 'pending')
  const tasks = urgentTasks(s, 'Administrator')
  const tiles: [number, string, string, string][] = [
    [active.length, 'Aktiv istehsal planı', 'blue', '/erp/plans'],
    [open.length, 'Aktiv istehsal əmri', 'blue', '/erp/orders'],
    [s.requirements.filter((r) => r.received < r.qty).length, 'Açıq satınalma tələbi', 'yellow', '/erp/requirements'],
    [s.transfers.filter((t) => transferStatus(t) !== 'done').length, 'Açıq transfer tələbi', 'yellow', '/erp/transfers'],
    [pending.length, 'Təsdiq gözləyən hesabat', 'purple', '/erp/approval'],
    [late.length, 'Gecikən istehsal əmri', 'red', '/erp/orders'],
  ]
  const shortages = new Map<string, number>()
  active.forEach((p) => mrp(s, p).forEach((r) => { const missing = r.purchase + r.buying; if (missing > 0) shortages.set(r.m, (shortages.get(r.m) ?? 0) + missing) }))
  const low = s.materials.filter((m) => stockStatus(centralFree(s, m.code), m.min) !== 'ok')

  return (
    <Page title="İdarəetmə paneli" hint={`${date(day())} tarixinə istehsal, təminat və təsdiq vəziyyəti.`}>
      <section className="status-strip">
        {tiles.map(([value, label, color, to]) => <Link key={label} className={`status-tile tile-${color}`} to={to}><strong>{value}</strong><span>{label}</span></Link>)}
      </section>
      <div className="columns">
        <Card title="Plan və faktiki istehsal" pad>
          <Bars unit="ədəd" items={active.map((p) => { const orders = s.orders.filter((o) => o.plan === p.no); return { label: p.no, value: sum(orders, (o) => produced(s, o)), of: sum(orders, (o) => o.qty) } })} />
        </Card>
        <Card title="Sexlər üzrə istehsal" pad>
          <Bars unit="ədəd" items={s.workshops.map((w) => { const orders = s.orders.filter((o) => o.workshop === w.code && o.status !== 'cancelled'); return { label: workshopName(s, w.code), value: sum(orders, (o) => produced(s, o)), of: sum(orders, (o) => o.qty) } })} />
        </Card>
        <Card title="Satınalma vəziyyəti" pad>
          <Bars unit="tələb" items={(Object.keys(REQUIREMENT) as (keyof typeof REQUIREMENT)[]).map((key) => ({ label: REQUIREMENT[key][0], value: s.requirements.filter((r) => requirementStatus(s, r) === key).length, bad: key === 'open' }))} />
        </Card>
        <Card title="Aktiv planlarda çatmayan xammal" pad side={low.length > 0 && <Link to="/erp/stock">{low.length} xammal minimumdan azdır</Link>}>
          {shortages.size ? <Bars items={[...shortages].map(([m, qty]) => ({ label: itemName(s, m), value: qty, bad: true }))} /> : <Empty>Çatışmazlıq yoxdur.</Empty>}
        </Card>
      </div>
      <div className="columns">
        <Card title={`Təcili tapşırıqlar (${tasks.length})`}>
          {tasks.length ? <div className="erp-gap"><ul className="erp-lines">{tasks.slice(0, 8).map((t) => <li key={t.text + t.hint}><span><Link to={t.to}><strong>{t.text}</strong></Link><br /><small className="muted">{t.hint}</small></span></li>)}</ul></div> : <Empty>Təcili iş yoxdur.</Empty>}
        </Card>
        <Card title="Son əməliyyatlar"><div className="erp-gap"><History items={s.log.slice(0, 7)} /></div></Card>
      </div>
      <Card title="Gecikən istehsal əmrləri">
        <DataTable plain rows={late} id={(o) => o.no} onOpen={(o) => navigate(`/erp/orders/${o.no}`)} empty="Gecikən əmr yoxdur." columns={[
          { label: 'Əmr №', value: (o) => o.no }, { label: 'Məhsul', value: (o) => itemName(s, o.product) }, { label: 'Sifariş', value: (o) => o.order },
          { label: 'Sex', value: (o) => workshopName(s, o.workshop) }, { label: 'Son tarix', value: (o) => o.end, render: (o) => <span className="text-red">{date(o.end)}</span> },
          { label: 'Hazır', value: (o) => produced(s, o), num: true, render: (o) => `${num(produced(s, o))} / ${num(o.qty)}` },
        ]} />
      </Card>
    </Page>
  )
}
