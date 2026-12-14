import * as authService from './auth.service.js'

export async function register(request, response) {
  const result = await authService.register(request.validated.body)
  response.status(201).json({ data: result })
}

export async function login(request, response) {
  const result = await authService.login(request.validated.body)
  response.status(200).json({ data: result })
}

export async function getMe(request, response) {
  const user = await authService.getCurrentUser(request.auth.userId)
  response.status(200).json({ data: { user } })
}
