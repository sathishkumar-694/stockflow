import { BrowserRouter, Navigate, Outlet, Route, Routes } from 'react-router-dom'
import { AuthProvider } from './app/AuthContext.jsx'
import { useAuth } from './app/useAuth.js'
import { ProtectedRoute } from './app/ProtectedRoute.jsx'
import { AppShell } from './components/AppShell.jsx'
import { LoginPage } from './features/auth/LoginPage.jsx'
import { RegisterPage } from './features/auth/RegisterPage.jsx'
import { ProductsPage } from './features/products/ProductsPage.jsx'
import { PurchaseOrdersPage } from './features/purchase-orders/PurchaseOrdersPage.jsx'
import { StockMovementsPage } from './features/stock-movements/StockMovementsPage.jsx'
import { SuppliersPage } from './features/suppliers/SuppliersPage.jsx'

function GuestRoute() {
  const { user, loading } = useAuth()
  if (loading) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-slate-50 text-sm text-slate-600">
        Loading workspace…
      </div>
    )
  }
  return user ? <Navigate to="/app" replace /> : <Outlet />
}

function InventoryHome() {
  const { user } = useAuth()

  return (
    <div className="space-y-4">
      <p className="text-sm font-semibold uppercase tracking-wider text-emerald-700">Inventory workspace</p>
      <h1 className="text-3xl font-bold tracking-tight">Welcome, {user?.name}</h1>
      <p className="max-w-2xl text-slate-600">
        Manage suppliers, products, stock movements, and purchase orders from one workspace.
      </p>
    </div>
  )
}

function AppRoutes() {
  return (
    <Routes>
      <Route path="/" element={<Navigate to="/app" replace />} />
      <Route element={<GuestRoute />}>
        <Route path="/login" element={<LoginPage />} />
        <Route path="/register" element={<RegisterPage />} />
      </Route>
      <Route element={<ProtectedRoute />}>
        <Route element={<AppShell />}>
          <Route path="/app" element={<InventoryHome />} />
          <Route path="/app/suppliers" element={<SuppliersPage />} />
          <Route path="/app/products" element={<ProductsPage />} />
          <Route path="/app/movements" element={<StockMovementsPage />} />
          <Route path="/app/orders" element={<PurchaseOrdersPage />} />
        </Route>
      </Route>
      <Route path="*" element={<Navigate to="/app" replace />} />
    </Routes>
  )
}

function App() {
  return (
    <AuthProvider>
      <BrowserRouter>
        <AppRoutes />
      </BrowserRouter>
    </AuthProvider>
  )
}

export default App
