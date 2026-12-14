import { useCallback, useState } from 'react'
import {
  formatDateTime,
  formatMinorCurrency,
  minorToMajorInput,
  parseMajorToMinor,
} from '../../app/formatters.js'
import { useResourceQuery } from '../../app/useResourceQuery.js'
import { AlertBanner, PaginationControls, StatusBadge } from '../../components/UiPrimitives.jsx'
import { listProducts } from '../products/products.api.js'
import { listSuppliers } from '../suppliers/suppliers.api.js'
import {
  cancelPurchaseOrder,
  createPurchaseOrder,
  listPurchaseOrders,
  receivePurchaseOrder,
} from './purchaseOrders.api.js'

const statusTone = {
  Pending: 'warning',
  Received: 'success',
  Cancelled: 'neutral',
}

function emptyLine() {
  return { productId: '', quantity: '1', unitCost: '0.00' }
}

export function PurchaseOrdersPage() {
  const [filters, setFilters] = useState({ status: 'all', page: 1 })
  const [actionError, setActionError] = useState(null)
  const [busyOrderId, setBusyOrderId] = useState(null)

  const [formOpen, setFormOpen] = useState(false)
  const [supplierId, setSupplierId] = useState('')
  const [lines, setLines] = useState([emptyLine()])
  const [saving, setSaving] = useState(false)
  const [formError, setFormError] = useState(null)

  const fetchOrders = useCallback(() => listPurchaseOrders({
    status: filters.status,
    page: filters.page,
    limit: 15,
  }), [filters])
  const fetchSuppliers = useCallback(() => listSuppliers({ status: 'active', limit: 100 }), [])
  const fetchProducts = useCallback(() => listProducts({ status: 'active', limit: 100 }), [])

  const { data, loading, error, reload } = useResourceQuery(fetchOrders)
  const { data: suppliersData } = useResourceQuery(fetchSuppliers)
  const { data: productsData, reload: reloadProducts } = useResourceQuery(fetchProducts)

  const items = data?.items ?? []
  const pagination = data?.pagination ?? null
  const suppliers = suppliersData?.items ?? []
  const products = productsData?.items ?? []

  function handleLineChange(index, patch) {
    setLines((prev) => prev.map((line, i) => {
      if (i !== index) return line
      const next = { ...line, ...patch }
      if (patch.productId !== undefined) {
        const product = products.find((item) => item.id === patch.productId)
        if (product) {
          next.unitCost = minorToMajorInput(product.unitPriceMinor)
        }
      }
      return next
    }))
  }

  const draftTotalMinor = lines.reduce((sum, line) => {
    const qty = Number.parseInt(line.quantity, 10)
    const cost = parseMajorToMinor(line.unitCost)
    if (!Number.isSafeInteger(qty) || qty < 1 || cost === null) return sum
    return sum + qty * cost
  }, 0)

  async function handleCreateSubmit(event) {
    event.preventDefault()
    setFormError(null)

    const preparedLines = []
    for (const line of lines) {
      if (!line.productId) {
        setFormError('Select a product for every order line.')
        return
      }
      const quantity = Number.parseInt(line.quantity, 10)
      if (!Number.isSafeInteger(quantity) || quantity < 1) {
        setFormError('Each line quantity must be a whole number of at least 1.')
        return
      }
      const unitCostMinor = parseMajorToMinor(line.unitCost)
      if (unitCostMinor === null) {
        setFormError('Enter valid non-negative unit costs with up to 2 decimal places.')
        return
      }
      preparedLines.push({ productId: line.productId, quantity, unitCostMinor })
    }

    setSaving(true)
    try {
      await createPurchaseOrder({ supplierId, lines: preparedLines })
      setFormOpen(false)
      setSupplierId('')
      setLines([emptyLine()])
      reload()
    } catch (requestError) {
      setFormError(requestError)
    } finally {
      setSaving(false)
    }
  }

  async function handleOrderAction(orderId, action) {
    setActionError(null)
    setBusyOrderId(orderId)
    try {
      if (action === 'receive') {
        await receivePurchaseOrder(orderId)
        reloadProducts()
      } else {
        await cancelPurchaseOrder(orderId)
      }
      reload()
    } catch (requestError) {
      setActionError(requestError)
    } finally {
      setBusyOrderId(null)
    }
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900">Purchase Orders</h1>
          <p className="mt-1 text-sm text-slate-600">Create supplier restock orders and receive inventory atomically.</p>
        </div>
        <button
          className="rounded-lg bg-emerald-800 px-4 py-2 text-sm font-semibold text-white hover:bg-emerald-900"
          onClick={() => {
            setFormError(null)
            setFormOpen((open) => !open)
          }}
          type="button"
        >
          {formOpen ? 'Close order form' : 'New purchase order'}
        </button>
      </div>

      {formOpen && (
        <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
          <h2 className="text-lg font-semibold text-slate-900">Create purchase order</h2>
          <form className="mt-4 space-y-4" onSubmit={handleCreateSubmit}>
            <AlertBanner error={formError} />
            <label className="block max-w-md text-sm font-medium text-slate-700">
              Supplier *
              <select
                className="mt-1 block w-full rounded-lg border border-slate-300 px-3 py-2 text-slate-900"
                required
                value={supplierId}
                onChange={(event) => setSupplierId(event.target.value)}
              >
                <option value="">Select an active supplier…</option>
                {suppliers.map((supplier) => (
                  <option key={supplier.id} value={supplier.id}>
                    {supplier.name}
                  </option>
                ))}
              </select>
            </label>

            <div className="space-y-3">
              <div className="flex items-center justify-between">
                <span className="text-sm font-medium text-slate-700">Line items</span>
                <button
                  className="rounded-lg border border-slate-300 px-3 py-1 text-xs font-medium text-slate-700 hover:bg-slate-50"
                  onClick={() => setLines((prev) => [...prev, emptyLine()])}
                  type="button"
                >
                  + Add line
                </button>
              </div>
              {lines.map((line, index) => (
                <div key={index} className="grid gap-3 rounded-xl border border-slate-200 bg-slate-50/70 p-3 sm:grid-cols-12">
                  <label className="block text-xs font-medium text-slate-700 sm:col-span-6">
                    Product *
                    <select
                      className="mt-1 block w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900"
                      required
                      value={line.productId}
                      onChange={(event) => handleLineChange(index, { productId: event.target.value })}
                    >
                      <option value="">Select product…</option>
                      {products.map((product) => (
                        <option key={product.id} value={product.id}>
                          {product.sku} — {product.name}
                        </option>
                      ))}
                    </select>
                  </label>
                  <label className="block text-xs font-medium text-slate-700 sm:col-span-2">
                    Qty *
                    <input
                      className="mt-1 block w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900"
                      min={1}
                      required
                      type="number"
                      value={line.quantity}
                      onChange={(event) => handleLineChange(index, { quantity: event.target.value })}
                    />
                  </label>
                  <label className="block text-xs font-medium text-slate-700 sm:col-span-3">
                    Unit Cost ($) *
                    <input
                      className="mt-1 block w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900"
                      inputMode="decimal"
                      required
                      value={line.unitCost}
                      onChange={(event) => handleLineChange(index, { unitCost: event.target.value })}
                    />
                  </label>
                  <div className="flex items-end sm:col-span-1">
                    {lines.length > 1 && (
                      <button
                        className="w-full rounded-lg border border-slate-300 bg-white px-2 py-2 text-xs font-medium text-slate-600 hover:bg-slate-100"
                        onClick={() => setLines((prev) => prev.filter((_, i) => i !== index))}
                        type="button"
                      >
                        Remove
                      </button>
                    )}
                  </div>
                </div>
              ))}
            </div>

            <div className="flex flex-wrap items-center justify-between gap-4 border-t border-slate-200 pt-4">
              <div className="text-sm font-medium text-slate-700">
                Estimated Total: <span className="text-base font-bold text-slate-900">{formatMinorCurrency(draftTotalMinor)}</span>
              </div>
              <div className="flex gap-3">
                <button
                  className="rounded-lg border border-slate-300 px-4 py-2 text-sm font-medium hover:bg-slate-50"
                  onClick={() => setFormOpen(false)}
                  type="button"
                >
                  Cancel
                </button>
                <button
                  className="rounded-lg bg-emerald-800 px-4 py-2 text-sm font-semibold text-white hover:bg-emerald-900 disabled:opacity-60"
                  disabled={saving || suppliers.length === 0 || products.length === 0}
                  type="submit"
                >
                  {saving ? 'Creating…' : 'Create purchase order'}
                </button>
              </div>
            </div>
          </form>
        </section>
      )}

      <div className="flex items-center gap-3 rounded-xl border border-slate-200 bg-white p-4">
        <label className="text-sm font-medium text-slate-700" htmlFor="po-status-filter">
          Status:
        </label>
        <select
          id="po-status-filter"
          className="rounded-lg border border-slate-300 px-3 py-2 text-sm"
          value={filters.status}
          onChange={(event) => setFilters({ status: event.target.value, page: 1 })}
        >
          <option value="all">All</option>
          <option value="Pending">Pending</option>
          <option value="Received">Received</option>
          <option value="Cancelled">Cancelled</option>
        </select>
      </div>

      <AlertBanner error={actionError ?? error} />

      <div className="space-y-4">
        {loading && items.length === 0 ? (
          <div className="rounded-2xl border border-slate-200 bg-white p-8 text-center text-sm text-slate-500">
            Loading purchase orders…
          </div>
        ) : items.length === 0 ? (
          <div className="rounded-2xl border border-slate-200 bg-white p-8 text-center text-sm text-slate-500">
            No purchase orders found.
          </div>
        ) : (
          items.map((order) => (
            <article key={order.id} className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
              <div className="flex flex-wrap items-start justify-between gap-4">
                <div>
                  <div className="flex items-center gap-3">
                    <h3 className="font-semibold text-slate-900">{order.supplier?.name ?? 'Supplier'}</h3>
                    <StatusBadge tone={statusTone[order.status] ?? 'neutral'}>{order.status}</StatusBadge>
                  </div>
                  <p className="mt-1 text-xs text-slate-500">
                    Created {formatDateTime(order.createdAt)}
                    {order.receivedAt ? ` · Received ${formatDateTime(order.receivedAt)}` : ''}
                    {order.cancelledAt ? ` · Cancelled ${formatDateTime(order.cancelledAt)}` : ''}
                  </p>
                </div>
                <div className="flex items-center gap-3">
                  <span className="text-base font-bold text-slate-900">{formatMinorCurrency(order.totalMinor)}</span>
                  {order.status === 'Pending' && (
                    <>
                      <button
                        className="rounded-lg bg-emerald-800 px-3 py-1.5 text-xs font-semibold text-white hover:bg-emerald-900 disabled:opacity-60"
                        disabled={busyOrderId === order.id}
                        onClick={() => void handleOrderAction(order.id, 'receive')}
                        type="button"
                      >
                        {busyOrderId === order.id ? 'Processing…' : 'Mark received'}
                      </button>
                      <button
                        className="rounded-lg border border-slate-300 px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50 disabled:opacity-60"
                        disabled={busyOrderId === order.id}
                        onClick={() => void handleOrderAction(order.id, 'cancel')}
                        type="button"
                      >
                        Cancel
                      </button>
                    </>
                  )}
                </div>
              </div>
              <div className="mt-4 overflow-x-auto rounded-lg border border-slate-100">
                <table className="min-w-full divide-y divide-slate-100 text-left text-xs">
                  <thead className="bg-slate-50 font-semibold uppercase tracking-wider text-slate-500">
                    <tr>
                      <th className="px-3 py-2">SKU</th>
                      <th className="px-3 py-2">Item</th>
                      <th className="px-3 py-2">Qty</th>
                      <th className="px-3 py-2">Unit Cost</th>
                      <th className="px-3 py-2 text-right">Line Total</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {order.lines.map((line) => (
                      <tr key={line.id}>
                        <td className="px-3 py-2 font-mono text-slate-700">{line.skuSnapshot}</td>
                        <td className="px-3 py-2 text-slate-900">{line.nameSnapshot}</td>
                        <td className="px-3 py-2 text-slate-700">{line.quantity}</td>
                        <td className="px-3 py-2 text-slate-700">{formatMinorCurrency(line.unitCostMinor)}</td>
                        <td className="px-3 py-2 text-right font-medium text-slate-900">{formatMinorCurrency(line.lineTotalMinor)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </article>
          ))
        )}
        <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white">
          <PaginationControls
            pagination={pagination}
            onPageChange={(nextPage) => setFilters({ ...filters, page: nextPage })}
          />
        </div>
      </div>
    </div>
  )
}

