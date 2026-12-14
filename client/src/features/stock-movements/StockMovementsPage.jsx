import { useCallback, useState } from 'react'
import { formatDateTime } from '../../app/formatters.js'
import { useResourceQuery } from '../../app/useResourceQuery.js'
import { AlertBanner, PaginationControls, StatusBadge } from '../../components/UiPrimitives.jsx'
import { listProducts } from '../products/products.api.js'
import { createStockMovement, listStockMovements } from './stockMovements.api.js'

const typeTone = {
  StockIn: 'success',
  StockOut: 'danger',
  PurchaseOrderReceipt: 'warning',
}

const emptyForm = {
  productId: '',
  type: 'StockIn',
  quantity: '1',
  reason: '',
  note: '',
}

export function StockMovementsPage() {
  const [filters, setFilters] = useState({ productId: '', type: 'all', page: 1 })
  const [form, setForm] = useState(emptyForm)
  const [saving, setSaving] = useState(false)
  const [formError, setFormError] = useState(null)

  const fetchMovements = useCallback(() => listStockMovements({
    productId: filters.productId,
    type: filters.type,
    page: filters.page,
    limit: 20,
  }), [filters])

  const fetchProducts = useCallback(() => listProducts({ status: 'active', limit: 100 }), [])

  const { data, loading, error, reload } = useResourceQuery(fetchMovements)
  const { data: productsData, reload: reloadProducts } = useResourceQuery(fetchProducts)

  const items = data?.items ?? []
  const pagination = data?.pagination ?? null
  const products = productsData?.items ?? []

  const selectedProduct = products.find((product) => product.id === form.productId) ?? null

  async function handleSubmit(event) {
    event.preventDefault()
    setFormError(null)

    const quantity = Number.parseInt(form.quantity, 10)
    if (!Number.isSafeInteger(quantity) || quantity < 1) {
      setFormError('Quantity must be a whole number of at least 1.')
      return
    }

    setSaving(true)
    try {
      await createStockMovement({
        productId: form.productId,
        type: form.type,
        quantity,
        reason: form.reason,
        ...(form.note.trim() ? { note: form.note.trim() } : {}),
        ...(selectedProduct ? { expectedVersion: selectedProduct.version } : {}),
      })
      setForm(emptyForm)
      reload()
      reloadProducts()
    } catch (requestError) {
      setFormError(requestError)
    } finally {
      setSaving(false)
    }
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-slate-900">Stock Movements</h1>
        <p className="mt-1 text-sm text-slate-600">Record manual stock adjustments and inspect the full inventory audit trail.</p>
      </div>

      <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
        <h2 className="text-lg font-semibold text-slate-900">Record adjustment</h2>
        <form className="mt-4 grid gap-4 sm:grid-cols-4" onSubmit={handleSubmit}>
          <div className="sm:col-span-4">
            <AlertBanner error={formError} />
          </div>
          <label className="block text-sm font-medium text-slate-700 sm:col-span-2">
            Product *
            <select
              className="mt-1 block w-full rounded-lg border border-slate-300 px-3 py-2 text-slate-900"
              required
              value={form.productId}
              onChange={(event) => setForm({ ...form, productId: event.target.value })}
            >
              <option value="">Select a product…</option>
              {products.map((product) => (
                <option key={product.id} value={product.id}>
                  {product.sku} — {product.name} (On hand: {product.quantity})
                </option>
              ))}
            </select>
          </label>
          <label className="block text-sm font-medium text-slate-700">
            Type *
            <select
              className="mt-1 block w-full rounded-lg border border-slate-300 px-3 py-2 text-slate-900"
              value={form.type}
              onChange={(event) => setForm({ ...form, type: event.target.value })}
            >
              <option value="StockIn">Stock In (+)</option>
              <option value="StockOut">Stock Out (-)</option>
            </select>
          </label>
          <label className="block text-sm font-medium text-slate-700">
            Quantity *
            <input
              className="mt-1 block w-full rounded-lg border border-slate-300 px-3 py-2 text-slate-900"
              min={1}
              required
              type="number"
              value={form.quantity}
              onChange={(event) => setForm({ ...form, quantity: event.target.value })}
            />
          </label>
          <label className="block text-sm font-medium text-slate-700 sm:col-span-2">
            Reason *
            <input
              className="mt-1 block w-full rounded-lg border border-slate-300 px-3 py-2 text-slate-900"
              maxLength={160}
              placeholder="e.g. Cycle count, damaged goods, customer return"
              required
              value={form.reason}
              onChange={(event) => setForm({ ...form, reason: event.target.value })}
            />
          </label>
          <label className="block text-sm font-medium text-slate-700 sm:col-span-2">
            Note
            <input
              className="mt-1 block w-full rounded-lg border border-slate-300 px-3 py-2 text-slate-900"
              maxLength={2000}
              placeholder="Optional reference or details"
              value={form.note}
              onChange={(event) => setForm({ ...form, note: event.target.value })}
            />
          </label>
          <div className="flex items-center justify-between sm:col-span-4">
            <span className="text-xs text-slate-500">
              {selectedProduct ? `Current on-hand quantity: ${selectedProduct.quantity}` : 'Select an active product to adjust stock.'}
            </span>
            <button
              className="rounded-lg bg-emerald-800 px-4 py-2 text-sm font-semibold text-white hover:bg-emerald-900 disabled:opacity-60"
              disabled={saving || products.length === 0}
              type="submit"
            >
              {saving ? 'Recording…' : 'Record movement'}
            </button>
          </div>
        </form>
      </section>

      <div className="flex flex-wrap items-center gap-3 rounded-xl border border-slate-200 bg-white p-4">
        <select
          aria-label="Filter by product"
          className="min-w-[220px] flex-1 rounded-lg border border-slate-300 px-3 py-2 text-sm"
          value={filters.productId}
          onChange={(event) => setFilters({ ...filters, productId: event.target.value, page: 1 })}
        >
          <option value="">All products</option>
          {products.map((product) => (
            <option key={product.id} value={product.id}>
              {product.sku} — {product.name}
            </option>
          ))}
        </select>
        <select
          aria-label="Filter by movement type"
          className="rounded-lg border border-slate-300 px-3 py-2 text-sm"
          value={filters.type}
          onChange={(event) => setFilters({ ...filters, type: event.target.value, page: 1 })}
        >
          <option value="all">All types</option>
          <option value="StockIn">Stock In</option>
          <option value="StockOut">Stock Out</option>
          <option value="PurchaseOrderReceipt">PO Receipt</option>
        </select>
      </div>

      <AlertBanner error={error} />

      <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
        {loading && items.length === 0 ? (
          <p className="p-8 text-center text-sm text-slate-500">Loading stock movements…</p>
        ) : items.length === 0 ? (
          <p className="p-8 text-center text-sm text-slate-500">No stock movements recorded yet.</p>
        ) : (
          <div className="overflow-x-auto">
            <table className="min-w-full divide-y divide-slate-200 text-left text-sm">
              <thead className="bg-slate-50 text-xs font-semibold uppercase tracking-wider text-slate-500">
                <tr>
                  <th className="px-4 py-3">When</th>
                  <th className="px-4 py-3">Product</th>
                  <th className="px-4 py-3">Type</th>
                  <th className="px-4 py-3">Change</th>
                  <th className="px-4 py-3">Before → After</th>
                  <th className="px-4 py-3">Reason</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {items.map((movement) => (
                  <tr key={movement.id} className="hover:bg-slate-50/70">
                    <td className="px-4 py-3 text-xs text-slate-500">{formatDateTime(movement.createdAt)}</td>
                    <td className="px-4 py-3">
                      <div className="font-medium text-slate-900">{movement.product?.name ?? movement.productId}</div>
                      {movement.product?.sku && <div className="font-mono text-xs text-slate-500">{movement.product.sku}</div>}
                    </td>
                    <td className="px-4 py-3">
                      <StatusBadge tone={typeTone[movement.type] ?? 'neutral'}>
                        {movement.type}
                      </StatusBadge>
                    </td>
                    <td className="px-4 py-3 font-semibold text-slate-900">
                      {movement.type === 'StockOut' ? `-${movement.quantity}` : `+${movement.quantity}`}
                    </td>
                    <td className="px-4 py-3 text-slate-600">
                      {movement.quantityBefore} → <span className="font-semibold text-slate-900">{movement.quantityAfter}</span>
                    </td>
                    <td className="px-4 py-3 text-slate-600">
                      <div>{movement.reason}</div>
                      {movement.note && <div className="text-xs text-slate-500">{movement.note}</div>}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
        <PaginationControls
          pagination={pagination}
          onPageChange={(nextPage) => setFilters({ ...filters, page: nextPage })}
        />
      </div>
    </div>
  )
}

