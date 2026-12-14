import { AppError } from '../../utils/AppError.js'
import * as productsRepository from './products.repository.js'

async function assertValidSupplier({ userId, supplierId }) {
  if (!supplierId) return
  const supplier = await productsRepository.findSupplierForProduct({ userId, supplierId })
  if (!supplier) {
    throw new AppError(404, 'SUPPLIER_NOT_FOUND', 'Selected supplier could not be found.')
  }
  if (supplier.archivedAt) {
    throw new AppError(409, 'SUPPLIER_ARCHIVED', 'Cannot assign an archived supplier to a product.')
  }
}

export function listProducts(params) {
  return productsRepository.listProducts(params)
}

export async function getProductById({ userId, productId }) {
  const product = await productsRepository.findProductById({ userId, productId })
  if (!product) {
    throw new AppError(404, 'PRODUCT_NOT_FOUND', 'Product could not be found.')
  }
  return product
}

export async function createProduct({ userId, payload }) {
  await assertValidSupplier({ userId, supplierId: payload.supplierId })

  try {
    return await productsRepository.createProduct({ userId, payload })
  } catch (error) {
    if (error?.code === 11000) {
      throw new AppError(409, 'DUPLICATE_SKU', 'A product with this SKU already exists.')
    }
    throw error
  }
}

export async function updateProduct({ userId, productId, payload }) {
  const { version: expectedVersion, ...updates } = payload
  if (updates.supplierId !== undefined) {
    await assertValidSupplier({ userId, supplierId: updates.supplierId })
  }

  let updated
  try {
    updated = await productsRepository.updateProduct({
      userId,
      productId,
      payload: updates,
      expectedVersion,
    })
  } catch (error) {
    if (error?.code === 11000) {
      throw new AppError(409, 'DUPLICATE_SKU', 'A product with this SKU already exists.')
    }
    throw error
  }

  if (!updated) {
    if (expectedVersion !== undefined) {
      const existing = await productsRepository.findProductById({ userId, productId })
      if (existing) {
        throw new AppError(409, 'VERSION_CONFLICT', 'This product was modified elsewhere. Refresh and try again.')
      }
    }
    throw new AppError(404, 'PRODUCT_NOT_FOUND', 'Product could not be found.')
  }

  return updated
}

export async function archiveProduct({ userId, productId }) {
  const product = await productsRepository.setProductArchived({
    userId,
    productId,
    archivedAt: new Date(),
  })
  if (!product) {
    throw new AppError(404, 'PRODUCT_NOT_FOUND', 'Product could not be found.')
  }
  return product
}

export async function restoreProduct({ userId, productId }) {
  const product = await productsRepository.setProductArchived({
    userId,
    productId,
    archivedAt: null,
  })
  if (!product) {
    throw new AppError(404, 'PRODUCT_NOT_FOUND', 'Product could not be found.')
  }
  return product
}

