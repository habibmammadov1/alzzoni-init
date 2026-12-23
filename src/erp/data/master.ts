import { day } from '../calc'
import type { Bom, State } from '../types'

export const master = (): Pick<State, 'materials' | 'products' | 'suppliers' | 'workshops' | 'warehouses' | 'units' | 'roles' | 'prefs'> => ({
  materials: [
    { code: 'XM-001', name: 'Laminat lövhə 18 mm', unit: 'ədəd', price: 42.5, min: 40, supplier: 'T-01' },
    { code: 'XM-002', name: 'MDF lövhə 16 mm', unit: 'ədəd', price: 38, min: 20, supplier: 'T-01' },
    { code: 'XM-003', name: 'Menteşə', unit: 'ədəd', price: 1.8, min: 100, supplier: 'T-02' },
    { code: 'XM-004', name: 'Güzgü şüşə 4 mm', unit: 'm²', price: 31, min: 10, supplier: 'T-03' },
    { code: 'XM-005', name: 'Sünger 40 dns', unit: 'm²', price: 17.5, min: 15, supplier: 'T-04' },
    { code: 'XM-006', name: 'Mebel parçası', unit: 'm', price: 12.4, min: 25, supplier: 'T-04' },
    { code: 'XM-007', name: 'Metal profil', unit: 'm', price: 6.2, min: 40, supplier: 'T-02' },
    { code: 'XM-008', name: 'Boya (poliuretan)', unit: 'kq', price: 14.9, min: 8, supplier: 'T-05' },
    { code: 'XM-009', name: 'Dekorativ aksesuar (xüsusi)', unit: 'ədəd', price: 15, min: 5, supplier: 'T-02' },
  ],
  products: [
    { code: 'HM-001', name: 'Dolab 3 qapılı', unit: 'ədəd' },
    { code: 'HM-002', name: 'Yumşaq divan', unit: 'ədəd' },
    { code: 'HM-003', name: 'Metal ayaqlı stol', unit: 'ədəd' },
  ],
  suppliers: [
    { code: 'T-01', name: 'Laminat Servis MMC', phone: '+994 12 555 01 01', days: 7 },
    { code: 'T-02', name: 'Metal Təchizat MMC', phone: '+994 12 555 01 02', days: 5 },
    { code: 'T-03', name: 'Şüşə Dünyası', phone: '+994 12 555 01 03', days: 6 },
    { code: 'T-04', name: 'Toxuma Ticarət', phone: '+994 12 555 01 04', days: 10 },
    { code: 'T-05', name: 'Boya Market', phone: '+994 12 555 01 05', days: 4 },
  ],
  workshops: [
    { code: '1', name: 'Laminasiya (korpus)', head: 'Kamran Əliyev' },
    { code: '2', name: 'Yumşaq', head: 'Aygün Rzayeva' },
    { code: '3', name: 'Çilingər', head: 'Tural Məmmədli' },
    { code: '4', name: 'Boya', head: 'Orxan Kərimov' },
  ],
  warehouses: [
    { code: 'C', name: 'Mərkəzi anbar' },
    { code: '1', name: 'Sex 1 anbarı' },
    { code: '2', name: 'Sex 2 anbarı' },
    { code: '3', name: 'Sex 3 anbarı' },
    { code: '4', name: 'Sex 4 anbarı' },
    { code: 'F', name: 'Hazır məhsul anbarı' },
  ],
  units: [
    { code: 'ədəd', name: 'Ədəd' },
    { code: 'm', name: 'Metr' },
    { code: 'm²', name: 'Kvadratmetr' },
    { code: 'kq', name: 'Kiloqram' },
  ],
  roles: [
    { name: 'Administrator', modules: ['planning', 'mrp', 'procurement', 'warehouse', 'workshops', 'approval', 'reports', 'settings'] },
    { name: 'Satınalma meneceri', modules: ['mrp', 'procurement', 'reports'] },
    { name: 'Anbardar', modules: ['warehouse', 'workshops'] },
  ],
  prefs: { pageSize: 10, soonDays: 3 },
})

/** The order of the lines is the order of the stages: the last workshop finishes the product. */
export const boms = (): Bom[] => [
  { product: 'HM-001', version: 1, from: day(-200), lines: [
    { m: 'XM-001', qty: 3.2, waste: 5, workshop: '1' },
    { m: 'XM-003', qty: 6, waste: 0, workshop: '1' },
    { m: 'XM-008', qty: 0.4, waste: 5, workshop: '4' },
  ] },
  { product: 'HM-001', version: 2, from: day(-60), lines: [
    { m: 'XM-001', qty: 3, waste: 5, workshop: '1' },
    { m: 'XM-003', qty: 6, waste: 0, workshop: '1' },
    { m: 'XM-004', qty: 1.5, waste: 3, workshop: '1' },
    { m: 'XM-008', qty: 0.4, waste: 5, workshop: '4' },
  ] },
  { product: 'HM-002', version: 1, from: day(-150), lines: [
    { m: 'XM-007', qty: 6, waste: 3, workshop: '3' },
    { m: 'XM-005', qty: 3, waste: 5, workshop: '2' },
    { m: 'XM-006', qty: 6, waste: 4, workshop: '2' },
  ] },
  { product: 'HM-003', version: 1, from: day(-150), lines: [
    { m: 'XM-002', qty: 1, waste: 5, workshop: '1' },
    { m: 'XM-007', qty: 4, waste: 3, workshop: '3' },
    { m: 'XM-008', qty: 0.5, waste: 5, workshop: '4' },
  ] },
]
