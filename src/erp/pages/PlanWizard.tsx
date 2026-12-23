import { useState } from 'react'
import { useNavigate, useParams, useSearchParams } from 'react-router'
import { currentBom, day, itemName, leftToPlan, mrp, round, sum, unitOf, workshopName } from '../calc'
import { defaultStages } from '../commands'
import { useErp } from '../service'
import type { Plan, PlanLine, WorkshopId } from '../types'
import { Badge, Card, Confirm, DataTable, date, Empty, Facts, num, Page, toast, useAct } from '../ui'

const STEPS = ['Sifarişlər', 'Tarixlər', 'Məhsullar', 'Sexlər', 'Miqdarlar', 'MRP önizləmə', 'Təsdiq']

export function PlanWizard() {
  const s = useErp()
  const { no } = useParams()
  const plan = s.plans.find((p) => p.no === no)
  if (no && plan?.status !== 'draft') return <Page title="Plan redaktə edilə bilməz"><Card><Empty>Yalnız qaralama planı dəyişdirmək olar.</Empty></Card></Page>
  return <Wizard key={no ?? 'new'} plan={plan} />
}

function Wizard({ plan }: { plan?: Plan }) {
  const s = useErp()
  const act = useAct()
  const navigate = useNavigate()
  const [params] = useSearchParams()
  const [step, setStep] = useState(0)
  const [orders, setOrders] = useState<string[]>(() => (plan ? [...new Set(plan.lines.map((l) => l.order))] : params.getAll('order')))
  const [dates, setDates] = useState({ from: '', to: '', due: '', start: plan?.start ?? day(1), end: plan?.end ?? day(14) })
  const [lines, setLines] = useState<PlanLine[]>(plan?.lines ?? [])
  const [ask, setAsk] = useState(false)

  const left = (order: string, product: string) => leftToPlan(s, s.sales.find((o) => o.no === order)!, product, plan?.no)
  const available = s.sales.filter((o) => o.lines.some((l) => left(o.no, l.product) > 0))
  const listed = available.filter((o) => (!dates.from || o.date >= dates.from) && (!dates.to || o.date <= dates.to) && (!dates.due || o.due <= dates.due))
  const choices = listed.filter((o) => orders.includes(o.no)).flatMap((o) =>
    o.lines.filter((l) => left(o.no, l.product) > 0).map((l) => ({ order: o.no, product: l.product, customer: o.customer, due: o.due, left: left(o.no, l.product) })))
  const key = (l: { order: string; product: string }) => `${l.order}|${l.product}`
  const patch = (line: PlanLine, change: Partial<PlanLine>) => setLines(lines.map((l) => (l === line ? { ...l, ...change } : l)))
  const lateOrders = s.sales.filter((o) => lines.some((l) => l.order === o.no) && o.due < dates.end)
  const preview: Plan = { no: plan?.no ?? '', created: day(), start: dates.start, end: dates.end, status: 'draft', lines }

  const makeLine = (l: { order: string; product: string }): PlanLine | undefined => {
    const bom = currentBom(s, l.product)
    return bom && { order: l.order, product: l.product, qty: left(l.order, l.product), bom: bom.version, stages: defaultStages(s, l.product, bom.version) }
  }
  const pickLines = (keys: string[]) =>
    setLines(choices.filter((c) => keys.includes(key(c))).flatMap((c) => {
      const line = lines.find((l) => key(l) === key(c)) ?? makeLine(c)
      if (!line) toast(`${itemName(s, c.product)} üçün qüvvədə olan BOM yoxdur.`, true)
      return line ?? []
    }))

  /** What is wrong with a step, or an empty string. */
  const problem = (at: number): string => {
    if (at === 0 && !orders.length) return 'Ən azı bir sifariş seçin.'
    if (at === 1) {
      if (!dates.start || !dates.end) return 'Başlanğıc və bitmə tarixlərini seçin.'
      if (dates.start > dates.end) return 'Bitmə tarixi başlanğıcdan əvvəl ola bilməz.'
      if (!choices.length) return 'Bu tarix filtrinə seçilmiş sifarişlərdən heç biri uyğun gəlmir.'
    }
    if (at === 2 && !lines.length) return 'Ən azı bir məhsul seçin.'
    if (at === 4) {
      const bad = lines.find((l) => !(l.qty > 0) || l.qty > left(l.order, l.product))
      if (bad) return `${bad.order}: miqdar 0 ilə ${num(left(bad.order, bad.product))} arasında olmalıdır.`
    }
    return ''
  }
  const next = () => {
    const text = problem(step)
    if (text) return toast(text, true)
    if (step === 1) {
      // Orders or dates may have changed since the lines were picked.
      const kept = lines.filter((l) => choices.some((c) => key(c) === key(l)))
      setLines(kept.length ? kept : choices.flatMap((c) => makeLine(c) ?? []))
    }
    setStep(step + 1)
  }
  const save = async (confirm: boolean) => {
    for (const at of [1, 2, 4]) if (problem(at)) return toast(problem(at), true)
    const done = await act('savePlan', { no: plan?.no, start: dates.start, end: dates.end, lines, confirm }, confirm ? 'Plan təsdiqləndi, istehsal əmrləri yaradıldı.' : 'Qaralama saxlanıldı.')
    if (done) navigate(`/erp/plans/${done.result}`)
  }
  const dateField = (label: string, name: keyof typeof dates) => (
    <label>{label}<input type="date" value={dates[name]} onChange={(e) => setDates({ ...dates, [name]: e.target.value })} /></label>
  )

  return (
    <Page title={plan ? `${plan.no} redaktəsi` : 'Yeni istehsal planı'} hint={`Addım ${step + 1} / ${STEPS.length}: ${STEPS[step]}`}>
      <ol className="erp-steps">
        {STEPS.map((label, i) => <li key={label} className={i < step ? 'done' : undefined} aria-current={i === step ? 'step' : undefined}>{i + 1} <span>{label}</span></li>)}
      </ol>

      {step === 0 && <Card title="Satış sifarişlərini seçin" side={<span className="muted">{orders.length} seçilib</span>}>
        <DataTable rows={available} id={(o) => o.no} picked={orders} onPick={setOrders} date={(o) => o.due} empty="Planlaşdırılmamış sifariş yoxdur."
          filters={[{ label: 'Müştəri', value: (o) => o.customer }]}
          columns={[
            { label: 'Sifariş №', value: (o) => o.no },
            { label: 'Müştəri', value: (o) => o.customer },
            { label: 'Sifariş tarixi', value: (o) => o.date, render: (o) => date(o.date) },
            { label: 'Son tarix', value: (o) => o.due, render: (o) => date(o.due) },
            { label: 'Məhsul', value: (o) => o.lines.map((l) => itemName(s, l.product)).join(', ') },
            { label: 'Miqdar', value: (o) => sum(o.lines, (l) => l.qty), num: true },
            { label: 'Planlaşdırılıb', value: (o) => round(sum(o.lines, (l) => l.qty) - sum(o.lines, (l) => left(o.no, l.product))), num: true },
            { label: 'Qalıq', value: (o) => sum(o.lines, (l) => left(o.no, l.product)), num: true },
          ]} />
      </Card>}

      {step === 1 && <>
        <Card title="Planın tarixləri" pad><div className="form-grid">{dateField('Planlaşdırılan başlanğıc', 'start')}{dateField('Planlaşdırılan bitmə', 'end')}</div></Card>
        <Card title="Seçilmiş sifarişləri daralt (istəyə bağlı)" pad side={<span className="muted">{choices.length} məhsul sətri uyğundur</span>}>
          <div className="form-grid">{dateField('Sifariş tarixi: başlanğıc', 'from')}{dateField('Sifariş tarixi: son', 'to')}{dateField('Son tarix ən geci', 'due')}</div>
        </Card>
      </>}

      {step === 2 && <Card title="Plana düşəcək məhsullar" side={<span className="muted">{lines.length} seçilib</span>}>
        <DataTable plain rows={choices} id={key} picked={lines.map(key)} onPick={pickLines} columns={[
          { label: 'Sifariş', value: (c) => c.order },
          { label: 'Müştəri', value: (c) => c.customer },
          { label: 'Məhsul', value: (c) => itemName(s, c.product) },
          { label: 'Son tarix', value: (c) => c.due, render: (c) => date(c.due) },
          { label: 'Qalıq miqdar', value: (c) => c.left, num: true },
        ]} />
      </Card>}

      {step === 3 && <Card title="Mərhələləri sexlərə bölün">
        <DataTable plain rows={lines} id={key} columns={[
          { label: 'Sifariş', value: (l) => l.order },
          { label: 'Məhsul', value: (l) => itemName(s, l.product) },
          { label: 'Mərhələlər', value: (l) => l.stages.length, render: (l) => (
            <div className="form-grid">{l.stages.map((g, i) => (
              <label key={g.from}>{i + 1}-ci mərhələ (BOM: Sex {g.from})
                <select value={g.to} onChange={(e) => patch(l, { stages: l.stages.map((x) => (x === g ? { ...x, to: e.target.value as WorkshopId } : x)) })}>
                  {s.workshops.map((w) => <option key={w.code} value={w.code}>{workshopName(s, w.code)}</option>)}
                </select>
              </label>
            ))}</div>
          ) },
        ]} />
      </Card>}

      {step === 4 && <Card title="Planlaşdırılan miqdarlar">
        <DataTable plain rows={lines} id={key} columns={[
          { label: 'Sifariş', value: (l) => l.order },
          { label: 'Məhsul', value: (l) => itemName(s, l.product) },
          { label: 'Qalıq', value: (l) => left(l.order, l.product), num: true },
          { label: 'Plana', value: (l) => l.qty, num: true, render: (l) => <input className="qty" type="number" min="1" max={left(l.order, l.product)} value={l.qty || ''} aria-label={`${l.order} miqdarı`} onChange={(e) => patch(l, { qty: Number(e.target.value) })} /> },
        ]} />
      </Card>}

      {step === 5 && <Card title="MRP önizləmə">
        <DataTable plain rows={mrp(s, preview)} id={(r) => r.workshop + r.m} columns={[
          { label: 'Sex', value: (r) => `Sex ${r.workshop}` },
          { label: 'Xammal', value: (r) => itemName(s, r.m) },
          { label: 'Vahid', value: (r) => unitOf(s, r.m) },
          { label: 'Tələb', value: (r) => r.gross, num: true },
          { label: 'Sexdə sərbəst', value: (r) => r.free, num: true },
          { label: 'Mərkəzi anbardan', value: (r) => r.allocated, num: true },
          { label: 'Alınmalı', value: (r) => r.purchase, num: true, render: (r) => <span className={r.purchase ? 'text-red' : 'muted'}>{num(r.purchase)}</span> },
        ]} />
      </Card>}

      {step === 6 && <>
        <Card title="Plan xülasəsi" pad><Facts items={[
          ['Başlanğıc', date(dates.start)], ['Bitmə', date(dates.end)], ['Sifariş', new Set(lines.map((l) => l.order)).size],
          ['Ümumi miqdar', `${num(sum(lines, (l) => l.qty))} ədəd`], ['Yaranacaq istehsal əmri', sum(lines, (l) => l.stages.length)],
          ['Alınmalı xammal', new Set(mrp(s, preview).filter((r) => r.purchase > 0).map((r) => r.m)).size],
        ]} /></Card>
        {lateOrders.length > 0 && <Card pad><Badge of={['Diqqət', 'yellow']} /> Plan bu sifarişlərin son tarixindən gec bitir: {lateOrders.map((o) => `${o.no} (${date(o.due)})`).join(', ')}.</Card>}
      </>}

      <div className="form-actions">
        {step > 0 && <button className="btn" type="button" onClick={() => setStep(step - 1)}>Geri</button>}
        {lines.length > 0 && step >= 2 && <button className="btn" type="button" onClick={() => void save(false)}>Qaralama saxla</button>}
        {step < 6 ? <button className="btn btn-primary" type="button" onClick={next}>Növbəti</button>
          : <button className="btn btn-primary" type="button" onClick={() => setAsk(true)}>Planı təsdiqlə</button>}
      </div>
      {ask && <Confirm title="Plan təsdiqlənsin?" action="Təsdiqlə" onClose={() => setAsk(false)} onYes={() => void save(true)}
        text="Hər mərhələ üçün istehsal əmri yaranacaq. Təsdiqlənmiş planı redaktə etmək olmur." />}
    </Page>
  )
}
