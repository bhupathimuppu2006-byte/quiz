import { beforeEach, describe, expect, it, vi } from 'vitest'
import request from 'supertest'
import bcrypt from 'bcryptjs'

process.env.NODE_ENV = 'test'
process.env.PORT = '5000'
process.env.MONGODB_URI = 'mongodb://127.0.0.1/mindsprint-test'
process.env.JWT_SECRET = 'test-secret-that-is-long-enough-for-validation'
process.env.FRONTEND_URL = 'http://localhost:5173'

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

describe('authentication API', () => {
  beforeEach(() => {
    vi.restoreAllMocks()
  })

  it('creates an account with a hash and an HTTP-only session cookie', async () => {
    vi.spyOn(User, 'exists').mockResolvedValue(null)
    vi.spyOn(User, 'create').mockResolvedValue({ ...testUser, password: 'stored-hash' } as never)

    const response = await request(app).post('/api/auth/register').send({
      username: 'Taylor',
      email: 'TAYLOR@example.com',
      password: 'a-safe-password',
    })

    expect(response.status).toBe(201)
    expect((vi.mocked(User.create).mock.calls[0][0] as { password: string }).password).not.toBe('a-safe-password')
    expect(response.body.user).not.toHaveProperty('password')
    expect(response.headers['set-cookie'][0]).toContain('HttpOnly')
  })

  it('rejects duplicate email registration', async () => {
    vi.spyOn(User, 'exists').mockResolvedValue({ _id: testUser._id } as never)
    const create = vi.spyOn(User, 'create')

    const response = await request(app).post('/api/auth/register').send({
      username: 'Taylor',
      email: 'taylor@example.com',
      password: 'a-safe-password',
    })

    expect(response.status).toBe(409)
    expect(create).not.toHaveBeenCalled()
  })

  it('rejects an incorrect password with a generic error', async () => {
    const passwordHash = await bcrypt.hash('correct-password', 4)
    vi.spyOn(User, 'findOne').mockReturnValue({ select: vi.fn().mockResolvedValue({ ...testUser, password: passwordHash }) } as never)

    const response = await request(app).post('/api/auth/login').send({
      email: testUser.email,
      password: 'incorrect-password',
    })

    expect(response.status).toBe(401)
    expect(response.body.message).toBe('Email or password is incorrect.')
  })

  it('requires a valid session on protected endpoints and restores the current user', async () => {
    const blocked = await request(app).get('/api/users/profile')
    expect(blocked.status).toBe(401)

    const passwordHash = await bcrypt.hash('correct-password', 4)
    vi.spyOn(User, 'findOne').mockReturnValue({ select: vi.fn().mockResolvedValue({ ...testUser, password: passwordHash }) } as never)
    const login = await request(app).post('/api/auth/login').send({ email: testUser.email, password: 'correct-password' })
    expect(login.status).toBe(200)
    vi.spyOn(User, 'findById').mockResolvedValue(testUser as never)

    const currentUser = await request(app).get('/api/auth/me').set('Cookie', login.headers['set-cookie'])
    expect(currentUser.status).toBe(200)
    expect(currentUser.body.user).toMatchObject({ email: testUser.email, username: testUser.username })
    expect(currentUser.body.user).not.toHaveProperty('password')
  })

  it('validates registration fields before attempting database writes', async () => {
    const create = vi.spyOn(User, 'create')
    const response = await request(app).post('/api/auth/register').send({
      username: 'A',
      email: 'not-an-email',
      password: 'short',
    })

    expect(response.status).toBe(400)
    expect(create).not.toHaveBeenCalled()
  })

  it('allows the loopback frontend origin for local development requests', async () => {
    const response = await request(app)
      .options('/api/auth/register')
      .set('Origin', 'http://127.0.0.1:5173')
      .set('Access-Control-Request-Method', 'POST')

    expect(response.headers['access-control-allow-origin']).toBe('http://127.0.0.1:5173')
    expect(response.headers['access-control-allow-credentials']).toBe('true')
  })

  it('allows the deployed Vercel frontend to make credentialed requests', async () => {
    const response = await request(app)
      .options('/api/auth/register')
      .set('Origin', 'https://quiz-topaz-rho-61.vercel.app')
      .set('Access-Control-Request-Method', 'POST')

    expect(response.headers['access-control-allow-origin']).toBe('https://quiz-topaz-rho-61.vercel.app')
    expect(response.headers['access-control-allow-credentials']).toBe('true')
  })
})
