import { apiRequest } from '../../app/api.js'
import { buildQueryString } from '../../app/formatters.js'

export function listStockMovements(params = {}) {
  return apiRequest(`/stock-movements${buildQueryString(params)}`)
}

export function createStockMovement(payload) {
  return apiRequest('/stock-movements', { method: 'POST', body: payload })
}

