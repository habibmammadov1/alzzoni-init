import { useState } from 'react'
import { day, itemName, materialOf, ordered, purchaseStatus, purchaseTotal, requirementStatus, round, sum, unitOf } from '../calc'
import { PURCHASE, REQUIREMENT } from '../labels'
import { useErp } from '../service'
import type { PurchaseOrder, Requirement } from '../types'
import { Badge, Card, DataTable, date, Dialog, Facts, Form, History, Meter, money, num, Page, Tabs, toast, useAct, type Column } from '../ui'

type Group = 'none' | 'material' | 'plan' | 'supplier'

export function Requirements() {
  const s = useErp()
  const act = useAct()
  const [group, setGroup] = useState<Group>('none')
  const [open, setOpen] = useState<string | null>(null)
  const [picked, setPicked] = useState<string[]>([])
  const [buying, setBuying] = useState<Requirement[] | null>(null)
  const supplier = (code: string) => s.suppliers.find((x) => x.code === code)?.name ?? '—'
  const left = (r: Requirement) => round(r.qty - ordered(s, r))
  const current = s.requirements.find((r) => r.no === open)

  const columns: Column<Requirement>[] = [
    { label: 'Tələb №', value: (r) => r.no },
    { label: 'Xammal', value: (r) => itemName(s, r.m) },
    { label: 'Vahid', value: (r) => unitOf(s, r.m) },
    { label: 'Lazımdır', value: (r) => r.qty, num: true },
    { label: 'Sifariş edilib', value: (r) => ordered(s, r), num: true },
    { label: 'Qəbul edilib', value: (r) => r.received, num: true },
    { label: 'Qalıq', value: (r) => round(r.qty - r.received), num: true },
    { label: 'Təchizatçı', value: (r) => supplier(r.supplier) },
    { label: 'Gözlənilir', value: (r) => r.due, render: (r) => <span className={r.due < day() && r.received < r.qty ? 'text-red' : undefined}>{date(r.due)}</span> },
    { label: 'Plan', value: (r) => r.plan },
    { label: 'Status', value: (r) => REQUIREMENT[requirementStatus(s, r)][0], render: (r) => <Badge of={REQUIREMENT[requirementStatus(s, r)]} /> },
  ]
  const keyOf = (r: Requirement) => (group === 'material' ? itemName(s, r.m) : group === 'plan' ? r.plan : supplier(r.supplier))
  const groups = [...new Set(s.requirements.map(keyOf))].map((name) => ({ name, items: s.requirements.filter((r) => keyOf(r) === name) }))
  const value = (list: Requirement[], qty: (r: Requirement) => number) => sum(list, (r) => qty(r) * (materialOf(s, r.m)?.price ?? 0))
  const buy = () => {
    const list = s.requirements.filter((r) => picked.includes(r.no) && left(r) > 0)
    if (!list.length) return toast('Seçilmiş tələblər artıq tam sifariş edilib.', true)
    setBuying(list)
  }

  return (
    <Page title="Satınalma tələbləri" hint="MRP hesablamasında anbarda çatmayan xammal."
      actions={<button className="btn btn-primary" type="button" disabled={!picked.length || group !== 'none'} onClick={buy}>Seçilənləri sifariş et ({picked.length})</button>}>
      <Card>
        <Tabs value={group} onChange={setGroup} tabs={[['none', 'Siyahı'], ['material', 'Xammal üzrə'], ['plan', 'Plan üzrə'], ['supplier', 'Təchizatçı üzrə']]} />
        {group === 'none'
          ? <DataTable rows={[...s.requirements].reverse()} id={(r) => r.no} columns={columns} excel="Satınalma tələbləri" date={(r) => r.due} picked={picked} onPick={setPicked} onOpen={(r) => setOpen(r.no)} empty="Tələb yoxdur. Tələblər MRP hesablamasından yaranır."
              filters={[{ label: 'Status', value: (r) => REQUIREMENT[requirementStatus(s, r)][0] }, { label: 'Təchizatçı', value: (r) => supplier(r.supplier) }]} />
          : <DataTable key={group} rows={groups} id={(g) => g.name} excel="Satınalma tələbləri, qruplar" columns={[
              { label: { material: 'Xammal', plan: 'İstehsal planı', supplier: 'Təchizatçı' }[group], value: (g) => g.name },
              { label: 'Tələb sayı', value: (g) => g.items.length, num: true },
              { label: 'Tələbin dəyəri', value: (g) => value(g.items, (r) => r.qty), render: (g) => money(value(g.items, (r) => r.qty)), num: true },
              { label: 'Qəbul edilib', value: (g) => Math.round((value(g.items, (r) => r.received) / (value(g.items, (r) => r.qty) || 1)) * 100), render: (g) => <Meter share={value(g.items, (r) => r.received) / (value(g.items, (r) => r.qty) || 1)} /> },
            ]} expand={(g) => <DataTable plain rows={g.items} id={(r) => r.no} columns={columns} onOpen={(r) => setOpen(r.no)} />} />}
      </Card>

      {current && <Dialog kind="drawer" title={itemName(s, current.m)} onClose={() => setOpen(null)}>
        <Facts items={[
          ['Tələb №', current.no], ['Plan', current.plan], ['Lazımdır', `${num(current.qty)} ${unitOf(s, current.m)}`], ['Sifariş edilib', num(ordered(s, current))],
          ['Qəbul edilib', num(current.received)], ['Status', <Badge of={REQUIREMENT[requirementStatus(s, current)]} />],
        ]} />
        {left(current) > 0 && <button className="btn btn-primary" type="button" onClick={() => { setOpen(null); setBuying([current]) }}>Sifariş et · qalıq {num(left(current))} {unitOf(s, current.m)}</button>}
        <Form key={current.history.length} action="Saxla" onSubmit={(d) => void act('editRequirement', { no: current.no, due: d.due, supplier: d.supplier, note: d.note.trim() }, 'Tələb yeniləndi.')}>
          <div className="form-grid">
            <label>Gözlənilən tarix<input type="date" name="due" defaultValue={current.due} required /></label>
            <label>Təchizatçı<select name="supplier" defaultValue={current.supplier}>{s.suppliers.map((x) => <option key={x.code} value={x.code}>{x.name}</option>)}</select></label>
          </div>
          <label>Satınalma qeydi<textarea name="note" rows={2} defaultValue={current.note} /></label>
        </Form>
        <h2>Tarixçə</h2>
        <History items={[...current.history].reverse()} />
      </Dialog>}
      {buying && <Buy list={buying} onClose={(done) => { setBuying(null); if (done) setPicked([]) }} />}
    </Page>
  )
}

function Buy({ list, onClose }: { list: Requirement[]; onClose: (done: boolean) => void }) {
  const s = useErp()
  const act = useAct()
  const submit = async (d: Record<string, string>) => {
    const lines = list.map((r) => ({ req: r.no, qty: Number(d[`qty-${r.no}`]), price: Number(d[`price-${r.no}`]) })).filter((l) => l.qty > 0)
    if (await act('createPurchase', { supplier: d.supplier, due: d.due, lines }, 'Satınalma sifarişi yaradıldı.')) onClose(true)
  }
  return (
    <Dialog title="Satınalma sifarişi" onClose={() => onClose(false)}>
      <Form action="Sifarişi yarat" onSubmit={(d) => void submit(d)}>
        <div className="form-grid">
          <label>Təchizatçı<select name="supplier" defaultValue={list[0].supplier}>{s.suppliers.map((x) => <option key={x.code} value={x.code}>{x.name}</option>)}</select></label>
          <label>Gözlənilən tarix<input type="date" name="due" defaultValue={list[0].due < day() ? day(3) : list[0].due} min={day()} required /></label>
        </div>
        <DataTable plain rows={list} id={(r) => r.no} columns={[
          { label: 'Xammal', value: (r) => itemName(s, r.m) },
          { label: 'Miqdar', value: (r) => r.qty, num: true, render: (r) => { const max = round(r.qty - ordered(s, r)); return <input className="qty" type="number" name={`qty-${r.no}`} min="0" max={max} step="any" defaultValue={max} aria-label={`${itemName(s, r.m)} miqdarı`} /> } },
          { label: 'Vahid', value: (r) => unitOf(s, r.m) },
          { label: 'Qiymət, AZN', value: () => 0, num: true, render: (r) => <input className="qty" type="number" name={`price-${r.no}`} min="0" step="0.01" defaultValue={materialOf(s, r.m)?.price} aria-label={`${itemName(s, r.m)} qiyməti`} /> },
        ]} />
        <p className="muted">Hamısını almırsınızsa, miqdarı azaldın: qalıq tələbdə açıq qalacaq.</p>
      </Form>
    </Dialog>
  )
}

export function Purchases() {
  const s = useErp()
  const [open, setOpen] = useState<PurchaseOrder | null>(null)
  const supplier = (p: PurchaseOrder) => s.suppliers.find((x) => x.code === p.supplier)?.name ?? '—'
  const share = (p: PurchaseOrder) => sum(p.lines, (l) => l.got) / sum(p.lines, (l) => l.qty)
  return (
    <Page title="Satınalma sifarişləri" hint="Təchizatçıya verilmiş sifarişlər və onların qəbulu.">
      <Card>
        <DataTable rows={[...s.purchases].reverse()} id={(p) => p.no} excel="Satınalma sifarişləri" date={(p) => p.date} onOpen={setOpen} empty="Sifariş yoxdur."
          filters={[{ label: 'Status', value: (p) => PURCHASE[purchaseStatus(p)][0] }, { label: 'Təchizatçı', value: supplier }]}
          columns={[
            { label: 'Sifariş №', value: (p) => p.no },
            { label: 'Tarix', value: (p) => p.date, render: (p) => date(p.date) },
            { label: 'Təchizatçı', value: supplier },
            { label: 'Xammal', value: (p) => p.lines.map((l) => itemName(s, l.m)).join(', ') },
            { label: 'Gözlənilir', value: (p) => p.due, render: (p) => <span className={p.due < day() && purchaseStatus(p) !== 'received' ? 'text-red' : undefined}>{date(p.due)}</span> },
            { label: 'Məbləğ', value: purchaseTotal, render: (p) => money(purchaseTotal(p)), num: true },
            { label: 'Qəbul', value: (p) => Math.round(share(p) * 100), render: (p) => <Meter share={share(p)} /> },
            { label: 'Status', value: (p) => PURCHASE[purchaseStatus(p)][0], render: (p) => <Badge of={PURCHASE[purchaseStatus(p)]} /> },
          ]} />
      </Card>
      {open && <Dialog kind="drawer" title={open.no} onClose={() => setOpen(null)}>
        <Facts items={[['Təchizatçı', supplier(open)], ['Tarix', date(open.date)], ['Gözlənilir', date(open.due)], ['Məbləğ', money(purchaseTotal(open))]]} />
        <DataTable plain rows={open.lines} id={(l) => l.req} columns={[
          { label: 'Xammal', value: (l) => itemName(s, l.m) },
          { label: 'Sifariş', value: (l) => l.qty, render: (l) => `${num(l.qty)} ${unitOf(s, l.m)}`, num: true },
          { label: 'Gəlib', value: (l) => l.got, num: true },
          { label: 'Qiymət', value: (l) => l.price, render: (l) => money(l.price), num: true },
        ]} />
        <h2>Qəbullar</h2>
        <DataTable plain rows={s.receipts.filter((r) => r.po === open.no)} id={(r) => r.no} empty="Hələ mal gəlməyib." columns={[
          { label: 'Qəbul №', value: (r) => r.no }, { label: 'Tarix', value: (r) => r.date, render: (r) => date(r.date) }, { label: 'Qaimə', value: (r) => r.invoice }, { label: 'Qəbul edən', value: (r) => r.by },
        ]} />
      </Dialog>}
    </Page>
  )
}

export function Suppliers() {
  const s = useErp()
  const orders = (code: string) => s.purchases.filter((p) => p.supplier === code)
  return (
    <Page title="Təchizatçılar" hint="Kontakt, çatdırılma müddəti və sifarişlərin icrası. Məlumatlar “Sorğu kitabçaları”nda dəyişdirilir.">
      <Card>
        <DataTable rows={s.suppliers} id={(x) => x.code} excel="Təchizatçılar" columns={[
          { label: 'Kod', value: (x) => x.code },
          { label: 'Təchizatçı', value: (x) => x.name },
          { label: 'Telefon', value: (x) => x.phone, render: (x) => <a href={`tel:${x.phone.replace(/[^+\d]/g, '')}`}>{x.phone}</a> },
          { label: 'Çatdırılma, gün', value: (x) => x.days, num: true },
          { label: 'Xammal', value: (x) => s.materials.filter((m) => m.supplier === x.code).map((m) => m.name).join(', ') || '—' },
          { label: 'Sifariş', value: (x) => orders(x.code).length, num: true },
          { label: 'Açıq sifariş', value: (x) => orders(x.code).filter((p) => purchaseStatus(p) !== 'received').length, num: true },
          { label: 'Ümumi məbləğ', value: (x) => sum(orders(x.code), purchaseTotal), render: (x) => money(sum(orders(x.code), purchaseTotal)), num: true },
        ]} />
      </Card>
    </Page>
  )
}
