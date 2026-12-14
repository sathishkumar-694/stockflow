import mongoose from 'mongoose'

const isNonnegativeInteger = (value) => Number.isSafeInteger(value) && value >= 0

const productSchema = new mongoose.Schema({
  userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, immutable: true },
  sku: { type: String, required: true, trim: true, uppercase: true, maxlength: 64 },
  name: { type: String, required: true, trim: true, maxlength: 160 },
  category: { type: String, required: true, trim: true, maxlength: 100 },
  unitPriceMinor: { type: Number, required: true, min: 0, validate: isNonnegativeInteger },
  quantity: { type: Number, required: true, min: 0, validate: isNonnegativeInteger, default: 0 },
  reorderLevel: { type: Number, required: true, min: 0, validate: isNonnegativeInteger, default: 0 },
  supplierId: { type: mongoose.Schema.Types.ObjectId, ref: 'Supplier', default: null },
  version: { type: Number, required: true, min: 0, default: 0, validate: isNonnegativeInteger },
  archivedAt: { type: Date, default: null },
}, { timestamps: true, versionKey: false, strict: 'throw' })

productSchema.index({ userId: 1, sku: 1 }, { unique: true, name: 'product_owner_sku_unique' })
productSchema.index({ userId: 1, archivedAt: 1, name: 1 }, { name: 'product_owner_active_name' })
productSchema.index({ userId: 1, archivedAt: 1, quantity: 1, reorderLevel: 1 }, { name: 'product_owner_stock_alerts' })

export const Product = mongoose.model('Product', productSchema)
