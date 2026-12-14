import mongoose from 'mongoose'

const isPositiveInteger = (value) => Number.isSafeInteger(value) && value > 0
const isNonnegativeInteger = (value) => Number.isSafeInteger(value) && value >= 0

const lineSchema = new mongoose.Schema({
  productId: { type: mongoose.Schema.Types.ObjectId, ref: 'Product', required: true },
  skuSnapshot: { type: String, required: true, trim: true, maxlength: 64 },
  nameSnapshot: { type: String, required: true, trim: true, maxlength: 160 },
  quantity: { type: Number, required: true, min: 1, validate: isPositiveInteger },
  unitCostMinor: { type: Number, required: true, min: 0, validate: isNonnegativeInteger },
}, { _id: true, strict: 'throw' })

const purchaseOrderSchema = new mongoose.Schema({
  userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, immutable: true },
  supplierId: { type: mongoose.Schema.Types.ObjectId, ref: 'Supplier', required: true, immutable: true },
  status: { type: String, enum: ['Pending', 'Received', 'Cancelled'], required: true, default: 'Pending' },
  lines: { type: [lineSchema], required: true, validate: [(lines) => lines.length > 0, 'Order requires at least one line'] },
  totalMinor: { type: Number, required: true, min: 0, validate: isNonnegativeInteger },
  createdBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, immutable: true },
  receivedAt: { type: Date, default: null },
  cancelledAt: { type: Date, default: null },
}, { timestamps: true, versionKey: false, strict: 'throw' })

purchaseOrderSchema.index({ userId: 1, createdAt: -1 }, { name: 'order_owner_recent' })
purchaseOrderSchema.index({ userId: 1, status: 1, createdAt: -1 }, { name: 'order_owner_status_recent' })

export const PurchaseOrder = mongoose.model('PurchaseOrder', purchaseOrderSchema)
