import { useEffect, useRef } from 'react'
import { useLocation, useNavigate } from 'react-router'
import { DESIGN_PAGES } from '../design'

type Navigate = (to: string) => void
type Timer = (callback: () => void, delay?: number) => number
type Script = { default: (navigate: Navigate, setTimeout: Timer) => void }
const html = import.meta.glob<string>('../design/pages/*.html', { query: '?raw', import: 'default' })
const scripts = import.meta.glob<Script>('../design/scripts/*.js')

/** Runs a design script so that its timers and its document and window listeners end with `signal`. */
export function runScript(script: Script, navigate: Navigate, signal: AbortSignal) {
  const timer: Timer = (callback, delay) => window.setTimeout(() => { if (!signal.aborted) callback() }, delay)
  const targets = [document, window]
  for (const target of targets) {
    target.addEventListener = (type: string, listener: EventListenerOrEventListenerObject, options?: boolean | AddEventListenerOptions) =>
      EventTarget.prototype.addEventListener.call(target, type, listener, {
        ...(typeof options === 'object' ? options : { capture: options }),
        signal,
      })
  }
  try {
    script.default(navigate, timer)
  } finally {
    for (const target of targets) delete (target as Partial<EventTarget>).addEventListener
  }
}

/** Shows an approved design page with its sample data, until its module gets a real React page. */
export function DesignPage({ name }: { name: string }) {
  const main = useRef<HTMLElement>(null)
  const navigate = useNavigate()
  const { search, hash } = useLocation()
  const page = DESIGN_PAGES[name]

  useEffect(() => {
    const stop = new AbortController()
    const element = main.current!
    async function show() {
      const [content, ...code] = await Promise.all([
        html[`../design/pages/${name}.html`](),
        ...(page.scripts ?? []).map((script) => scripts[`../design/scripts/${script}.js`]()),
      ] as [Promise<string>, ...Promise<Script>[]])
      if (stop.signal.aborted) return
      element.innerHTML = content
      document.title = page.title
      for (const script of code) runScript(script, navigate, stop.signal)
      if (hash) document.getElementById(decodeURIComponent(hash.slice(1)))?.scrollIntoView()
      else window.scrollTo(0, 0)
    }
    void show()
    element.addEventListener('click', (event) => {
      const link = (event.target as Element).closest<HTMLAnchorElement>('a[href^="/"]')
      if (!link || link.target || event.defaultPrevented || event.ctrlKey || event.metaKey || event.shiftKey) return
      event.preventDefault()
      navigate(link.getAttribute('href')!)
    }, { signal: stop.signal })
    return () => stop.abort()
    // The hash is read only when the page opens: a later change must not reset the page.
  }, [name, page, search, navigate])

  return <main className={page.narrow ? 'content narrow' : 'content'} ref={main} />
}
