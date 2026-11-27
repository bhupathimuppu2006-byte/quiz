import { beforeEach, expect, it, vi } from 'vitest'
import request from 'supertest'

process.env.NODE_ENV = 'production'
process.env.MONGODB_URI = 'mongodb://127.0.0.1/mindsprint-test'
process.env.JWT_SECRET = 'test-secret-that-is-long-enough-for-validation'
process.env.FRONTEND_URL = 'https://quiz-topaz-rho-61.vercel.app'

const [{ app }, { User }] = await Promise.all([
  import('../app.js'),
  import('../models/User.js'),
])

const testUser = {
  _id: '507f1f77bcf86cd799439011',
  username: 'Taylor',
  email: 'taylor@example.com',
  password: '',
  createdAt: new Date('2026-01-01T00:00:00.000Z'),
}

beforeEach(() => {
  vi.restoreAllMocks()
})

it('marks production session cookies secure and cross-site compatible', async () => {
  vi.spyOn(User, 'exists').mockResolvedValue(null)
  vi.spyOn(User, 'create').mockResolvedValue(testUser as never)

  const response = await request(app).post('/api/auth/register').send({
    username: 'Taylor',
    email: 'taylor@example.com',
    password: 'a-safe-password',
  })

  expect(response.status).toBe(201)
  expect(response.headers['set-cookie'][0]).toContain('SameSite=None')
  expect(response.headers['set-cookie'][0]).toContain('Secure')
})
