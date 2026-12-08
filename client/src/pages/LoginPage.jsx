import { useEffect, useState } from 'react'
import { Navigate, useLocation, useNavigate } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'
import { Alert, Button, Field, Input } from '../components/ui'
import { Icon } from '../components/Icon'

export function LoginPage() {
  const { autenticado, iniciarSesion, motivoCierre, limpiarMotivoCierre } = useAuth()
  const [username, setUsername] = useState('')
  const [password, setPassword] = useState('')
  const [cargando, setCargando] = useState(false)
  const [error, setError] = useState('')
  const navigate = useNavigate()
  const location = useLocation()

  useEffect(() => {
    if (motivoCierre) {
      setError(motivoCierre)
      limpiarMotivoCierre()
    }
  }, [motivoCierre, limpiarMotivoCierre])

  if (autenticado) {
    return <Navigate to="/" replace />
  }

  const enviar = async (evento) => {
    evento.preventDefault()
    setError('')
    if (!username.trim() || !password) {
      setError('Escribe tu usuario y contraseña.')
      return
    }
    setCargando(true)
    try {
      await iniciarSesion(username.trim(), password)
      const destino = location.state?.desde || '/'
      navigate(destino, { replace: true })
    } catch (excepcion) {
      setError(excepcion?.message || 'No se pudo iniciar sesión. Revisa tus credenciales.')
    } finally {
      setCargando(false)
    }
  }

  return (
    <div className="grid min-h-screen bg-slate-100 lg:grid-cols-[1.05fr_1fr]">
      <section className="relative flex flex-col justify-between overflow-hidden bg-brand-950 px-6 py-8 text-white sm:px-10 lg:px-14 lg:py-12">
        <div className="absolute -right-24 -top-24 h-72 w-72 rounded-full bg-brand-500/20 blur-3xl" />
        <div className="absolute -bottom-24 -left-24 h-80 w-80 rounded-full bg-brand-400/10 blur-3xl" />

        <div className="relative">
          <div className="flex items-center gap-3">
            <span className="flex h-12 w-12 items-center justify-center rounded-2xl bg-white/10 text-xl font-black ring-1 ring-white/20">
              PL
            </span>
            <div>
              <p className="text-2xl font-extrabold leading-tight">PrestaLab</p>
              <p className="text-sm text-brand-200">Préstamos de laboratorio</p>
            </div>
          </div>

          <div className="mt-12 max-w-xl lg:mt-20">
            <p className="text-xs font-bold uppercase tracking-[0.25em] text-brand-300">Control y trazabilidad</p>
            <h1 className="mt-3 text-3xl font-extrabold leading-tight sm:text-4xl lg:text-5xl">
              Equipos prestados, devoluciones e historial en un solo lugar.
            </h1>
            <p className="mt-4 max-w-lg text-sm leading-relaxed text-brand-100 sm:text-base">
              Gestiona usuarios, prestatarios, préstamos y devoluciones con integración a InventLab.
            </p>
          </div>
        </div>

        <div className="relative mt-10 grid gap-3 sm:grid-cols-3">
          {[
            ['Préstamos claros', 'Altas, devoluciones y estado vigente.'],
            ['Historial íntegro', 'Datos históricos conservados.'],
            ['Roles definidos', 'Permisos aplicados desde el servidor.'],
          ].map(([titulo, texto]) => (
            <div key={titulo} className="rounded-xl border border-white/10 bg-white/5 p-3">
              <p className="text-sm font-bold">{titulo}</p>
              <p className="mt-1 text-xs leading-relaxed text-brand-200">{texto}</p>
            </div>
          ))}
        </div>
      </section>

      <section className="flex items-center justify-center px-4 py-10 sm:px-8">
        <div className="w-full max-w-md">
          <div className="mb-6 lg:hidden">
            <p className="text-2xl font-extrabold text-brand-950">PrestaLab</p>
            <p className="text-sm text-slate-500">Préstamos de laboratorio</p>
          </div>

          <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-panel sm:p-8">
            <div className="mb-6">
              <p className="text-xs font-bold uppercase tracking-wider text-brand-600">Acceso seguro</p>
              <h2 className="mt-1 text-2xl font-extrabold text-slate-900">Iniciar sesión</h2>
              <p className="mt-2 text-sm text-slate-500">
                Usa las credenciales asignadas por el super administrador.
              </p>
            </div>

            {error ? (
              <Alert tone="error" className="mb-5">
                {error}
              </Alert>
            ) : null}

            <form onSubmit={enviar} className="grid gap-4" noValidate>
              <Field label="Usuario" htmlFor="username" required>
                <Input
                  id="username"
                  name="username"
                  autoComplete="username"
                  maxLength={100}
                  value={username}
                  onChange={(evento) => {
                    setUsername(evento.target.value)
                    setError('')
                  }}
                  placeholder="Tu usuario"
                  autoFocus
                />
              </Field>

              <Field label="Contraseña" htmlFor="password" required>
                <Input
                  id="password"
                  name="password"
                  type="password"
                  autoComplete="current-password"
                  maxLength={255}
                  value={password}
                  onChange={(evento) => {
                    setPassword(evento.target.value)
                    setError('')
                  }}
                  placeholder="••••••••"
                />
              </Field>

              <Button type="submit" className="mt-1 w-full" cargando={cargando}>
                {cargando ? 'Ingresando…' : 'Entrar al panel'}
              </Button>
            </form>

            <div className="mt-6 rounded-xl bg-slate-50 p-3 text-xs leading-relaxed text-slate-500">
              <div className="flex items-start gap-2">
                <Icon name="info" className="mt-0.5 h-4 w-4 shrink-0 text-slate-400" />
                <p>
                  El token se conserva solo en memoria. Al recargar la página o cerrar sesión deberás
                  autenticarte de nuevo.
                </p>
              </div>
            </div>
          </div>

          <p className="mt-4 text-center text-xs text-slate-400">
            PrestaLab · LabConnect
          </p>
        </div>
      </section>
    </div>
  )
}
