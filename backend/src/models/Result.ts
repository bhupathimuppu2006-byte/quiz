import { Schema, model } from 'mongoose'

const resultSchema = new Schema(
  {
    userId: { type: Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    quizId: { type: Schema.Types.ObjectId, ref: 'Quiz', required: true },
    submissionId: { type: String, required: true },
    category: { type: String, required: true },
    difficulty: { type: String, required: true },
    score: { type: Number, required: true },
    totalQuestions: { type: Number, required: true },
    percentage: { type: Number, required: true },
    answers: [{
      questionId: { type: Schema.Types.ObjectId, required: true },
      selectedAnswer: { type: String, default: '' },
      correctAnswer: { type: String, required: true },
      explanation: { type: String, required: true },
      isCorrect: { type: Boolean, required: true },
    }],
    completedAt: { type: Date, default: Date.now },
  },
  { timestamps: true },
)
resultSchema.index({ userId: 1, completedAt: -1 })
resultSchema.index({ userId: 1, submissionId: 1 }, { unique: true })

export const Result = model('Result', resultSchema)
