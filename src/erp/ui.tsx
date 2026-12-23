import { Fragment, useEffect, useId, useMemo, useRef, useState, type FormEvent, type ReactNode } from 'react'
import { useAuth } from '../auth'
import { run, useErp, type CommandName, type Input } from './service'

// ---------- Formatting ----------
export const num = (value: number, digits = 3) => value.toLocaleString('ru-RU', { maximumFractionDigits: digits })
export const money = (value: number) => `${value.toLocaleString('ru-RU', { minimumFractionDigits: 2, maximumFractionDigits: 2 })} AZN`
export const date = (iso: string) => (iso ? iso.slice(0, 10).split('-').reverse().join('.') : '—')
export const dateTime = (iso: string) => `${date(iso)} ${iso.slice(11, 16)}`
export const percent = (share: number) => `${Math.round(share * 100)}%`

// ---------- Messages ----------
type Toast = { id: number; text: string; error: boolean }
let showToast: (text: string, error?: boolean) => void = () => {}
export const toast = (text: string, error = false) => showToast(text, error)

export function Toasts() {
  const [list, setList] = useState<Toast[]>([])
  useEffect(() => {
    let id = 0
    showToast = (text, error = false) => {
      const item = { id: ++id, text, error }
      setList((old) => [...old.slice(-2), item])
      setTimeout(() => setList((old) => old.filter((x) => x !== item)), error ? 7000 : 4000)
    }
    return () => { showToast = () => {} }
  }, [])
  return (
    // A modal dialog covers the page, so the messages use the top layer as well.
    <div className="erp-toasts" role="status" popover="manual" ref={(el) => { if (el) { if (el.matches(':popover-open')) el.hidePopover(); if (list.length) el.showPopover() } }}>
      {list.map((t) => <div key={t.id} className={`flash flash-${t.error ? 'error' : 'success'}`}>{t.text}</div>)}
    </div>
  )
}

/** Runs a command as the signed-in user. Resolves to undefined when it was refused, after showing why. */
export function useAct() {
  const { user } = useAuth()
  return async <K extends CommandName>(name: K, input: Input<K>, done?: string) => {
    try {
      const result = await run(name, input, user?.name ?? '')
      if (done) toast(done)
      return { result }
    } catch (error) {
      toast(error instanceof Error ? error.message : 'Əməliyyat alınmadı.', true)
      return undefined
    }
  }
}

// ---------- Small pieces ----------
export type Color = 'blue' | 'green' | 'yellow' | 'red' | 'purple'
export type Label = [text: string, color: Color]
export const Badge = ({ of: [text, color] }: { of: Label }) => <span className={`badge badge-${color}`}>{text}</span>

export const Meter = ({ share }: { share: number }) => (
  <div className="meter"><span className="bar"><i style={{ width: percent(Math.min(1, share)) }} /></span>{percent(share)}</div>
)
export const Facts = ({ items }: { items: [string, ReactNode][] }) => (
  <dl className="facts">{items.map(([label, value]) => <div key={label}><dt>{label}</dt><dd>{value}</dd></div>)}</dl>
)
export const Card = ({ title, side, pad, children }: { title?: string; side?: ReactNode; pad?: boolean; children: ReactNode }) => (
  <section className={pad ? 'card erp-pad' : 'card'}>
    {title && <div className="card-head"><h2>{title}</h2>{side}</div>}
    {children}
  </section>
)
export const Empty = ({ children }: { children: ReactNode }) => <p className="empty">{children}</p>

export function Page({ title, hint, actions, children }: { title: string; hint?: string; actions?: ReactNode; children: ReactNode }) {
  useEffect(() => { document.title = `${title} · Alzzoni ERP` }, [title])
  return (
    <main className="content erp-content">
      <div className="page-head">
        <div><h1>{title}</h1>{hint && <p>{hint}</p>}</div>
        {actions && <div className="page-actions">{actions}</div>}
      </div>
      {children}
    </main>
  )
}

export function Tabs<K extends string>({ tabs, value, onChange }: { tabs: [K, string][]; value: K; onChange: (key: K) => void }) {
  return (
    <div className="erp-tabs" role="tablist">
      {tabs.map(([key, label]) => (
        <button key={key} type="button" role="tab" aria-selected={key === value} onClick={() => onChange(key)}>{label}</button>
      ))}
    </div>
  )
}

export const History = ({ items }: { items: { at: string; by: string; text: string }[] }) => (
  <ul className="erp-history">
    {items.map((h, i) => <li key={i}><strong>{h.text}</strong><small className="muted">{dateTime(h.at)} · {h.by}</small></li>)}
  </ul>
)

// ---------- Dialogs ----------
export function Dialog({ title, kind = 'modal', onClose, children }: { title: string; kind?: 'modal' | 'drawer'; onClose: () => void; children: ReactNode }) {
  const ref = useRef<HTMLDialogElement>(null)
  const id = useId()
  useEffect(() => { ref.current?.showModal() }, [])
  return (
    <dialog ref={ref} className={kind} aria-labelledby={id} onCancel={(e) => { e.preventDefault(); onClose() }} onClick={(e) => { if (e.target === e.currentTarget && kind === 'drawer') onClose() }}>
      <div className="dialog-body">
        <div className="dialog-head">
          <h2 id={id}>{title}</h2>
          <button className="btn btn-small btn-ghost" type="button" aria-label="Bağla" onClick={onClose}>×</button>
        </div>
        {children}
      </div>
    </dialog>
  )
}

export function Confirm({ title, text, action, danger, onYes, onClose }: { title: string; text: ReactNode; action: string; danger?: boolean; onYes: () => void; onClose: () => void }) {
  return (
    <Dialog title={title} onClose={onClose}>
      <div>{text}</div>
      <div className="form-actions">
        <button className="btn btn-ghost" type="button" onClick={onClose}>Geri</button>
        <button className={`btn ${danger ? 'btn-danger' : 'btn-primary'}`} type="button" onClick={() => { onClose(); onYes() }}>{action}</button>
      </div>
    </Dialog>
  )
}

/** A form that hands over its fields as strings. */
export function Form({ action, onSubmit, children, extra }: { action: string; onSubmit: (data: Record<string, string>) => void; children: ReactNode; extra?: ReactNode }) {
  const submit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    onSubmit(Object.fromEntries([...new FormData(event.currentTarget)].map(([k, v]) => [k, String(v)])))
  }
  return (
    <form className="stack" onSubmit={submit}>
      {children}
      <div className="form-actions">{extra}<button className="btn btn-primary" type="submit">{action}</button></div>
    </form>
  )
}

// ---------- Export ----------
type Cell = string | number
export async function exportExcel(name: string, head: string[], rows: Cell[][]) {
  try {
    const xlsx = await import('xlsx')
    const sheet = xlsx.utils.aoa_to_sheet([head, ...rows])
    sheet['!cols'] = head.map((h, i) => ({ wch: Math.min(48, Math.max(h.length, ...rows.map((r) => String(r[i] ?? '').length)) + 2) }))
    const book = xlsx.utils.book_new()
    xlsx.utils.book_append_sheet(book, sheet, 'Məlumat')
    xlsx.writeFile(book, `Alzzoni_${name.replace(/[\\/:*?"<>|\s]+/g, '_')}.xlsx`)
  } catch {
    toast('Excel faylı hazırlanmadı.', true)
  }
}

// ---------- Table ----------
export type Column<T> = {
  label: string
  /** Used for sorting, searching and Excel. */
  value: (row: T) => Cell
  render?: (row: T) => ReactNode
  num?: boolean
}
export type Filter<T> = { label: string; value: (row: T) => string }

type TableProps<T> = {
  rows: T[]; columns: Column<T>[]; id: (row: T) => string; filters?: Filter<T>[]; date?: (row: T) => string
  /** Turns on the Excel button and names the file. */
  excel?: string
  empty?: string; onOpen?: (row: T) => void; expand?: (row: T) => ReactNode; actions?: (row: T) => ReactNode
  picked?: string[]; onPick?: (ids: string[]) => void; plain?: boolean
}

/** Document numbers and dates stay on one line. */
const CODE = /^(\S{2}-\d{4}-\d{4}|\d{4}-\d{2}-\d{2}|\d{2}\.\d{2}\.\d{4})/

export function DataTable<T>({ rows, columns, id, filters = [], date: dateOf, excel, empty = 'Məlumat yoxdur.', onOpen, expand, actions, picked, onPick, plain }: TableProps<T>) {
  const { prefs } = useErp()
  const [query, setQuery] = useState('')
  const [chosen, setChosen] = useState<Record<string, string>>({})
  const [from, setFrom] = useState('')
  const [to, setTo] = useState('')
  const [sort, setSort] = useState<{ at: number; down: boolean } | null>(null)
  const [page, setPage] = useState(0)
  const [open, setOpen] = useState<string[]>([])

  const shown = useMemo(() => {
    const q = query.trim().toLocaleLowerCase('az')
    const list = rows.filter(
      (row) =>
        (!q || columns.some((c) => String(c.value(row)).toLocaleLowerCase('az').includes(q))) &&
        filters.every((f) => !chosen[f.label] || f.value(row) === chosen[f.label]) &&
        (!dateOf || ((!from || dateOf(row).slice(0, 10) >= from) && (!to || dateOf(row).slice(0, 10) <= to))),
    )
    if (!sort) return list
    const { value } = columns[sort.at]
    return list.sort((a, b) => {
      const [x, y] = [value(a), value(b)]
      const order = typeof x === 'number' && typeof y === 'number' ? x - y : String(x).localeCompare(String(y), 'az')
      return sort.down ? -order : order
    })
  }, [rows, columns, filters, dateOf, query, chosen, from, to, sort])

  const pages = Math.max(1, Math.ceil(shown.length / prefs.pageSize))
  const at = Math.min(page, pages - 1)
  const visible = plain ? shown : shown.slice(at * prefs.pageSize, (at + 1) * prefs.pageSize)
  const width = columns.length + (onPick ? 1 : 0) + (expand ? 1 : 0) + (actions ? 1 : 0)
  const filtered = Boolean(query || from || to || Object.values(chosen).some(Boolean))
  const back = <A,>(set: (value: A) => void) => (value: A) => { set(value); setPage(0) }
  const toggle = (list: string[], key: string) => (list.includes(key) ? list.filter((x) => x !== key) : [...list, key])

  return (
    <>
      {!plain && (
        <div className="toolbar">
          <label className="grow">Axtarış <input type="search" value={query} onChange={(e) => back(setQuery)(e.target.value)} /></label>
          {filters.map((f) => (
            <label key={f.label}>{f.label}
              <select value={chosen[f.label] ?? ''} onChange={(e) => back(setChosen)({ ...chosen, [f.label]: e.target.value })}>
                <option value="">Hamısı</option>
                {[...new Set(rows.map(f.value))].filter(Boolean).sort((a, b) => a.localeCompare(b, 'az')).map((v) => <option key={v}>{v}</option>)}
              </select>
            </label>
          ))}
          {dateOf && <>
            <label>Tarixdən <input type="date" value={from} onChange={(e) => back(setFrom)(e.target.value)} /></label>
            <label>Tarixədək <input type="date" value={to} onChange={(e) => back(setTo)(e.target.value)} /></label>
          </>}
          {filtered && <button className="btn btn-ghost" type="button" onClick={() => { setQuery(''); setChosen({}); setFrom(''); setTo(''); setPage(0) }}>Təmizlə</button>}
          {excel && <button className="btn" type="button" disabled={!shown.length} onClick={() => void exportExcel(excel, columns.map((c) => c.label), shown.map((r) => columns.map((c) => c.value(r))))}>Excel</button>}
        </div>
      )}
      <div className="table-wrap">
        <table className="table">
          <thead>
            <tr>
              {onPick && <th><input type="checkbox" aria-label="Hamısını seç" checked={visible.length > 0 && visible.every((r) => picked?.includes(id(r)))}
                onChange={(e) => { const ids = visible.map(id); const rest = (picked ?? []).filter((x) => !ids.includes(x)); onPick(e.target.checked ? [...rest, ...ids] : rest) }} /></th>}
              {expand && <th aria-label="Ətraflı" />}
              {columns.map((c, i) => (
                <th key={c.label} className={c.num ? 'num' : undefined} aria-sort={sort?.at === i ? (sort.down ? 'descending' : 'ascending') : undefined}>
                  <button className="sort" type="button" onClick={() => setSort(sort?.at === i ? (sort.down ? null : { at: i, down: true }) : { at: i, down: false })}>{c.label}</button>
                </th>
              ))}
              {actions && <th aria-label="Əməliyyatlar" />}
            </tr>
          </thead>
          <tbody>
            {visible.map((row) => {
              const key = id(row)
              const isOpen = open.includes(key)
              return (
                <Fragment key={key}>
                  <tr>
                    {onPick && <td><input type="checkbox" aria-label={`${key} seç`} checked={picked?.includes(key) ?? false} onChange={() => onPick(toggle(picked ?? [], key))} /></td>}
                    {expand && <td><button className="erp-expand" type="button" aria-expanded={isOpen} aria-label="Ətraflı" onClick={() => setOpen(toggle(open, key))}>{isOpen ? '−' : '+'}</button></td>}
                    {columns.map((c, i) => {
                      const content = c.render ? c.render(row) : typeof c.value(row) === 'number' ? num(c.value(row) as number) : c.value(row)
                      return <td key={c.label} className={c.num ? 'num' : CODE.test(String(c.value(row))) ? 'nowrap' : undefined}>{i === 0 && onOpen ? <button className="link" type="button" onClick={() => onOpen(row)}>{content}</button> : content}</td>
                    })}
                    {actions && <td className="actions"><div className="erp-actions">{actions(row)}</div></td>}
                  </tr>
                  {expand && isOpen && <tr className="erp-detail"><td colSpan={width}>{expand(row)}</td></tr>}
                </Fragment>
              )
            })}
            {!visible.length && <tr><td className="empty" colSpan={width}>{filtered ? 'Filtrə uyğun məlumat yoxdur.' : empty}</td></tr>}
          </tbody>
        </table>
      </div>
      {!plain && (
        <div className="table-foot">
          <span>{shown.length} sətir</span>
          {pages > 1 && <span className="erp-pager">
            <button className="btn btn-small" type="button" disabled={at === 0} onClick={() => setPage(at - 1)}>Əvvəlki</button>
            {at + 1} / {pages}
            <button className="btn btn-small" type="button" disabled={at === pages - 1} onClick={() => setPage(at + 1)}>Növbəti</button>
          </span>}
        </div>
      )}
    </>
  )
}

// ---------- Charts ----------
/** Horizontal bars. With `of`, the pale bar is the plan and the dark one is what is done. */
export function Bars({ items, unit = '' }: { items: { label: string; value: number; of?: number; bad?: boolean }[]; unit?: string }) {
  const max = Math.max(1, ...items.map((i) => Math.max(i.value, i.of ?? 0)))
  if (!items.length) return <Empty>Göstəriləcək məlumat yoxdur.</Empty>
  return (
    <div className="erp-bars">
      {items.map((i) => (
        <div key={i.label}>
          <span>{i.label}</span>
          <span className="erp-track">
            {i.of !== undefined && <i className="plan" style={{ width: `${(i.of / max) * 100}%` }} />}
            <i className={i.bad ? 'bad' : undefined} style={{ width: `${(i.value / max) * 100}%` }} />
          </span>
          <span className="num">{num(i.value)}{i.of !== undefined && ` / ${num(i.of)}`}{unit && ` ${unit}`}</span>
        </div>
      ))}
    </div>
  )
}
