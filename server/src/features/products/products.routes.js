import { Router } from 'express'
import { authenticate } from '../../middleware/authenticate.js'
import { validateRequest } from '../../middleware/validateRequest.js'
import { asyncHandler } from '../../utils/asyncHandler.js'
import * as productsController from './products.controller.js'
import {
  createProductSchema,
  listProductsSchema,
  productIdRequestSchema,
  updateProductSchema,
} from './products.schemas.js'

export function createProductsRoutes() {
  const router = Router()

  router.use(authenticate)
  router.get('/', validateRequest(listProductsSchema), asyncHandler(productsController.list))
  router.post('/', validateRequest(createProductSchema), asyncHandler(productsController.create))
  router.get('/:id', validateRequest(productIdRequestSchema), asyncHandler(productsController.getOne))
  router.patch('/:id', validateRequest(updateProductSchema), asyncHandler(productsController.update))
  router.post('/:id/archive', validateRequest(productIdRequestSchema), asyncHandler(productsController.archive))
  router.post('/:id/restore', validateRequest(productIdRequestSchema), asyncHandler(productsController.restore))

  return router
}

export default createProductsRoutes()

