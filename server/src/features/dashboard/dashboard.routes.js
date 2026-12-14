import { Router } from 'express'
import { z } from 'zod'
import { authenticate } from '../../middleware/authenticate.js'
import { validateRequest } from '../../middleware/validateRequest.js'
import { asyncHandler } from '../../utils/asyncHandler.js'
import { emptyObjectSchema } from '../../utils/validation.js'
import * as dashboardController from './dashboard.controller.js'

const dashboardRequestSchema = z.object({
  body: emptyObjectSchema,
  params: emptyObjectSchema,
  query: emptyObjectSchema,
}).strict()

export function createDashboardRoutes() {
  const router = Router()

  router.use(authenticate)
  router.get('/', validateRequest(dashboardRequestSchema), asyncHandler(dashboardController.getSummary))

  return router
}

export default createDashboardRoutes()

