import type { NextFunction, Request, Response } from 'express'
import jwt from 'jsonwebtoken'
import mongoose from 'mongoose'
import { env } from '../config/env.js'

declare global {
  namespace Express {
    interface Request {
      userId?: string
    }
  }
}

export function requireAuth(req: Request, res: Response, next: NextFunction): void {
  const token = req.cookies?.mindsprint_token
  if (!token) {
    res.status(401).json({ message: 'Please sign in to continue.' })
    return
  }

  try {
    const payload = jwt.verify(token, env.JWT_SECRET)
    if (typeof payload === 'string' || !mongoose.isValidObjectId(payload.sub)) {
      res.status(401).json({ message: 'Your session is invalid. Please sign in again.' })
      return
    }
    req.userId = payload.sub
    next()
  } catch {
    res.status(401).json({ message: 'Your session has expired. Please sign in again.' })
  }
}
