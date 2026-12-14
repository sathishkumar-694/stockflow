import { Router } from 'express'
import rateLimit from 'express-rate-limit'
import { authenticate } from '../../middleware/authenticate.js'
import { validateRequest } from '../../middleware/validateRequest.js'
import { AppError } from '../../utils/AppError.js'
import { asyncHandler } from '../../utils/asyncHandler.js'
import * as authController from './auth.controller.js'
import { loginRequestSchema, meRequestSchema, registerRequestSchema } from './auth.schemas.js'

const router = Router()
const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 10,
  standardHeaders: true,
  legacyHeaders: false,
  handler: (_request, _response, next) => {
    next(new AppError(429, 'TOO_MANY_ATTEMPTS', 'Too many sign-in attempts. Please try again later.'))
  },
})

router.post('/register', authLimiter, validateRequest(registerRequestSchema), asyncHandler(authController.register))
router.post('/login', authLimiter, validateRequest(loginRequestSchema), asyncHandler(authController.login))
router.get('/me', authenticate, validateRequest(meRequestSchema), asyncHandler(authController.getMe))

export default router
