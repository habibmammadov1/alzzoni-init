import { useState } from 'react'
import { Link, useNavigate, useParams, useSearchParams } from 'react-router'
import { currentBom, day, itemName, materialOf, perUnit, round, stagesOf, sum, unitOf, versionsOf, workshopName } from '../calc'
import { useErp } from '../service'
import type { BomLine, WorkshopId } from '../types'
import { Badge, Card, DataTable, date, Empty, Facts, money, num, Page, useAct } from '../ui'

export function Boms() {
  const s = useErp()
  const navigate = useNavigate()
  const cost = (code: string) => sum(currentBom(s, code)?.lines ?? [], (l) => perUnit(l) * (materialOf(s, l.m)?.price ?? 0))
  return (
    <Page title="BOM / Məhsul tərkibi" hint="1 ədəd məhsula gedən xammal, itki faizi və işi görən sex." actions={<Link className="btn btn-primary" to="/erp/bom/new">Yeni BOM</Link>}>
      <Card>
        <DataTable rows={s.products} id={(p) => p.code} excel="BOM siyahısı" onOpen={(p) => navigate(`/erp/bom/${p.code}`)} columns={[
          { label: 'Kod', value: (p) => p.code },
          { label: 'Məhsul', value: (p) => p.name },
          { label: 'Versiya', value: (p) => (currentBom(s, p.code) ? `v${currentBom(s, p.code)!.version}` : '—') },
          { label: 'Qüvvəyə minib', value: (p) => currentBom(s, p.code)?.from ?? '', render: (p) => date(currentBom(s, p.code)?.from ?? '') },
          { label: 'Xammal', value: (p) => currentBom(s, p.code)?.lines.length ?? 0, num: true },
          { label: 'Xammal dəyəri', value: (p) => cost(p.code), render: (p) => money(cost(p.code)), num: true },
        ]} actions={(p) => <Link className="btn btn-small" to={`/erp/bom/${p.code}/edit`}>{currentBom(s, p.code) ? 'Redaktə' : 'BOM yarat'}</Link>} />
      </Card>
    </Page>
  )
}

export function BomDetails() {
  const s = useErp()
  const { code = '' } = useParams()
  const [params, setParams] = useSearchParams()
  const versions = versionsOf(s, code)
  const active = currentBom(s, code)
  const bom = versions.find((b) => String(b.version) === params.get('v')) ?? active ?? versions[0]
  if (!bom) return <Page title={itemName(s, code)} actions={<Link className="btn btn-primary" to={`/erp/bom/${code}/edit`}>BOM yarat</Link>}><Card><Empty>Bu məhsul üçün BOM yoxdur.</Empty></Card></Page>
  return (
    <Page title={itemName(s, code)} hint={`${code} · v${bom.version}`} actions={<Link className="btn btn-primary" to={`/erp/bom/${code}/edit?v=${bom.version}`}>Redaktə et</Link>}>
      <Card pad><Facts items={[
        ['Versiya', <select aria-label="Versiya" value={bom.version} onChange={(e) => setParams({ v: e.target.value })}>{versions.map((b) => <option key={b.version} value={b.version}>v{b.version}</option>)}</select>],
        ['Vəziyyət', <Badge of={bom === active ? ['Qüvvədədir', 'green'] : bom.from > day() ? ['Gələcək', 'blue'] : ['Köhnə', 'purple']} />],
        ['Qüvvəyə minmə', date(bom.from)],
        ['Xammal dəyəri', money(sum(bom.lines, (l) => perUnit(l) * (materialOf(s, l.m)?.price ?? 0)))],
      ]} /></Card>
      <div className="columns">
        <Card title="Tərkib ağacı">
          <div className="erp-gap"><ul className="erp-tree"><li><details open><summary>{itemName(s, code)} · 1 {unitOf(s, code)}</summary><ul>
            {stagesOf(s, code, bom.version).map((w) => <li key={w}><details open><summary>{workshopName(s, w)}</summary><ul>
              {bom.lines.filter((l) => l.workshop === w).map((l, i) => <li key={i}>{itemName(s, l.m)} <span className="muted">· {num(l.qty)} {unitOf(s, l.m)}</span></li>)}
            </ul></details></li>)}
          </ul></details></li></ul></div>
        </Card>
        <Card title="Xammallar">
          <DataTable plain rows={bom.lines} id={(l) => l.m + l.workshop} columns={[
            { label: 'Xammal', value: (l) => itemName(s, l.m) },
            { label: 'Miqdar', value: (l) => l.qty, num: true, render: (l) => `${num(l.qty)} ${unitOf(s, l.m)}` },
            { label: 'İtki', value: (l) => l.waste, num: true, render: (l) => `${num(l.waste)}%` },
            { label: 'İtki ilə', value: (l) => round(perUnit(l)), num: true },
            { label: 'Sex', value: (l) => `Sex ${l.workshop}` },
          ]} />
        </Card>
      </div>
    </Page>
  )
}

const blank = (): BomLine => ({ m: '', qty: 1, waste: 0, workshop: '1' })

/** Editing never changes a version already used by plans: it saves the next one. */
export function BomEdit() {
  const s = useErp()
  const act = useAct()
  const navigate = useNavigate()
  const { code } = useParams()
  const [params] = useSearchParams()
  const [product, setProduct] = useState(code ?? '')
  const [name, setName] = useState('')
  const [from, setFrom] = useState(day())
  const [lines, setLines] = useState<BomLine[]>(() => {
    const versions = code ? versionsOf(s, code) : []
    const base = versions.find((b) => String(b.version) === params.get('v')) ?? versions[0]
    return base ? structuredClone(base.lines) : [blank()]
  })
  const patch = (at: number, change: Partial<BomLine>) => setLines(lines.map((l, i) => (i === at ? { ...l, ...change } : l)))
  const swap = (at: number) => setLines(lines.map((l, i) => (i === at - 1 ? lines[at] : i === at ? lines[at - 1] : l)))
  const save = async () => {
    const done = await act('saveBom', { product: product.trim(), name: code ? undefined : name, from, lines }, 'BOM-un yeni versiyası saxlanıldı.')
    if (done) navigate(`/erp/bom/${product.trim()}?v=${done.result}`)
  }
  return (
    <Page title={code ? `${itemName(s, code)}: BOM redaktəsi` : 'Yeni BOM'} hint="Saxlananda yeni versiya yaranır. Təsdiqlənmiş planlar öz versiyasında qalır.">
      <Card pad><div className="form-grid">
        {!code && <>
          <label>Məhsul kodu<input value={product} placeholder="HM-004" onChange={(e) => setProduct(e.target.value)} /></label>
          <label>Məhsulun adı<input value={name} onChange={(e) => setName(e.target.value)} /></label>
        </>}
        <label>Qüvvəyə minmə tarixi<input type="date" value={from} onChange={(e) => setFrom(e.target.value)} /></label>
      </div></Card>
      <Card title="Xammallar" side={<button className="btn btn-small" type="button" onClick={() => setLines([...lines, blank()])}>Sətir əlavə et</button>}>
        <div className="table-wrap"><table className="table">
          <thead><tr><th>Xammal</th><th className="num">1 ədədə miqdar</th><th>Vahid</th><th className="num">İtki, %</th><th>Sex</th><th aria-label="Əməliyyatlar" /></tr></thead>
          <tbody>
            {lines.map((l, i) => <tr key={i}>
              <td><select aria-label="Xammal" value={l.m} onChange={(e) => patch(i, { m: e.target.value })}><option value="">Seçin</option>{s.materials.map((m) => <option key={m.code} value={m.code}>{m.name}</option>)}</select></td>
              <td className="num"><input className="qty" type="number" min="0.001" step="any" aria-label="Miqdar" value={l.qty || ''} onChange={(e) => patch(i, { qty: Number(e.target.value) })} /></td>
              <td>{unitOf(s, l.m) || '—'}</td>
              <td className="num"><input className="qty" type="number" min="0" max="99" step="any" aria-label="İtki faizi" value={l.waste} onChange={(e) => patch(i, { waste: Number(e.target.value) })} /></td>
              <td><select aria-label="Sex" value={l.workshop} onChange={(e) => patch(i, { workshop: e.target.value as WorkshopId })}>{s.workshops.map((w) => <option key={w.code} value={w.code}>{workshopName(s, w.code)}</option>)}</select></td>
              <td className="actions"><div className="erp-actions">
                <button className="btn btn-small" type="button" disabled={i === 0} aria-label="Yuxarı" onClick={() => swap(i)}>↑</button>
                <button className="btn btn-small btn-danger" type="button" onClick={() => setLines(lines.filter((_, x) => x !== i))}>Sil</button>
              </div></td>
            </tr>)}
            {!lines.length && <tr><td className="empty" colSpan={6}>Xammal əlavə edin.</td></tr>}
          </tbody>
        </table></div>
        <p className="erp-gap muted">Sexlərin ardıcıllığı istehsal mərhələlərinin ardıcıllığıdır: sonuncu sex hazır məhsulu təhvil verir.</p>
      </Card>
      <div className="form-actions"><button className="btn" type="button" onClick={() => navigate(-1)}>Geri</button><button className="btn btn-primary" type="button" onClick={() => void save()}>Yeni versiyanı saxla</button></div>
    </Page>
  )
}
