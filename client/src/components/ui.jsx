import { useEffect } from 'react'
import { Icon } from './Icon'

export function cx(...clases) {
  return clases.filter(Boolean).join(' ')
}

const VARIANTES_BOTON = {
  primary:
    'bg-brand-600 text-white shadow-sm hover:bg-brand-700 focus-visible:outline-brand-600 disabled:hover:bg-brand-600',
  secondary:
    'border border-slate-300 bg-white text-slate-700 hover:bg-slate-50 focus-visible:outline-slate-400',
  danger:
    'bg-red-600 text-white shadow-sm hover:bg-red-700 focus-visible:outline-red-600 disabled:hover:bg-red-600',
  ghost:
    'bg-transparent text-slate-600 hover:bg-slate-100 focus-visible:outline-slate-400',
  subtle:
    'bg-brand-50 text-brand-800 hover:bg-brand-100 focus-visible:outline-brand-500',
}

const TAMANOS_BOTON = {
  sm: 'px-3 py-1.5 text-xs',
  md: 'px-4 py-2.5 text-sm',
}

export function Button({
  children,
  variant = 'primary',
  size = 'md',
  className = '',
  type = 'button',
  cargando = false,
  disabled,
  ...props
}) {
  return (
    <button
      type={type}
      disabled={disabled || cargando}
      className={cx(
        'inline-flex items-center justify-center gap-2 rounded-lg font-semibold transition focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 disabled:cursor-not-allowed disabled:opacity-60',
        VARIANTES_BOTON[variant] || VARIANTES_BOTON.primary,
        TAMANOS_BOTON[size] || TAMANOS_BOTON.md,
        className,
      )}
      {...props}
    >
      {cargando ? <Spinner className="h-4 w-4" /> : null}
      {children}
    </button>
  )
}

export function Card({ children, className = '' }) {
  return (
    <section className={cx('rounded-2xl border border-slate-200 bg-white shadow-panel', className)}>
      {children}
    </section>
  )
}

export function CardHeader({ title, description, action, className = '' }) {
  return (
    <div className={cx('flex flex-col gap-3 border-b border-slate-100 px-5 py-4 sm:flex-row sm:items-center sm:justify-between', className)}>
      <div>
        <h2 className="text-base font-bold text-slate-900">{title}</h2>
        {description ? <p className="mt-1 text-sm text-slate-500">{description}</p> : null}
      </div>
      {action}
    </div>
  )
}

export function PageHeader({ eyebrow, title, description, actions }) {
  return (
    <div className="mb-6 flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
      <div>
        {eyebrow ? (
          <p className="mb-1 text-xs font-bold uppercase tracking-wider text-brand-600">{eyebrow}</p>
        ) : null}
        <h1 className="text-2xl font-extrabold tracking-tight text-slate-900 sm:text-3xl">{title}</h1>
        {description ? <p className="mt-2 max-w-3xl text-sm text-slate-500">{description}</p> : null}
      </div>
      {actions ? <div className="flex flex-wrap items-center gap-2">{actions}</div> : null}
    </div>
  )
}

export const clasesEntrada =
  'w-full rounded-lg border border-slate-300 bg-white px-3 py-2.5 text-sm text-slate-900 shadow-sm outline-none transition placeholder:text-slate-400 focus:border-brand-500 focus:ring-2 focus:ring-brand-100 disabled:bg-slate-100 disabled:text-slate-500'

export function Field({ label, htmlFor, error, help, required, children }) {
  return (
    <label className="grid gap-1.5 text-sm font-semibold text-slate-700" htmlFor={htmlFor}>
      <span>
        {label}
        {required ? <span className="ml-1 text-red-600">*</span> : null}
      </span>
      {children}
      {help ? <span className="text-xs font-normal text-slate-500">{help}</span> : null}
      {error ? <span className="text-xs font-semibold text-red-600">{error}</span> : null}
    </label>
  )
}

export function Input({ className = '', ...props }) {
  return <input className={cx(clasesEntrada, className)} {...props} />
}

export function Select({ className = '', children, ...props }) {
  return (
    <select className={cx(clasesEntrada, className)} {...props}>
      {children}
    </select>
  )
}

export function Alert({ tone = 'info', title, children, className = '' }) {
  const estilos = {
    info: 'border-brand-200 bg-brand-50 text-brand-900',
    success: 'border-emerald-200 bg-emerald-50 text-emerald-900',
    error: 'border-red-200 bg-red-50 text-red-900',
    warning: 'border-amber-200 bg-amber-50 text-amber-900',
  }
  const icono = { info: 'info', success: 'check', error: 'alert', warning: 'alert' }
  return (
    <div className={cx('flex gap-3 rounded-xl border px-4 py-3 text-sm', estilos[tone], className)} role={tone === 'error' ? 'alert' : 'status'}>
      <Icon name={icono[tone]} className="mt-0.5 h-5 w-5 shrink-0" />
      <div>
        {title ? <p className="font-bold">{title}</p> : null}
        <div className={title ? 'mt-1' : ''}>{children}</div>
      </div>
    </div>
  )
}

export function Spinner({ className = 'h-5 w-5' }) {
  return (
    <svg className={cx('animate-spin', className)} viewBox="0 0 24 24" fill="none" aria-hidden="true">
      <circle cx="12" cy="12" r="9" stroke="currentColor" strokeOpacity="0.25" strokeWidth="3" />
      <path d="M21 12a9 9 0 0 0-9-9" stroke="currentColor" strokeWidth="3" strokeLinecap="round" />
    </svg>
  )
}

export function LoadingState({ label = 'Cargando información…' }) {
  return (
    <div className="flex items-center justify-center gap-3 px-6 py-14 text-sm font-medium text-slate-500">
      <Spinner className="h-5 w-5 text-brand-600" />
      {label}
    </div>
  )
}

export function EmptyState({ title, description, action, icon = 'info' }) {
  return (
    <div className="flex flex-col items-center justify-center px-6 py-14 text-center">
      <span className="mb-3 flex h-12 w-12 items-center justify-center rounded-full bg-slate-100 text-slate-500">
        <Icon name={icon} className="h-6 w-6" />
      </span>
      <p className="font-bold text-slate-800">{title}</p>
      {description ? <p className="mt-1 max-w-md text-sm text-slate-500">{description}</p> : null}
      {action ? <div className="mt-4">{action}</div> : null}
    </div>
  )
}

export function Badge({ tone = 'slate', children, className = '' }) {
  const estilos = {
    slate: 'bg-slate-100 text-slate-700',
    green: 'bg-emerald-100 text-emerald-800',
    red: 'bg-red-100 text-red-800',
    amber: 'bg-amber-100 text-amber-800',
    blue: 'bg-brand-100 text-brand-800',
  }
  return (
    <span className={cx('inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-bold', estilos[tone], className)}>
      {children}
    </span>
  )
}

export function StatusBadge({ activo }) {
  return <Badge tone={activo ? 'green' : 'red'}>{activo ? 'Activo' : 'Inactivo'}</Badge>
}

export function Modal({ open, title, description, onClose, children, footer, size = 'md' }) {
  useEffect(() => {
    if (!open) {
      return undefined
    }
    const alPresionar = (evento) => {
      if (evento.key === 'Escape') {
        onClose?.()
      }
    }
    window.addEventListener('keydown', alPresionar)
    return () => window.removeEventListener('keydown', alPresionar)
  }, [open, onClose])

  if (!open) {
    return null
  }

  const tamanos = { sm: 'max-w-md', md: 'max-w-xl', lg: 'max-w-3xl' }

  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center bg-slate-950/50 p-0 backdrop-blur-sm sm:items-center sm:p-4">
      <div
        className={cx('max-h-[92vh] w-full overflow-y-auto rounded-t-2xl bg-white shadow-2xl sm:rounded-2xl', tamanos[size])}
        role="dialog"
        aria-modal="true"
        aria-label={title}
      >
        <div className="flex items-start justify-between gap-4 border-b border-slate-100 px-5 py-4">
          <div>
            <h2 className="text-lg font-bold text-slate-900">{title}</h2>
            {description ? <p className="mt-1 text-sm text-slate-500">{description}</p> : null}
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg p-2 text-slate-400 transition hover:bg-slate-100 hover:text-slate-700"
            aria-label="Cerrar"
          >
            <Icon name="close" className="h-5 w-5" />
          </button>
        </div>
        <div className="px-5 py-5">{children}</div>
        {footer ? <div className="flex flex-wrap justify-end gap-2 border-t border-slate-100 px-5 py-4">{footer}</div> : null}
      </div>
    </div>
  )
}

export function ConfirmDialog({
  open,
  title,
  description,
  confirmLabel = 'Confirmar',
  cancelLabel = 'Cancelar',
  tone = 'danger',
  cargando = false,
  onConfirm,
  onCancel,
  children,
}) {
  return (
    <Modal
      open={open}
      title={title}
      description={description}
      onClose={cargando ? undefined : onCancel}
      size="sm"
      footer={
        <>
          <Button variant="secondary" onClick={onCancel} disabled={cargando}>
            {cancelLabel}
          </Button>
          <Button variant={tone === 'danger' ? 'danger' : 'primary'} onClick={onConfirm} cargando={cargando}>
            {confirmLabel}
          </Button>
        </>
      }
    >
      <div className="text-sm text-slate-600">{children}</div>
    </Modal>
  )
}

export function StatCard({ label, value, helper, icon = 'info', tone = 'blue' }) {
  const tonos = {
    blue: 'bg-brand-50 text-brand-700',
    green: 'bg-emerald-50 text-emerald-700',
    amber: 'bg-amber-50 text-amber-700',
    slate: 'bg-slate-100 text-slate-600',
    red: 'bg-red-50 text-red-700',
  }
  return (
    <Card className="p-5">
      <div className="flex items-start justify-between gap-3">
        <div>
          <p className="text-xs font-bold uppercase tracking-wide text-slate-500">{label}</p>
          <p className="mt-2 text-3xl font-extrabold tracking-tight text-slate-900">{value}</p>
          {helper ? <p className="mt-1 text-xs text-slate-500">{helper}</p> : null}
        </div>
        <span className={cx('flex h-10 w-10 shrink-0 items-center justify-center rounded-xl', tonos[tone])}>
          <Icon name={icon} className="h-5 w-5" />
        </span>
      </div>
    </Card>
  )
}

export function TableScroll({ children }) {
  return <div className="overflow-x-auto">{children}</div>
}

export const clasesTabla = 'min-w-full divide-y divide-slate-100 text-left text-sm'
export const clasesTh = 'whitespace-nowrap px-4 py-3 text-xs font-bold uppercase tracking-wide text-slate-500'
export const clasesTd = 'whitespace-nowrap px-4 py-3 text-slate-700'
