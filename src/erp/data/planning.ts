import { day } from '../calc'
import type { Plan, ProductionOrder, Report, SalesOrder } from '../types'

export const sales = (): SalesOrder[] => [
  { no: 'SF-2026-0007', customer: 'Bilik Mərkəzi', date: day(-35), due: day(12), lines: [{ product: 'HM-003', qty: 20 }] },
  { no: 'SF-2026-0009', customer: 'Xəzər Otel', date: day(-33), due: day(4), lines: [{ product: 'HM-002', qty: 2 }] },
  { no: 'SF-2026-0010', customer: 'Ramil Məmmədov', date: day(-28), due: day(5), lines: [{ product: 'HM-001', qty: 6 }] },
  { no: 'SF-2026-0011', customer: 'Günəş Hotel', date: day(-25), due: day(16), lines: [{ product: 'HM-002', qty: 5 }] },
  { no: 'SF-2026-0012', customer: 'Bakı Mebel MMC', date: day(-20), due: day(24), lines: [{ product: 'HM-001', qty: 12 }] },
  { no: 'SF-2026-0013', customer: 'Xəzər Otel', date: day(-19), due: day(26), lines: [{ product: 'HM-002', qty: 10 }, { product: 'HM-003', qty: 4 }] },
  { no: 'SF-2026-0014', customer: 'Ofis Evi MMC', date: day(-18), due: day(28), lines: [{ product: 'HM-003', qty: 30 }] },
  { no: 'SF-2026-0015', customer: 'Gənclik Kafe', date: day(-16), due: day(30), lines: [{ product: 'HM-003', qty: 16 }] },
  { no: 'SF-2026-0016', customer: 'Mənzil Plus MMC', date: day(-15), due: day(33), lines: [{ product: 'HM-001', qty: 20 }] },
  { no: 'SF-2026-0017', customer: 'Atrium Dizayn MMC', date: day(-14), due: day(35), lines: [{ product: 'HM-002', qty: 4 }, { product: 'HM-001', qty: 2 }] },
  { no: 'SF-2026-0018', customer: 'Sahil Restoran', date: day(-13), due: day(37), lines: [{ product: 'HM-003', qty: 24 }] },
  { no: 'SF-2026-0019', customer: 'Nur Klinikası', date: day(-12), due: day(40), lines: [{ product: 'HM-001', qty: 6 }] },
]

export const plans = (): Plan[] => [
  { no: 'PL-2026-0001', created: day(-14), start: day(-12), end: day(3), status: 'confirmed', lines: [
    { order: 'SF-2026-0009', product: 'HM-002', qty: 2, bom: 1, stages: [{ from: '3', to: '3' }, { from: '2', to: '2' }] },
    { order: 'SF-2026-0010', product: 'HM-001', qty: 6, bom: 2, stages: [{ from: '1', to: '1' }, { from: '4', to: '4' }] },
  ] },
  { no: 'PL-2026-0002', created: day(-6), start: day(-2), end: day(12), status: 'confirmed', lines: [
    { order: 'SF-2026-0011', product: 'HM-002', qty: 5, bom: 1, stages: [{ from: '3', to: '3' }, { from: '2', to: '2' }] },
    { order: 'SF-2026-0007', product: 'HM-003', qty: 20, bom: 1, stages: [{ from: '1', to: '1' }, { from: '3', to: '3' }, { from: '4', to: '4' }] },
  ] },
  { no: 'PL-2026-0003', created: day(-1), start: day(5), end: day(22), status: 'draft', lines: [
    { order: 'SF-2026-0012', product: 'HM-001', qty: 12, bom: 2, stages: [{ from: '1', to: '1' }, { from: '4', to: '4' }] },
    { order: 'SF-2026-0013', product: 'HM-002', qty: 10, bom: 1, stages: [{ from: '3', to: '3' }, { from: '2', to: '2' }] },
  ] },
]

export const orders = (): ProductionOrder[] => [
  { no: 'IE-2026-0001', plan: 'PL-2026-0001', order: 'SF-2026-0009', product: 'HM-002', bom: 1, stage: '3', workshop: '3', last: false, qty: 2, start: day(-12), end: day(-4), status: 'done' },
  { no: 'IE-2026-0002', plan: 'PL-2026-0001', order: 'SF-2026-0009', product: 'HM-002', bom: 1, stage: '2', workshop: '2', last: true, qty: 2, start: day(-4), end: day(3), status: 'running' },
  { no: 'IE-2026-0003', plan: 'PL-2026-0001', order: 'SF-2026-0010', product: 'HM-001', bom: 2, stage: '1', workshop: '1', last: false, qty: 6, start: day(-12), end: day(-1), status: 'running' },
  { no: 'IE-2026-0004', plan: 'PL-2026-0001', order: 'SF-2026-0010', product: 'HM-001', bom: 2, stage: '4', workshop: '4', last: true, qty: 6, start: day(-1), end: day(3), status: 'planned' },
  { no: 'IE-2026-0005', plan: 'PL-2026-0002', order: 'SF-2026-0011', product: 'HM-002', bom: 1, stage: '3', workshop: '3', last: false, qty: 5, start: day(-2), end: day(5), status: 'planned' },
  { no: 'IE-2026-0006', plan: 'PL-2026-0002', order: 'SF-2026-0011', product: 'HM-002', bom: 1, stage: '2', workshop: '2', last: true, qty: 5, start: day(5), end: day(12), status: 'planned' },
  { no: 'IE-2026-0007', plan: 'PL-2026-0002', order: 'SF-2026-0007', product: 'HM-003', bom: 1, stage: '1', workshop: '1', last: false, qty: 20, start: day(-2), end: day(3), status: 'planned' },
  { no: 'IE-2026-0008', plan: 'PL-2026-0002', order: 'SF-2026-0007', product: 'HM-003', bom: 1, stage: '3', workshop: '3', last: false, qty: 20, start: day(3), end: day(8), status: 'planned' },
  { no: 'IE-2026-0009', plan: 'PL-2026-0002', order: 'SF-2026-0007', product: 'HM-003', bom: 1, stage: '4', workshop: '4', last: true, qty: 20, start: day(8), end: day(12), status: 'planned' },
]

export const reports = (): Report[] => [
  { no: 'IH-2026-0001', po: 'IE-2026-0001', date: day(-6), shift: '1-ci növbə', operator: 'Tural Məmmədli', qty: 2, defect: 0, waste: 0.4, note: '', status: 'approved', submitted: `${day(-6)}T17:20`,
    materials: [{ m: 'XM-007', norm: 12.36, actual: 12.5 }],
    history: [{ at: `${day(-6)}T17:20`, by: 'Tural Məmmədli', text: 'Təsdiqə göndərildi' }, { at: `${day(-5)}T09:40`, by: 'Valeh Ağayev', text: 'Təsdiqləndi' }] },
  { no: 'IH-2026-0002', po: 'IE-2026-0003', date: day(-5), shift: '1-ci növbə', operator: 'Kamran Əliyev', qty: 3, defect: 0, waste: 0.5, note: 'Bir lövhənin küncü zədəli idi.', status: 'approved', submitted: `${day(-5)}T17:45`,
    materials: [{ m: 'XM-001', norm: 9.45, actual: 10 }, { m: 'XM-003', norm: 18, actual: 18 }, { m: 'XM-004', norm: 4.635, actual: 4.6 }],
    history: [{ at: `${day(-5)}T17:45`, by: 'Kamran Əliyev', text: 'Təsdiqə göndərildi' }, { at: `${day(-4)}T10:05`, by: 'Valeh Ağayev', text: 'Təsdiqləndi' }] },
  { no: 'IH-2026-0003', po: 'IE-2026-0003', date: day(-1), shift: '2-ci növbə', operator: 'Kamran Əliyev', qty: 2, defect: 0, waste: 0.3, note: '', status: 'pending', submitted: `${day(-1)}T18:10`,
    materials: [{ m: 'XM-001', norm: 6.3, actual: 7 }, { m: 'XM-003', norm: 12, actual: 12 }, { m: 'XM-004', norm: 3.09, actual: 3.1 }],
    history: [{ at: `${day(-1)}T18:10`, by: 'Kamran Əliyev', text: 'Təsdiqə göndərildi' }] },
  { no: 'IH-2026-0004', po: 'IE-2026-0002', date: day(-1), shift: '1-ci növbə', operator: 'Aygün Rzayeva', qty: 1, defect: 0, waste: 0.2, note: '', status: 'correction', submitted: `${day(-1)}T16:30`,
    materials: [{ m: 'XM-005', norm: 3.15, actual: 3.2 }, { m: 'XM-006', norm: 6.24, actual: 8.5 }],
    history: [{ at: `${day(-1)}T16:30`, by: 'Aygün Rzayeva', text: 'Təsdiqə göndərildi' }, { at: `${day(-1)}T17:15`, by: 'Valeh Ağayev', text: 'Düzəlişə qaytarıldı: parça sərfiyyatını yoxlayın' }] },
]
