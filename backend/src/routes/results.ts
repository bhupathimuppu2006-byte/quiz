import { Router } from 'express'
import mongoose from 'mongoose'
import { requireAuth } from '../middleware/auth.js'
import { Result } from '../models/Result.js'

export const resultsRouter = Router()
resultsRouter.use(requireAuth)

resultsRouter.get('/my-results', async (req, res, next) => {
  try {
    const page = Math.max(1, Number(req.query.page) || 1)
    const limit = Math.min(50, Math.max(1, Number(req.query.limit) || 10))
    const filter: Record<string, unknown> = { userId: req.userId }
    if (typeof req.query.difficulty === 'string') filter.difficulty = req.query.difficulty
    if (typeof req.query.category === 'string') filter.category = req.query.category
    const sort: Record<string, 1 | -1> = req.query.sort === 'highest' ? { percentage: -1 } : { completedAt: -1 }
    const [results, total] = await Promise.all([
      Result.find(filter).sort(sort).skip((page - 1) * limit).limit(limit).lean(),
      Result.countDocuments(filter),
    ])
    res.json({ results, page, pages: Math.ceil(total / limit), total })
  } catch (error) {
    next(error)
  }
})

resultsRouter.get('/:id', async (req, res, next) => {
  try {
    if (!mongoose.isValidObjectId(req.params.id)) {
      res.status(400).json({ message: 'Invalid result id.' })
      return
    }
    const result = await Result.findOne({ _id: req.params.id, userId: req.userId }).lean()
    if (!result) {
      res.status(404).json({ message: 'Result not found.' })
      return
    }
    res.json({ result })
  } catch (error) {
    next(error)
  }
})
