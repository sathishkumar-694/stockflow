import { z } from 'zod'
import {
  emptyObjectSchema,
  objectIdSchema,
  paginationQuerySchema,
  statusFilterSchema,
} from '../../utils/validation.js'

const optionalEmailSchema = z.union([
  z.literal(''),
  z.string().trim().email('Enter a valid email address.').max(254).transform((value) => value.toLowerCase()),
])

const supplierFieldsSchema = {
  name: z.string().trim().min(1, 'Supplier name is required.').max(160),
  email: optionalEmailSchema.optional(),
  phone: z.string().trim().max(40).optional(),
  address: z.string().trim().max(500).optional(),
  notes: z.string().trim().max(2000).optional(),
}

export const listSuppliersSchema = z.object({
  body: emptyObjectSchema,
  params: emptyObjectSchema,
  query: z.object({
    q: z.string().trim().max(160).optional(),
    status: statusFilterSchema,
    ...paginationQuerySchema,
  }).strict(),
}).strict()

export const supplierIdRequestSchema = z.object({
  body: emptyObjectSchema,
  params: z.object({
    id: objectIdSchema,
  }).strict(),
  query: emptyObjectSchema,
}).strict()

export const createSupplierSchema = z.object({
  body: z.object(supplierFieldsSchema).strict(),
  params: emptyObjectSchema,
  query: emptyObjectSchema,
}).strict()

export const updateSupplierSchema = z.object({
  body: z.object({
    name: supplierFieldsSchema.name.optional(),
    email: supplierFieldsSchema.email,
    phone: supplierFieldsSchema.phone,
    address: supplierFieldsSchema.address,
    notes: supplierFieldsSchema.notes,
  }).strict().refine((data) => Object.keys(data).length > 0, {
    message: 'Provide at least one field to update.',
  }),
  params: z.object({
    id: objectIdSchema,
  }).strict(),
  query: emptyObjectSchema,
}).strict()

