import { Router } from 'express'
import { authenticate } from '../../middleware/authenticate.js'
import { validateRequest } from '../../middleware/validateRequest.js'
import { asyncHandler } from '../../utils/asyncHandler.js'
import * as purchaseOrdersController from './purchaseOrders.controller.js'
import {
  createPurchaseOrderSchema,
  listPurchaseOrdersSchema,
  purchaseOrderIdSchema,
} from './purchaseOrders.schemas.js'

export function createPurchaseOrdersRoutes() {
  const router = Router()

  router.use(authenticate)
  router.get('/', validateRequest(listPurchaseOrdersSchema), asyncHandler(purchaseOrdersController.list))
  router.post('/', validateRequest(createPurchaseOrderSchema), asyncHandler(purchaseOrdersController.create))
  router.get('/:id', validateRequest(purchaseOrderIdSchema), asyncHandler(purchaseOrdersController.getOne))
  router.post('/:id/receive', validateRequest(purchaseOrderIdSchema), asyncHandler(purchaseOrdersController.receive))
  router.post('/:id/cancel', validateRequest(purchaseOrderIdSchema), asyncHandler(purchaseOrdersController.cancel))

  return router
}

export default createPurchaseOrdersRoutes()

