import { createContext, useCallback, useContext, useMemo, useState } from 'react'

const ToastContext = createContext(null)

const ESTILOS = {
  success: 'border-emerald-200 bg-emerald-50 text-emerald-900',
  error: 'border-red-200 bg-red-50 text-red-900',
  info: 'border-brand-200 bg-brand-50 text-brand-900',
}

export function ToastProvider({ children }) {
  const [toasts, setToasts] = useState([])

  const quitar = useCallback((id) => {
    setToasts((actuales) => actuales.filter((toast) => toast.id !== id))
  }, [])

  const notificar = useCallback(
    (mensaje, tipo = 'success') => {
      const id = `${Date.now()}-${Math.random().toString(16).slice(2)}`
      setToasts((actuales) => [...actuales, { id, mensaje, tipo }])
      window.setTimeout(() => quitar(id), 4500)
      return id
    },
    [quitar],
  )

  const valor = useMemo(() => ({ notificar, quitar }), [notificar, quitar])

  return (
    <ToastContext.Provider value={valor}>
      {children}
      <div
        className="pointer-events-none fixed inset-x-4 top-4 z-[60] flex flex-col items-end gap-2 sm:left-auto sm:w-96"
        aria-live="polite"
        aria-atomic="true"
      >
        {toasts.map((toast) => (
          <div
            key={toast.id}
            className={`pointer-events-auto w-full rounded-xl border px-4 py-3 text-sm shadow-panel ${
              ESTILOS[toast.tipo] || ESTILOS.info
            }`}
          >
            <div className="flex items-start justify-between gap-3">
              <p className="font-medium">{toast.mensaje}</p>
              <button
                type="button"
                className="rounded p-1 text-xs opacity-70 hover:opacity-100"
                onClick={() => quitar(toast.id)}
                aria-label="Cerrar notificación"
              >
                ✕
              </button>
            </div>
          </div>
        ))}
      </div>
    </ToastContext.Provider>
  )
}

export function useToast() {
  const contexto = useContext(ToastContext)
  if (!contexto) {
    throw new Error('useToast debe usarse dentro de ToastProvider')
  }
  return contexto
}
