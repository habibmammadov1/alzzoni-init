export type NavItem = { to: string; label: string; icon: string }
type NavGroup = { label?: string; icon: string; items: NavItem[] }

/** `icon` is the inner SVG markup, taken from the approved design. */
export const NAV: NavGroup[] = [
  {
    icon: '',
    items: [
      { to: '/', label: 'İş axını', icon: '<path d="m3 10.5 9-7 9 7V20a1 1 0 0 1-1 1h-5v-6h-6v6H4a1 1 0 0 1-1-1z"/>' },
      { to: '/orders', label: 'Sifarişlər', icon: '<rect x="8" y="2.5" width="8" height="4" rx="1"/><path d="M16 4.5h2a2 2 0 0 1 2 2V20a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V6.5a2 2 0 0 1 2-2h2"/><path d="M9 12h6M9 16h4"/>' },
      { to: '/approval', label: 'Təsdiq', icon: '<circle cx="12" cy="12" r="9"/><path d="m8.5 12 2.5 2.5 4.5-5"/>' },
      { to: '/purchasing', label: 'Satınalma', icon: '<circle cx="9" cy="20" r="1.4"/><circle cx="18" cy="20" r="1.4"/><path d="M2 3h3l2.7 12.4a1.5 1.5 0 0 0 1.5 1.1h8.6a1.5 1.5 0 0 0 1.5-1.2L21 8H6"/>' },
      { to: '/warehouse', label: 'Anbar', icon: '<path d="M21 8 12 3 3 8v8l9 5 9-5z"/><path d="m3 8 9 5 9-5M12 13v8"/>' },
      { to: '/production', label: 'İstehsal', icon: '<path d="M3 21V10l6 4v-4l6 4V6l6 4v11z"/><path d="M7 17.5h2M12 17.5h2M17 17.5h1"/>' },
      { to: '/mrp', label: 'MRP', icon: '<path d="M4 7h10M4 12h7M4 17h10"/><path d="m15 15 2.5 2.5L22 12"/>' },
    ],
  },
  {
    label: 'Məlumatlar',
    icon: '<ellipse cx="12" cy="5.5" rx="8" ry="3"/><path d="M4 5.5v13c0 1.7 3.6 3 8 3s8-1.3 8-3v-13M4 12c0 1.7 3.6 3 8 3s8-1.3 8-3"/>',
    items: [
      { to: '/customers', label: 'Müştərilər', icon: '<rect x="3" y="4.5" width="18" height="15" rx="2"/><circle cx="9" cy="11" r="2.3"/><path d="M5.6 16.5a3.6 3.6 0 0 1 6.8 0M14.5 10h4M14.5 13.5h3"/>' },
      { to: '/recipes', label: 'Reseptlər', icon: '<path d="M4 4.5A1.5 1.5 0 0 1 5.5 3H20v15H5.5A1.5 1.5 0 0 0 4 19.5z"/><path d="M4 19.5A1.5 1.5 0 0 0 5.5 21H20"/>' },
      { to: '/materials', label: 'Material kartları', icon: '<rect x="3" y="3" width="7" height="7" rx="1.5"/><rect x="14" y="3" width="7" height="7" rx="1.5"/><rect x="3" y="14" width="7" height="7" rx="1.5"/><rect x="14" y="14" width="7" height="7" rx="1.5"/>' },
    ],
  },
  {
    icon: '',
    items: [
      { to: '/reports', label: 'Hesabatlar', icon: '<path d="M4 20h16"/><rect x="5.5" y="11" width="3" height="6" rx="1"/><rect x="10.5" y="6" width="3" height="11" rx="1"/><rect x="15.5" y="13" width="3" height="4" rx="1"/>' },
    ],
  },
  {
    label: 'Sistem',
    icon: '<circle cx="12" cy="12" r="3"/><path d="M12 2.5v3M12 18.5v3M5.3 5.3l2.1 2.1M16.6 16.6l2.1 2.1M2.5 12h3M18.5 12h3M5.3 18.7l2.1-2.1M16.6 7.4l2.1-2.1"/>',
    items: [
      { to: '/users', label: 'İstifadəçilər', icon: '<circle cx="9" cy="8" r="3.5"/><path d="M2.5 20a6.5 6.5 0 0 1 13 0"/><path d="M16 4.6a3.5 3.5 0 0 1 0 6.8M18 14.6a6.5 6.5 0 0 1 3.5 5.4"/>' },
      { to: '/settings', label: 'Parametrlər', icon: '<path d="M4 6h10M18 6h2M4 12h4M12 12h8M4 18h12"/><circle cx="16" cy="6" r="2"/><circle cx="10" cy="12" r="2"/><circle cx="18" cy="18" r="2"/>' },
    ],
  },
]
