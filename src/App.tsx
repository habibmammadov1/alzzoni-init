import { lazy, Suspense } from 'react'
import { Route, Routes, useParams } from 'react-router'
import { DESIGN_PAGES } from './design'
import { Layout } from './Layout'
import { DesignPage } from './pages/DesignPage'
import { Login } from './pages/Login'
import { Mrp } from './pages/Mrp'
import { NotFound } from './pages/NotFound'
import { Profile } from './pages/Profile'

const Erp = lazy(() => import('./erp/Erp').then((m) => ({ default: m.Erp })))
const TabletApp = lazy(() => import('./erp/Erp').then((m) => ({ default: m.TabletApp })))

function AnyDesignPage() {
  const { page = 'index' } = useParams()
  return Object.hasOwn(DESIGN_PAGES, page) ? <DesignPage key={page} name={page} /> : <NotFound />
}

export function App() {
  return (
    <Routes>
      <Route path="/login" element={<Login />} />
      <Route path="/tablet" element={<Suspense><TabletApp /></Suspense>} />
      <Route element={<Layout />}>
        <Route path="/profile" element={<Profile />} />
        <Route path="/mrp" element={<Mrp />} />
        <Route path="/erp/*" element={<Suspense><Erp /></Suspense>} />
        {/* A finished module adds its own routes above, and they win over the design page. */}
        <Route path="/:page?" element={<AnyDesignPage />} />
        <Route path="*" element={<NotFound />} />
      </Route>
    </Routes>
  )
}
