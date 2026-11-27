import { Router } from 'express'
import mongoose from 'mongoose'
import { requireAuth } from '../middleware/auth.js'
import { Quiz } from '../models/Quiz.js'
import { Result } from '../models/Result.js'
import { z } from 'zod'

export const quizzesRouter = Router()
const categories = ['Programming', 'Web Development', 'Cybersecurity', 'Database Management', 'General Knowledge', 'Aptitude and Reasoning', 'Operating Systems', 'Computer Networks']

quizzesRouter.get('/categories', (_req, res) => res.json({ categories }))
quizzesRouter.get('/', async (_req, res, next) => {
  try {
    res.json({ quizzes: await Quiz.find().select('-questions').lean() })
  } catch (error) {
    next(error)
  }
})

quizzesRouter.get('/:id', async (req, res, next) => {
  try {
    if (!mongoose.isValidObjectId(req.params.id)) {
      res.status(400).json({ message: 'Invalid quiz id.' })
      return
    }
    const quiz = await Quiz.findById(req.params.id).select('-questions').lean()
    if (!quiz) {
      res.status(404).json({ message: 'Quiz not found.' })
      return
    }
    res.json({ quiz })
  } catch (error) {
    next(error)
  }
})

quizzesRouter.get('/:id/questions', requireAuth, async (req, res, next) => {
  try {
    if (!mongoose.isValidObjectId(req.params.id)) {
      res.status(400).json({ message: 'Invalid quiz id.' })
      return
    }
    const quiz = await Quiz.findById(req.params.id).lean()
    if (!quiz) {
      res.status(404).json({ message: 'Quiz not found.' })
      return
    }
    res.json({
      quiz: { id: String(quiz._id), title: quiz.title, category: quiz.category, difficulty: quiz.difficulty },
      questions: quiz.questions.map(({ _id, questionText, options }) => ({ id: String(_id), questionText, options })),
    })
  } catch (error) {
    next(error)
  }
})

quizzesRouter.post('/:id/submit', requireAuth, async (req, res, next) => {
  try {
    if (!mongoose.isValidObjectId(req.params.id)) {
      res.status(400).json({ message: 'Invalid quiz id.' })
      return
    }
    const submissionSchema = z.object({
      submissionId: z.string().uuid(),
      answers: z.record(z.string(), z.string()),
    })
    const parsed = submissionSchema.safeParse(req.body)
    if (!parsed.success) {
      res.status(400).json({ message: 'Please provide a valid submission id and answer map.' })
      return
    }
    const { answers, submissionId } = parsed.data
    const quiz = await Quiz.findById(req.params.id)
    if (!quiz) {
      res.status(404).json({ message: 'Quiz not found.' })
      return
    }
    const prior = await Result.findOne({ userId: req.userId, submissionId })
    if (prior) {
      res.json({ result: prior })
      return
    }
    const details = quiz.questions.map((question) => {
      const selectedAnswer = typeof answers[String(question._id)] === 'string' ? answers[String(question._id)] : ''
      return {
        questionId: question._id,
        selectedAnswer,
        correctAnswer: question.correctAnswer,
        explanation: question.explanation,
        isCorrect: selectedAnswer === question.correctAnswer,
      }
    })
    const score = details.filter((item) => item.isCorrect).length
    const totalQuestions = details.length
    let result
    try {
      result = await Result.create({
        userId: req.userId,
        quizId: quiz._id,
        submissionId,
        category: quiz.category,
        difficulty: quiz.difficulty,
        score,
        totalQuestions,
        percentage: Math.round((score / totalQuestions) * 100),
        answers: details,
      })
    } catch (error) {
      if (error && typeof error === 'object' && 'code' in error && error.code === 11000) {
        const duplicate = await Result.findOne({ userId: req.userId, submissionId })
        if (duplicate) {
          res.json({ result: duplicate })
          return
        }
      }
      throw error
    }
    res.status(201).json({ result })
  } catch (error) {
    next(error)
  }
})
