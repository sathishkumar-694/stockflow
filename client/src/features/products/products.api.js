import { apiRequest } from '../../app/api.js'
import { buildQueryString } from '../../app/formatters.js'

export function listProducts(params = {}) {
  return apiRequest(`/products${buildQueryString(params)}`)
}

export function createProduct(payload) {
  return apiRequest('/products', { method: 'POST', body: payload })
}

export function updateProduct(id, payload) {
  return apiRequest(`/products/${id}`, { method: 'PATCH', body: payload })
}

export function archiveProduct(id) {
  return apiRequest(`/products/${id}/archive`, { method: 'POST' })
}

export function restoreProduct(id) {
  return apiRequest(`/products/${id}/restore`, { method: 'POST' })
}

