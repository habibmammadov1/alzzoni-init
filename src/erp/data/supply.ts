import { day } from '../calc'
import type { Excess, Loc, Movement, MovementType, PurchaseOrder, Receipt, Requirement, State, Transfer } from '../types'

const asked = (offset: number) => [{ at: `${day(offset)}T11:00`, by: 'Valeh Ağayev', text: 'MRP hesablamasından yaradıldı' }]

export const requirements = (): Requirement[] => [
  { no: 'ST-2026-0001', plan: 'PL-2026-0001', m: 'XM-008', qty: 10, received: 10, supplier: 'T-05', due: day(-4), note: '', history: asked(-13) },
  { no: 'ST-2026-0002', plan: 'PL-2026-0002', m: 'XM-002', qty: 10, received: 4, supplier: 'T-01', due: day(2), note: 'Qalan hissə ikinci maşınla gələcək.', history: asked(-5) },
  { no: 'ST-2026-0003', plan: 'PL-2026-0002', m: 'XM-006', qty: 24, received: 0, supplier: 'T-04', due: day(6), note: '', history: asked(-5) },
]

export const purchases = (): PurchaseOrder[] => [
  { no: 'SS-2026-0001', date: day(-12), supplier: 'T-05', due: day(-4), lines: [{ req: 'ST-2026-0001', m: 'XM-008', qty: 10, price: 14.9, got: 10 }] },
  { no: 'SS-2026-0002', date: day(-4), supplier: 'T-01', due: day(2), lines: [{ req: 'ST-2026-0002', m: 'XM-002', qty: 10, price: 38, got: 4 }] },
]

export const receipts = (): Receipt[] => [
  { no: 'QB-2026-0001', date: day(-5), po: 'SS-2026-0001', invoice: 'Q-3390', note: '', by: 'Vüqar İsmayılov', lines: [{ m: 'XM-008', qty: 11, price: 14.9 }] },
  { no: 'QB-2026-0002', date: day(-2), po: 'SS-2026-0002', invoice: 'Q-4471', note: 'Birinci hissə.', by: 'Vüqar İsmayılov', lines: [{ m: 'XM-002', qty: 4, price: 38 }] },
]

export const excess = (): Excess[] => [{ id: 1, receipt: 'QB-2026-0001', m: 'XM-008', qty: 1, status: 'pending' }]

export const transfers = (): Transfer[] => [
  { no: 'TR-2026-0001', date: day(-12), plan: 'PL-2026-0001', workshop: '3', m: 'XM-007', qty: 13, sent: 13, got: 13, due: day(-10) },
  { no: 'TR-2026-0002', date: day(-12), plan: 'PL-2026-0001', workshop: '1', m: 'XM-001', qty: 20, sent: 20, got: 20, due: day(-10) },
  { no: 'TR-2026-0003', date: day(-12), plan: 'PL-2026-0001', workshop: '1', m: 'XM-003', qty: 36, sent: 36, got: 36, due: day(-10) },
  { no: 'TR-2026-0004', date: day(-12), plan: 'PL-2026-0001', workshop: '1', m: 'XM-004', qty: 9.5, sent: 9.5, got: 9.5, due: day(-10) },
  { no: 'TR-2026-0005', date: day(-5), plan: 'PL-2026-0001', workshop: '2', m: 'XM-005', qty: 7, sent: 7, got: 7, due: day(-4) },
  { no: 'TR-2026-0006', date: day(-5), plan: 'PL-2026-0001', workshop: '2', m: 'XM-006', qty: 13, sent: 13, got: 13, due: day(-4) },
  { no: 'TR-2026-0007', date: day(-2), plan: 'PL-2026-0001', workshop: '4', m: 'XM-008', qty: 2.6, sent: 0, got: 0, due: day(-1) },
  { no: 'TR-2026-0008', date: day(-2), plan: 'PL-2026-0002', workshop: '3', m: 'XM-007', qty: 31, sent: 20, got: 0, due: day(1) },
]

export function movements(): Movement[] {
  let id = 0
  const add = (offset: number, time: string, type: MovementType, m: string, qty: number, loc: Loc, ref: string, by: string): Movement =>
    ({ id: ++id, at: `${day(offset)}T${time}`, type, m, qty, loc, ref, by })
  const opening: [string, number][] = [['XM-001', 100], ['XM-002', 9], ['XM-003', 300], ['XM-004', 16], ['XM-005', 26], ['XM-006', 20], ['XM-007', 130], ['XM-008', 1.5]]
  const list = opening.map(([m, qty]) => add(-30, '09:00', 'adjust', m, qty, 'C', 'İlkin qalıq', 'Vüqar İsmayılov'))
  transfers().filter((t) => t.sent).forEach((t) => {
    const offset = { 'TR-2026-0005': -4, 'TR-2026-0006': -4, 'TR-2026-0008': -1 }[t.no] ?? -11
    list.push(add(offset, '10:30', 'out', t.m, -t.sent, 'C', t.no, 'Vüqar İsmayılov'))
    if (t.got) list.push(add(offset, '14:00', 'in', t.m, t.got, t.workshop, t.no, 'Kamran Əliyev'))
  })
  list.push(
    add(-5, '12:00', 'receipt', 'XM-008', 10, 'C', 'QB-2026-0001', 'Vüqar İsmayılov'),
    add(-5, '09:40', 'use', 'XM-007', -12.5, '3', 'IH-2026-0001', 'Valeh Ağayev'),
    add(-4, '10:05', 'use', 'XM-001', -10, '1', 'IH-2026-0002', 'Valeh Ağayev'),
    add(-4, '10:05', 'use', 'XM-003', -18, '1', 'IH-2026-0002', 'Valeh Ağayev'),
    add(-4, '10:05', 'use', 'XM-004', -4.6, '1', 'IH-2026-0002', 'Valeh Ağayev'),
    add(-2, '15:20', 'receipt', 'XM-002', 4, 'C', 'QB-2026-0002', 'Vüqar İsmayılov'),
  )
  return list
}

export const log = (): State['log'] => [
  { at: `${day(-1)}T18:10`, by: 'Kamran Əliyev', text: 'IH-2026-0003 istehsal hesabatı təsdiqə göndərildi' },
  { at: `${day(-1)}T17:15`, by: 'Valeh Ağayev', text: 'IH-2026-0004 düzəlişə qaytarıldı' },
  { at: `${day(-1)}T10:30`, by: 'Vüqar İsmayılov', text: 'TR-2026-0008 üzrə mal sexə göndərildi' },
  { at: `${day(-2)}T15:20`, by: 'Vüqar İsmayılov', text: 'QB-2026-0002 mal qəbulu qeydə alındı' },
  { at: `${day(-4)}T11:30`, by: 'Səbinə Abbasova', text: 'SS-2026-0002 satınalma sifarişi yaradıldı' },
]
