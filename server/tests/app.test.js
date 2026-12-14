import jwt from 'jsonwebtoken'
import request from 'supertest'
import { describe, expect, it } from 'vitest'

process.env.MONGODB_URI ??= 'mongodb://127.0.0.1:27017/stockflow-test?replicaSet=rs0'
process.env.JWT_SECRET ??= 'test-secret-that-is-long-enough-for-unit-tests'

const { createApp } = await import('../src/app.js')
const app = createApp()

function authHeader() {
  const token = jwt.sign({}, process.env.JWT_SECRET, {
    algorithm: 'HS256',
    subject: '507f1f77bcf86cd799439011',
    expiresIn: '1h',
  })
  return `Bearer ${token}`
}

describe('API error handling and parameter validation', () => {
  it('returns 404 NOT_FOUND for unknown routes', async () => {
    const response = await request(app).get('/api/v1/unknown-endpoint')
    expect(response.status).toBe(404)
    expect(response.body.error.code).toBe('NOT_FOUND')
  })

  it('returns 400 INVALID_JSON on malformed JSON payload', async () => {
    const response = await request(app)
      .post('/api/v1/auth/login')
      .set('Content-Type', 'application/json')
      .send('{"email":')

    expect(response.status).toBe(400)
    expect(response.body.error.code).toBe('INVALID_JSON')
  })

  it('rejects invalid ObjectId route parameters across domain endpoints', async () => {
    const header = authHeader()
    const [supplierRes, productRes, orderRes] = await Promise.all([
      request(app).get('/api/v1/suppliers/not-an-id').set('Authorization', header),
      request(app).get('/api/v1/products/not-an-id').set('Authorization', header),
      request(app).get('/api/v1/purchase-orders/not-an-id').set('Authorization', header),
    ])

    expect(supplierRes.status).toBe(400)
    expect(productRes.status).toBe(400)
    expect(orderRes.status).toBe(400)
    expect(supplierRes.body.error.code).toBe('INVALID_REQUEST')
  })
})

