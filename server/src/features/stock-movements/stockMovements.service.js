import * as stockMovementsRepository from './stockMovements.repository.js'

export function listMovements(params) {
  return stockMovementsRepository.listMovements(params)
}

export function createManualMovement({ userId, actorId, payload }) {
  return stockMovementsRepository.recordManualMovement({
    userId,
    actorId,
    ...payload,
  })
}

