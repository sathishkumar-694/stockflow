function App() {
  return (
    <div className="min-h-screen bg-slate-50 text-slate-900">
      <header className="border-b border-slate-200 bg-white">
        <div className="mx-auto flex max-w-7xl items-center justify-between px-6 py-4">
          <a className="text-xl font-bold tracking-tight text-emerald-800" href="/">
            StockFlow
          </a>
          <span className="text-sm text-slate-500">Inventory management</span>
        </div>
      </header>
      <main className="mx-auto max-w-7xl px-6 py-12">
        <p className="text-sm font-semibold uppercase tracking-wider text-emerald-700">
          Welcome to StockFlow
        </p>
        <h1 className="mt-3 text-3xl font-bold tracking-tight sm:text-4xl">
          Your inventory, in one place.
        </h1>
        <p className="mt-4 max-w-2xl text-slate-600">
          Manage products, suppliers, stock movements, and purchase orders from a single workspace.
        </p>
      </main>
    </div>
  )
}

export default App
