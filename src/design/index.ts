import pages from './pages.json'

export type DesignPageInfo = { title: string; menu: string; narrow?: boolean; scripts?: string[] }

/** `menu` is the sidebar link that is highlighted while the page is open. */
export const DESIGN_PAGES: Record<string, DesignPageInfo> = pages

/** Sample counters from the design. The API will supply the real ones. */
export const NAV_COUNTS: Record<string, number> = {
  '/orders': 1,
  '/approval': 1,
  '/purchasing': 3,
  '/warehouse': 2,
  '/production': 1,
}
