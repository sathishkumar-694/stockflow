import * as purchaseOrdersService from './purchaseOrders.service.js'

export async function list(request, response) {
  const result = await purchaseOrdersService.listPurchaseOrders({
    userId: request.auth.userId,
    ...request.validated.query,
  })
  response.status(200).json({ data: result })
}

export async function getOne(request, response) {
  const order = await purchaseOrdersService.getPurchaseOrderById({
    userId: request.auth.userId,
    orderId: request.validated.params.id,
  })
  response.status(200).json({ data: { order } })
}

export async function create(request, response) {
  const order = await purchaseOrdersService.createPurchaseOrder({
    userId: request.auth.userId,
    actorId: request.auth.userId,
    payload: request.validated.body,
  })
  response.status(201).json({ data: { order } })
}

export async function receive(request, response) {
  const order = await purchaseOrdersService.receivePurchaseOrder({
    userId: request.auth.userId,
    actorId: request.auth.userId,
    orderId: request.validated.params.id,
  })
  response.status(200).json({ data: { order } })
}

export async function cancel(request, response) {
  const order = await purchaseOrdersService.cancelPurchaseOrder({
    userId: request.auth.userId,
    orderId: request.validated.params.id,
  })
  response.status(200).json({ data: { order } })
}

