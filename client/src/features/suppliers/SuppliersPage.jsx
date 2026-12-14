import { useCallback, useState } from 'react'
import { useResourceQuery } from '../../app/useResourceQuery.js'
import { AlertBanner, PaginationControls, StatusBadge } from '../../components/UiPrimitives.jsx'
import {
  archiveSupplier,
  createSupplier,
  listSuppliers,
  restoreSupplier,
  updateSupplier,
} from './suppliers.api.js'

const emptyForm = {
  name: '',
  email: '',
  phone: '',
  address: '',
  notes: '',
}

export function SuppliersPage() {
  const [filters, setFilters] = useState({ q: '', status: 'active', page: 1 })
  const [actionError, setActionError] = useState(null)

  const fetchSuppliers = useCallback(() => listSuppliers({
    q: filters.q,
    status: filters.status,
    page: filters.page,
    limit: 15,
  }), [filters])

  const { data, loading, error, reload } = useResourceQuery(fetchSuppliers)
  const items = data?.items ?? []
  const pagination = data?.pagination ?? null

  const [editingId, setEditingId] = useState(null)
  const [formOpen, setFormOpen] = useState(false)
  const [form, setForm] = useState(emptyForm)
  const [saving, setSaving] = useState(false)
  const [formError, setFormError] = useState(null)

  function openCreate() {
    setEditingId(null)
    setForm(emptyForm)
    setFormError(null)
    setFormOpen(true)
  }

  function openEdit(supplier) {
    setEditingId(supplier.id)
    setForm({
      name: supplier.name,
      email: supplier.email,
      phone: supplier.phone,
      address: supplier.address,
      notes: supplier.notes,
    })
    setFormError(null)
    setFormOpen(true)
  }

  async function handleSubmit(event) {
    event.preventDefault()
    setSaving(true)
    setFormError(null)
    try {
      if (editingId) {
        await updateSupplier(editingId, form)
      } else {
        await createSupplier(form)
      }
      setFormOpen(false)
      setEditingId(null)
      setForm(emptyForm)
      reload()
    } catch (requestError) {
      setFormError(requestError)
    } finally {
      setSaving(false)
    }
  }

  async function handleArchiveToggle(supplier) {
    setActionError(null)
    try {
      if (supplier.archivedAt) {
        await restoreSupplier(supplier.id)
      } else {
        await archiveSupplier(supplier.id)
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
          <h1 className="text-2xl font-bold tracking-tight text-slate-900">Suppliers</h1>
          <p className="mt-1 text-sm text-slate-600">Manage vendor contacts and active supply partners.</p>
        </div>
        <button
          className="rounded-lg bg-emerald-800 px-4 py-2 text-sm font-semibold text-white hover:bg-emerald-900"
          onClick={openCreate}
          type="button"
        >
          Add supplier
        </button>
      </div>

      {formOpen && (
        <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
          <div className="flex items-center justify-between">
            <h2 className="text-lg font-semibold text-slate-900">
              {editingId ? 'Edit supplier' : 'New supplier'}
            </h2>
            <button
              className="text-sm font-medium text-slate-500 hover:text-slate-800"
              onClick={() => setFormOpen(false)}
              type="button"
            >
              Cancel
            </button>
          </div>
          <form className="mt-4 grid gap-4 sm:grid-cols-2" onSubmit={handleSubmit}>
            <div className="sm:col-span-2">
              <AlertBanner error={formError} />
            </div>
            <label className="block text-sm font-medium text-slate-700">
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
              Email
              <input
                className="mt-1 block w-full rounded-lg border border-slate-300 px-3 py-2 text-slate-900"
                maxLength={254}
                type="email"
                value={form.email}
                onChange={(event) => setForm({ ...form, email: event.target.value })}
              />
            </label>
            <label className="block text-sm font-medium text-slate-700">
              Phone
              <input
                className="mt-1 block w-full rounded-lg border border-slate-300 px-3 py-2 text-slate-900"
                maxLength={40}
                value={form.phone}
                onChange={(event) => setForm({ ...form, phone: event.target.value })}
              />
            </label>
            <label className="block text-sm font-medium text-slate-700">
              Address
              <input
                className="mt-1 block w-full rounded-lg border border-slate-300 px-3 py-2 text-slate-900"
                maxLength={500}
                value={form.address}
                onChange={(event) => setForm({ ...form, address: event.target.value })}
              />
            </label>
            <label className="block text-sm font-medium text-slate-700 sm:col-span-2">
              Notes
              <textarea
                className="mt-1 block w-full rounded-lg border border-slate-300 px-3 py-2 text-slate-900"
                maxLength={2000}
                rows={2}
                value={form.notes}
                onChange={(event) => setForm({ ...form, notes: event.target.value })}
              />
            </label>
            <div className="flex justify-end gap-3 sm:col-span-2">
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
                {saving ? 'Saving…' : editingId ? 'Save changes' : 'Create supplier'}
              </button>
            </div>
          </form>
        </section>
      )}

      <div className="flex flex-wrap items-center gap-3 rounded-xl border border-slate-200 bg-white p-4">
        <input
          aria-label="Search suppliers"
          className="min-w-[220px] flex-1 rounded-lg border border-slate-300 px-3 py-2 text-sm"
          placeholder="Search by name, email, or phone…"
          type="search"
          value={filters.q}
          onChange={(event) => setFilters({ ...filters, q: event.target.value, page: 1 })}
        />
        <select
          aria-label="Filter supplier status"
          className="rounded-lg border border-slate-300 px-3 py-2 text-sm"
          value={filters.status}
          onChange={(event) => setFilters({ ...filters, status: event.target.value, page: 1 })}
        >
          <option value="active">Active</option>
          <option value="archived">Archived</option>
          <option value="all">All</option>
        </select>
      </div>

      <AlertBanner error={actionError ?? error} />

      <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
        {loading && items.length === 0 ? (
          <p className="p-8 text-center text-sm text-slate-500">Loading suppliers…</p>
        ) : items.length === 0 ? (
          <p className="p-8 text-center text-sm text-slate-500">No suppliers match the current filter.</p>
        ) : (
          <div className="overflow-x-auto">
            <table className="min-w-full divide-y divide-slate-200 text-left text-sm">
              <thead className="bg-slate-50 text-xs font-semibold uppercase tracking-wider text-slate-500">
                <tr>
                  <th className="px-4 py-3">Name</th>
                  <th className="px-4 py-3">Contact</th>
                  <th className="px-4 py-3">Address</th>
                  <th className="px-4 py-3">Status</th>
                  <th className="px-4 py-3 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {items.map((supplier) => (
                  <tr key={supplier.id} className="hover:bg-slate-50/70">
                    <td className="px-4 py-3 font-medium text-slate-900">
                      <div>{supplier.name}</div>
                      {supplier.notes && <div className="mt-0.5 text-xs font-normal text-slate-500">{supplier.notes}</div>}
                    </td>
                    <td className="px-4 py-3 text-slate-600">
                      <div>{supplier.email || '—'}</div>
                      <div className="text-xs text-slate-500">{supplier.phone || '—'}</div>
                    </td>
                    <td className="px-4 py-3 text-slate-600">{supplier.address || '—'}</td>
                    <td className="px-4 py-3">
                      <StatusBadge tone={supplier.archivedAt ? 'neutral' : 'success'}>
                        {supplier.archivedAt ? 'Archived' : 'Active'}
                      </StatusBadge>
                    </td>
                    <td className="px-4 py-3 text-right">
                      <div className="inline-flex gap-2">
                        <button
                          className="rounded-md border border-slate-300 px-2.5 py-1 text-xs font-medium text-slate-700 hover:bg-slate-50"
                          onClick={() => openEdit(supplier)}
                          type="button"
                        >
                          Edit
                        </button>
                        <button
                          className="rounded-md border border-slate-300 px-2.5 py-1 text-xs font-medium text-slate-700 hover:bg-slate-50"
                          onClick={() => void handleArchiveToggle(supplier)}
                          type="button"
                        >
                          {supplier.archivedAt ? 'Restore' : 'Archive'}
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
