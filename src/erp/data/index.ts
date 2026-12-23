import type { State } from '../types'
import { boms, master } from './master'
import { orders, plans, reports, sales } from './planning'
import { excess, log, movements, purchases, receipts, requirements, transfers } from './supply'

/** Sample data. Dates are counted from the day it is first opened. */
export const seed = (): State => ({
  ...master(), boms: boms(), sales: sales(), plans: plans(), orders: orders(), reports: reports(),
  requirements: requirements(), purchases: purchases(), receipts: receipts(), excess: excess(),
  transfers: transfers(), movements: movements(), log: log(),
})
