import { Router } from 'express'
import { authenticate } from '../../middleware/authenticate.js'
import { validateRequest } from '../../middleware/validateRequest.js'
import { asyncHandler } from '../../utils/asyncHandler.js'
import * as suppliersController from './suppliers.controller.js'
import {
  createSupplierSchema,
  listSuppliersSchema,
  supplierIdRequestSchema,
  updateSupplierSchema,
} from './suppliers.schemas.js'

export function createSuppliersRoutes() {
  const router = Router()

  router.use(authenticate)
  router.get('/', validateRequest(listSuppliersSchema), asyncHandler(suppliersController.list))
  router.post('/', validateRequest(createSupplierSchema), asyncHandler(suppliersController.create))
  router.get('/:id', validateRequest(supplierIdRequestSchema), asyncHandler(suppliersController.getOne))
  router.patch('/:id', validateRequest(updateSupplierSchema), asyncHandler(suppliersController.update))
  router.post('/:id/archive', validateRequest(supplierIdRequestSchema), asyncHandler(suppliersController.archive))
  router.post('/:id/restore', validateRequest(supplierIdRequestSchema), asyncHandler(suppliersController.restore))

  return router
}

export default createSuppliersRoutes()

