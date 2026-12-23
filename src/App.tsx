import { Route, Routes, useParams } from 'react-router'
import { DESIGN_PAGES } from './design'
import { Layout } from './Layout'
import { DesignPage } from './pages/DesignPage'
import { Login } from './pages/Login'
import { Mrp } from './pages/Mrp'
import { NotFound } from './pages/NotFound'
import { Profile } from './pages/Profile'

function AnyDesignPage() {
  const { page = 'index' } = useParams()
  return Object.hasOwn(DESIGN_PAGES, page) ? <DesignPage key={page} name={page} /> : <NotFound />
}

export function App() {
  return (
    <Routes>
      <Route path="/login" element={<Login />} />
      <Route element={<Layout />}>
        <Route path="/profile" element={<Profile />} />
        <Route path="/mrp" element={<Mrp />} />
        {/* A finished module adds its own routes above, and they win over the design page. */}
        <Route path="/:page?" element={<AnyDesignPage />} />
        <Route path="*" element={<NotFound />} />
      </Route>
    </Routes>
  )
}
