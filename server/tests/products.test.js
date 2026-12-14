import jwt from 'jsonwebtoken'
import request from 'supertest'
import { beforeEach, describe, expect, it, vi } from 'vitest'

process.env.MONGODB_URI ??= 'mongodb://127.0.0.1:27017/stockflow-test?replicaSet=rs0'
process.env.JWT_SECRET ??= 'test-secret-that-is-long-enough-for-unit-tests'

vi.mock('../src/features/products/products.repository.js', () => ({
  findSupplierForProduct: vi.fn(),
  listProducts: vi.fn(),
  findProductById: vi.fn(),
  createProduct: vi.fn(),
  updateProduct: vi.fn(),
  setProductArchived: vi.fn(),
}))

const productsRepository = await import('../src/features/products/products.repository.js')
const { createApp } = await import('../src/app.js')
const app = createApp()

const ownerId = '507f1f77bcf86cd799439011'
const productId = '507f1f77bcf86cd799439033'
const supplierId = '507f1f77bcf86cd799439022'

function authHeader(userId = ownerId) {
  const token = jwt.sign({}, process.env.JWT_SECRET, {
    algorithm: 'HS256',
    subject: userId,
    expiresIn: '1h',
  })
  return `Bearer ${token}`
}

describe('products API', () => {
  beforeEach(() => {
    vi.clearAllMocks()
  })

  it('requires authentication for product routes', async () => {
    const response = await request(app).get('/api/v1/products')
    expect(response.status).toBe(401)
  })

  it('lists owner-scoped products with lowStock and category filters', async () => {
    productsRepository.listProducts.mockResolvedValue({
      items: [{
        id: productId,
        sku: 'SKU-001',
        name: 'Thermal Printer',
        category: 'Hardware',
        unitPriceMinor: 12999,
        quantity: 2,
        reorderLevel: 5,
        isLowStock: true,
        version: 0,
        archivedAt: null,
      }],
      categories: ['Hardware'],
      pagination: { page: 1, limit: 20, total: 1, totalPages: 1 },
    })

    const response = await request(app)
      .get('/api/v1/products?lowStock=true&category=Hardware')
      .set('Authorization', authHeader())

    expect(response.status).toBe(200)
    expect(productsRepository.listProducts).toHaveBeenCalledWith({
      userId: ownerId,
      lowStock: true,
      category: 'Hardware',
      status: 'active',
      page: 1,
      limit: 20,
    })
    expect(response.body.data.items[0].isLowStock).toBe(true)
  })

  it('validates supplier ownership and active status before creating a product', async () => {
    productsRepository.findSupplierForProduct.mockResolvedValue(null)
    const missingSupplier = await request(app)
      .post('/api/v1/products')
      .set('Authorization', authHeader())
      .send({
        sku: 'sku-01',
        name: 'Label Roll',
        category: 'Supplies',
        unitPriceMinor: 500,
        supplierId,
      })

    expect(missingSupplier.status).toBe(404)
    expect(missingSupplier.body.error.code).toBe('SUPPLIER_NOT_FOUND')

    productsRepository.findSupplierForProduct.mockResolvedValue({
      _id: supplierId,
      name: 'Acme',
      archivedAt: '2026-12-14T00:00:00.000Z',
    })
    const archivedSupplier = await request(app)
      .post('/api/v1/products')
      .set('Authorization', authHeader())
      .send({
        sku: 'sku-01',
        name: 'Label Roll',
        category: 'Supplies',
        unitPriceMinor: 500,
        supplierId,
      })

    expect(archivedSupplier.status).toBe(409)
    expect(archivedSupplier.body.error.code).toBe('SUPPLIER_ARCHIVED')
  })

  it('maps duplicate owner SKU errors to 409 DUPLICATE_SKU and uppercases SKU', async () => {
    const duplicateError = new Error('Duplicate key')
    duplicateError.code = 11000
    productsRepository.createProduct.mockRejectedValue(duplicateError)

    const response = await request(app)
      .post('/api/v1/products')
      .set('Authorization', authHeader())
      .send({
        sku: 'sku-01',
        name: 'Label Roll',
        category: 'Supplies',
        unitPriceMinor: 500,
      })

    expect(response.status).toBe(409)
    expect(response.body.error.code).toBe('DUPLICATE_SKU')
    expect(productsRepository.createProduct).toHaveBeenCalledWith({
      userId: ownerId,
      payload: expect.objectContaining({ sku: 'SKU-01' }),
    })
  })

  it('rejects direct quantity edits via PATCH and detects version conflicts', async () => {
    const quantityPatch = await request(app)
      .patch(`/api/v1/products/${productId}`)
      .set('Authorization', authHeader())
      .send({ quantity: 99 })

    expect(quantityPatch.status).toBe(400)

    productsRepository.updateProduct.mockResolvedValue(null)
    productsRepository.findProductById.mockResolvedValue({ id: productId, version: 3 })

    const conflictResponse = await request(app)
      .patch(`/api/v1/products/${productId}`)
      .set('Authorization', authHeader())
      .send({ name: 'Updated Name', version: 2 })

    expect(conflictResponse.status).toBe(409)
    expect(conflictResponse.body.error.code).toBe('VERSION_CONFLICT')
  })

  it('archives and restores a product', async () => {
    productsRepository.setProductArchived.mockResolvedValueOnce({ id: productId, archivedAt: '2026-12-14T15:00:00.000Z' })
    productsRepository.setProductArchived.mockResolvedValueOnce({ id: productId, archivedAt: null })

    const archiveResponse = await request(app)
      .post(`/api/v1/products/${productId}/archive`)
      .set('Authorization', authHeader())
    const restoreResponse = await request(app)
      .post(`/api/v1/products/${productId}/restore`)
      .set('Authorization', authHeader())

    expect(archiveResponse.status).toBe(200)
    expect(restoreResponse.status).toBe(200)
  })
})

