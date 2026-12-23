import { useState } from 'react'
import { useAuth } from '../../auth'
import { centralFree, centralReserved, day, itemName, locName, purchaseStatus, round, stock, stockStatus, transferStatus, unitOf } from '../calc'
import { MOVEMENT, STOCK, TRANSFER } from '../labels'
import { allowed, useErp } from '../service'
import type { Loc, Material, Transfer } from '../types'
import { Badge, Card, Confirm, DataTable, date, dateTime, Dialog, Empty, Facts, Form, money, num, Page, Tabs, useAct } from '../ui'

/** Corrects one shelf after a physical count. */
export function AdjustDialog({ loc, m, onClose }: { loc: Loc; m: string; onClose: () => void }) {
  const s = useErp()
  const act = useAct()
  return (
    <Dialog title={`${itemName(s, m)}: qalıq düzəlişi`} onClose={onClose}>
      <Facts items={[['Anbar', locName(s, loc)], ['Sistemdə', `${num(stock(s, loc, m))} ${unitOf(s, m)}`]]} />
      <Form action="Düzəlt" onSubmit={(d) => void act('adjust', { loc, m, actual: Number(d.actual), reason: d.reason }, 'Qalıq düzəldildi.').then((done) => done && onClose())}>
        <label>Sayılan faktiki qalıq<input type="number" name="actual" min="0" step="any" required defaultValue={stock(s, loc, m)} /></label>
        <label>Səbəb<input name="reason" required placeholder="Məsələn, inventarlaşdırma" /></label>
      </Form>
    </Dialog>
  )
}

export function Inventory() {
  const s = useErp()
  const [tab, setTab] = useState<'raw' | 'done'>('raw')
  const [adjust, setAdjust] = useState<{ loc: Loc; m: string } | null>(null)
  const status = (m: Material) => STOCK[stockStatus(centralFree(s, m.code), m.min)]
  return (
    <Page title="Anbar qalığı" hint="Mərkəzi anbar və hazır məhsul anbarı.">
      <Card>
        <Tabs value={tab} onChange={setTab} tabs={[['raw', 'Xammallar'], ['done', 'Hazır məhsullar']]} />
        {tab === 'raw'
          ? <DataTable key="raw" rows={s.materials} id={(m) => m.code} excel="Anbar qalığı" filters={[{ label: 'Vəziyyət', value: (m) => status(m)[0] }]} columns={[
              { label: 'Kod', value: (m) => m.code },
              { label: 'Xammal', value: (m) => m.name },
              { label: 'Vahid', value: (m) => m.unit },
              { label: 'Ümumi qalıq', value: (m) => stock(s, 'C', m.code), num: true },
              { label: 'Rezerv', value: (m) => centralReserved(s, m.code), num: true },
              { label: 'Sərbəst', value: (m) => centralFree(s, m.code), num: true },
              { label: 'Minimum', value: (m) => m.min, num: true },
              { label: 'Vəziyyət', value: (m) => status(m)[0], render: (m) => <Badge of={status(m)} /> },
            ]} actions={(m) => <button className="btn btn-small" type="button" onClick={() => setAdjust({ loc: 'C', m: m.code })}>Düzəliş</button>} />
          : <DataTable key="done" rows={s.products} id={(p) => p.code} excel="Hazır məhsul qalığı" columns={[
              { label: 'Kod', value: (p) => p.code },
              { label: 'Məhsul', value: (p) => p.name },
              { label: 'Vahid', value: (p) => p.unit },
              { label: 'Qalıq', value: (p) => stock(s, 'F', p.code), num: true },
            ]} actions={(p) => <button className="btn btn-small" type="button" onClick={() => setAdjust({ loc: 'F', m: p.code })}>Düzəliş</button>} />}
      </Card>
      {adjust && <AdjustDialog {...adjust} onClose={() => setAdjust(null)} />}
    </Page>
  )
}

/** Without the purchasing right the ordered quantities stay hidden: the warehouse writes what it really counted. */
export function Receiving() {
  const s = useErp()
  const act = useAct()
  const { user } = useAuth()
  const blind = !allowed(s, user?.role ?? '', 'procurement')
  const open = s.purchases.filter((p) => purchaseStatus(p) !== 'received')
  const [chosen, setChosen] = useState('')
  const [draft, setDraft] = useState<Record<string, string> | null>(null)
  const [version, setVersion] = useState(0)
  const po = open.find((p) => p.no === chosen) ?? open[0]
  const supplier = (code?: string) => s.suppliers.find((x) => x.code === code)?.name ?? '—'
  const materials = po ? [...new Set(po.lines.map((l) => l.m))].map((m) => ({ m, wait: round(po.lines.filter((l) => l.m === m).reduce((t, l) => t + l.qty - l.got, 0)), price: po.lines.find((l) => l.m === m)!.price, reqs: po.lines.filter((l) => l.m === m).map((l) => l.req).join(', ') })) : []
  const counted = draft ? materials.map((x) => ({ m: x.m, qty: Number(draft[`qty-${x.m}`] || 0), price: blind ? x.price : Number(draft[`price-${x.m}`]) })).filter((x) => x.qty > 0) : []
  const save = async () => {
    if (!po || !draft) return
    if (await act('receive', { po: po.no, date: draft.date, invoice: draft.invoice, note: draft.note, lines: counted }, 'Mal qəbulu qeydə alındı.')) setVersion(version + 1)
  }
  return (
    <Page title="Mal qəbulu" hint={blind ? 'Malı sayın və faktiki miqdarı yazın.' : 'Mal hissə-hissə gələ bilər: hər dəfə yalnız gələni yazın.'}>
      {po ? <Card title="Yeni qəbul" pad>
        <Form key={`${po.no}-${version}`} action="Yoxla və qəbul et" onSubmit={setDraft}>
          <div className="form-grid">
            <label>Satınalma sifarişi<select value={po.no} onChange={(e) => setChosen(e.target.value)}>{open.map((p) => <option key={p.no} value={p.no}>{p.no} · {supplier(p.supplier)}</option>)}</select></label>
            <label>Təchizatçı<input value={supplier(po.supplier)} readOnly /></label>
            <label>Qaimə nömrəsi<input name="invoice" required /></label>
            <label>Qəbul tarixi<input type="date" name="date" defaultValue={day()} max={day()} required /></label>
          </div>
          <DataTable plain rows={materials} id={(x) => x.m} columns={[
            { label: 'Xammal', value: (x) => itemName(s, x.m) },
            ...(blind ? [] : [
              { label: 'Satınalma tələbi', value: (x: (typeof materials)[number]) => x.reqs },
              { label: 'Gözlənilir', value: (x: (typeof materials)[number]) => x.wait, num: true },
            ]),
            { label: 'Faktiki gələn', value: () => '', num: true, render: (x) => <input className="qty" type="number" name={`qty-${x.m}`} min="0" step="any" placeholder="0" aria-label={`${itemName(s, x.m)} faktiki miqdarı`} /> },
            { label: 'Vahid', value: (x) => unitOf(s, x.m) },
            ...(blind ? [] : [{ label: 'Qiymət, AZN', value: () => '', num: true, render: (x: (typeof materials)[number]) => <input className="qty" type="number" name={`price-${x.m}`} min="0" step="0.01" defaultValue={x.price} aria-label={`${itemName(s, x.m)} qiyməti`} /> }]),
          ]} />
          <label>Qeyd<textarea name="note" rows={2} /></label>
        </Form>
      </Card> : <Card><Empty>Qəbul gözləyən satınalma sifarişi yoxdur.</Empty></Card>}
      <Card title="Son qəbullar">
        <DataTable rows={[...s.receipts].reverse()} id={(r) => r.no} date={(r) => r.date} excel="Mal qəbulları" columns={[
          { label: 'Qəbul №', value: (r) => r.no },
          { label: 'Tarix', value: (r) => r.date, render: (r) => date(r.date) },
          { label: 'Təchizatçı', value: (r) => supplier(s.purchases.find((p) => p.no === r.po)?.supplier) },
          { label: 'Qaimə', value: (r) => r.invoice },
          { label: 'Gələn mal', value: (r) => r.lines.map((l) => `${itemName(s, l.m)}: ${num(l.qty)} ${unitOf(s, l.m)}`).join('; ') },
          { label: 'Qəbul edən', value: (r) => r.by },
          { label: 'Qeyd', value: (r) => r.note || '—' },
        ]} />
      </Card>
      {draft && <Confirm title="Qəbul təsdiqlənsin?" action="Qəbul et" onClose={() => setDraft(null)} onYes={() => void save()}
        text={counted.length ? <ul className="erp-lines">{counted.map((l) => <li key={l.m}><span>{itemName(s, l.m)}</span><span>{num(l.qty)} {unitOf(s, l.m)}{!blind && ` · ${money(l.qty * l.price)}`}</span></li>)}</ul> : 'Heç bir malın miqdarı yazılmayıb.'} />}
    </Page>
  )
}

/** The amount for one step of a transfer: sending or accepting, in full or in part. */
export function TransferDialog({ transfer, step, onClose }: { transfer: Transfer; step: 'dispatch' | 'accept'; onClose: () => void }) {
  const s = useErp()
  const act = useAct()
  const send = step === 'dispatch'
  const shelf = stock(s, 'C', transfer.m)
  const max = send ? Math.min(shelf, round(transfer.qty - transfer.sent)) : round(transfer.sent - transfer.got)
  const unit = unitOf(s, transfer.m)
  return (
    <Dialog title={send ? 'Sexə göndər' : 'Sexdə qəbul et'} onClose={onClose}>
      <Facts items={[
        ['Transfer', transfer.no], ['Xammal', itemName(s, transfer.m)], ['Hara', locName(s, transfer.workshop)], ['Tələb', `${num(transfer.qty)} ${unit}`],
        send ? ['Mərkəzi anbarda', `${num(shelf)} ${unit}`] : ['Yolda', `${num(max)} ${unit}`],
      ]} />
      {max > 0 ? <Form action={send ? 'Göndər' : 'Qəbul et'} onSubmit={(d) => void act(step, { no: transfer.no, qty: Number(d.qty) }, send ? 'Mal göndərildi.' : 'Mal sex anbarına qəbul edildi.').then((done) => done && onClose())}>
        <label>{send ? 'Göndərilən miqdar' : 'Sayılan miqdar'}<input type="number" name="qty" min="0.001" max={max} step="any" defaultValue={max} required /></label>
        <p className="muted">Az yazsanız, qalan hissə açıq qalacaq.</p>
      </Form> : <Empty>Mərkəzi anbarda bu xammal yoxdur.</Empty>}
    </Dialog>
  )
}

export function TransferTable({ rows, excel }: { rows: Transfer[]; excel?: string }) {
  const s = useErp()
  const [step, setStep] = useState<{ no: string; step: 'dispatch' | 'accept' } | null>(null)
  const current = s.transfers.find((t) => t.no === step?.no)
  const status = (t: Transfer) => TRANSFER[transferStatus(t)]
  return <>
    <DataTable rows={rows} id={(t) => t.no} excel={excel} date={(t) => t.due} empty="Transfer yoxdur."
      filters={[{ label: 'Status', value: (t) => status(t)[0] }, { label: 'Sex', value: (t) => `Sex ${t.workshop}` }]}
      columns={[
        { label: 'Transfer №', value: (t) => t.no },
        { label: 'Sex', value: (t) => `Sex ${t.workshop}` },
        { label: 'Xammal', value: (t) => itemName(s, t.m) },
        { label: 'Vahid', value: (t) => unitOf(s, t.m) },
        { label: 'Tələb', value: (t) => t.qty, num: true },
        { label: 'Göndərilib', value: (t) => t.sent, num: true },
        { label: 'Qəbul edilib', value: (t) => t.got, num: true },
        { label: 'Qalıq', value: (t) => round(t.qty - t.got), num: true },
        { label: 'Son tarix', value: (t) => t.due, render: (t) => <span className={t.due < day() && t.got < t.qty ? 'text-red' : undefined}>{date(t.due)}</span> },
        { label: 'Status', value: (t) => status(t)[0], render: (t) => <Badge of={status(t)} /> },
      ]}
      actions={(t) => <>
        {t.sent < t.qty && <button className="btn btn-small" type="button" onClick={() => setStep({ no: t.no, step: 'dispatch' })}>Göndər</button>}
        {t.sent > t.got && <button className="btn btn-small btn-primary" type="button" onClick={() => setStep({ no: t.no, step: 'accept' })}>Qəbul et</button>}
      </>} />
    {step && current && <TransferDialog transfer={current} step={step.step} onClose={() => setStep(null)} />}
  </>
}

export function Transfers() {
  const s = useErp()
  return (
    <Page title="Sexlərə transfer" hint="Mərkəzi anbardan sex anbarlarına göndərilən xammal. Hissə-hissə göndərmək və qəbul etmək olar.">
      <Card><TransferTable rows={[...s.transfers].reverse()} excel="Transferlər" /></Card>
    </Page>
  )
}

export function Movements() {
  const s = useErp()
  return (
    <Page title="Anbar hərəkətləri" hint="Bütün giriş, çıxış, sərfiyyat və düzəlişlər, ən yenisi yuxarıda.">
      <Card>
        <DataTable rows={[...s.movements].sort((a, b) => b.at.localeCompare(a.at) || b.id - a.id)} id={(x) => String(x.id)} date={(x) => x.at} excel="Anbar hərəkətləri"
          filters={[{ label: 'Növ', value: (x) => MOVEMENT[x.type][0] }, { label: 'Anbar', value: (x) => locName(s, x.loc) }]}
          columns={[
            { label: 'Vaxt', value: (x) => x.at, render: (x) => dateTime(x.at) },
            { label: 'Növ', value: (x) => MOVEMENT[x.type][0], render: (x) => <Badge of={MOVEMENT[x.type]} /> },
            { label: 'Kod', value: (x) => x.m },
            { label: 'Ad', value: (x) => itemName(s, x.m) },
            { label: 'Miqdar', value: (x) => x.qty, num: true, render: (x) => <span className={x.qty < 0 ? 'text-red' : undefined}>{x.qty > 0 ? '+' : ''}{num(x.qty)} {unitOf(s, x.m)}</span> },
            { label: 'Anbar', value: (x) => locName(s, x.loc) },
            { label: 'Sənəd', value: (x) => x.ref },
            { label: 'İcra edən', value: (x) => x.by },
          ]} />
      </Card>
    </Page>
  )
}
