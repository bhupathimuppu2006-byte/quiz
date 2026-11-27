import express from 'express'
import cookieParser from 'cookie-parser'
import cors from 'cors'
import helmet from 'helmet'
import mongoose from 'mongoose'
import { ZodError } from 'zod'
import { env } from './config/env.js'
import { authRouter } from './routes/auth.js'
import { quizzesRouter } from './routes/quizzes.js'
import { resultsRouter } from './routes/results.js'
import { usersRouter } from './routes/users.js'

export const app = express()
app.disable('x-powered-by')
app.use(helmet())
const allowedOrigins = new Set([env.FRONTEND_URL, 'https://quiz-topaz-rho-61.vercel.app'])
if (env.NODE_ENV !== 'production') {
  const configuredOrigin = new URL(env.FRONTEND_URL)
  if (configuredOrigin.hostname === 'localhost') {
    configuredOrigin.hostname = '127.0.0.1'
    allowedOrigins.add(configuredOrigin.origin)
  } else if (configuredOrigin.hostname === '127.0.0.1') {
    configuredOrigin.hostname = 'localhost'
    allowedOrigins.add(configuredOrigin.origin)
  }
}
app.use(cors({
  origin: (origin, callback) => callback(null, !origin || allowedOrigins.has(origin)),
  credentials: true,
}))
app.use(express.json({ limit: '20kb' }))
app.use(cookieParser())
app.get('/api/health', (_req, res) => res.json({ status: 'ok', database: mongoose.connection.readyState === 1 ? 'connected' : 'disconnected' }))
app.use('/api/auth', authRouter)
app.use('/api/quizzes', quizzesRouter)
app.use('/api/results', resultsRouter)
app.use('/api/users', usersRouter)
app.use((_req, res) => res.status(404).json({ message: 'Endpoint not found.' }))
app.use((error: unknown, _req: express.Request, res: express.Response, _next: express.NextFunction) => {
  if (error instanceof ZodError) {
    res.status(400).json({ message: 'Please check the submitted information.', issues: error.issues.map((issue) => ({ field: issue.path.join('.'), message: issue.message })) })
    return
  }
  if (error instanceof mongoose.Error.ValidationError) {
    res.status(400).json({ message: 'The submitted information is invalid.' })
    return
  }
  if (error instanceof Error && 'code' in error && error.code === 11000) {
    res.status(409).json({ message: 'An account with this email already exists.' })
    return
  }
  console.error(error)
  res.status(500).json({ message: 'Something went wrong. Please try again.' })
})
