import { useCallback, useState } from 'react'
import {
  formatMinorCurrency,
  minorToMajorInput,
  parseMajorToMinor,
  parseNonNegativeInt,
} from '../../app/formatters.js'
import { useResourceQuery } from '../../app/useResourceQuery.js'
import { AlertBanner, PaginationControls, StatusBadge } from '../../components/UiPrimitives.jsx'
import { listSuppliers } from '../suppliers/suppliers.api.js'
import {
  archiveProduct,
  createProduct,
  listProducts,
  restoreProduct,
  updateProduct,
} from './products.api.js'

const emptyForm = {
  sku: '',
  name: '',
  category: '',
  unitPrice: '0.00',
  quantity: '0',
  reorderLevel: '0',
  supplierId: '',
}

export function ProductsPage() {
  const [filters, setFilters] = useState({
    q: '',
    category: '',
    lowStock: false,
    status: 'active',
    page: 1,
  })
  const [actionError, setActionError] = useState(null)

  const fetchProducts = useCallback(() => listProducts({
    q: filters.q,
    category: filters.category,
    lowStock: filters.lowStock ? 'true' : undefined,
    status: filters.status,
    page: filters.page,
    limit: 15,
  }), [filters])

  const fetchSuppliers = useCallback(() => listSuppliers({ status: 'active', limit: 100 }), [])

  const { data, loading, error, reload } = useResourceQuery(fetchProducts)
  const { data: suppliersData } = useResourceQuery(fetchSuppliers)

  const items = data?.items ?? []
  const categories = data?.categories ?? []
  const pagination = data?.pagination ?? null
  const suppliers = suppliersData?.items ?? []

  const [editingProduct, setEditingProduct] = useState(null)
  const [formOpen, setFormOpen] = useState(false)
  const [form, setForm] = useState(emptyForm)
  const [saving, setSaving] = useState(false)
  const [formError, setFormError] = useState(null)

  function openCreate() {
    setEditingProduct(null)
    setForm(emptyForm)
    setFormError(null)
    setFormOpen(true)
  }

  function openEdit(product) {
    setEditingProduct(product)
    setForm({
      sku: product.sku,
      name: product.name,
      category: product.category,
      unitPrice: minorToMajorInput(product.unitPriceMinor),
      quantity: String(product.quantity),
      reorderLevel: String(product.reorderLevel),
      supplierId: product.supplierId ?? '',
    })
    setFormError(null)
    setFormOpen(true)
  }

  async function handleSubmit(event) {
    event.preventDefault()
    setFormError(null)

    const unitPriceMinor = parseMajorToMinor(form.unitPrice)
    if (unitPriceMinor === null) {
      setFormError('Enter a valid non-negative price with up to 2 decimal places.')
      return
    }

    const reorderLevel = parseNonNegativeInt(form.reorderLevel)
    if (reorderLevel === null) {
      setFormError('Reorder level must be a whole number of 0 or more.')
      return
    }

    setSaving(true)
    try {
      if (editingProduct) {
        await updateProduct(editingProduct.id, {
          sku: form.sku,
          name: form.name,
          category: form.category,
          unitPriceMinor,
          reorderLevel,
          supplierId: form.supplierId || null,
          version: editingProduct.version,
        })
      } else {
        const quantity = parseNonNegativeInt(form.quantity)
        if (quantity === null) {
          setFormError('Initial quantity must be a whole number of 0 or more.')
          setSaving(false)
          return
        }
        await createProduct({
          sku: form.sku,
          name: form.name,
          category: form.category,
          unitPriceMinor,
          quantity,
          reorderLevel,
          supplierId: form.supplierId || null,
        })
      }

      setFormOpen(false)
      setEditingProduct(null)
      setForm(emptyForm)
      reload()
    } catch (requestError) {
      setFormError(requestError)
    } finally {
      setSaving(false)
    }
  }

  async function handleArchiveToggle(product) {
    setActionError(null)
    try {
      if (product.archivedAt) {
        await restoreProduct(product.id)
      } else {
        await archiveProduct(product.id)
      }
      if (items.length === 1 && filters.page > 1) {
        setFilters((prev) => ({ ...prev, page: prev.page - 1 }))
      } else {
        reload()
      }
    } catch (requestError) {
      setActionError(requestError)
    }
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900">Products</h1>
          <p className="mt-1 text-sm text-slate-600">Track SKUs, pricing, reorder thresholds, and assigned suppliers.</p>
        </div>
        <button
          className="rounded-lg bg-emerald-800 px-4 py-2 text-sm font-semibold text-white hover:bg-emerald-900"
          onClick={openCreate}
          type="button"
        >
          Add product
        </button>
      </div>

      {formOpen && (
        <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
          <div className="flex items-center justify-between">
            <h2 className="text-lg font-semibold text-slate-900">
              {editingProduct ? `Edit ${editingProduct.sku}` : 'New product'}
            </h2>
            <button
              className="text-sm font-medium text-slate-500 hover:text-slate-800"
              onClick={() => setFormOpen(false)}
              type="button"
            >
              Cancel
            </button>
          </div>
          <form className="mt-4 grid gap-4 sm:grid-cols-3" onSubmit={handleSubmit}>
            <div className="sm:col-span-3">
              <AlertBanner error={formError} />
            </div>
            <label className="block text-sm font-medium text-slate-700">
              SKU *
              <input
                className="mt-1 block w-full rounded-lg border border-slate-300 px-3 py-2 uppercase text-slate-900"
                maxLength={64}
                required
                value={form.sku}
                onChange={(event) => setForm({ ...form, sku: event.target.value })}
              />
            </label>
            <label className="block text-sm font-medium text-slate-700 sm:col-span-2">
              Name *
              <input
                className="mt-1 block w-full rounded-lg border border-slate-300 px-3 py-2 text-slate-900"
                maxLength={160}
                required
                value={form.name}
                onChange={(event) => setForm({ ...form, name: event.target.value })}
              />
            </label>
            <label className="block text-sm font-medium text-slate-700">
              Category *
              <input
                className="mt-1 block w-full rounded-lg border border-slate-300 px-3 py-2 text-slate-900"
                maxLength={100}
                required
                value={form.category}
                onChange={(event) => setForm({ ...form, category: event.target.value })}
              />
            </label>
            <label className="block text-sm font-medium text-slate-700">
              Unit Price ($) *
              <input
                className="mt-1 block w-full rounded-lg border border-slate-300 px-3 py-2 text-slate-900"
                inputMode="decimal"
                required
                value={form.unitPrice}
                onChange={(event) => setForm({ ...form, unitPrice: event.target.value })}
              />
            </label>
            <label className="block text-sm font-medium text-slate-700">
              Reorder Level *
              <input
                className="mt-1 block w-full rounded-lg border border-slate-300 px-3 py-2 text-slate-900"
                min={0}
                required
                type="number"
                value={form.reorderLevel}
                onChange={(event) => setForm({ ...form, reorderLevel: event.target.value })}
              />
            </label>
            {!editingProduct && (
              <label className="block text-sm font-medium text-slate-700">
                Initial Quantity *
                <input
                  className="mt-1 block w-full rounded-lg border border-slate-300 px-3 py-2 text-slate-900"
                  min={0}
                  required
                  type="number"
                  value={form.quantity}
                  onChange={(event) => setForm({ ...form, quantity: event.target.value })}
                />
              </label>
            )}
            <label className={`block text-sm font-medium text-slate-700 ${editingProduct ? 'sm:col-span-3' : 'sm:col-span-2'}`}>
              Supplier
              <select
                className="mt-1 block w-full rounded-lg border border-slate-300 px-3 py-2 text-slate-900"
                value={form.supplierId}
                onChange={(event) => setForm({ ...form, supplierId: event.target.value })}
              >
                <option value="">No supplier assigned</option>
                {editingProduct?.supplier && !suppliers.some((s) => s.id === editingProduct.supplier.id) && (
                  <option value={editingProduct.supplier.id}>
                    {editingProduct.supplier.name} (Archived)
                  </option>
                )}
                {suppliers.map((supplier) => (
                  <option key={supplier.id} value={supplier.id}>
                    {supplier.name}
                  </option>
                ))}
              </select>
            </label>
            <div className="flex justify-end gap-3 sm:col-span-3">
              <button
                className="rounded-lg border border-slate-300 px-4 py-2 text-sm font-medium hover:bg-slate-50"
                onClick={() => setFormOpen(false)}
                type="button"
              >
                Cancel
              </button>
              <button
                className="rounded-lg bg-emerald-800 px-4 py-2 text-sm font-semibold text-white hover:bg-emerald-900 disabled:opacity-60"
                disabled={saving}
                type="submit"
              >
                {saving ? 'Saving…' : editingProduct ? 'Save changes' : 'Create product'}
              </button>
            </div>
          </form>
        </section>
      )}

      <div className="flex flex-wrap items-center gap-3 rounded-xl border border-slate-200 bg-white p-4">
        <input
          aria-label="Search products"
          className="min-w-[220px] flex-1 rounded-lg border border-slate-300 px-3 py-2 text-sm"
          placeholder="Search by SKU or product name…"
          type="search"
          value={filters.q}
          onChange={(event) => setFilters({ ...filters, q: event.target.value, page: 1 })}
        />
        <select
          aria-label="Filter by category"
          className="rounded-lg border border-slate-300 px-3 py-2 text-sm"
          value={filters.category}
          onChange={(event) => setFilters({ ...filters, category: event.target.value, page: 1 })}
        >
          <option value="">All categories</option>
          {categories.map((category) => (
            <option key={category} value={category}>
              {category}
            </option>
          ))}
        </select>
        <select
          aria-label="Filter product status"
          className="rounded-lg border border-slate-300 px-3 py-2 text-sm"
          value={filters.status}
          onChange={(event) => setFilters({ ...filters, status: event.target.value, page: 1 })}
        >
          <option value="active">Active</option>
          <option value="archived">Archived</option>
          <option value="all">All</option>
        </select>
        <label className="inline-flex items-center gap-2 text-sm text-slate-700">
          <input
            checked={filters.lowStock}
            onChange={(event) => setFilters({ ...filters, lowStock: event.target.checked, page: 1 })}
            type="checkbox"
          />
          Low stock only
        </label>
      </div>

      <AlertBanner error={actionError ?? error} />

      <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
        {loading && items.length === 0 ? (
          <p className="p-8 text-center text-sm text-slate-500">Loading products…</p>
        ) : items.length === 0 ? (
          <p className="p-8 text-center text-sm text-slate-500">No products match the current filter.</p>
        ) : (
          <div className="overflow-x-auto">
            <table className="min-w-full divide-y divide-slate-200 text-left text-sm">
              <thead className="bg-slate-50 text-xs font-semibold uppercase tracking-wider text-slate-500">
                <tr>
                  <th className="px-4 py-3">SKU</th>
                  <th className="px-4 py-3">Product</th>
                  <th className="px-4 py-3">Supplier</th>
                  <th className="px-4 py-3">Unit Price</th>
                  <th className="px-4 py-3">Stock</th>
                  <th className="px-4 py-3">Status</th>
                  <th className="px-4 py-3 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {items.map((product) => (
                  <tr key={product.id} className="hover:bg-slate-50/70">
                    <td className="px-4 py-3 font-mono text-xs font-semibold text-slate-700">{product.sku}</td>
                    <td className="px-4 py-3">
                      <div className="font-medium text-slate-900">{product.name}</div>
                      <div className="text-xs text-slate-500">{product.category}</div>
                    </td>
                    <td className="px-4 py-3 text-slate-600">{product.supplier?.name ?? '—'}</td>
                    <td className="px-4 py-3 text-slate-700">{formatMinorCurrency(product.unitPriceMinor)}</td>
                    <td className="px-4 py-3">
                      <div className="flex items-center gap-2">
                        <span className="font-medium text-slate-900">{product.quantity}</span>
                        <span className="text-xs text-slate-500">(min {product.reorderLevel})</span>
                        {product.isLowStock && !product.archivedAt && (
                          <StatusBadge tone="warning">Low stock</StatusBadge>
                        )}
                      </div>
                    </td>
                    <td className="px-4 py-3">
                      <StatusBadge tone={product.archivedAt ? 'neutral' : 'success'}>
                        {product.archivedAt ? 'Archived' : 'Active'}
                      </StatusBadge>
                    </td>
                    <td className="px-4 py-3 text-right">
                      <div className="inline-flex gap-2">
                        <button
                          className="rounded-md border border-slate-300 px-2.5 py-1 text-xs font-medium text-slate-700 hover:bg-slate-50"
                          onClick={() => openEdit(product)}
                          type="button"
                        >
                          Edit
                        </button>
                        <button
                          className="rounded-md border border-slate-300 px-2.5 py-1 text-xs font-medium text-slate-700 hover:bg-slate-50"
                          onClick={() => void handleArchiveToggle(product)}
                          type="button"
                        >
                          {product.archivedAt ? 'Restore' : 'Archive'}
                        </button>
                      </div>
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

