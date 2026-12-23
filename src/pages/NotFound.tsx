import { Link } from 'react-router'

export function NotFound() {
  return (
    <main className="content error-page">
      <h1>Səhifə tapılmadı</h1>
      <Link className="btn" to="/">Əsas səhifəyə qayıt</Link>
    </main>
  )
}
