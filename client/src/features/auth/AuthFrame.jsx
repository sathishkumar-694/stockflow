import { Link } from 'react-router-dom'

export function AuthFrame({ title, description, children, footer }) {
  return (
    <main className="flex min-h-screen items-center justify-center px-4 py-12">
      <section className="w-full max-w-md rounded-2xl border border-slate-200 bg-white p-8 shadow-sm">
        <Link className="text-lg font-bold text-emerald-800" to="/">StockFlow</Link>
        <h1 className="mt-8 text-2xl font-bold tracking-tight text-slate-900">{title}</h1>
        <p className="mt-2 text-sm text-slate-600">{description}</p>
        <div className="mt-7">{children}</div>
        <div className="mt-6 border-t border-slate-100 pt-5 text-sm text-slate-600">{footer}</div>
      </section>
    </main>
  )
}

export function AuthField({ label, ...props }) {
  const inputId = props.id ?? props.name
  return (
    <label className="block text-sm font-medium text-slate-700" htmlFor={inputId}>
      {label}
      <input
        {...props}
        id={inputId}
        className="mt-1.5 block w-full rounded-lg border border-slate-300 px-3 py-2.5 text-slate-900 shadow-sm outline-none transition focus:border-emerald-700 focus:ring-2 focus:ring-emerald-100"
      />
    </label>
  )
}

export function AuthError({ message }) {
  return message ? <p className="rounded-lg bg-red-50 px-3 py-2 text-sm text-red-800" role="alert">{message}</p> : null
}
