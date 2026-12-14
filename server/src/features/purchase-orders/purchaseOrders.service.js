import { AppError } from '../../utils/AppError.js'
import * as purchaseOrdersRepository from './purchaseOrders.repository.js'

export function listPurchaseOrders(params) {
  return purchaseOrdersRepository.listPurchaseOrders(params)
}

export async function getPurchaseOrderById({ userId, orderId }) {
  const order = await purchaseOrdersRepository.findPurchaseOrderById({ userId, orderId })
  if (!order) {
    throw new AppError(404, 'PURCHASE_ORDER_NOT_FOUND', 'Purchase order could not be found.')
  }
  return order
}

export function createPurchaseOrder({ userId, actorId, payload }) {
  return purchaseOrdersRepository.createPurchaseOrder({
    userId,
    actorId,
    ...payload,
  })
}

export function receivePurchaseOrder({ userId, actorId, orderId }) {
  return purchaseOrdersRepository.receivePurchaseOrder({ userId, actorId, orderId })
}

export function cancelPurchaseOrder({ userId, orderId }) {
  return purchaseOrdersRepository.cancelPurchaseOrder({ userId, orderId })
}

