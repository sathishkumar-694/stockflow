import bcrypt from 'bcryptjs'
import jwt from 'jsonwebtoken'
import request from 'supertest'
import { beforeEach, describe, expect, it, vi } from 'vitest'

process.env.MONGODB_URI ??= 'mongodb://127.0.0.1:27017/stockflow-test?replicaSet=rs0'
process.env.JWT_SECRET ??= 'test-secret-that-is-long-enough-for-unit-tests'

vi.mock('../src/features/auth/auth.repository.js', () => ({
  createUser: vi.fn(),
  findUserByEmail: vi.fn(),
  findPublicUserById: vi.fn(),
}))

const authRepository = await import('../src/features/auth/auth.repository.js')
const { createApp } = await import('../src/app.js')
const app = createApp()

describe('authentication API', () => {
  beforeEach(() => {
    vi.clearAllMocks()
  })

  it('registers with a bcrypt hash and does not return it', async () => {
    authRepository.createUser.mockImplementation(async ({ name, email, passwordHash }) => {
      expect(await bcrypt.compare('correct horse battery staple', passwordHash)).toBe(true)
      return { id: '507f1f77bcf86cd799439011', name, email }
    })

    const response = await request(app)
      .post('/api/v1/auth/register')
      .send({ name: 'Jane Shop', email: '  JANE@EXAMPLE.COM ', password: 'correct horse battery staple' })

    expect(response.status).toBe(201)
    expect(response.body.data.user).toEqual({
      id: '507f1f77bcf86cd799439011',
      name: 'Jane Shop',
      email: 'jane@example.com',
    })
    expect(response.body.data.token).toEqual(expect.any(String))
    expect(response.body.data).not.toHaveProperty('passwordHash')
    expect(authRepository.createUser).toHaveBeenCalledWith(expect.objectContaining({ email: 'jane@example.com' }))
  })

  it('returns 409 EMAIL_ALREADY_REGISTERED on duplicate email', async () => {
    const duplicateError = new Error('Duplicate key')
    duplicateError.code = 11000
    authRepository.createUser.mockRejectedValue(duplicateError)

    const response = await request(app)
      .post('/api/v1/auth/register')
      .send({ name: 'Jane Shop', email: 'jane@example.com', password: 'correct horse battery staple' })

    expect(response.status).toBe(409)
    expect(response.body.error).toEqual({
      code: 'EMAIL_ALREADY_REGISTERED',
      message: 'An account with this email already exists.',
    })
  })

  it('returns a safe validation response for malformed or extra input', async () => {
    const response = await request(app)
      .post('/api/v1/auth/register')
      .send({ name: '', email: 'not-an-email', password: 'short', admin: true })

    expect(response.status).toBe(400)
    expect(response.body.error.message).toBe('Please review the submitted fields.')
    expect(Array.isArray(response.body.error.details)).toBe(true)
    expect(response.body.error.details.length).toBeGreaterThan(0)
    expect(JSON.stringify(response.body)).not.toMatch(/ZodError|stack|internal/i)
    expect(authRepository.createUser).not.toHaveBeenCalled()
  })

  it('uses the same login error for an unknown email and a wrong password', async () => {
    authRepository.findUserByEmail.mockResolvedValue(null)

    const response = await request(app)
      .post('/api/v1/auth/login')
      .send({ email: 'missing@example.com', password: 'incorrect-password' })

    expect(response.status).toBe(401)
    expect(response.body.error).toEqual({
      code: 'INVALID_CREDENTIALS',
      message: 'Email or password is incorrect.',
    })
  })

  it('rejects protected current-user requests without a valid bearer token', async () => {
    const response = await request(app).get('/api/v1/auth/me')

    expect(response.status).toBe(401)
    expect(response.body.error.message).toBe('Please sign in to continue.')
  })

  it('rejects invalid and expired JWT tokens with 401 INVALID_SESSION', async () => {
    const invalidResponse = await request(app)
      .get('/api/v1/auth/me')
      .set('Authorization', 'Bearer not-a-valid-token')

    expect(invalidResponse.status).toBe(401)
    expect(invalidResponse.body.error.code).toBe('INVALID_SESSION')

    const expiredToken = jwt.sign({}, process.env.JWT_SECRET, {
      algorithm: 'HS256',
      subject: '507f1f77bcf86cd799439011',
      expiresIn: -10,
    })

    const expiredResponse = await request(app)
      .get('/api/v1/auth/me')
      .set('Authorization', `Bearer ${expiredToken}`)

    expect(expiredResponse.status).toBe(401)
    expect(expiredResponse.body.error.code).toBe('INVALID_SESSION')
  })

  it('returns only the public current-user fields for an authenticated session', async () => {
    const passwordHash = await bcrypt.hash('correct horse battery staple', 4)
    authRepository.findUserByEmail.mockResolvedValue({
      _id: '507f1f77bcf86cd799439011',
      id: '507f1f77bcf86cd799439011',
      name: 'Jane Shop',
      email: 'jane@example.com',
      passwordHash,
    })
    authRepository.findPublicUserById.mockResolvedValue({
      id: '507f1f77bcf86cd799439011',
      name: 'Jane Shop',
      email: 'jane@example.com',
    })

    const login = await request(app)
      .post('/api/v1/auth/login')
      .send({ email: 'JANE@example.com', password: 'correct horse battery staple' })
    const response = await request(app)
      .get('/api/v1/auth/me')
      .set('Authorization', `Bearer ${login.body.data.token}`)

    expect(login.status).toBe(200)
    expect(response.status).toBe(200)
    expect(response.body.data.user).toEqual({
      id: '507f1f77bcf86cd799439011',
      name: 'Jane Shop',
      email: 'jane@example.com',
    })
    expect(response.body.data.user).not.toHaveProperty('passwordHash')
  })

  it('rate-limits excessive login attempts with 429 TOO_MANY_ATTEMPTS', async () => {
    const rateLimitedApp = createApp()
    authRepository.findUserByEmail.mockResolvedValue(null)

    for (let i = 0; i < 10; i += 1) {
      const attempt = await request(rateLimitedApp)
        .post('/api/v1/auth/login')
        .send({ email: 'missing@example.com', password: 'incorrect-password' })
      expect(attempt.status).toBe(401)
    }

    const blocked = await request(rateLimitedApp)
      .post('/api/v1/auth/login')
      .send({ email: 'missing@example.com', password: 'incorrect-password' })

    expect(blocked.status).toBe(429)
    expect(blocked.body.error.code).toBe('TOO_MANY_ATTEMPTS')
  })

  it('reports degraded health when database is disconnected', async () => {
    const response = await request(app).get('/api/v1/health')

    expect(response.status).toBe(503)
    expect(response.body.data).toEqual({
      status: 'degraded',
      database: 'disconnected',
    })
  })
})
