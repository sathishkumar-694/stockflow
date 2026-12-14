import mongoose from 'mongoose'
import { z } from 'zod'

export const emptyObjectSchema = z.object({}).strict()

export const objectIdSchema = z.string().trim().refine(
  (value) => mongoose.Types.ObjectId.isValid(value),
  { message: 'Identifier is invalid.' },
)

export const statusFilterSchema = z.enum(['active', 'archived', 'all']).default('active')

export const paginationQuerySchema = {
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(100).default(20),
}

export function escapeRegex(value) {
  return value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
}

export function buildStatusFilter(status) {
  if (status === 'active') return { archivedAt: null }
  if (status === 'archived') return { archivedAt: { $ne: null } }
  return {}
}

export function buildPaginationMeta({ page, limit, total }) {
  return {
    page,
    limit,
    total,
    totalPages: Math.max(1, Math.ceil(total / limit)),
  }
}

