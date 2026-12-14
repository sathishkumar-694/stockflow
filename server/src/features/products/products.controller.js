import * as productsService from './products.service.js'

export async function list(request, response) {
  const result = await productsService.listProducts({
    userId: request.auth.userId,
    ...request.validated.query,
  })
  response.status(200).json({ data: result })
}

export async function getOne(request, response) {
  const product = await productsService.getProductById({
    userId: request.auth.userId,
    productId: request.validated.params.id,
  })
  response.status(200).json({ data: { product } })
}

export async function create(request, response) {
  const product = await productsService.createProduct({
    userId: request.auth.userId,
    payload: request.validated.body,
  })
  response.status(201).json({ data: { product } })
}

export async function update(request, response) {
  const product = await productsService.updateProduct({
    userId: request.auth.userId,
    productId: request.validated.params.id,
    payload: request.validated.body,
  })
  response.status(200).json({ data: { product } })
}

export async function archive(request, response) {
  const product = await productsService.archiveProduct({
    userId: request.auth.userId,
    productId: request.validated.params.id,
  })
  response.status(200).json({ data: { product } })
}

export async function restore(request, response) {
  const product = await productsService.restoreProduct({
    userId: request.auth.userId,
    productId: request.validated.params.id,
  })
  response.status(200).json({ data: { product } })
}

