import bcrypt from 'bcryptjs'
import jwt from 'jsonwebtoken'
import { AppError } from '../../utils/AppError.js'
import { env } from '../../config/env.js'
import * as authRepository from './auth.repository.js'

const BCRYPT_ROUNDS = 12

function createToken(userId) {
  return jwt.sign({}, env.jwtSecret, {
    algorithm: 'HS256',
    subject: userId,
    expiresIn: '8h',
  })
}

function publicUser(user) {
  return { id: user.id ?? user._id.toString(), name: user.name, email: user.email }
}

export async function register({ name, email, password }) {
  const passwordHash = await bcrypt.hash(password, BCRYPT_ROUNDS)
  let user

  try {
    user = await authRepository.createUser({ name, email, passwordHash })
  } catch (error) {
    if (error?.code === 11000) {
      throw new AppError(409, 'EMAIL_ALREADY_REGISTERED', 'An account with this email already exists.')
    }
    throw error
  }

  return { user, token: createToken(user.id) }
}

export async function login({ email, password }) {
  const storedUser = await authRepository.findUserByEmail(email)
  const passwordMatches = storedUser
    ? await bcrypt.compare(password, storedUser.passwordHash)
    : false

  if (!passwordMatches) {
    throw new AppError(401, 'INVALID_CREDENTIALS', 'Email or password is incorrect.')
  }

  const user = publicUser(storedUser)
  return { user, token: createToken(user.id) }
}

export async function getCurrentUser(userId) {
  const user = await authRepository.findPublicUserById(userId)
  if (!user) {
    throw new AppError(401, 'INVALID_SESSION', 'Your session is invalid or has expired.')
  }
  return user
}
