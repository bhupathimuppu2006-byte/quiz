import { Router } from 'express'
import bcrypt from 'bcryptjs'
import jwt from 'jsonwebtoken'
import { rateLimit } from 'express-rate-limit'
import type { Response } from 'express'
import { env } from '../config/env.js'
import { User } from '../models/User.js'
import { requireAuth } from '../middleware/auth.js'
import { loginSchema, registerSchema } from '../validators/auth.js'

export const authRouter = Router()
const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 10,
  standardHeaders: 'draft-8',
  legacyHeaders: false,
  message: { message: 'Too many authentication attempts. Try again later.' },
})
const sameSite: 'none' | 'lax' = env.NODE_ENV === 'production' ? 'none' : 'lax'
const cookieOptions = {
  httpOnly: true,
  secure: env.NODE_ENV === 'production',
  sameSite,
  path: '/',
  maxAge: 7 * 24 * 60 * 60 * 1000,
}

function setSessionCookie(userId: string, res: Response): void {
  const token = jwt.sign({}, env.JWT_SECRET, { subject: userId, expiresIn: '7d' })
  res.cookie('mindsprint_token', token, cookieOptions)
}

function publicUser(user: { _id: unknown; username: string; email: string; createdAt: Date }) {
  return { id: String(user._id), username: user.username, email: user.email, createdAt: user.createdAt }
}

authRouter.post('/register', authLimiter, async (req, res, next) => {
  try {
    const input = registerSchema.parse(req.body)
    const normalizedEmail = input.email.toLowerCase()
    const existing = await User.exists({ email: normalizedEmail })
    if (existing) {
      res.status(409).json({ message: 'An account with this email already exists.' })
      return
    }

    const user = await User.create({
      username: input.username,
      email: normalizedEmail,
      password: await bcrypt.hash(input.password, 12),
    })
    setSessionCookie(String(user._id), res)
    res.status(201).json({ user: publicUser(user) })
  } catch (error) {
    next(error)
  }
})

authRouter.post('/login', authLimiter, async (req, res, next) => {
  try {
    const input = loginSchema.parse(req.body)
    const user = await User.findOne({ email: input.email.toLowerCase() }).select('+password')
    if (!user || !(await bcrypt.compare(input.password, user.password))) {
      res.status(401).json({ message: 'Email or password is incorrect.' })
      return
    }
    setSessionCookie(String(user._id), res)
    res.json({ user: publicUser(user) })
  } catch (error) {
    next(error)
  }
})

authRouter.post('/logout', (_req, res) => {
  res.clearCookie('mindsprint_token', {
    httpOnly: true,
    secure: env.NODE_ENV === 'production',
    sameSite,
    path: '/',
  })
  res.status(204).end()
})

authRouter.get('/me', requireAuth, async (req, res, next) => {
  try {
    const user = await User.findById(req.userId)
    if (!user) {
      res.clearCookie('mindsprint_token', { path: '/' })
      res.status(401).json({ message: 'Account no longer exists. Please sign in again.' })
      return
    }
    res.json({ user: publicUser(user) })
  } catch (error) {
    next(error)
  }
})
