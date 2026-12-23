import { useState } from 'react'
import { itemName, orderOf, sum, unitOf } from '../calc'
import { REPORT } from '../labels'
import { useErp } from '../service'
import type { Report } from '../types'
import { Badge, Card, Confirm, DataTable, dateTime, Dialog, Form, num, Page, Tabs, useAct } from '../ui'
import { Deviation, ReportDrawer } from './Production'

type Decision = 'approved' | 'rejected' | 'correction'

export function ReportApproval() {
  const s = useErp()
  const act = useAct()
  const [tab, setTab] = useState<'pending' | 'excess' | 'history'>('pending')
  const [open, setOpen] = useState<string | null>(null)
  const [deciding, setDeciding] = useState<{ no: string; decision: Decision } | null>(null)
  const [excess, setExcess] = useState<{ id: number; accept: boolean } | null>(null)
  const pending = s.reports.filter((r) => r.status === 'pending')
  const extra = s.excess.filter((x) => x.status === 'pending')
  const report = s.reports.find((r) => r.no === open)
  const order = (r: Report) => orderOf(s, r.po)
  /** The material that strays furthest from the norm. */
  const worst = (r: Report) => [...r.materials].sort((a, b) => b.actual / (b.norm || 1) - a.actual / (a.norm || 1))[0]
  const materials = (r: Report, key: 'norm' | 'actual') => r.materials.map((x) => `${itemName(s, x.m)}: ${num(x[key])} ${unitOf(s, x.m)}`)
  const decide = async (comment = '') => {
    if (!deciding) return
    const text = { approved: 'Hesabat təsdiqləndi, xammal sexin qalığından silindi.', rejected: 'Hesabatdan imtina edildi.', correction: 'Hesabat düzəlişə qaytarıldı.' }[deciding.decision]
    if (await act('decideReport', { ...deciding, comment }, text)) { setDeciding(null); setOpen(null) }
  }
  const buttons = (r: Report) => <>
    <button className="btn btn-small btn-primary" type="button" onClick={() => setDeciding({ no: r.no, decision: 'approved' })}>Təsdiqlə</button>
    <button className="btn btn-small" type="button" onClick={() => setDeciding({ no: r.no, decision: 'correction' })}>Düzəliş istə</button>
    <button className="btn btn-small btn-danger" type="button" onClick={() => setDeciding({ no: r.no, decision: 'rejected' })}>İmtina</button>
  </>
  const excessItem = s.excess.find((x) => x.id === excess?.id)

  return (
    <Page title="İstehsal təsdiqi" hint="Sexlərdən gələn istehsal hesabatları və artıq gələn mallar üzrə ofis qərarı.">
      <Card>
        <Tabs value={tab} onChange={setTab} tabs={[['pending', `Hesabatlar (${pending.length})`], ['excess', `Artıq gələn mal (${extra.length})`], ['history', 'Qərar tarixçəsi']]} />
        {tab === 'pending' && <DataTable key="pending" rows={pending} id={(r) => r.no} onOpen={(r) => setOpen(r.no)} empty="Təsdiq gözləyən hesabat yoxdur."
          filters={[{ label: 'Sex', value: (r) => `Sex ${order(r).workshop}` }]}
          columns={[
            { label: 'Hesabat', value: (r) => r.no },
            { label: 'Əmr', value: (r) => r.po },
            { label: 'Sex', value: (r) => `Sex ${order(r).workshop}` },
            { label: 'Məhsul', value: (r) => itemName(s, order(r).product) },
            { label: 'Plan', value: (r) => order(r).qty, num: true },
            { label: 'Faktiki', value: (r) => r.qty, num: true },
            { label: 'Norma sərfiyyatı', value: (r) => materials(r, 'norm').join('; '), render: (r) => materials(r, 'norm').map((x) => <div key={x}>{x}</div>) },
            { label: 'Faktiki sərfiyyat', value: (r) => materials(r, 'actual').join('; '), render: (r) => materials(r, 'actual').map((x) => <div key={x}>{x}</div>) },
            { label: 'Ən böyük fərq', value: (r) => { const x = worst(r); return x ? x.actual / (x.norm || 1) : 0 }, num: true, render: (r) => { const x = worst(r); return x ? <Deviation {...x} /> : '—' } },
            { label: 'Operator', value: (r) => r.operator },
            { label: 'Göndərilib', value: (r) => r.submitted, render: (r) => dateTime(r.submitted) },
          ]} actions={buttons} />}
        {tab === 'excess' && <DataTable key="excess" rows={extra} id={(x) => String(x.id)} empty="Sifarişdən artıq gələn mal yoxdur." columns={[
          { label: 'Qəbul', value: (x) => x.receipt },
          { label: 'Təchizatçı', value: (x) => { const po = s.purchases.find((p) => p.no === s.receipts.find((r) => r.no === x.receipt)?.po); return s.suppliers.find((y) => y.code === po?.supplier)?.name ?? '—' } },
          { label: 'Xammal', value: (x) => itemName(s, x.m) },
          { label: 'Artıq miqdar', value: (x) => x.qty, num: true, render: (x) => `${num(x.qty)} ${unitOf(s, x.m)}` },
        ]} actions={(x) => <>
          <button className="btn btn-small btn-primary" type="button" onClick={() => setExcess({ id: x.id, accept: true })}>Anbara qəbul et</button>
          <button className="btn btn-small btn-danger" type="button" onClick={() => setExcess({ id: x.id, accept: false })}>Geri qaytar</button>
        </>} />}
        {tab === 'history' && <DataTable key="history" rows={s.reports.filter((r) => r.status !== 'pending').reverse()} id={(r) => r.no} onOpen={(r) => setOpen(r.no)} date={(r) => r.date} excel="Təsdiq tarixçəsi"
          filters={[{ label: 'Qərar', value: (r) => REPORT[r.status][0] }]}
          columns={[
            { label: 'Hesabat', value: (r) => r.no },
            { label: 'Əmr', value: (r) => r.po },
            { label: 'Məhsul', value: (r) => itemName(s, order(r).product) },
            { label: 'Miqdar', value: (r) => r.qty, num: true },
            { label: 'Qərar', value: (r) => REPORT[r.status][0], render: (r) => <Badge of={REPORT[r.status]} /> },
            { label: 'Kim, nə vaxt', value: (r) => r.history.at(-1)!.at, render: (r) => `${r.history.at(-1)!.by}, ${dateTime(r.history.at(-1)!.at)}` },
            { label: 'Qeyd', value: (r) => r.history.at(-1)!.text },
          ]} />}
      </Card>

      {report && <ReportDrawer report={report} onClose={() => setOpen(null)}>{report.status === 'pending' && <div className="form-actions">{buttons(report)}</div>}</ReportDrawer>}
      {deciding?.decision === 'approved' && <Dialog title={`${deciding.no} təsdiqlənsin?`} onClose={() => setDeciding(null)}>
        <p>{num(sum(s.reports.filter((r) => r.no === deciding.no), (r) => r.qty))} ədəd istehsal kimi yazılacaq, faktiki xammal sexin anbarından silinəcək. Bunu geri qaytarmaq olmur.</p>
        <div className="form-actions"><button className="btn btn-ghost" type="button" onClick={() => setDeciding(null)}>Geri</button><button className="btn btn-primary" type="button" onClick={() => void decide()}>Təsdiqlə</button></div>
      </Dialog>}
      {deciding && deciding.decision !== 'approved' && <Dialog title={deciding.decision === 'rejected' ? `${deciding.no}: imtina` : `${deciding.no}: düzəliş`} onClose={() => setDeciding(null)}>
        <Form action={deciding.decision === 'rejected' ? 'İmtina et' : 'Düzəlişə qaytar'} onSubmit={(d) => void decide(d.comment)}>
          <label>{deciding.decision === 'rejected' ? 'İmtinanın səbəbi' : 'Nə düzəldilməlidir?'}<textarea name="comment" rows={3} required /></label>
        </Form>
      </Dialog>}
      {excess && excessItem && <Confirm title={excess.accept ? 'Artıq mal anbara qəbul edilsin?' : 'Artıq mal geri qaytarılsın?'} danger={!excess.accept} action={excess.accept ? 'Qəbul et' : 'Geri qaytar'} onClose={() => setExcess(null)}
        text={`${itemName(s, excessItem.m)}: ${num(excessItem.qty)} ${unitOf(s, excessItem.m)}`} onYes={() => void act('decideExcess', excess, 'Qərar yadda saxlanıldı.')} />}
    </Page>
  )
}
