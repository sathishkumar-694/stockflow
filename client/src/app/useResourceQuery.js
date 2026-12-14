import { useCallback, useEffect, useState } from 'react'

export function useResourceQuery(fetcher) {
  const [state, setState] = useState({ data: null, loading: true, error: null })
  const [reloadTick, setReloadTick] = useState(0)

  const reload = useCallback(() => {
    setState((prev) => ({ ...prev, loading: true, error: null }))
    setReloadTick((tick) => tick + 1)
  }, [])

  useEffect(() => {
    let cancelled = false
    Promise.resolve()
      .then(() => fetcher())
      .then((data) => {
        if (!cancelled) {
          setState({ data, loading: false, error: null })
        }
      })
      .catch((error) => {
        if (!cancelled) {
          setState((prev) => ({ ...prev, loading: false, error }))
        }
      })

    return () => {
      cancelled = true
    }
  }, [fetcher, reloadTick])

  return { ...state, reload }
}

