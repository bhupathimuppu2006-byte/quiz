import { Router } from 'express'
import mongoose from 'mongoose'
import { requireAuth } from '../middleware/auth.js'
import { User } from '../models/User.js'
import { Result } from '../models/Result.js'
import { profileSchema } from '../validators/auth.js'

export const usersRouter = Router()
usersRouter.use(requireAuth)

usersRouter.get('/profile', async (req, res, next) => {
  try {
    if (!req.userId) {
      res.status(401).json({ message: 'Please sign in to continue.' })
      return
    }
    const user = await User.findById(req.userId)
    if (!user) {
      res.status(404).json({ message: 'User not found.' })
      return
    }
    const [attempts, stats, difficultyPerformance] = await Promise.all([
      Result.countDocuments({ userId: req.userId }),
      Result.aggregate([
        { $match: { userId: user._id } },
        { $group: { _id: null, average: { $avg: '$percentage' }, highest: { $max: '$percentage' } } },
      ]),
      Result.aggregate([
        { $match: { userId: user._id } },
        { $group: { _id: '$difficulty', average: { $avg: '$percentage' } } },
      ]),
    ])
    res.json({ user: { id: String(user._id), username: user.username, email: user.email, createdAt: user.createdAt }, attempts, average: Math.round(stats[0]?.average ?? 0), highest: stats[0]?.highest ?? 0, difficultyPerformance: difficultyPerformance.map((item) => ({ difficulty: item._id, average: Math.round(item.average) })) })
  } catch (error) {
    next(error)
  }
})

usersRouter.get('/dashboard-stats', async (req, res, next) => {
  try {
    if (!req.userId) {
      res.status(401).json({ message: 'Please sign in to continue.' })
      return
    }
    const userId = new mongoose.Types.ObjectId(req.userId)
    const weekStart = new Date()
    weekStart.setUTCDate(weekStart.getUTCDate() - 6)
    weekStart.setUTCHours(0, 0, 0, 0)
    const [completed, summary, recent, categoryPerformance, difficultyPerformance, weeklyPerformance] = await Promise.all([
      Result.countDocuments({ userId }),
      Result.aggregate([
        { $match: { userId } },
        { $group: { _id: null, average: { $avg: '$percentage' }, highest: { $max: '$percentage' } } },
      ]),
      Result.find({ userId }).sort({ completedAt: -1 }).limit(5).lean(),
      Result.aggregate([
        { $match: { userId } },
        { $group: { _id: '$category', average: { $avg: '$percentage' } } },
        { $sort: { _id: 1 } },
      ]),
      Result.aggregate([
        { $match: { userId } },
        { $group: { _id: '$difficulty', average: { $avg: '$percentage' } } },
        { $sort: { _id: 1 } },
      ]),
      Result.aggregate([
        { $match: { userId, completedAt: { $gte: weekStart } } },
        { $group: { _id: { $dateToString: { format: '%Y-%m-%d', date: '$completedAt' } }, percentage: { $avg: '$percentage' } } },
        { $sort: { _id: 1 } },
      ]),
    ])
    res.json({
      completed,
      average: Math.round(summary[0]?.average ?? 0),
      highest: summary[0]?.highest ?? 0,
      recent,
      categoryPerformance: categoryPerformance.map((item) => ({ category: item._id, average: Math.round(item.average) })),
      difficultyPerformance: difficultyPerformance.map((item) => ({ difficulty: item._id, average: Math.round(item.average) })),
      weeklyPerformance: weeklyPerformance.map((item) => ({ date: item._id, percentage: Math.round(item.percentage) })),
    })
  } catch (error) {
    next(error)
  }
})

usersRouter.put('/profile', async (req, res, next) => {
  try {
    const { username } = profileSchema.parse(req.body)
    const user = await User.findByIdAndUpdate(req.userId, { username }, { new: true, runValidators: true })
    if (!user) {
      res.status(404).json({ message: 'User not found.' })
      return
    }
    res.json({ user: { id: String(user._id), username: user.username, email: user.email, createdAt: user.createdAt } })
  } catch (error) {
    next(error)
  }
})
