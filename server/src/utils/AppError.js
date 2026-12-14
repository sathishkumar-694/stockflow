export class AppError extends Error {
  constructor(statusCode, code, message, options = {}) {
    super(message)
    this.name = 'AppError'
    this.statusCode = statusCode
    this.code = code
    this.details = options.details
    this.isOperational = true
  }
}
