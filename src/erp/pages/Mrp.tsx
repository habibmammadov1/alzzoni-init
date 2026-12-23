import { useState } from 'react'
import { Link, useSearchParams } from 'react-router'
import { itemName, locName, mrp, now, sum, unitOf, type MrpRow } from '../calc'
import { PLAN } from '../labels'
import { useErp } from '../service'
import type { State, WorkshopId } from '../types'
import { Badge, Card, Confirm, DataTable, dateTime, Empty, num, Page, Tabs, toast, useAct, type Column } from '../ui'

type Total = Omit<MrpRow, 'workshop' | 'holders'> & { workshops: string }

/** One row per material across the workshops. The central stock is shared, so it is not added up. */
function totals(rows: MrpRow[]): Total[] {
  return [...new Set(rows.map((r) => r.m))].sort().map((m) => {
    const same = rows.filter((r) => r.m === m)
    const add = (key: 'gross' | 'stock' | 'reserved' | 'free' | 'moving' | 'need' | 'allocated' | 'buying' | 'purchase') => sum(same, (r) => r[key])
    return {
      m, workshops: same.map((r) => `Sex ${r.workshop}`).join(', '), sources: same.flatMap((r) => r.sources), central: same[0].central,
      gross: add('gross'), stock: add('stock'), reserved: add('reserved'), free: add('free'), moving: add('moving'), need: add('need'),
      allocated: add('allocated'), buying: add('buying'), purchase: add('purchase'),
    }
  })
}

const columns = <T extends Total | MrpRow>(s: State): Column<T>[] => [
  { label: 'Kod', value: (r) => r.m },
  { label: 'Xammal', value: (r) => itemName(s, r.m) },
  { label: 'Vahid', value: (r) => unitOf(s, r.m) },
  { label: 'Ümumi tələb', value: (r) => r.gross, num: true },
  { label: 'Sexdə qalıq', value: (r) => r.stock, num: true },
  { label: 'Rezerv', value: (r) => r.reserved, num: true },
  { label: 'Sexdə sərbəst', value: (r) => r.free, num: true },
  { label: 'Transfer tələbi', value: (r) => r.need, num: true },
  { label: 'Mərkəzi sərbəst', value: (r) => r.central, num: true },
  { label: 'Mərkəzdən ayrılır', value: (r) => r.allocated, num: true },
  { label: 'Alınmalı', value: (r) => r.purchase, num: true, render: (r) => (r.purchase ? <span className="badge badge-red">{num(r.purchase)}</span> : <span className="muted">0</span>) },
]

function Lines({ title, items, empty }: { title: string; items: [string, string][]; empty?: string }) {
  return <div><h3>{title}</h3>{items.length ? <ul className="erp-lines">{items.map(([a, b], i) => <li key={i}><span>{a}</span><span>{b}</span></li>)}</ul> : <p className="muted">{empty}</p>}</div>
}

function Detail({ row, s }: { row: Total | MrpRow; s: State }) {
  const unit = unitOf(s, row.m)
  const q = (value: number) => `${num(value)} ${unit}`
  return (
    <div className="columns">
      <Lines title="BOM üzrə sərfiyyat" items={row.sources.map((x) => [`${x.ref} · ${itemName(s, x.product)}: ${num(x.qty)} × ${num(x.per)}${x.waste ? ` + ${num(x.waste)}%` : ''}`, q(x.total)])} />
      <Lines title="Hesablama" items={[
        ['Ümumi tələb', q(row.gross)], ['− Sexdə sərbəst qalıq', q(row.free)], ['− Artıq tələb olunmuş transfer', q(row.moving)], ['= Transfer tələbi', q(row.need)],
        ['− Mərkəzi anbardan ayrılır', q(row.allocated)], ['− Artıq satınalma tələbində', q(row.buying)], ['= Alınmalı', q(row.purchase)],
      ]} />
      {'holders' in row && <Lines title={`${locName(s, row.workshop)}: rezervlər`} empty="Başqa plan üçün rezerv yoxdur." items={row.holders.map((h) => [h.ref, q(h.qty)])} />}
    </div>
  )
}

export function MrpCalc() {
  const s = useErp()
  const act = useAct()
  const [params, setParams] = useSearchParams()
  const [result, setResult] = useState<{ plan: string; at: string; rows: MrpRow[]; stale: State } | null>(null)
  const [tab, setTab] = useState<'all' | WorkshopId>('all')
  const [ask, setAsk] = useState(false)
  const plans = s.plans.filter((p) => p.status !== 'cancelled').reverse()
  const plan = plans.find((p) => p.no === params.get('plan')) ?? plans[0]
  if (!plan) return <Page title="MRP hesablaması"><Card><Empty>Əvvəlcə istehsal planı yaradın.</Empty></Card></Page>

  const shown = result?.plan === plan.no ? result : null
  const calculate = () => setResult({ plan: plan.no, at: now(), rows: mrp(s, plan), stale: s })
  const outdated = shown !== null && shown.stale !== s
  const rows = shown?.rows ?? []
  const missing = totals(rows).filter((r) => r.purchase > 0).length
  const toAsk = rows.some((r) => r.allocated > 0 || r.purchase > 0)
  const request = async () => {
    const done = await act('requestMaterials', { plan: plan.no })
    if (!done) return
    toast(`${done.result.transfers} transfer və ${done.result.purchases} satınalma tələbi yaradıldı.`)
    setResult(null)
  }

  return (
    <Page title="Xammal ehtiyaclarının hesablanması" hint="Əvvəl sexin öz qalığı, sonra mərkəzi anbar, yalnız çatmayan hissə satınalmaya gedir.">
      <Card pad>
        <div className="form-grid">
          <label>İstehsal planı<select value={plan.no} onChange={(e) => setParams({ plan: e.target.value })}>{plans.map((p) => <option key={p.no} value={p.no}>{p.no} · {PLAN[p.status][0]}</option>)}</select></label>
          <div><span className="muted">Hesablama tarixi</span><br />{shown ? dateTime(shown.at) : '—'}</div>
          <div><span className="muted">Vəziyyət</span><br />
            {!shown ? <Badge of={['Hesablanmayıb', 'purple']} /> : outdated ? <Badge of={['Məlumat dəyişib, yenidən hesablayın', 'yellow']} /> : missing ? <Badge of={[`${missing} xammal çatışmır`, 'red']} /> : <Badge of={['Hər şey təmin olunub', 'green']} />}
          </div>
        </div>
        <div className="form-actions" style={{ marginTop: 18 }}>
          <button className="btn btn-primary" type="button" onClick={calculate}>{shown ? 'Yenidən hesabla' : 'Hesabla'}</button>
          {shown && plan.status === 'confirmed' && <button className="btn" type="button" disabled={outdated || !toAsk} onClick={() => setAsk(true)}>Transfer və satınalma tələbi yarat</button>}
          {plan.status === 'draft' && <Link className="btn" to={`/erp/plans/${plan.no}/edit`}>Planı təsdiqlə</Link>}
        </div>
      </Card>
      {shown && <Card>
        <Tabs value={tab} onChange={setTab} tabs={[['all', 'Ümumi'], ...s.workshops.map((w): [WorkshopId, string] => [w.code, `Sex ${w.code} · ${w.name}`])]} />
        {tab === 'all'
          ? <DataTable key="all" rows={totals(rows)} id={(r) => r.m} columns={columns<Total>(s)} excel={`MRP ${plan.no}`} expand={(r) => <Detail row={r} s={s} />} />
          : <DataTable key={tab} rows={rows.filter((r) => r.workshop === tab)} id={(r) => r.m} columns={columns<MrpRow>(s)} excel={`MRP ${plan.no} Sex ${tab}`} empty="Bu planda sex üçün xammal tələbi yoxdur." expand={(r) => <Detail row={r} s={s} />} />}
      </Card>}
      {ask && <Confirm title="Tələblər yaradılsın?" action="Yarat" onClose={() => setAsk(false)} onYes={() => void request()}
        text={`${rows.filter((r) => r.allocated > 0).length} transfer tələbi mərkəzi anbara, ${missing} satınalma tələbi satınalmaya gedəcək.`} />}
    </Page>
  )
}
