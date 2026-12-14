import mongoose from 'mongoose'

const isPositiveInteger = (value) => Number.isSafeInteger(value) && value > 0
const isNonnegativeInteger = (value) => Number.isSafeInteger(value) && value >= 0

const stockMovementSchema = new mongoose.Schema({
  userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, immutable: true },
  productId: { type: mongoose.Schema.Types.ObjectId, ref: 'Product', required: true, immutable: true },
  type: {
    type: String,
    enum: ['StockIn', 'StockOut', 'PurchaseOrderReceipt'],
    required: true,
    immutable: true,
  },
  quantity: { type: Number, required: true, min: 1, validate: isPositiveInteger, immutable: true },
  quantityBefore: { type: Number, required: true, min: 0, validate: isNonnegativeInteger, immutable: true },
  quantityAfter: { type: Number, required: true, min: 0, validate: isNonnegativeInteger, immutable: true },
  reason: { type: String, required: true, trim: true, maxlength: 160, immutable: true },
  note: { type: String, trim: true, maxlength: 2000, immutable: true },
  actorId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, immutable: true },
  purchaseOrderId: { type: mongoose.Schema.Types.ObjectId, ref: 'PurchaseOrder', immutable: true },
  sourceReceiptKey: { type: String, immutable: true },
}, { timestamps: { createdAt: true, updatedAt: false }, versionKey: false, strict: 'throw' })

stockMovementSchema.index({ userId: 1, createdAt: -1 }, { name: 'movement_owner_recent' })
stockMovementSchema.index({ userId: 1, productId: 1, createdAt: -1 }, { name: 'movement_product_history' })
stockMovementSchema.index(
  { userId: 1, sourceReceiptKey: 1 },
  { unique: true, partialFilterExpression: { sourceReceiptKey: { $type: 'string' } }, name: 'movement_receipt_once' },
)

export const StockMovement = mongoose.model('StockMovement', stockMovementSchema)
