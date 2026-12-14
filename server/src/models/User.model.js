import mongoose from 'mongoose'

const userSchema = new mongoose.Schema({
  name: { type: String, required: true, trim: true, minlength: 1, maxlength: 100 },
  email: { type: String, required: true, trim: true, lowercase: true, maxlength: 254 },
  passwordHash: { type: String, required: true, select: false },
}, { timestamps: true, versionKey: false, strict: 'throw' })

userSchema.index({ email: 1 }, { unique: true, name: 'user_email_unique' })

export const User = mongoose.model('User', userSchema)
