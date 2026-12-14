import { useCallback } from 'react'
import { Link } from 'react-router-dom'
import { apiRequest } from '../../app/api.js'
import { formatDateTime, formatMinorCurrency } from '../../app/formatters.js'
import { useAuth } from '../../app/useAuth.js'
import { useResourceQuery } from '../../app/useResourceQuery.js'
import { AlertBanner, StatusBadge } from '../../components/UiPrimitives.jsx'

export function DashboardPage() {
  const { user } = useAuth()
  const fetchSummary = useCallback(() => apiRequest('/dashboard'), [])
  const { data, loading, error, reload } = useResourceQuery(fetchSummary)

  const metrics = data?.metrics ?? {
    activeProducts: 0,
    lowStockCount: 0,
    activeSuppliers: 0,
    pendingOrders: 0,
    totalUnits: 0,
    totalValueMinor: 0,
  }
  const lowStockItems = data?.lowStockItems ?? []
  const recentMovements = data?.recentMovements ?? []

  const cards = [
    { label: 'Active Products', value: metrics.activeProducts, to: '/app/products' },
    { label: 'Inventory Value', value: formatMinorCurrency(metrics.totalValueMinor), sub: `${metrics.totalUnits} units on hand`, to: '/app/products' },
    { label: 'Low-Stock Alerts', value: metrics.lowStockCount, tone: metrics.lowStockCount > 0 ? 'text-amber-700' : 'text-slate-900', to: '/app/products' },
    { label: 'Active Suppliers', value: metrics.activeSuppliers, to: '/app/suppliers' },
    { label: 'Pending Orders', value: metrics.pendingOrders, to: '/app/orders' },
  ]

  return (
    <div className="space-y-8">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <p className="text-sm font-semibold uppercase tracking-wider text-emerald-700">Inventory workspace</p>
          <h1 className="mt-1 text-3xl font-bold tracking-tight text-slate-900">Welcome, {user?.name}</h1>
        </div>
        <button
          className="rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50"
          onClick={reload}
          type="button"
        >
          Refresh
        </button>
      </div>

      <AlertBanner error={error} />

      <section className="grid gap-4 sm:grid-cols-2 lg:grid-cols-5">
        {cards.map((card) => (
          <Link
            key={card.label}
            className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm transition hover:border-emerald-300"
            to={card.to}
          >
            <p className="text-xs font-semibold uppercase tracking-wider text-slate-500">{card.label}</p>
            <p className={`mt-2 text-2xl font-bold ${card.tone ?? 'text-slate-900'}`}>
              {loading && !data ? '—' : card.value}
            </p>
            {card.sub && <p className="mt-1 text-xs text-slate-500">{card.sub}</p>}
          </Link>
        ))}
      </section>

      <div className="grid gap-6 lg:grid-cols-2">
        <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
          <div className="flex items-center justify-between">
            <h2 className="text-lg font-semibold text-slate-900">Low-stock items</h2>
            <Link className="text-sm font-medium text-emerald-800 hover:underline" to="/app/products">
              View products
            </Link>
          </div>
          {loading && !data ? (
            <p className="mt-4 text-sm text-slate-500">Loading alerts…</p>
          ) : lowStockItems.length === 0 ? (
            <p className="mt-4 text-sm text-slate-500">All active products are above reorder levels.</p>
          ) : (
            <ul className="mt-4 divide-y divide-slate-100 text-sm">
              {lowStockItems.map((item) => (
                <li key={item.id} className="flex items-center justify-between py-2.5">
                  <div>
                    <div className="font-medium text-slate-900">{item.name}</div>
                    <div className="font-mono text-xs text-slate-500">{item.sku}</div>
                  </div>
                  <StatusBadge tone="warning">
                    {item.quantity} / min {item.reorderLevel}
                  </StatusBadge>
                </li>
              ))}
            </ul>
          )}
        </section>

        <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
          <div className="flex items-center justify-between">
            <h2 className="text-lg font-semibold text-slate-900">Recent stock movements</h2>
            <Link className="text-sm font-medium text-emerald-800 hover:underline" to="/app/movements">
              View all
            </Link>
          </div>
          {loading && !data ? (
            <p className="mt-4 text-sm text-slate-500">Loading movements…</p>
          ) : recentMovements.length === 0 ? (
            <p className="mt-4 text-sm text-slate-500">No stock movements recorded yet.</p>
          ) : (
            <ul className="mt-4 divide-y divide-slate-100 text-sm">
              {recentMovements.map((movement) => (
                <li key={movement.id} className="flex items-center justify-between gap-3 py-2.5">
                  <div>
                    <div className="font-medium text-slate-900">
                      {movement.product?.name ?? 'Product'} ({movement.type === 'StockOut' ? `-${movement.quantity}` : `+${movement.quantity}`})
                    </div>
                    <div className="text-xs text-slate-500">
                      {movement.reason} · {formatDateTime(movement.createdAt)}
                    </div>
                  </div>
                  <span className="text-xs font-medium text-slate-600">
                    {movement.quantityBefore} → {movement.quantityAfter}
                  </span>
                </li>
              ))}
            </ul>
          )}
        </section>
      </div>
    </div>
  )
}

