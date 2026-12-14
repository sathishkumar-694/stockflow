import { createApp } from './app.js'
import { connectDatabase, disconnectDatabase } from './config/database.js'
import { env } from './config/env.js'

const app = createApp()
let server

try {
  await connectDatabase()
  server = app.listen(env.port, () => {
    console.log(`StockFlow API listening on port ${env.port}`)
  })
} catch (error) {
  console.error('Unable to start StockFlow API:', error.message)
  process.exitCode = 1
}

async function shutdown(signal) {
  console.info(`${signal} received; shutting down StockFlow API`)
  if (server) {
    await new Promise((resolve, reject) => {
      server.close((error) => (error ? reject(error) : resolve()))
    })
  }
  await disconnectDatabase()
  process.exit(0)
}

process.once('SIGINT', () => void shutdown('SIGINT'))
process.once('SIGTERM', () => void shutdown('SIGTERM'))
