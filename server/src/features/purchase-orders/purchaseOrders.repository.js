import { Product } from '../../models/Product.model.js'
import { PurchaseOrder } from '../../models/PurchaseOrder.model.js'
import { StockMovement } from '../../models/StockMovement.model.js'
import { Supplier } from '../../models/Supplier.model.js'
import { AppError } from '../../utils/AppError.js'
import { runInTransaction } from '../../utils/transaction.js'
import { buildPaginationMeta } from '../../utils/validation.js'

function serializeOrder(doc) {
  if (!doc) return null
  const populatedSupplier = doc.supplierId && typeof doc.supplierId === 'object' && doc.supplierId.name
    ? {
        id: (doc.supplierId._id ?? doc.supplierId.id).toString(),
        name: doc.supplierId.name,
      }
    : null

  return {
    id: (doc._id ?? doc.id).toString(),
    supplierId: populatedSupplier ? populatedSupplier.id : doc.supplierId.toString(),
    supplier: populatedSupplier,
    status: doc.status,
    lines: (doc.lines ?? []).map((line) => ({
      id: (line._id ?? line.id).toString(),
      productId: line.productId.toString(),
      skuSnapshot: line.skuSnapshot,
      nameSnapshot: line.nameSnapshot,
      quantity: line.quantity,
      unitCostMinor: line.unitCostMinor,
      lineTotalMinor: line.quantity * line.unitCostMinor,
    })),
    totalMinor: doc.totalMinor,
    receivedAt: doc.receivedAt ?? null,
    cancelledAt: doc.cancelledAt ?? null,
    createdAt: doc.createdAt ?? null,
    updatedAt: doc.updatedAt ?? null,
  }
}

export async function listPurchaseOrders({ userId, status, supplierId, page, limit }) {
  const filter = { userId }
  if (status && status !== 'all') {
    filter.status = status
  }
  if (supplierId) {
    filter.supplierId = supplierId
  }

  const skip = (page - 1) * limit
  const [docs, total] = await Promise.all([
    PurchaseOrder.find(filter)
      .populate('supplierId', 'name')
      .sort({ createdAt: -1, _id: -1 })
      .skip(skip)
      .limit(limit)
      .lean()
      .exec(),
    PurchaseOrder.countDocuments(filter).exec(),
  ])

  return {
    items: docs.map(serializeOrder),
    pagination: buildPaginationMeta({ page, limit, total }),
  }
}

export async function findPurchaseOrderById({ userId, orderId }) {
  const doc = await PurchaseOrder.findOne({ _id: orderId, userId })
    .populate('supplierId', 'name')
    .lean()
    .exec()
  return serializeOrder(doc)
}

export async function createPurchaseOrder({ userId, actorId, supplierId, lines }) {
  const supplier = await Supplier.findOne({ _id: supplierId, userId }).select('_id name archivedAt').lean().exec()
  if (!supplier) {
    throw new AppError(404, 'SUPPLIER_NOT_FOUND', 'Selected supplier could not be found.')
  }
  if (supplier.archivedAt) {
    throw new AppError(409, 'SUPPLIER_ARCHIVED', 'Cannot create an order for an archived supplier.')
  }

  const productIds = [...new Set(lines.map((line) => line.productId))]
  const products = await Product.find({ _id: { $in: productIds }, userId })
    .select('_id sku name archivedAt')
    .lean()
    .exec()
  const productById = new Map(products.map((product) => [product._id.toString(), product]))

  let totalMinor = 0
  const preparedLines = lines.map((line) => {
    const product = productById.get(line.productId)
    if (!product) {
      throw new AppError(404, 'PRODUCT_NOT_FOUND', 'One or more selected products could not be found.')
    }
    if (product.archivedAt) {
      throw new AppError(409, 'PRODUCT_ARCHIVED', `Product ${product.sku} is archived and cannot be ordered.`)
    }

    const lineTotal = line.quantity * line.unitCostMinor
    totalMinor += lineTotal
    if (!Number.isSafeInteger(totalMinor)) {
      throw new AppError(400, 'INVALID_TOTAL', 'Order total exceeds supported limit.')
    }

    return {
      productId: product._id,
      skuSnapshot: product.sku,
      nameSnapshot: product.name,
      quantity: line.quantity,
      unitCostMinor: line.unitCostMinor,
    }
  })

  const created = await PurchaseOrder.create({
    userId,
    supplierId: supplier._id,
    status: 'Pending',
    lines: preparedLines,
    totalMinor,
    createdBy: actorId,
  })

  return findPurchaseOrderById({ userId, orderId: created._id })
}

export async function receivePurchaseOrder({ userId, actorId, orderId }) {
  return runInTransaction(async (session) => {
    const order = await PurchaseOrder.findOneAndUpdate(
      { _id: orderId, userId, status: 'Pending' },
      { $set: { status: 'Received', receivedAt: new Date() } },
      { new: true, session },
    )
      .populate('supplierId', 'name')
      .exec()

    if (!order) {
      const existing = await PurchaseOrder.findOne({ _id: orderId, userId }).session(session).lean().exec()
      if (!existing) {
        throw new AppError(404, 'PURCHASE_ORDER_NOT_FOUND', 'Purchase order could not be found.')
      }
      if (existing.status === 'Received') {
        throw new AppError(409, 'ORDER_ALREADY_RECEIVED', 'This purchase order has already been received.')
      }
      throw new AppError(409, 'ORDER_ALREADY_CANCELLED', 'Cancelled purchase orders cannot be received.')
    }

    for (const line of order.lines) {
      const product = await Product.findOne({ _id: line.productId, userId }).session(session).exec()
      if (!product) {
        throw new AppError(404, 'PRODUCT_NOT_FOUND', `Product ${line.skuSnapshot} could not be found.`)
      }
      if (product.archivedAt) {
        throw new AppError(409, 'PRODUCT_ARCHIVED', `Product ${product.sku} is archived and cannot receive stock.`)
      }

      const updatedProduct = await Product.findOneAndUpdate(
        { _id: product._id, userId, archivedAt: null, version: product.version },
        { $inc: { quantity: line.quantity, version: 1 } },
        { new: true, session },
      ).exec()

      if (!updatedProduct) {
        throw new AppError(409, 'STOCK_UPDATE_CONFLICT', 'Stock could not be updated due to a concurrent change.')
      }

      await StockMovement.create([{
        userId,
        productId: product._id,
        type: 'PurchaseOrderReceipt',
        quantity: line.quantity,
        quantityBefore: product.quantity,
        quantityAfter: updatedProduct.quantity,
        reason: `Purchase order receipt (${line.skuSnapshot})`,
        actorId,
        purchaseOrderId: order._id,
        sourceReceiptKey: `po:${order._id.toString()}:line:${line._id.toString()}`,
      }], { session })
    }

    return serializeOrder(order)
  })
}

export async function cancelPurchaseOrder({ userId, orderId }) {
  const order = await PurchaseOrder.findOneAndUpdate(
    { _id: orderId, userId, status: 'Pending' },
    { $set: { status: 'Cancelled', cancelledAt: new Date() } },
    { new: true },
  )
    .populate('supplierId', 'name')
    .lean()
    .exec()

  if (!order) {
    const existing = await PurchaseOrder.findOne({ _id: orderId, userId }).lean().exec()
    if (!existing) {
      throw new AppError(404, 'PURCHASE_ORDER_NOT_FOUND', 'Purchase order could not be found.')
    }
    if (existing.status === 'Received') {
      throw new AppError(409, 'ORDER_ALREADY_RECEIVED', 'Received purchase orders cannot be cancelled.')
    }
    throw new AppError(409, 'ORDER_ALREADY_CANCELLED', 'This purchase order is already cancelled.')
  }

  return serializeOrder(order)
}

