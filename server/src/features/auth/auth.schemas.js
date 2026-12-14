import { z } from 'zod'

const emailSchema = z.string().trim().email().max(254).transform((email) => email.toLowerCase())
const passwordSchema = z.string()
  .min(8)
  .max(72)
  .refine((password) => Buffer.byteLength(password, 'utf8') <= 72, {
    message: 'Password is too long.',
  })

const emptyObject = z.object({}).strict()

export const registerRequestSchema = z.object({
  body: z.object({
    name: z.string().trim().min(1).max(100),
    email: emailSchema,
    password: passwordSchema,
  }).strict(),
  params: emptyObject,
  query: emptyObject,
}).strict()

export const loginRequestSchema = z.object({
  body: z.object({
    email: emailSchema,
    password: z.string().min(1).max(72),
  }).strict(),
  params: emptyObject,
  query: emptyObject,
}).strict()

export const meRequestSchema = z.object({
  body: emptyObject,
  params: emptyObject,
  query: emptyObject,
}).strict()
