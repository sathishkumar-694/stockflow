import cors from 'cors'
import express from 'express'
import helmet from 'helmet'
import mongoose from 'mongoose'
import { env } from './config/env.js'
import { errorHandler } from './middleware/errorHandler.js'
import { notFound } from './middleware/notFound.js'
import { createAuthRoutes } from './features/auth/auth.routes.js'
import { createDashboardRoutes } from './features/dashboard/dashboard.routes.js'
import { createProductsRoutes } from './features/products/products.routes.js'
import { createPurchaseOrdersRoutes } from './features/purchase-orders/purchaseOrders.routes.js'
import { createStockMovementsRoutes } from './features/stock-movements/stockMovements.routes.js'
import { createSuppliersRoutes } from './features/suppliers/suppliers.routes.js'

export function createApp() {
  const app = express()

  app.disable('x-powered-by')
  app.use(helmet())
  app.use(cors({ origin: env.clientOrigin }))
  app.use(express.json({ limit: '1mb' }))
  app.use('/api/v1/auth', createAuthRoutes())
  app.use('/api/v1/dashboard', createDashboardRoutes())
  app.use('/api/v1/suppliers', createSuppliersRoutes())
  app.use('/api/v1/products', createProductsRoutes())
  app.use('/api/v1/stock-movements', createStockMovementsRoutes())
  app.use('/api/v1/purchase-orders', createPurchaseOrdersRoutes())

  app.get('/api/v1/health', (_request, response) => {
    const dbConnected = mongoose.connection.readyState === 1
    response.status(dbConnected ? 200 : 503).json({
      data: {
        status: dbConnected ? 'ok' : 'degraded',
        database: dbConnected ? 'connected' : 'disconnected',
      },
    })
  })

  app.use(notFound)
  app.use(errorHandler)

  return app
}
