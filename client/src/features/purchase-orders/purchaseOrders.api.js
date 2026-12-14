import { apiRequest } from '../../app/api.js'
import { buildQueryString } from '../../app/formatters.js'

export function listPurchaseOrders(params = {}) {
  return apiRequest(`/purchase-orders${buildQueryString(params)}`)
}

export function createPurchaseOrder(payload) {
  return apiRequest('/purchase-orders', { method: 'POST', body: payload })
}

export function receivePurchaseOrder(id) {
  return apiRequest(`/purchase-orders/${id}/receive`, { method: 'POST' })
}

export function cancelPurchaseOrder(id) {
  return apiRequest(`/purchase-orders/${id}/cancel`, { method: 'POST' })
}

