export type WorkshopId = '1' | '2' | '3' | '4'
/** C: central warehouse, F: finished goods, 1-4: the workshops' own stores. */
export type Loc = 'C' | 'F' | WorkshopId

export type Material = { code: string; name: string; unit: string; price: number; min: number; supplier: string }
export type Product = { code: string; name: string; unit: string }
export type Supplier = { code: string; name: string; phone: string; days: number }
export type Workshop = { code: WorkshopId; name: string; head: string }
export type Warehouse = { code: Loc; name: string }
export type Unit = { code: string; name: string }

export type BomLine = { m: string; qty: number; waste: number; workshop: WorkshopId }
export type Bom = { product: string; version: number; from: string; lines: BomLine[] }

export type SalesOrder = { no: string; customer: string; date: string; due: string; lines: { product: string; qty: number }[] }

/** `from` is the workshop in the BOM, `to` is the one chosen for this plan. */
export type Stage = { from: WorkshopId; to: WorkshopId }
export type PlanLine = { order: string; product: string; qty: number; bom: number; stages: Stage[] }
export type PlanStatus = 'draft' | 'confirmed' | 'cancelled'
export type Plan = { no: string; created: string; start: string; end: string; status: PlanStatus; lines: PlanLine[] }

export type OrderStatus = 'planned' | 'running' | 'done' | 'cancelled'
export type ProductionOrder = {
  no: string; plan: string; order: string; product: string; bom: number; stage: WorkshopId; workshop: WorkshopId
  /** The last stage puts the product into the finished goods store. */
  last: boolean
  qty: number; start: string; end: string; status: OrderStatus
}

export type ReportStatus = 'pending' | 'approved' | 'rejected' | 'correction'
export type ReportMaterial = { m: string; norm: number; actual: number }
export type Report = {
  no: string; po: string; date: string; shift: string; operator: string; qty: number; defect: number; waste: number
  note: string; materials: ReportMaterial[]; status: ReportStatus; submitted: string
  history: { at: string; by: string; text: string }[]
}

export type Requirement = {
  no: string; plan: string; m: string; qty: number; received: number; supplier: string; due: string; note: string
  history: { at: string; by: string; text: string }[]
}
export type PurchaseOrder = {
  no: string; date: string; supplier: string; due: string
  lines: { req: string; m: string; qty: number; price: number; got: number }[]
}
export type Receipt = {
  no: string; date: string; po: string; invoice: string; note: string; by: string
  lines: { m: string; qty: number; price: number }[]
}
export type Excess = { id: number; receipt: string; m: string; qty: number; status: 'pending' | 'accepted' | 'returned' }

export type Transfer = {
  no: string; date: string; plan: string; workshop: WorkshopId; m: string; qty: number; sent: number; got: number; due: string
}

export type MovementType = 'receipt' | 'out' | 'in' | 'use' | 'product' | 'adjust'
/** `m` is a material or a product code; `qty` is signed. Stock is always the sum of the movements. */
export type Movement = { id: number; at: string; type: MovementType; m: string; qty: number; loc: Loc; ref: string; by: string }

export const MODULES = {
  planning: 'Planlaşdırma və BOM',
  mrp: 'MRP hesablaması',
  procurement: 'Satınalma',
  warehouse: 'Anbar',
  workshops: 'Sexlər və istehsal',
  approval: 'İstehsal təsdiqi',
  reports: 'Panel və hesabatlar',
  settings: 'Sorğu kitabçaları',
}
export type Module = keyof typeof MODULES
export type Role = { name: string; modules: Module[] }

export type State = {
  materials: Material[]; products: Product[]; suppliers: Supplier[]; workshops: Workshop[]; warehouses: Warehouse[]; units: Unit[]
  roles: Role[]
  prefs: { pageSize: number; soonDays: number }
  boms: Bom[]; sales: SalesOrder[]; plans: Plan[]; orders: ProductionOrder[]; reports: Report[]
  requirements: Requirement[]; purchases: PurchaseOrder[]; receipts: Receipt[]; excess: Excess[]
  transfers: Transfer[]; movements: Movement[]
  log: { at: string; by: string; text: string }[]
}
