import { useCallback, useEffect, useRef, useState, type DependencyList } from 'react'
import { errorMessage } from '../api/client'

interface QueryState<T> {
  data: T | null
  loading: boolean
  error: string | null
}

export interface ApiQueryResult<T> extends QueryState<T> {
  reload: () => void
}

/**
 * Ejecuta una consulta a la API y expone carga, error y datos.
 * `deps` controla cuándo se vuelve a consultar; `reload` fuerza un refresco manual.
 */
export function useApiQuery<T>(fetcher: () => Promise<T>, deps: DependencyList): ApiQueryResult<T> {
  const fetcherRef = useRef(fetcher)
  fetcherRef.current = fetcher
  const [state, setState] = useState<QueryState<T>>({ data: null, loading: true, error: null })
  const [reloadToken, setReloadToken] = useState(0)

  useEffect(() => {
    let active = true
    setState((current) => ({ ...current, loading: true, error: null }))

    fetcherRef
      .current()
      .then((data) => {
        if (!active) return
        setState({ data, loading: false, error: null })
      })
      .catch((queryError: unknown) => {
        if (!active) return
        if (queryError instanceof DOMException && queryError.name === 'AbortError') return
        setState((current) => ({
          ...current,
          loading: false,
          error: errorMessage(queryError),
        }))
      })

    return () => {
      active = false
    }
    // Las dependencias las define cada consulta.
  }, [...deps, reloadToken])

  const reload = useCallback(() => {
    setReloadToken((token) => token + 1)
  }, [])

  return { ...state, reload }
}
