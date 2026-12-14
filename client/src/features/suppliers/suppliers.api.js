import { apiRequest } from '../../app/api.js'
import { buildQueryString } from '../../app/formatters.js'

export function listSuppliers(params = {}) {
  return apiRequest(`/suppliers${buildQueryString(params)}`)
}

export function createSupplier(payload) {
  return apiRequest('/suppliers', { method: 'POST', body: payload })
}

export function updateSupplier(id, payload) {
  return apiRequest(`/suppliers/${id}`, { method: 'PATCH', body: payload })
}

export function archiveSupplier(id) {
  return apiRequest(`/suppliers/${id}/archive`, { method: 'POST' })
}

export function restoreSupplier(id) {
  return apiRequest(`/suppliers/${id}/restore`, { method: 'POST' })
}

