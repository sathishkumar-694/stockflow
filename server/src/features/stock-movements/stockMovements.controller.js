import * as stockMovementsService from './stockMovements.service.js'

export async function list(request, response) {
  const result = await stockMovementsService.listMovements({
    userId: request.auth.userId,
    ...request.validated.query,
  })
  response.status(200).json({ data: result })
}

export async function create(request, response) {
  const result = await stockMovementsService.createManualMovement({
    userId: request.auth.userId,
    actorId: request.auth.userId,
    payload: request.validated.body,
  })
  response.status(201).json({ data: result })
}

