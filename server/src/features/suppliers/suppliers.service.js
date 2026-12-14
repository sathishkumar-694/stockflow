import { AppError } from '../../utils/AppError.js'
import * as suppliersRepository from './suppliers.repository.js'

export function listSuppliers(params) {
  return suppliersRepository.listSuppliers(params)
}

export async function getSupplierById({ userId, supplierId }) {
  const supplier = await suppliersRepository.findSupplierById({ userId, supplierId })
  if (!supplier) {
    throw new AppError(404, 'SUPPLIER_NOT_FOUND', 'Supplier could not be found.')
  }
  return supplier
}

export function createSupplier({ userId, payload }) {
  return suppliersRepository.createSupplier({ userId, payload })
}

export async function updateSupplier({ userId, supplierId, payload }) {
  const supplier = await suppliersRepository.updateSupplier({ userId, supplierId, payload })
  if (!supplier) {
    throw new AppError(404, 'SUPPLIER_NOT_FOUND', 'Supplier could not be found.')
  }
  return supplier
}

export async function archiveSupplier({ userId, supplierId }) {
  const supplier = await suppliersRepository.setSupplierArchived({
    userId,
    supplierId,
    archivedAt: new Date(),
  })
  if (!supplier) {
    throw new AppError(404, 'SUPPLIER_NOT_FOUND', 'Supplier could not be found.')
  }
  return supplier
}

export async function restoreSupplier({ userId, supplierId }) {
  const supplier = await suppliersRepository.setSupplierArchived({
    userId,
    supplierId,
    archivedAt: null,
  })
  if (!supplier) {
    throw new AppError(404, 'SUPPLIER_NOT_FOUND', 'Supplier could not be found.')
  }
  return supplier
}

