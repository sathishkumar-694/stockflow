import jwt from 'jsonwebtoken'
import request from 'supertest'
import { beforeEach, describe, expect, it, vi } from 'vitest'

process.env.MONGODB_URI ??= 'mongodb://127.0.0.1:27017/stockflow-test?replicaSet=rs0'
process.env.JWT_SECRET ??= 'test-secret-that-is-long-enough-for-unit-tests'

const mockSession = {}

vi.mock('../src/utils/transaction.js', () => ({
  runInTransaction: vi.fn(async (work) => work(mockSession)),
}))

vi.mock('../src/models/Product.model.js', () => ({
  Product: {
    findOne: vi.fn(),
    findOneAndUpdate: vi.fn(),
  },
}))

vi.mock('../src/models/StockMovement.model.js', () => ({
  StockMovement: {
    find: vi.fn(),
    countDocuments: vi.fn(),
    create: vi.fn(),
    findById: vi.fn(),
  },
}))

const { Product } = await import('../src/models/Product.model.js')
const { StockMovement } = await import('../src/models/StockMovement.model.js')
const { createApp } = await import('../src/app.js')
const app = createApp()

const ownerId = '507f1f77bcf86cd799439011'
const productId = '507f1f77bcf86cd799439033'
const movementId = '507f1f77bcf86cd799439044'

function authHeader(userId = ownerId) {
  const token = jwt.sign({}, process.env.JWT_SECRET, {
    algorithm: 'HS256',
    subject: userId,
    expiresIn: '1h',
  })
  return `Bearer ${token}`
}

function mockFindChain(result) {
  return {
    populate: vi.fn().mockReturnThis(),
    sort: vi.fn().mockReturnThis(),
    skip: vi.fn().mockReturnThis(),
    limit: vi.fn().mockReturnThis(),
    session: vi.fn().mockReturnThis(),
    lean: vi.fn().mockReturnThis(),
    exec: vi.fn().mockResolvedValue(result),
  }
}

describe('stock movements API', () => {
  beforeEach(() => {
    vi.clearAllMocks()
  })

  it('requires authentication for stock movement endpoints', async () => {
    const response = await request(app).get('/api/v1/stock-movements')
    expect(response.status).toBe(401)
  })

  it('lists owner-scoped movement history', async () => {
    StockMovement.find.mockReturnValue(mockFindChain([{
      _id: movementId,
      productId: { _id: productId, sku: 'SKU-1', name: 'Scanner' },
      type: 'StockIn',
      quantity: 5,
      quantityBefore: 2,
      quantityAfter: 7,
      reason: 'Restock',
      note: '',
      createdAt: '2026-12-14T15:00:00.000Z',
    }]))
    StockMovement.countDocuments.mockReturnValue({ exec: vi.fn().mockResolvedValue(1) })

    const response = await request(app)
      .get('/api/v1/stock-movements?type=StockIn')
      .set('Authorization', authHeader())

    expect(response.status).toBe(200)
    expect(StockMovement.find).toHaveBeenCalledWith({ userId: ownerId, type: 'StockIn' })
    expect(response.body.data.items[0].quantityAfter).toBe(7)
  })

  it('records StockIn inside a transaction and updates product version & quantity', async () => {
    Product.findOne.mockReturnValue({
      session: vi.fn().mockReturnThis(),
      exec: vi.fn().mockResolvedValue({
        _id: productId,
        sku: 'SKU-1',
        name: 'Scanner',
        quantity: 10,
        reorderLevel: 3,
        version: 1,
        archivedAt: null,
      }),
    })
    Product.findOneAndUpdate.mockReturnValue({
      exec: vi.fn().mockResolvedValue({
        _id: productId,
        sku: 'SKU-1',
        name: 'Scanner',
        quantity: 14,
        reorderLevel: 3,
        version: 2,
      }),
    })
    StockMovement.create.mockResolvedValue([{ _id: movementId }])
    StockMovement.findById.mockReturnValue(mockFindChain({
      _id: movementId,
      productId: { _id: productId, sku: 'SKU-1', name: 'Scanner' },
      type: 'StockIn',
      quantity: 4,
      quantityBefore: 10,
      quantityAfter: 14,
      reason: 'Count adjustment',
      note: 'Shelf B',
    }))

    const response = await request(app)
      .post('/api/v1/stock-movements')
      .set('Authorization', authHeader())
      .send({
        productId,
        type: 'StockIn',
        quantity: 4,
        reason: 'Count adjustment',
        note: 'Shelf B',
        expectedVersion: 1,
      })

    expect(response.status).toBe(201)
    expect(response.body.data.product.quantity).toBe(14)
    expect(response.body.data.product.version).toBe(2)
    expect(response.body.data.movement.quantityBefore).toBe(10)
    expect(response.body.data.movement.quantityAfter).toBe(14)
    expect(StockMovement.create).toHaveBeenCalledWith([
      expect.objectContaining({
        userId: ownerId,
        actorId: ownerId,
        type: 'StockIn',
        quantity: 4,
        quantityBefore: 10,
        quantityAfter: 14,
      }),
    ], { session: mockSession })
  })

  it('rejects StockOut when stock is insufficient (409 INSUFFICIENT_STOCK)', async () => {
    Product.findOne.mockReturnValue({
      session: vi.fn().mockReturnThis(),
      exec: vi.fn().mockResolvedValue({
        _id: productId,
        quantity: 2,
        version: 0,
        archivedAt: null,
      }),
    })

    const response = await request(app)
      .post('/api/v1/stock-movements')
      .set('Authorization', authHeader())
      .send({
        productId,
        type: 'StockOut',
        quantity: 5,
        reason: 'Order fulfillment',
      })

    expect(response.status).toBe(409)
    expect(response.body.error.code).toBe('INSUFFICIENT_STOCK')
    expect(Product.findOneAndUpdate).not.toHaveBeenCalled()
    expect(StockMovement.create).not.toHaveBeenCalled()
  })

  it('rejects adjustments on archived or missing products', async () => {
    Product.findOne.mockReturnValue({
      session: vi.fn().mockReturnThis(),
      exec: vi.fn().mockResolvedValue({
        _id: productId,
        quantity: 5,
        version: 0,
        archivedAt: '2026-12-14T00:00:00.000Z',
      }),
    })

    const archivedResponse = await request(app)
      .post('/api/v1/stock-movements')
      .set('Authorization', authHeader())
      .send({
        productId,
        type: 'StockIn',
        quantity: 1,
        reason: 'Found item',
      })

    expect(archivedResponse.status).toBe(409)
    expect(archivedResponse.body.error.code).toBe('PRODUCT_ARCHIVED')
  })
})

