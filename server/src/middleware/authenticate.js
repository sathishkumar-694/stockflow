import jwt from 'jsonwebtoken'
import { env } from '../config/env.js'
import { AppError } from '../utils/AppError.js'

export function authenticate(request, _response, next) {
  const authorization = request.get('authorization')
  const [scheme, token, ...extra] = authorization?.split(' ') ?? []

  if (scheme?.toLowerCase() !== 'bearer' || !token || extra.length > 0) {
    return next(new AppError(401, 'AUTHENTICATION_REQUIRED', 'Please sign in to continue.'))
  }

  try {
    const claims = jwt.verify(token, env.jwtSecret, { algorithms: ['HS256'] })
    if (typeof claims === 'string' || typeof claims.sub !== 'string' || claims.sub.length === 0) {
      throw new Error('Invalid token subject')
    }

    request.auth = { userId: claims.sub }
    return next()
  } catch {
    return next(new AppError(401, 'INVALID_SESSION', 'Your session is invalid or has expired.'))
  }
}
