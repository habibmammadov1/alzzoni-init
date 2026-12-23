import { useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router'
import { day, isLate, itemName, planProgress, produced, workshopName } from '../calc'
import { totalQty } from '../commands'
import { ORDER, PLAN } from '../labels'
import { useErp } from '../service'
import type { Plan } from '../types'
import { Badge, Card, Confirm, DataTable, date, Empty, Facts, Meter, num, Page, useAct } from '../ui'

export function Plans() {
  const s = useErp()
  const act = useAct()
  const navigate = useNavigate()
  const [cancel, setCancel] = useState<Plan | null>(null)
  const copy = async (plan: Plan) => {
    const done = await act('duplicatePlan', { no: plan.no }, 'Planın qaralama kopyası yaradıldı.')
    if (done) navigate(`/erp/plans/${done.result}/edit`)
  }
  return (
    <Page title="İstehsal planları" hint="Sifarişlərdən yığılan planlar. Təsdiqdən sonra istehsal əmrləri yaranır."
      actions={<Link className="btn btn-primary" to="/erp/plans/new">Yeni plan yarat</Link>}>
      <Card>
        <DataTable rows={[...s.plans].reverse()} id={(p) => p.no} date={(p) => p.start} excel="İstehsal planları"
          filters={[{ label: 'Status', value: (p) => PLAN[p.status][0] }]}
          onOpen={(p) => navigate(`/erp/plans/${p.no}`)}
          columns={[
            { label: 'Plan №', value: (p) => p.no },
            { label: 'Yaradılıb', value: (p) => p.created, render: (p) => date(p.created) },
            { label: 'Başlanğıc', value: (p) => p.start, render: (p) => date(p.start) },
            { label: 'Bitmə', value: (p) => p.end, render: (p) => date(p.end) },
            { label: 'Sifariş', value: (p) => new Set(p.lines.map((l) => l.order)).size, num: true },
            { label: 'Məhsul', value: (p) => new Set(p.lines.map((l) => l.product)).size, num: true },
            { label: 'Miqdar', value: totalQty, num: true },
            { label: 'İcra', value: (p) => Math.round(planProgress(s, p) * 100), render: (p) => <Meter share={planProgress(s, p)} /> },
            { label: 'Status', value: (p) => PLAN[p.status][0], render: (p) => <Badge of={PLAN[p.status]} /> },
          ]}
          actions={(p) => <>
            {p.status === 'draft' && <Link className="btn btn-small" to={`/erp/plans/${p.no}/edit`}>Redaktə</Link>}
            <button className="btn btn-small" type="button" onClick={() => void copy(p)}>Kopyala</button>
            {p.status !== 'cancelled' && <button className="btn btn-small btn-danger" type="button" onClick={() => setCancel(p)}>Ləğv et</button>}
          </>} />
      </Card>
      {cancel && <Confirm title={`${cancel.no} ləğv edilsin?`} danger action="Planı ləğv et" onClose={() => setCancel(null)}
        text="Planın istehsal əmrləri və göndərilməmiş transferləri də ləğv olunacaq. Bunu geri qaytarmaq olmur."
        onYes={() => void act('cancelPlan', { no: cancel.no }, `${cancel.no} ləğv edildi.`)} />}
    </Page>
  )
}

export function PlanDetails() {
  const s = useErp()
  const { no } = useParams()
  const navigate = useNavigate()
  const plan = s.plans.find((p) => p.no === no)
  if (!plan) return <Page title="Plan tapılmadı"><Card><Empty>{no} nömrəli plan yoxdur.</Empty></Card></Page>
  const orders = s.orders.filter((o) => o.plan === plan.no)
  return (
    <Page title={plan.no} hint={`${date(plan.start)} – ${date(plan.end)}`} actions={<>
      {plan.status === 'draft' && <Link className="btn btn-primary" to={`/erp/plans/${plan.no}/edit`}>Redaktə et</Link>}
      {plan.status !== 'cancelled' && <Link className="btn" to={`/erp/mrp?plan=${plan.no}`}>MRP hesabla</Link>}
    </>}>
      <Card pad><Facts items={[
        ['Status', <Badge of={PLAN[plan.status]} />], ['Yaradılıb', date(plan.created)], ['Ümumi miqdar', `${num(totalQty(plan))} ədəd`],
        ['İcra', <Meter share={planProgress(s, plan)} />],
      ]} /></Card>
      <Card title="Sifarişlər və məhsullar">
        <DataTable plain rows={plan.lines} id={(l) => l.order + l.product} columns={[
          { label: 'Sifariş', value: (l) => l.order },
          { label: 'Müştəri', value: (l) => s.sales.find((o) => o.no === l.order)?.customer ?? '' },
          { label: 'Məhsul', value: (l) => itemName(s, l.product) },
          { label: 'BOM', value: (l) => `v${l.bom}` },
          { label: 'Sexlər', value: (l) => l.stages.map((g) => `Sex ${g.to}`).join(' → ') },
          { label: 'Miqdar', value: (l) => l.qty, num: true },
        ]} />
      </Card>
      <Card title="İstehsal əmrləri">
        <DataTable plain rows={orders} id={(o) => o.no} onOpen={(o) => navigate(`/erp/orders/${o.no}`)} empty="Əmrlər plan təsdiqlənəndə yaranacaq." columns={[
          { label: 'Əmr №', value: (o) => o.no },
          { label: 'Məhsul', value: (o) => itemName(s, o.product) },
          { label: 'Sex', value: (o) => workshopName(s, o.workshop) },
          { label: 'Plan', value: (o) => o.qty, num: true },
          { label: 'İstehsal edilib', value: (o) => produced(s, o), num: true },
          { label: 'Status', value: (o) => ORDER[o.status][0], render: (o) => <Badge of={ORDER[o.status]} /> },
        ]} />
      </Card>
    </Page>
  )
}

const DAYS = 28
export function Calendar() {
  const s = useErp()
  const navigate = useNavigate()
  const [shift, setShift] = useState(-7)
  const days = Array.from({ length: DAYS }, (_, i) => day(shift + i))
  const plans = s.plans.filter((p) => p.status !== 'cancelled' && p.end >= days[0] && p.start <= days[DAYS - 1])
  const grid = { gridTemplateColumns: `repeat(${DAYS}, minmax(0, 1fr))` }
  const place = (start: string, end: string) => {
    const a = Math.max(0, days.indexOf(start)), b = days.indexOf(end)
    return { gridRow: 1, gridColumn: `${a + 1} / ${(b < 0 ? DAYS - 1 : b) + 2}` }
  }
  return (
    <Page title="İstehsal təqvimi" hint={`${date(days[0])} – ${date(days[DAYS - 1])}`} actions={<>
      <button className="btn" type="button" onClick={() => setShift(shift - 14)}>← Əvvəl</button>
      <button className="btn" type="button" onClick={() => setShift(-7)}>Bu gün</button>
      <button className="btn" type="button" onClick={() => setShift(shift + 14)}>Sonra →</button>
    </>}>
      <Card>
        <div className="table-wrap">
          <div className="erp-cal">
            <div className="erp-cal-name muted">Plan və istehsal əmri</div>
            <div className="erp-cal-row" style={grid}>{days.map((d) => <span key={d} className={d === day() ? 'today' : undefined} title={date(d)}>{Number(d.slice(8))}</span>)}</div>
            {plans.flatMap((p) => [
              <div key={p.no} className="erp-cal-name"><strong>{p.no}</strong></div>,
              <div key={`${p.no}-bar`} className="erp-cal-row" style={grid}>
                <button type="button" className={p.status === 'draft' ? 'draft' : planProgress(s, p) >= 1 ? 'done' : undefined} style={place(p.start, p.end)} title={`${p.no}: ${date(p.start)} – ${date(p.end)}`} onClick={() => navigate(`/erp/plans/${p.no}`)}>{PLAN[p.status][0]} · {num(totalQty(p))} ədəd</button>
              </div>,
              ...s.orders.filter((o) => o.plan === p.no && o.end >= days[0] && o.start <= days[DAYS - 1]).flatMap((o) => [
                <div key={o.no} className="erp-cal-name muted">Sex {o.workshop} · {itemName(s, o.product)}</div>,
                <div key={`${o.no}-bar`} className="erp-cal-row" style={grid}>
                  <button type="button" className={o.status === 'done' ? 'done' : isLate(o) ? 'late' : undefined} style={place(o.start, o.end)} title={`${o.no}: ${date(o.start)} – ${date(o.end)}`} onClick={() => navigate(`/erp/orders/${o.no}`)}>{o.no}</button>
                </div>,
              ]),
            ])}
          </div>
        </div>
        {!plans.length && <Empty>Bu dövrdə plan yoxdur.</Empty>}
      </Card>
    </Page>
  )
}
