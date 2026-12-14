import { Product } from '../../models/Product.model.js'
import { StockMovement } from '../../models/StockMovement.model.js'
import { AppError } from '../../utils/AppError.js'
import { runInTransaction } from '../../utils/transaction.js'
import { buildPaginationMeta } from '../../utils/validation.js'

function serializeMovement(doc) {
  if (!doc) return null
  const populatedProduct = doc.productId && typeof doc.productId === 'object' && doc.productId.sku
    ? {
        id: (doc.productId._id ?? doc.productId.id).toString(),
        sku: doc.productId.sku,
        name: doc.productId.name,
      }
    : null

  return {
    id: (doc._id ?? doc.id).toString(),
    productId: populatedProduct ? populatedProduct.id : doc.productId.toString(),
    product: populatedProduct,
    type: doc.type,
    quantity: doc.quantity,
    quantityBefore: doc.quantityBefore,
    quantityAfter: doc.quantityAfter,
    reason: doc.reason,
    note: doc.note ?? '',
    purchaseOrderId: doc.purchaseOrderId ? doc.purchaseOrderId.toString() : null,
    createdAt: doc.createdAt ?? null,
  }
}

export async function listMovements({ userId, productId, type, page, limit }) {
  const filter = { userId }
  if (productId) {
    filter.productId = productId
  }
  if (type && type !== 'all') {
    filter.type = type
  }

  const skip = (page - 1) * limit
  const [docs, total] = await Promise.all([
    StockMovement.find(filter)
      .populate('productId', 'sku name')
      .sort({ createdAt: -1, _id: -1 })
      .skip(skip)
      .limit(limit)
      .lean()
      .exec(),
    StockMovement.countDocuments(filter).exec(),
  ])

  return {
    items: docs.map(serializeMovement),
    pagination: buildPaginationMeta({ page, limit, total }),
  }
}

export async function recordManualMovement({
  userId,
  actorId,
  productId,
  type,
  quantity,
  reason,
  note,
  expectedVersion,
}) {
  return runInTransaction(async (session) => {
    const product = await Product.findOne({ _id: productId, userId }).session(session).exec()
    if (!product) {
      throw new AppError(404, 'PRODUCT_NOT_FOUND', 'Product could not be found.')
    }
    if (product.archivedAt) {
      throw new AppError(409, 'PRODUCT_ARCHIVED', 'Cannot adjust stock for an archived product.')
    }
    if (expectedVersion !== undefined && product.version !== expectedVersion) {
      throw new AppError(409, 'VERSION_CONFLICT', 'Product stock changed elsewhere. Refresh and try again.')
    }
    if (type === 'StockOut' && product.quantity < quantity) {
      throw new AppError(409, 'INSUFFICIENT_STOCK', 'Insufficient stock available for this deduction.')
    }

    const delta = type === 'StockIn' ? quantity : -quantity
    const updateFilter = {
      _id: product._id,
      userId,
      archivedAt: null,
      version: product.version,
      ...(type === 'StockOut' ? { quantity: { $gte: quantity } } : {}),
    }

    const updatedProduct = await Product.findOneAndUpdate(
      updateFilter,
      { $inc: { quantity: delta, version: 1 } },
      { new: true, session },
    ).exec()

    if (!updatedProduct) {
      throw new AppError(409, 'STOCK_UPDATE_CONFLICT', 'Stock could not be updated due to a concurrent change.')
    }

    const [createdMovement] = await StockMovement.create([{
      userId,
      productId: product._id,
      type,
      quantity,
      quantityBefore: product.quantity,
      quantityAfter: updatedProduct.quantity,
      reason,
      ...(note !== undefined && note !== '' ? { note } : {}),
      actorId,
    }], { session })

    const populated = await StockMovement.findById(createdMovement._id)
      .populate('productId', 'sku name')
      .session(session)
      .lean()
      .exec()

    return {
      movement: serializeMovement(populated ?? createdMovement),
      product: {
        id: updatedProduct._id.toString(),
        sku: updatedProduct.sku,
        name: updatedProduct.name,
        quantity: updatedProduct.quantity,
        reorderLevel: updatedProduct.reorderLevel,
        version: updatedProduct.version,
      },
    }
  })
}

