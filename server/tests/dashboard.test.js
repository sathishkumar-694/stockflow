import jwt from 'jsonwebtoken'
import request from 'supertest'
import { beforeEach, describe, expect, it, vi } from 'vitest'

process.env.MONGODB_URI ??= 'mongodb://127.0.0.1:27017/stockflow-test?replicaSet=rs0'
process.env.JWT_SECRET ??= 'test-secret-that-is-long-enough-for-unit-tests'

vi.mock('../src/features/dashboard/dashboard.repository.js', () => ({
  getDashboardSummary: vi.fn(),
}))

const dashboardRepository = await import('../src/features/dashboard/dashboard.repository.js')
const { createApp } = await import('../src/app.js')
const app = createApp()

const ownerId = '507f1f77bcf86cd799439011'

function authHeader(userId = ownerId) {
  const token = jwt.sign({}, process.env.JWT_SECRET, {
    algorithm: 'HS256',
    subject: userId,
    expiresIn: '1h',
  })
  return `Bearer ${token}`
}

describe('dashboard API', () => {
  beforeEach(() => {
    vi.clearAllMocks()
  })

  it('requires authentication', async () => {
    const response = await request(app).get('/api/v1/dashboard')
    expect(response.status).toBe(401)
  })

  it('returns owner-scoped dashboard summary', async () => {
    dashboardRepository.getDashboardSummary.mockResolvedValue({
      metrics: {
        activeProducts: 4,
        lowStockCount: 1,
        activeSuppliers: 2,
        pendingOrders: 1,
        totalUnits: 25,
        totalValueMinor: 50000,
      },
      lowStockItems: [{ id: 'p1', sku: 'SKU-1', name: 'Scanner', quantity: 1, reorderLevel: 5 }],
      recentMovements: [],
    })

    const response = await request(app)
      .get('/api/v1/dashboard')
      .set('Authorization', authHeader())

    expect(response.status).toBe(200)
    expect(dashboardRepository.getDashboardSummary).toHaveBeenCalledWith({ userId: ownerId })
    expect(response.body.data.metrics.totalValueMinor).toBe(50000)
  })
})

