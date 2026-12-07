import { useEffect, useMemo, useState } from 'react'
import { NavLink, Outlet, useLocation, useNavigate } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'
import { useToast } from '../context/ToastContext'
import { etiquetaRol, esSuperAdmin } from '../lib/permissions'
import { iniciales } from '../lib/format'
import { Icon } from './Icon'
import { Button, cx } from './ui'

const NAVEGACION = [
  { to: '/', label: 'Panel', icon: 'dashboard', end: true },
  { to: '/prestamos', label: 'Préstamos', icon: 'loans' },
  { to: '/historial', label: 'Historial', icon: 'history' },
  { to: '/prestatarios', label: 'Prestatarios', icon: 'borrowers' },
  { to: '/usuarios', label: 'Usuarios', icon: 'users', soloAdmin: true },
  { to: '/catalogos', label: 'Catálogo local', icon: 'catalog' },
]

function Brand() {
  return (
    <div className="flex items-center gap-3">
      <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-white/10 text-lg font-black text-white ring-1 ring-white/20">
        PL
      </span>
      <div>
        <p className="text-lg font-extrabold leading-tight text-white">PrestaLab</p>
        <p className="text-xs text-brand-200">Préstamos de laboratorio</p>
      </div>
    </div>
  )
}

function Navegacion({ alNavegar }) {
  const { usuario } = useAuth()
  const enlaces = NAVEGACION.filter((item) => !item.soloAdmin || esSuperAdmin(usuario?.role))

  return (
    <nav className="mt-8 flex flex-1 flex-col gap-1" aria-label="Navegación principal">
      {enlaces.map((item) => (
        <NavLink
          key={item.to}
          to={item.to}
          end={item.end}
          onClick={alNavegar}
          className={({ isActive }) =>
            cx(
              'flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-semibold transition',
              isActive
                ? 'bg-white/10 text-white ring-1 ring-white/10'
                : 'text-brand-200 hover:bg-white/5 hover:text-white',
            )
          }
        >
          <Icon name={item.icon} className="h-5 w-5 shrink-0" />
          {item.label}
        </NavLink>
      ))}
    </nav>
  )
}

export function Layout() {
  const { usuario, cerrarSesion } = useAuth()
  const { notificar } = useToast()
  const [menuAbierto, setMenuAbierto] = useState(false)
  const location = useLocation()
  const navigate = useNavigate()

  useEffect(() => {
    setMenuAbierto(false)
  }, [location.pathname])

  const rol = useMemo(() => etiquetaRol(usuario?.role), [usuario])

  const salir = () => {
    cerrarSesion()
    notificar('Sesión cerrada correctamente.', 'info')
    navigate('/login', { replace: true })
  }

  return (
    <div className="min-h-screen bg-slate-100">
      <header className="sticky top-0 z-30 flex items-center justify-between border-b border-slate-200 bg-white/95 px-4 py-3 backdrop-blur lg:hidden">
        <button
          type="button"
          className="rounded-lg p-2 text-slate-600 hover:bg-slate-100"
          onClick={() => setMenuAbierto(true)}
          aria-label="Abrir menú"
        >
          <Icon name="menu" className="h-6 w-6" />
        </button>
        <div className="flex items-center gap-2">
          <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-brand-900 text-xs font-black text-white">PL</span>
          <span className="font-extrabold text-slate-900">PrestaLab</span>
        </div>
        <span className="flex h-9 w-9 items-center justify-center rounded-full bg-brand-100 text-xs font-bold text-brand-800">
          {iniciales(usuario?.username)}
        </span>
      </header>

      {menuAbierto ? (
        <button
          type="button"
          className="fixed inset-0 z-40 bg-slate-950/50 lg:hidden"
          aria-label="Cerrar menú"
          onClick={() => setMenuAbierto(false)}
        />
      ) : null}

      <aside
        className={cx(
          'fixed inset-y-0 left-0 z-50 flex w-72 flex-col bg-brand-950 px-4 py-5 shadow-2xl transition-transform duration-200 lg:translate-x-0',
          menuAbierto ? 'translate-x-0' : '-translate-x-full',
        )}
      >
        <div className="flex items-center justify-between">
          <Brand />
          <button
            type="button"
            className="rounded-lg p-2 text-brand-200 hover:bg-white/10 lg:hidden"
            onClick={() => setMenuAbierto(false)}
            aria-label="Cerrar menú"
          >
            <Icon name="close" className="h-5 w-5" />
          </button>
        </div>

        <Navegacion alNavegar={() => setMenuAbierto(false)} />

        <div className="mt-4 rounded-xl border border-white/10 bg-white/5 p-3">
          <div className="flex items-center gap-3">
            <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-brand-500 text-sm font-bold text-white">
              {iniciales(usuario?.username)}
            </span>
            <div className="min-w-0">
              <p className="truncate text-sm font-bold text-white">{usuario?.username}</p>
              <p className="text-xs text-brand-200">{rol}</p>
            </div>
          </div>
          <Button
            variant="ghost"
            size="sm"
            className="mt-3 w-full justify-start text-brand-100 hover:bg-white/10 hover:text-white"
            onClick={salir}
          >
            <Icon name="logout" className="h-4 w-4" />
            Cerrar sesión
          </Button>
        </div>

        <p className="mt-4 text-[11px] leading-relaxed text-brand-300">
          Catálogo local de PrestaLab. La integración con InventLab sigue pendiente.
        </p>
      </aside>

      <div className="lg:pl-72">
        <main className="mx-auto w-full max-w-7xl px-4 py-6 sm:px-6 lg:px-8 lg:py-10">
          <Outlet />
        </main>
      </div>
    </div>
  )
}
