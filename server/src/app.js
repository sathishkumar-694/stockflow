import cors from 'cors'
import express from 'express'
import helmet from 'helmet'
import { env } from './config/env.js'
import { errorHandler } from './middleware/errorHandler.js'
import { notFound } from './middleware/notFound.js'
import authRoutes from './features/auth/auth.routes.js'

export function createApp() {
  const app = express()

  app.disable('x-powered-by')
  app.use(helmet())
  app.use(cors({ origin: env.clientOrigin }))
  app.use(express.json({ limit: '1mb' }))
  app.use('/api/v1/auth', authRoutes)

  app.get('/api/v1/health', (_request, response) => {
    response.status(200).json({ data: { status: 'ok' } })
  })

  app.use(notFound)
  app.use(errorHandler)

  return app
}
