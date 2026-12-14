import * as suppliersService from './suppliers.service.js'

export async function list(request, response) {
  const result = await suppliersService.listSuppliers({
    userId: request.auth.userId,
    ...request.validated.query,
  })
  response.status(200).json({ data: result })
}

export async function getOne(request, response) {
  const supplier = await suppliersService.getSupplierById({
    userId: request.auth.userId,
    supplierId: request.validated.params.id,
  })
  response.status(200).json({ data: { supplier } })
}

export async function create(request, response) {
  const supplier = await suppliersService.createSupplier({
    userId: request.auth.userId,
    payload: request.validated.body,
  })
  response.status(201).json({ data: { supplier } })
}

export async function update(request, response) {
  const supplier = await suppliersService.updateSupplier({
    userId: request.auth.userId,
    supplierId: request.validated.params.id,
    payload: request.validated.body,
  })
  response.status(200).json({ data: { supplier } })
}

export async function archive(request, response) {
  const supplier = await suppliersService.archiveSupplier({
    userId: request.auth.userId,
    supplierId: request.validated.params.id,
  })
  response.status(200).json({ data: { supplier } })
}

export async function restore(request, response) {
  const supplier = await suppliersService.restoreSupplier({
    userId: request.auth.userId,
    supplierId: request.validated.params.id,
  })
  response.status(200).json({ data: { supplier } })
}

