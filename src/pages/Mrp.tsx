import { useEffect } from 'react'
import { useNavigate } from 'react-router'
import css from '../design/mrp.css?inline'
import { runScript } from './DesignPage'

/** The MRP design prototype. Its script also fills the role switch and the MRP menu in the sidebar. */
export function Mrp() {
  const navigate = useNavigate()
  useEffect(() => {
    const stop = new AbortController()
    void import('../design/scripts/mrp.js').then((script) => {
      if (!stop.signal.aborted) runScript(script, navigate, stop.signal)
    })
    return () => stop.abort()
  }, [navigate])

  return (
    <>
      <style>{css}</style>
      <div id="flash" aria-live="polite" />
      <main className="content" id="page" />
      <dialog id="modal" className="modal" />
      <dialog id="drawer" className="drawer" />
    </>
  )
}
