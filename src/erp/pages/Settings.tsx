import { useState } from 'react'
import { Link } from 'react-router'
import { roleLocked } from '../commands'
import { useErp } from '../service'
import { MODULES, type Module, type State } from '../types'
import { Card, Confirm, DataTable, Dialog, Form, num, Page, Tabs, useAct } from '../ui'

type List = 'materials' | 'products' | 'suppliers' | 'workshops' | 'warehouses' | 'units'
type Item = Record<string, string | number>
type Field = { key: string; label: string; number?: boolean; options?: (s: State) => [string, string][] }

const units = (s: State): [string, string][] => s.units.map((u) => [u.code, u.name])
const code: Field = { key: 'code', label: 'Kod' }
const name: Field = { key: 'name', label: 'Ad' }
/** `fixed` lists belong to the shape of the factory: their rows can be renamed, but not added or removed. */
const LISTS: Record<List, { label: string; fields: Field[]; fixed?: boolean }> = {
  products: { label: 'Məhsullar', fields: [code, name, { key: 'unit', label: 'Vahid', options: units }] },
  materials: { label: 'Xammallar', fields: [code, name, { key: 'unit', label: 'Vahid', options: units }, { key: 'price', label: 'Qiymət, AZN', number: true }, { key: 'min', label: 'Minimum qalıq', number: true }, { key: 'supplier', label: 'Təchizatçı', options: (s) => s.suppliers.map((x) => [x.code, x.name]) }] },
  suppliers: { label: 'Təchizatçılar', fields: [code, name, { key: 'phone', label: 'Telefon' }, { key: 'days', label: 'Çatdırılma, gün', number: true }] },
  units: { label: 'Ölçü vahidləri', fields: [code, name] },
  workshops: { label: 'Sexlər', fields: [code, name, { key: 'head', label: 'Sex rəhbəri' }], fixed: true },
  warehouses: { label: 'Anbarlar', fields: [code, name], fixed: true },
}

function ListEditor({ list }: { list: List }) {
  const s = useErp()
  const act = useAct()
  const { label, fields, fixed } = LISTS[list]
  const [edit, setEdit] = useState<Item | 'new' | null>(null)
  const [remove, setRemove] = useState<Item | null>(null)
  const rows = s[list] as unknown as Item[]
  const text = (row: Item, f: Field) => f.options?.(s).find(([v]) => v === row[f.key])?.[1] ?? row[f.key]
  const current = edit === 'new' || !edit ? undefined : edit
  const save = async (d: Record<string, string>) => {
    const item = Object.fromEntries(fields.map((f) => [f.key, f.number ? Number(d[f.key]) : (d[f.key] ?? '').trim()]))
    if (await act('saveItem', { list, code: current && String(current.code), item: current ? { ...item, code: current.code } : item }, 'Yadda saxlanıldı.')) setEdit(null)
  }
  return <>
    <div className="card-head"><h2>{label}</h2>{!fixed && <button className="btn btn-small btn-primary" type="button" onClick={() => setEdit('new')}>Əlavə et</button>}</div>
    <DataTable rows={rows} id={(r) => String(r.code)} excel={label}
      columns={fields.map((f) => ({ label: f.label, value: (r: Item) => text(r, f), num: f.number, render: (r: Item) => (f.number ? num(Number(r[f.key])) : text(r, f)) }))}
      actions={(r) => <>
        <button className="btn btn-small" type="button" onClick={() => setEdit(r)}>Redaktə</button>
        {!fixed && <button className="btn btn-small btn-danger" type="button" onClick={() => setRemove(r)}>Sil</button>}
      </>} />
    {edit && <Dialog title={current ? `${label}: redaktə` : `${label}: yeni qeyd`} onClose={() => setEdit(null)}>
      <Form action="Saxla" onSubmit={(d) => void save(d)}>
        <div className="form-grid">{fields.map((f) => <label key={f.key}>{f.label}
          {f.options ? <select name={f.key} defaultValue={current?.[f.key]}>{f.options(s).map(([v, t]) => <option key={v} value={v}>{t}</option>)}</select>
            : <input name={f.key} type={f.number ? 'number' : 'text'} min={f.number ? 0 : undefined} step={f.number ? 'any' : undefined} defaultValue={current?.[f.key]} required={f.key !== 'phone'} disabled={f.key === 'code' && Boolean(current)} />}
        </label>)}</div>
      </Form>
    </Dialog>}
    {remove && <Confirm title="Qeyd silinsin?" danger action="Sil" text={`${remove.code} · ${remove.name}`} onClose={() => setRemove(null)}
      onYes={() => void act('removeItem', { list: list as 'materials' | 'products' | 'suppliers' | 'units', code: String(remove.code) }, 'Qeyd silindi.')} />}
  </>
}

function Roles() {
  const s = useErp()
  const act = useAct()
  return <>
    <div className="card-head"><h2>Rollar və icazələr</h2></div>
    <div className="table-wrap"><table className="table">
      <thead><tr><th>Modul</th>{s.roles.map((r) => <th key={r.name}>{r.name}</th>)}</tr></thead>
      <tbody>{(Object.keys(MODULES) as Module[]).map((m) => <tr key={m}><td>{MODULES[m]}</td>{s.roles.map((r) => (
        <td key={r.name}><input type="checkbox" aria-label={`${r.name}: ${MODULES[m]}`} checked={r.modules.includes(m)} disabled={roleLocked(r.name, m)} onChange={(e) => void act('setRole', { role: r.name, module: m, on: e.target.checked })} /></td>
      ))}</tr>)}</tbody>
    </table></div>
    <p className="erp-gap muted">İcazə menyuda və səhifədə dərhal tətbiq olunur. Anbardar sifariş miqdarlarını görmür, ona görə bu modullar onun üçün bağlıdır. Real qoruma backend-də olmalıdır.</p>
  </>
}

function Preferences() {
  const s = useErp()
  const act = useAct()
  const [ask, setAsk] = useState(false)
  return <div className="erp-pad stack">
    <Form action="Saxla" onSubmit={(d) => void act('savePrefs', { pageSize: Number(d.pageSize), soonDays: Number(d.soonDays) }, 'Parametrlər saxlanıldı.')}>
      <div className="form-grid">
        <label>Cədvəldə bir səhifədə sətir<input type="number" name="pageSize" min="5" max="100" defaultValue={s.prefs.pageSize} required /></label>
        <label>Neçə gün qalmış təcili sayılsın<input type="number" name="soonDays" min="0" max="30" defaultValue={s.prefs.soonDays} required /></label>
      </div>
    </Form>
    <div><h2>Nümunə məlumat</h2><p className="muted">Bu modulun məlumatı yalnız bu brauzerdə saxlanır.</p><br /><button className="btn btn-danger" type="button" onClick={() => setAsk(true)}>Nümunə məlumatı bərpa et</button></div>
    {ask && <Confirm title="Nümunə məlumat bərpa edilsin?" danger action="Bərpa et" onClose={() => setAsk(false)} onYes={() => void act('reset', undefined, 'Nümunə məlumat bərpa edildi.')}
      text="Bu brauzerdə yaratdığınız planlar, sənədlər və dəyişikliklər silinəcək. Bunu geri qaytarmaq olmur." />}
  </div>
}

export function Settings() {
  const [tab, setTab] = useState<List | 'roles' | 'prefs'>('products')
  return (
    <Page title="Sorğu kitabçaları" hint="Planlaşdırma və anbar modullarının əsas məlumatı." actions={<><Link className="btn" to="/users">İstifadəçilər</Link><Link className="btn" to="/customers">Müştərilər</Link></>}>
      <Card>
        <Tabs value={tab} onChange={setTab} tabs={[...(Object.keys(LISTS) as List[]).map((k): [List, string] => [k, LISTS[k].label]), ['roles', 'Rollar və icazələr'], ['prefs', 'Sistem']]} />
        {tab === 'roles' ? <Roles /> : tab === 'prefs' ? <Preferences /> : <ListEditor key={tab} list={tab} />}
      </Card>
    </Page>
  )
}
