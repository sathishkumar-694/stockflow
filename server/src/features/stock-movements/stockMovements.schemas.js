import { z } from 'zod'
import {
  emptyObjectSchema,
  objectIdSchema,
  paginationQuerySchema,
} from '../../utils/validation.js'

const positiveIntSchema = z.number().int('Quantity must be a whole number.').min(1).max(Number.MAX_SAFE_INTEGER)
const nonNegativeIntSchema = z.number().int().min(0).max(Number.MAX_SAFE_INTEGER)

export const listStockMovementsSchema = z.object({
  body: emptyObjectSchema,
  params: emptyObjectSchema,
  query: z.object({
    productId: objectIdSchema.optional(),
    type: z.enum(['StockIn', 'StockOut', 'PurchaseOrderReceipt', 'all']).default('all'),
    ...paginationQuerySchema,
  }).strict(),
}).strict()

export const createStockMovementSchema = z.object({
  body: z.object({
    productId: objectIdSchema,
    type: z.enum(['StockIn', 'StockOut']),
    quantity: positiveIntSchema,
    reason: z.string().trim().min(1, 'Reason is required.').max(160),
    note: z.string().trim().max(2000).optional(),
    expectedVersion: nonNegativeIntSchema.optional(),
  }).strict(),
  params: emptyObjectSchema,
  query: emptyObjectSchema,
}).strict()

