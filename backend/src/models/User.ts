import { Schema, model } from 'mongoose'

interface UserFields {
  username: string
  email: string
  password: string
  createdAt: Date
  updatedAt: Date
}

const userSchema = new Schema<UserFields>(
  {
    username: { type: String, required: true, trim: true, minlength: 2, maxlength: 30 },
    email: { type: String, required: true, lowercase: true, trim: true },
    password: { type: String, required: true, select: false },
  },
  { timestamps: true, toJSON: { transform: (_doc, ret) => { const { password: _password, ...safeUser } = ret; return safeUser } } },
)

userSchema.index({ email: 1 }, { unique: true })

export const User = model('User', userSchema)
