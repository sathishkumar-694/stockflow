import { z } from 'zod'
import {
  emptyObjectSchema,
  objectIdSchema,
  paginationQuerySchema,
} from '../../utils/validation.js'

const positiveIntSchema = z.number().int('Quantity must be a whole number.').min(1).max(Number.MAX_SAFE_INTEGER)
const nonNegativeIntSchema = z.number().int('Unit cost must be a whole number.').min(0).max(Number.MAX_SAFE_INTEGER)

export const listPurchaseOrdersSchema = z.object({
  body: emptyObjectSchema,
  params: emptyObjectSchema,
  query: z.object({
    status: z.enum(['Pending', 'Received', 'Cancelled', 'all']).default('all'),
    supplierId: objectIdSchema.optional(),
    ...paginationQuerySchema,
  }).strict(),
}).strict()

export const purchaseOrderIdSchema = z.object({
  body: emptyObjectSchema,
  params: z.object({
    id: objectIdSchema,
  }).strict(),
  query: emptyObjectSchema,
}).strict()

export const createPurchaseOrderSchema = z.object({
  body: z.object({
    supplierId: objectIdSchema,
    lines: z.array(z.object({
      productId: objectIdSchema,
      quantity: positiveIntSchema,
      unitCostMinor: nonNegativeIntSchema,
    }).strict()).min(1, 'Order requires at least one line item.').max(100),
  }).strict(),
  params: emptyObjectSchema,
  query: emptyObjectSchema,
}).strict()

