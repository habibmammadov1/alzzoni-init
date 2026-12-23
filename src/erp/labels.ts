import type { MovementType, OrderStatus, PlanStatus, ReportStatus } from './types'
import type { requirementStatus, purchaseStatus, stockStatus, transferStatus } from './calc'
import type { Label } from './ui'

export const PLAN: Record<PlanStatus, Label> = { draft: ['Qaralama', 'purple'], confirmed: ['Təsdiqlənib', 'green'], cancelled: ['Ləğv edilib', 'red'] }
export const ORDER: Record<OrderStatus, Label> = { planned: ['Başlamayıb', 'blue'], running: ['İstehsalda', 'yellow'], done: ['Tamamlanıb', 'green'], cancelled: ['Ləğv edilib', 'red'] }
export const REPORT: Record<ReportStatus, Label> = { pending: ['Təsdiq gözləyir', 'yellow'], approved: ['Təsdiqlənib', 'green'], rejected: ['İmtina edilib', 'red'], correction: ['Düzəliş tələb olunur', 'purple'] }
export const REQUIREMENT: Record<ReturnType<typeof requirementStatus>, Label> = { open: ['Sifariş edilməyib', 'red'], part: ['Qismən sifariş', 'yellow'], ordered: ['Sifariş edilib', 'blue'], done: ['Qəbul edilib', 'green'] }
export const PURCHASE: Record<ReturnType<typeof purchaseStatus>, Label> = { waiting: ['Gözlənilir', 'blue'], partial: ['Qismən qəbul', 'yellow'], received: ['Qəbul edilib', 'green'] }
export const TRANSFER: Record<ReturnType<typeof transferStatus>, Label> = { asked: ['Tələb olunub', 'yellow'], transit: ['Yolda', 'blue'], part: ['Qismən verilib', 'yellow'], done: ['Tamamlanıb', 'green'] }
export const STOCK: Record<ReturnType<typeof stockStatus>, Label> = { ok: ['Kifayətdir', 'green'], low: ['Minimumdan az', 'yellow'], none: ['Yoxdur', 'red'] }
export const MOVEMENT: Record<MovementType, Label> = {
  receipt: ['Mal qəbulu', 'green'], out: ['Transfer: çıxış', 'yellow'], in: ['Transfer: giriş', 'blue'],
  use: ['İstehsal sərfiyyatı', 'purple'], product: ['Hazır məhsul', 'green'], adjust: ['Düzəliş', 'red'],
}
