import mongoose from 'mongoose'
import { Product } from '../../models/Product.model.js'
import { PurchaseOrder } from '../../models/PurchaseOrder.model.js'
import { StockMovement } from '../../models/StockMovement.model.js'
import { Supplier } from '../../models/Supplier.model.js'

export async function getDashboardSummary({ userId }) {
  const ownerObjectId = new mongoose.Types.ObjectId(userId)

  const [
    activeProducts,
    lowStockCount,
    activeSuppliers,
    pendingOrders,
    valuationResult,
    lowStockItems,
    recentMovements,
  ] = await Promise.all([
    Product.countDocuments({ userId, archivedAt: null }).exec(),
    Product.countDocuments({
      userId,
      archivedAt: null,
      $expr: { $lte: ['$quantity', '$reorderLevel'] },
    }).exec(),
    Supplier.countDocuments({ userId, archivedAt: null }).exec(),
    PurchaseOrder.countDocuments({ userId, status: 'Pending' }).exec(),
    Product.aggregate([
      { $match: { userId: ownerObjectId, archivedAt: null } },
      {
        $group: {
          _id: null,
          totalUnits: { $sum: '$quantity' },
          totalValueMinor: { $sum: { $multiply: ['$quantity', '$unitPriceMinor'] } },
        },
      },
    ]).exec(),
    Product.find({
      userId,
      archivedAt: null,
      $expr: { $lte: ['$quantity', '$reorderLevel'] },
    })
      .sort({ quantity: 1, name: 1 })
      .limit(5)
      .select('_id sku name quantity reorderLevel')
      .lean()
      .exec(),
    StockMovement.find({ userId })
      .populate('productId', 'sku name')
      .sort({ createdAt: -1, _id: -1 })
      .limit(5)
      .lean()
      .exec(),
  ])

  const totals = valuationResult[0] ?? { totalUnits: 0, totalValueMinor: 0 }

  return {
    metrics: {
      activeProducts,
      lowStockCount,
      activeSuppliers,
      pendingOrders,
      totalUnits: totals.totalUnits ?? 0,
      totalValueMinor: totals.totalValueMinor ?? 0,
    },
    lowStockItems: lowStockItems.map((item) => ({
      id: item._id.toString(),
      sku: item.sku,
      name: item.name,
      quantity: item.quantity,
      reorderLevel: item.reorderLevel,
    })),
    recentMovements: recentMovements.map((movement) => ({
      id: movement._id.toString(),
      type: movement.type,
      quantity: movement.quantity,
      quantityBefore: movement.quantityBefore,
      quantityAfter: movement.quantityAfter,
      reason: movement.reason,
      createdAt: movement.createdAt ?? null,
      product: movement.productId && typeof movement.productId === 'object'
        ? {
            id: movement.productId._id.toString(),
            sku: movement.productId.sku,
            name: movement.productId.name,
          }
        : null,
    })),
  }
}

