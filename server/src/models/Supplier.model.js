import mongoose from 'mongoose'

const supplierSchema = new mongoose.Schema({
  userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, immutable: true },
  name: { type: String, required: true, trim: true, maxlength: 160 },
  email: { type: String, trim: true, lowercase: true, maxlength: 254 },
  phone: { type: String, trim: true, maxlength: 40 },
  address: { type: String, trim: true, maxlength: 500 },
  notes: { type: String, trim: true, maxlength: 2000 },
  archivedAt: { type: Date, default: null },
}, { timestamps: true, versionKey: false, strict: 'throw' })

supplierSchema.index({ userId: 1, archivedAt: 1, name: 1 }, { name: 'supplier_owner_active_name' })

export const Supplier = mongoose.model('Supplier', supplierSchema)
