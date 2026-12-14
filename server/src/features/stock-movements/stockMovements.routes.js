import { Router } from 'express'
import { authenticate } from '../../middleware/authenticate.js'
import { validateRequest } from '../../middleware/validateRequest.js'
import { asyncHandler } from '../../utils/asyncHandler.js'
import * as stockMovementsController from './stockMovements.controller.js'
import {
  createStockMovementSchema,
  listStockMovementsSchema,
} from './stockMovements.schemas.js'

export function createStockMovementsRoutes() {
  const router = Router()

  router.use(authenticate)
  router.get('/', validateRequest(listStockMovementsSchema), asyncHandler(stockMovementsController.list))
  router.post('/', validateRequest(createStockMovementSchema), asyncHandler(stockMovementsController.create))

  return router
}

export default createStockMovementsRoutes()

