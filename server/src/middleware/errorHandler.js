import mongoose from 'mongoose'
import { AppError } from '../utils/AppError.js'

function mapError(error) {
  if (error instanceof AppError) return error

  if (error?.name === 'ZodError') {
    return new AppError(400, 'INVALID_REQUEST', 'Please review the submitted fields.', {
      details: error.issues?.map((issue) => ({ field: issue.path.join('.'), message: 'Invalid value.' })),
    })
  }

  if (error instanceof mongoose.Error.CastError) {
    return new AppError(400, 'INVALID_IDENTIFIER', 'One or more identifiers are invalid.')
  }

  if (error instanceof mongoose.Error.ValidationError) {
    return new AppError(400, 'INVALID_DATA', 'Some submitted data could not be accepted.')
  }

  if (error?.code === 11000) {
    return new AppError(409, 'DUPLICATE_VALUE', 'A record with that value already exists.')
  }

  if (error?.type === 'entity.parse.failed') {
    return new AppError(400, 'INVALID_JSON', 'The request body is not valid JSON.')
  }

  if (error?.type === 'entity.too.large') {
    return new AppError(413, 'REQUEST_TOO_LARGE', 'The request is too large.')
  }

  return new AppError(500, 'INTERNAL_ERROR', 'Something went wrong. Please try again.')
}

export function errorHandler(error, _request, response, _next) {
  const safeError = mapError(error)

  if (safeError.statusCode >= 500) {
    console.error('Unhandled StockFlow API error:', error)
  }

  response.status(safeError.statusCode).json({
    error: {
      code: safeError.code,
      message: safeError.message,
      ...(safeError.details ? { details: safeError.details } : {}),
    },
  })
}
