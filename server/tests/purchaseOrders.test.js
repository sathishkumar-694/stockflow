import jwt from 'jsonwebtoken'
import request from 'supertest'
import { beforeEach, describe, expect, it, vi } from 'vitest'

process.env.MONGODB_URI ??= 'mongodb://127.0.0.1:27017/stockflow-test?replicaSet=rs0'
process.env.JWT_SECRET ??= 'test-secret-that-is-long-enough-for-unit-tests'

const mockSession = {}

vi.mock('../src/utils/transaction.js', () => ({
  runInTransaction: vi.fn(async (work) => work(mockSession)),
}))

vi.mock('../src/models/Supplier.model.js', () => ({
  Supplier: {
    findOne: vi.fn(),
  },
}))

vi.mock('../src/models/Product.model.js', () => ({
  Product: {
    find: vi.fn(),
    findOne: vi.fn(),
    findOneAndUpdate: vi.fn(),
  },
}))

vi.mock('../src/models/PurchaseOrder.model.js', () => ({
  PurchaseOrder: {
    find: vi.fn(),
    countDocuments: vi.fn(),
    findOne: vi.fn(),
    create: vi.fn(),
    findOneAndUpdate: vi.fn(),
  },
}))

vi.mock('../src/models/StockMovement.model.js', () => ({
  StockMovement: {
    create: vi.fn(),
  },
}))

const { Supplier } = await import('../src/models/Supplier.model.js')
const { Product } = await import('../src/models/Product.model.js')
const { PurchaseOrder } = await import('../src/models/PurchaseOrder.model.js')
const { StockMovement } = await import('../src/models/StockMovement.model.js')
const { createApp } = await import('../src/app.js')
const app = createApp()

const ownerId = '507f1f77bcf86cd799439011'
const supplierId = '507f1f77bcf86cd799439022'
const productId = '507f1f77bcf86cd799439033'
const orderId = '507f1f77bcf86cd799439055'
const lineId = '507f1f77bcf86cd799439066'

function authHeader(userId = ownerId) {
  const token = jwt.sign({}, process.env.JWT_SECRET, {
    algorithm: 'HS256',
    subject: userId,
    expiresIn: '1h',
  })
  return `Bearer ${token}`
}

function mockChain(result) {
  return {
    select: vi.fn().mockReturnThis(),
    populate: vi.fn().mockReturnThis(),
    sort: vi.fn().mockReturnThis(),
    skip: vi.fn().mockReturnThis(),
    limit: vi.fn().mockReturnThis(),
    session: vi.fn().mockReturnThis(),
    lean: vi.fn().mockReturnThis(),
    exec: vi.fn().mockResolvedValue(result),
  }
}

describe('purchase orders API', () => {
  beforeEach(() => {
    vi.clearAllMocks()
  })

  it('requires authentication for purchase order endpoints', async () => {
    const response = await request(app).get('/api/v1/purchase-orders')
    expect(response.status).toBe(401)
  })

  it('creates a Pending purchase order with server-computed totalMinor and snapshots', async () => {
    Supplier.findOne.mockReturnValue(mockChain({ _id: supplierId, name: 'Acme', archivedAt: null }))
    Product.find.mockReturnValue(mockChain([
      { _id: productId, sku: 'SKU-1', name: 'Thermal Printer', archivedAt: null },
    ]))
    PurchaseOrder.create.mockResolvedValue({ _id: orderId })
    PurchaseOrder.findOne.mockReturnValue(mockChain({
      _id: orderId,
      supplierId: { _id: supplierId, name: 'Acme' },
      status: 'Pending',
      lines: [{
        _id: lineId,
        productId,
        skuSnapshot: 'SKU-1',
        nameSnapshot: 'Thermal Printer',
        quantity: 3,
        unitCostMinor: 2500,
      }],
      totalMinor: 7500,
    }))

    const response = await request(app)
      .post('/api/v1/purchase-orders')
      .set('Authorization', authHeader())
      .send({
        supplierId,
        lines: [{ productId, quantity: 3, unitCostMinor: 2500 }],
      })

    expect(response.status).toBe(201)
    expect(PurchaseOrder.create).toHaveBeenCalledWith(expect.objectContaining({
      userId: ownerId,
      createdBy: ownerId,
      totalMinor: 7500,
      lines: [expect.objectContaining({
        skuSnapshot: 'SKU-1',
        nameSnapshot: 'Thermal Printer',
        quantity: 3,
        unitCostMinor: 2500,
      })],
    }))
    expect(response.body.data.order.totalMinor).toBe(7500)
  })

  it('receives a Pending order inside a transaction and writes PurchaseOrderReceipt movements with sourceReceiptKey', async () => {
    PurchaseOrder.findOneAndUpdate.mockReturnValue(mockChain({
      _id: orderId,
      supplierId: { _id: supplierId, name: 'Acme' },
      status: 'Received',
      receivedAt: '2026-12-14T15:00:00.000Z',
      lines: [{
        _id: lineId,
        productId,
        skuSnapshot: 'SKU-1',
        nameSnapshot: 'Thermal Printer',
        quantity: 3,
        unitCostMinor: 2500,
      }],
      totalMinor: 7500,
    }))
    Product.findOne.mockReturnValue(mockChain({
      _id: productId,
      sku: 'SKU-1',
      quantity: 10,
      version: 2,
      archivedAt: null,
    }))
    Product.findOneAndUpdate.mockReturnValue(mockChain({
      _id: productId,
      quantity: 13,
      version: 3,
    }))
    StockMovement.create.mockResolvedValue([{}])

    const response = await request(app)
      .post(`/api/v1/purchase-orders/${orderId}/receive`)
      .set('Authorization', authHeader())

    expect(response.status).toBe(200)
    expect(response.body.data.order.status).toBe('Received')
    expect(StockMovement.create).toHaveBeenCalledWith([
      expect.objectContaining({
        userId: ownerId,
        actorId: ownerId,
        type: 'PurchaseOrderReceipt',
        quantity: 3,
        quantityBefore: 10,
        quantityAfter: 13,
        purchaseOrderId: orderId,
        sourceReceiptKey: `po:${orderId}:line:${lineId}`,
      }),
    ], { session: mockSession })
  })

  it('prevents double receiving (409 ORDER_ALREADY_RECEIVED) and invalid cancellation', async () => {
    PurchaseOrder.findOneAndUpdate.mockReturnValue(mockChain(null))
    PurchaseOrder.findOne.mockReturnValue(mockChain({ _id: orderId, status: 'Received' }))

    const doubleReceive = await request(app)
      .post(`/api/v1/purchase-orders/${orderId}/receive`)
      .set('Authorization', authHeader())

    expect(doubleReceive.status).toBe(409)
    expect(doubleReceive.body.error.code).toBe('ORDER_ALREADY_RECEIVED')
    expect(StockMovement.create).not.toHaveBeenCalled()

    const cancelReceived = await request(app)
      .post(`/api/v1/purchase-orders/${orderId}/cancel`)
      .set('Authorization', authHeader())

    expect(cancelReceived.status).toBe(409)
    expect(cancelReceived.body.error.code).toBe('ORDER_ALREADY_RECEIVED')
  })

  it('cancels a Pending purchase order', async () => {
    PurchaseOrder.findOneAndUpdate.mockReturnValue(mockChain({
      _id: orderId,
      supplierId: { _id: supplierId, name: 'Acme' },
      status: 'Cancelled',
      cancelledAt: '2026-12-14T15:05:00.000Z',
      lines: [],
      totalMinor: 7500,
    }))

    const response = await request(app)
      .post(`/api/v1/purchase-orders/${orderId}/cancel`)
      .set('Authorization', authHeader())

    expect(response.status).toBe(200)
    expect(response.body.data.order.status).toBe('Cancelled')
  })
})

