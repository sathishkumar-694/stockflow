import { AppError } from '../utils/AppError.js'

export function validateRequest(schema) {
  return (request, _response, next) => {
    const result = schema.safeParse({
      body: request.body ?? {},
      params: request.params ?? {},
      query: request.query ?? {},
    })

    if (!result.success) {
      return next(new AppError(400, 'INVALID_REQUEST', 'Please review the submitted fields.', {
        details: result.error.issues.map((issue) => ({
          field: issue.path.join('.'),
          message: issue.message || 'Invalid value.',
        })),
      }))
    }

    request.validated = result.data
    return next()
  }
}
