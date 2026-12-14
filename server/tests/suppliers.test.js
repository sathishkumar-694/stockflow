import jwt from 'jsonwebtoken'
import request from 'supertest'
import { beforeEach, describe, expect, it, vi } from 'vitest'

process.env.MONGODB_URI ??= 'mongodb://127.0.0.1:27017/stockflow-test?replicaSet=rs0'
process.env.JWT_SECRET ??= 'test-secret-that-is-long-enough-for-unit-tests'

vi.mock('../src/features/suppliers/suppliers.repository.js', () => ({
  listSuppliers: vi.fn(),
  findSupplierById: vi.fn(),
  createSupplier: vi.fn(),
  updateSupplier: vi.fn(),
  setSupplierArchived: vi.fn(),
}))

const suppliersRepository = await import('../src/features/suppliers/suppliers.repository.js')
const { createApp } = await import('../src/app.js')
const app = createApp()

const ownerId = '507f1f77bcf86cd799439011'
const supplierId = '507f1f77bcf86cd799439022'

function authHeader(userId = ownerId) {
  const token = jwt.sign({}, process.env.JWT_SECRET, {
    algorithm: 'HS256',
    subject: userId,
    expiresIn: '1h',
  })
  return `Bearer ${token}`
}

describe('suppliers API', () => {
  beforeEach(() => {
    vi.clearAllMocks()
  })

  it('requires authentication on all supplier routes', async () => {
    const response = await request(app).get('/api/v1/suppliers')
    expect(response.status).toBe(401)
    expect(response.body.error.code).toBe('AUTHENTICATION_REQUIRED')
  })

  it('lists owner-scoped suppliers with query filters', async () => {
    suppliersRepository.listSuppliers.mockResolvedValue({
      items: [{ id: supplierId, name: 'Acme Supply', email: 'sales@acme.test', phone: '', address: '', notes: '', archivedAt: null }],
      pagination: { page: 1, limit: 20, total: 1, totalPages: 1 },
    })

    const response = await request(app)
      .get('/api/v1/suppliers?q=acme&status=active&page=1&limit=20')
      .set('Authorization', authHeader())

    expect(response.status).toBe(200)
    expect(suppliersRepository.listSuppliers).toHaveBeenCalledWith({
      userId: ownerId,
      q: 'acme',
      status: 'active',
      page: 1,
      limit: 20,
    })
    expect(response.body.data.items).toHaveLength(1)
  })

  it('creates a supplier for the authenticated owner and rejects invalid email', async () => {
    const badResponse = await request(app)
      .post('/api/v1/suppliers')
      .set('Authorization', authHeader())
      .send({ name: 'Acme', email: 'not-an-email' })

    expect(badResponse.status).toBe(400)
    expect(suppliersRepository.createSupplier).not.toHaveBeenCalled()

    suppliersRepository.createSupplier.mockResolvedValue({
      id: supplierId,
      name: 'Acme Supply',
      email: 'sales@acme.test',
      phone: '555-0100',
      address: '',
      notes: '',
      archivedAt: null,
    })

    const response = await request(app)
      .post('/api/v1/suppliers')
      .set('Authorization', authHeader())
      .send({ name: 'Acme Supply', email: 'SALES@ACME.TEST', phone: '555-0100' })

    expect(response.status).toBe(201)
    expect(suppliersRepository.createSupplier).toHaveBeenCalledWith({
      userId: ownerId,
      payload: {
        name: 'Acme Supply',
        email: 'sales@acme.test',
        phone: '555-0100',
      },
    })
  })

  it('returns 404 when supplier does not exist for owner', async () => {
    suppliersRepository.findSupplierById.mockResolvedValue(null)

    const response = await request(app)
      .get(`/api/v1/suppliers/${supplierId}`)
      .set('Authorization', authHeader())

    expect(response.status).toBe(404)
    expect(response.body.error.code).toBe('SUPPLIER_NOT_FOUND')
  })

  it('rejects empty PATCH body and updates valid fields', async () => {
    const emptyPatch = await request(app)
      .patch(`/api/v1/suppliers/${supplierId}`)
      .set('Authorization', authHeader())
      .send({})

    expect(emptyPatch.status).toBe(400)
    expect(suppliersRepository.updateSupplier).not.toHaveBeenCalled()

    suppliersRepository.updateSupplier.mockResolvedValue({
      id: supplierId,
      name: 'Acme Updated',
      email: '',
      phone: '',
      address: '',
      notes: '',
      archivedAt: null,
    })

    const response = await request(app)
      .patch(`/api/v1/suppliers/${supplierId}`)
      .set('Authorization', authHeader())
      .send({ name: 'Acme Updated' })

    expect(response.status).toBe(200)
    expect(suppliersRepository.updateSupplier).toHaveBeenCalledWith({
      userId: ownerId,
      supplierId,
      payload: { name: 'Acme Updated' },
    })
  })

  it('archives and restores a supplier', async () => {
    suppliersRepository.setSupplierArchived.mockResolvedValueOnce({
      id: supplierId,
      name: 'Acme',
      archivedAt: '2026-12-14T15:00:00.000Z',
    })
    suppliersRepository.setSupplierArchived.mockResolvedValueOnce({
      id: supplierId,
      name: 'Acme',
      archivedAt: null,
    })

    const archiveResponse = await request(app)
      .post(`/api/v1/suppliers/${supplierId}/archive`)
      .set('Authorization', authHeader())

    const restoreResponse = await request(app)
      .post(`/api/v1/suppliers/${supplierId}/restore`)
      .set('Authorization', authHeader())

    expect(archiveResponse.status).toBe(200)
    expect(archiveResponse.body.data.supplier.archivedAt).toBeTruthy()
    expect(restoreResponse.status).toBe(200)
    expect(restoreResponse.body.data.supplier.archivedAt).toBeNull()
  })
})

