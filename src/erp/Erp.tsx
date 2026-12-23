import { useState, type ComponentType } from 'react'
import { Link, Navigate, Route, Routes, useLocation } from 'react-router'
import { useAuth } from '../auth'
import mrpCss from '../design/mrp.css?inline'
import { NotFound } from '../pages/NotFound'
import { day } from './calc'
import css from './erp.css?inline'
import { ERP_NAV } from './nav'
import { ReportApproval } from './pages/Approval'
import { BomDetails, BomEdit, Boms } from './pages/Boms'
import { Dashboard, urgentTasks } from './pages/Dashboard'
import { MrpCalc } from './pages/Mrp'
import { Calendar, PlanDetails, Plans } from './pages/Plans'
import { PlanWizard } from './pages/PlanWizard'
import { Purchases, Requirements, Suppliers } from './pages/Procurement'
import { OrderDetails, Orders, Workshops } from './pages/Production'
import { ReportCenter } from './pages/Reports'
import { Settings } from './pages/Settings'
import { Tablet } from './pages/Tablet'
import { Inventory, Movements, Receiving, Transfers } from './pages/Warehouse'
import { allowed, useErp } from './service'
import type { Module, State } from './types'
import { Card, date, Empty, Page, Toasts } from './ui'

const PAGES: [path: string, module: Module, page: ComponentType][] = [
  ['panel', 'reports', Dashboard],
  ['plans', 'planning', Plans], ['plans/new', 'planning', PlanWizard], ['plans/:no', 'planning', PlanDetails], ['plans/:no/edit', 'planning', PlanWizard],
  ['calendar', 'planning', Calendar],
  ['bom', 'planning', Boms], ['bom/new', 'planning', BomEdit], ['bom/:code', 'planning', BomDetails], ['bom/:code/edit', 'planning', BomEdit],
  ['mrp', 'mrp', MrpCalc],
  ['requirements', 'procurement', Requirements], ['purchases', 'procurement', Purchases], ['suppliers', 'procurement', Suppliers],
  ['stock', 'warehouse', Inventory], ['receiving', 'warehouse', Receiving], ['transfers', 'warehouse', Transfers], ['movements', 'warehouse', Movements],
  ['orders', 'workshops', Orders], ['orders/:no', 'workshops', OrderDetails], ['workshops/:id?', 'workshops', Workshops],
  ['approval', 'approval', ReportApproval],
  ['reports', 'reports', ReportCenter],
  ['settings', 'settings', Settings],
]

type Hit = { text: string; hint: string; to: string; module: Module }
const everything = (s: State): Hit[] => [
  ...s.plans.map((p): Hit => ({ text: p.no, hint: 'İstehsal planı', to: `/erp/plans/${p.no}`, module: 'planning' })),
  ...s.products.map((p): Hit => ({ text: p.name, hint: `BOM · ${p.code}`, to: `/erp/bom/${p.code}`, module: 'planning' })),
  ...s.orders.map((o): Hit => ({ text: o.no, hint: `İstehsal əmri · ${o.order}`, to: `/erp/orders/${o.no}`, module: 'workshops' })),
  ...s.requirements.map((r): Hit => ({ text: r.no, hint: 'Satınalma tələbi', to: '/erp/requirements', module: 'procurement' })),
  ...s.purchases.map((p): Hit => ({ text: p.no, hint: 'Satınalma sifarişi', to: '/erp/purchases', module: 'procurement' })),
  ...s.suppliers.map((x): Hit => ({ text: x.name, hint: 'Təchizatçı', to: '/erp/suppliers', module: 'procurement' })),
  ...s.materials.map((m): Hit => ({ text: m.name, hint: `Xammal · ${m.code}`, to: '/erp/stock', module: 'warehouse' })),
  ...s.transfers.map((t): Hit => ({ text: t.no, hint: 'Transfer', to: '/erp/transfers', module: 'warehouse' })),
]

function TopBar({ role }: { role: string }) {
  const s = useErp()
  const { pathname } = useLocation()
  const [query, setQuery] = useState('')
  const q = query.trim().toLocaleLowerCase('az')
  const hits = q.length < 2 ? [] : everything(s).filter((h) => allowed(s, role, h.module) && `${h.text} ${h.hint}`.toLocaleLowerCase('az').includes(q)).slice(0, 8)
  const tasks = urgentTasks(s, role)
  const group = ERP_NAV.find((g) => g.items.some((i) => pathname === i.to || pathname.startsWith(`${i.to}/`)))
  const item = group?.items.find((i) => pathname === i.to || pathname.startsWith(`${i.to}/`))
  const rest = item ? pathname.slice(item.to.length + 1).split('/')[0] : ''
  return (
    <div className="erp-top">
      <nav className="erp-crumbs" aria-label="Yol">
        {group && <span>{group.label}</span>}
        {item && <span>{rest ? <Link to={item.to}>{item.label}</Link> : item.label}</span>}
        {rest && <span>{rest === 'new' ? 'Yeni' : decodeURIComponent(rest)}</span>}
      </nav>
      <div className="erp-pop">
        <input type="search" aria-label="Ümumi axtarış" placeholder="Sənəd, xammal, məhsul…" value={query} onChange={(e) => setQuery(e.target.value)} onKeyDown={(e) => e.key === 'Escape' && setQuery('')} />
        {q.length > 1 && <div className="erp-pop-list">
          {hits.map((h) => <Link key={h.to + h.text} to={h.to} onClick={() => setQuery('')}><strong>{h.text}</strong><small className="muted">{h.hint}</small></Link>)}
          {!hits.length && <Empty>Heç nə tapılmadı.</Empty>}
        </div>}
      </div>
      <details className="erp-pop" key={pathname}>
        <summary className="btn btn-small">Bildirişlər{tasks.length > 0 && ` (${tasks.length})`}</summary>
        <div className="erp-pop-list">
          {tasks.map((t) => <Link key={t.text + t.hint} to={t.to}><strong>{t.text}</strong><small className="muted">{t.hint}</small></Link>)}
          {!tasks.length && <Empty>Yeni bildiriş yoxdur.</Empty>}
        </div>
      </details>
      <span className="muted">{date(day())}</span>
    </div>
  )
}

const Styles = () => <style>{mrpCss + css}</style>

/** Everything under /erp, inside the usual layout. */
export function Erp() {
  const s = useErp()
  const role = useAuth().user?.role ?? ''
  const home = ERP_NAV.flatMap((g) => g.items).find((i) => allowed(s, role, i.module))
  return (
    <>
      <Styles />
      <TopBar role={role} />
      <Routes>
        <Route index element={home ? <Navigate to={home.to} replace /> : <NotFound />} />
        {PAGES.map(([path, module, Component]) => <Route key={path} path={path} element={allowed(s, role, module) ? <Component /> : <Closed />} />)}
        <Route path="*" element={<NotFound />} />
      </Routes>
      <Toasts />
    </>
  )
}

const Closed = () => <Page title="Bu səhifə sizin üçün açıq deyil"><Card><Empty>Rolunuzun bu modula icazəsi yoxdur.</Empty></Card></Page>

export function TabletApp() {
  const s = useErp()
  const { user } = useAuth()
  if (!user) return <Navigate to="/login" state={{ from: location.pathname + location.search }} replace />
  return <><Styles />{allowed(s, user.role, 'workshops') ? <Tablet /> : <Closed />}<Toasts /></>
}
