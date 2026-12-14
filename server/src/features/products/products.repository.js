import { Product } from '../../models/Product.model.js'
import { Supplier } from '../../models/Supplier.model.js'
import { buildPaginationMeta, buildStatusFilter, escapeRegex } from '../../utils/validation.js'

function serializeProduct(doc) {
  if (!doc) return null
  const populatedSupplier = doc.supplierId && typeof doc.supplierId === 'object' && doc.supplierId.name
    ? {
        id: (doc.supplierId._id ?? doc.supplierId.id).toString(),
        name: doc.supplierId.name,
        archivedAt: doc.supplierId.archivedAt ?? null,
      }
    : null

  return {
    id: (doc._id ?? doc.id).toString(),
    sku: doc.sku,
    name: doc.name,
    category: doc.category,
    unitPriceMinor: doc.unitPriceMinor,
    quantity: doc.quantity,
    reorderLevel: doc.reorderLevel,
    supplierId: populatedSupplier ? populatedSupplier.id : (doc.supplierId ? doc.supplierId.toString() : null),
    supplier: populatedSupplier,
    isLowStock: doc.quantity <= doc.reorderLevel,
    version: doc.version,
    archivedAt: doc.archivedAt ?? null,
    createdAt: doc.createdAt ?? null,
    updatedAt: doc.updatedAt ?? null,
  }
}

export async function findSupplierForProduct({ userId, supplierId }) {
  return Supplier.findOne({ _id: supplierId, userId }).select('_id name archivedAt').lean().exec()
}

export async function listProducts({ userId, q, category, supplierId, lowStock, status, page, limit }) {
  const filter = {
    userId,
    ...buildStatusFilter(status),
  }

  if (q) {
    const pattern = new RegExp(escapeRegex(q), 'i')
    filter.$or = [{ sku: pattern }, { name: pattern }]
  }
  if (category) {
    filter.category = new RegExp(`^${escapeRegex(category)}$`, 'i')
  }
  if (supplierId) {
    filter.supplierId = supplierId
  }
  if (lowStock) {
    filter.$expr = { $lte: ['$quantity', '$reorderLevel'] }
  }

  const skip = (page - 1) * limit
  const [docs, total, categories] = await Promise.all([
    Product.find(filter)
      .populate('supplierId', 'name archivedAt')
      .sort({ archivedAt: 1, name: 1, _id: 1 })
      .skip(skip)
      .limit(limit)
      .lean()
      .exec(),
    Product.countDocuments(filter).exec(),
    Product.distinct('category', { userId, archivedAt: null }).exec(),
  ])

  return {
    items: docs.map(serializeProduct),
    categories: categories.sort((a, b) => a.localeCompare(b)),
    pagination: buildPaginationMeta({ page, limit, total }),
  }
}

export async function findProductById({ userId, productId }) {
  const doc = await Product.findOne({ _id: productId, userId })
    .populate('supplierId', 'name archivedAt')
    .lean()
    .exec()
  return serializeProduct(doc)
}

export async function createProduct({ userId, payload }) {
  const doc = await Product.create({
    userId,
    ...payload,
  })
  return findProductById({ userId, productId: doc._id })
}

export async function updateProduct({ userId, productId, payload, expectedVersion }) {
  const filter = { _id: productId, userId }
  if (expectedVersion !== undefined) {
    filter.version = expectedVersion
  }

  const doc = await Product.findOneAndUpdate(
    filter,
    { $set: payload, $inc: { version: 1 } },
    { new: true, runValidators: true },
  )
    .populate('supplierId', 'name archivedAt')
    .lean()
    .exec()

  return serializeProduct(doc)
}

export async function setProductArchived({ userId, productId, archivedAt }) {
  const doc = await Product.findOneAndUpdate(
    { _id: productId, userId },
    { $set: { archivedAt } },
    { new: true },
  )
    .populate('supplierId', 'name archivedAt')
    .lean()
    .exec()

  return serializeProduct(doc)
}

