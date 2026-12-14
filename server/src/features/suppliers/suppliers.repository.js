import { Supplier } from '../../models/Supplier.model.js'
import { buildPaginationMeta, buildStatusFilter, escapeRegex } from '../../utils/validation.js'

function serializeSupplier(doc) {
  if (!doc) return null
  return {
    id: (doc._id ?? doc.id).toString(),
    name: doc.name,
    email: doc.email ?? '',
    phone: doc.phone ?? '',
    address: doc.address ?? '',
    notes: doc.notes ?? '',
    archivedAt: doc.archivedAt ?? null,
    createdAt: doc.createdAt ?? null,
    updatedAt: doc.updatedAt ?? null,
  }
}

export async function listSuppliers({ userId, q, status, page, limit }) {
  const filter = {
    userId,
    ...buildStatusFilter(status),
  }

  if (q) {
    const pattern = new RegExp(escapeRegex(q), 'i')
    filter.$or = [{ name: pattern }, { email: pattern }, { phone: pattern }]
  }

  const skip = (page - 1) * limit
  const [docs, total] = await Promise.all([
    Supplier.find(filter)
      .sort({ archivedAt: 1, name: 1, _id: 1 })
      .skip(skip)
      .limit(limit)
      .lean()
      .exec(),
    Supplier.countDocuments(filter).exec(),
  ])

  return {
    items: docs.map(serializeSupplier),
    pagination: buildPaginationMeta({ page, limit, total }),
  }
}

export async function findSupplierById({ userId, supplierId }) {
  const doc = await Supplier.findOne({ _id: supplierId, userId }).lean().exec()
  return serializeSupplier(doc)
}

export async function createSupplier({ userId, payload }) {
  const doc = await Supplier.create({
    userId,
    ...payload,
  })
  return serializeSupplier(doc)
}

export async function updateSupplier({ userId, supplierId, payload }) {
  const doc = await Supplier.findOneAndUpdate(
    { _id: supplierId, userId },
    { $set: payload },
    { new: true, runValidators: true },
  ).lean().exec()
  return serializeSupplier(doc)
}

export async function setSupplierArchived({ userId, supplierId, archivedAt }) {
  const doc = await Supplier.findOneAndUpdate(
    { _id: supplierId, userId },
    { $set: { archivedAt } },
    { new: true },
  ).lean().exec()
  return serializeSupplier(doc)
}

