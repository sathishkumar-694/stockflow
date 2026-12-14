import { z } from 'zod'
import {
  emptyObjectSchema,
  objectIdSchema,
  paginationQuerySchema,
  statusFilterSchema,
} from '../../utils/validation.js'

const skuSchema = z.string().trim().min(1, 'SKU is required.').max(64).transform((value) => value.toUpperCase())
const nonNegativeIntSchema = z.number().int('Must be a whole number.').min(0).max(Number.MAX_SAFE_INTEGER)
const optionalSupplierIdSchema = z.union([z.null(), z.literal(''), objectIdSchema])
  .transform((value) => (value === '' ? null : value))

export const listProductsSchema = z.object({
  body: emptyObjectSchema,
  params: emptyObjectSchema,
  query: z.object({
    q: z.string().trim().max(160).optional(),
    category: z.string().trim().max(100).optional(),
    supplierId: objectIdSchema.optional(),
    lowStock: z.enum(['true', 'false']).optional().transform((value) => value === 'true'),
    status: statusFilterSchema,
    ...paginationQuerySchema,
  }).strict(),
}).strict()

export const productIdRequestSchema = z.object({
  body: emptyObjectSchema,
  params: z.object({
    id: objectIdSchema,
  }).strict(),
  query: emptyObjectSchema,
}).strict()

export const createProductSchema = z.object({
  body: z.object({
    sku: skuSchema,
    name: z.string().trim().min(1, 'Product name is required.').max(160),
    category: z.string().trim().min(1, 'Category is required.').max(100),
    unitPriceMinor: nonNegativeIntSchema,
    quantity: nonNegativeIntSchema.default(0),
    reorderLevel: nonNegativeIntSchema.default(0),
    supplierId: optionalSupplierIdSchema.optional().default(null),
  }).strict(),
  params: emptyObjectSchema,
  query: emptyObjectSchema,
}).strict()

export const updateProductSchema = z.object({
  body: z.object({
    sku: skuSchema.optional(),
    name: z.string().trim().min(1, 'Product name is required.').max(160).optional(),
    category: z.string().trim().min(1, 'Category is required.').max(100).optional(),
    unitPriceMinor: nonNegativeIntSchema.optional(),
    reorderLevel: nonNegativeIntSchema.optional(),
    supplierId: optionalSupplierIdSchema.optional(),
    version: nonNegativeIntSchema.optional(),
  }).strict().refine((data) => {
    const keys = Object.keys(data).filter((key) => key !== 'version')
    return keys.length > 0
  }, {
    message: 'Provide at least one product field to update.',
  }),
  params: z.object({
    id: objectIdSchema,
  }).strict(),
  query: emptyObjectSchema,
}).strict()

