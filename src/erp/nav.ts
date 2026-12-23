import type { NavItem } from '../nav'
import type { Module } from './types'

type ErpGroup = { label: string; icon: string; items: (NavItem & { module: Module })[] }

const doc = '<path d="M6 2.5h8l5 5V20a1.5 1.5 0 0 1-1.5 1.5h-11A1.5 1.5 0 0 1 5 20V4a1.5 1.5 0 0 1 1-1.5z"/><path d="M9 12h6M9 16h6"/>'
const box = '<path d="M21 8 12 3 3 8v8l9 5 9-5z"/><path d="m3 8 9 5 9-5M12 13v8"/>'
const calendar = '<rect x="3.5" y="5" width="17" height="15.5" rx="2"/><path d="M3.5 10h17M8 2.5v4M16 2.5v4"/>'
const chart = '<path d="M4 20h16"/><rect x="5.5" y="11" width="3" height="6" rx="1"/><rect x="10.5" y="6" width="3" height="11" rx="1"/><rect x="15.5" y="13" width="3" height="4" rx="1"/>'
const cart = '<circle cx="9" cy="20" r="1.4"/><circle cx="18" cy="20" r="1.4"/><path d="M2 3h3l2.7 12.4a1.5 1.5 0 0 0 1.5 1.1h8.6a1.5 1.5 0 0 0 1.5-1.2L21 8H6"/>'
const arrows = '<path d="M4 8h14l-3.5-3.5M20 16H6l3.5 3.5"/>'
const factory = '<path d="M3 21V10l6 4v-4l6 4V6l6 4v11z"/><path d="M7 17.5h2M12 17.5h2M17 17.5h1"/>'
const tick = '<circle cx="12" cy="12" r="9"/><path d="m8.5 12 2.5 2.5 4.5-5"/>'
const tree = '<rect x="9" y="3" width="6" height="5" rx="1"/><rect x="3" y="16" width="6" height="5" rx="1"/><rect x="15" y="16" width="6" height="5" rx="1"/><path d="M12 8v4M6 16v-4h12v4"/>'
const book = '<path d="M4 4.5A1.5 1.5 0 0 1 5.5 3H20v15H5.5A1.5 1.5 0 0 0 4 19.5z"/><path d="M4 19.5A1.5 1.5 0 0 0 5.5 21H20"/>'

export const ERP_NAV: ErpGroup[] = [
  { label: 'Planlaşdırma', icon: calendar, items: [
    { to: '/erp/panel', label: 'İdarəetmə paneli', icon: chart, module: 'reports' },
    { to: '/erp/plans', label: 'İstehsal planları', icon: doc, module: 'planning' },
    { to: '/erp/calendar', label: 'İstehsal təqvimi', icon: calendar, module: 'planning' },
    { to: '/erp/bom', label: 'BOM / Tərkib', icon: tree, module: 'planning' },
    { to: '/erp/mrp', label: 'MRP hesablaması', icon: chart, module: 'mrp' },
  ] },
  { label: 'Təminat', icon: box, items: [
    { to: '/erp/requirements', label: 'Satınalma tələbləri', icon: doc, module: 'procurement' },
    { to: '/erp/purchases', label: 'Satınalma sifarişləri', icon: cart, module: 'procurement' },
    { to: '/erp/suppliers', label: 'Təchizatçılar', icon: book, module: 'procurement' },
    { to: '/erp/stock', label: 'Anbar qalığı', icon: box, module: 'warehouse' },
    { to: '/erp/receiving', label: 'Mal qəbulu', icon: tick, module: 'warehouse' },
    { to: '/erp/transfers', label: 'Sexlərə transfer', icon: arrows, module: 'warehouse' },
    { to: '/erp/movements', label: 'Anbar hərəkətləri', icon: arrows, module: 'warehouse' },
  ] },
  { label: 'Sexlər və nəzarət', icon: factory, items: [
    { to: '/erp/orders', label: 'İstehsal əmrləri', icon: doc, module: 'workshops' },
    { to: '/erp/workshops', label: 'İstehsal sexləri', icon: factory, module: 'workshops' },
    { to: '/tablet', label: 'Planşet ekranı', icon: '<rect x="5" y="2.5" width="14" height="19" rx="2"/><path d="M11 18.5h2"/>', module: 'workshops' },
    { to: '/erp/approval', label: 'İstehsal təsdiqi', icon: tick, module: 'approval' },
    { to: '/erp/reports', label: 'Hesabat mərkəzi', icon: chart, module: 'reports' },
    { to: '/erp/settings', label: 'Sorğu kitabçaları', icon: book, module: 'settings' },
  ] },
]
