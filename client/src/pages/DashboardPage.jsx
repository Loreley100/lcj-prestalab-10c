import { useCallback, useEffect, useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { api } from '../lib/api'
import { prestamoActivo, textoEquipo, estadoPrestamo } from '../lib/format'
import { esSuperAdmin } from '../lib/permissions'
import { useAuth } from '../context/AuthContext'
import {
  Alert,
  Badge,
  Button,
  Card,
  CardHeader,
  EmptyState,
  LoadingState,
  PageHeader,
  StatCard,
  TableScroll,
  clasesTabla,
  clasesTd,
  clasesTh,
} from '../components/ui'
import { Icon } from '../components/Icon'

export function DashboardPage() {
  const { usuario } = useAuth()
  const [datos, setDatos] = useState(null)
  const [cargando, setCargando] = useState(true)
  const [error, setError] = useState('')

  const cargar = useCallback(async () => {
    setCargando(true)
    setError('')
    try {
      const consultas = [
        api.listarLoans(),
        api.listarPrestatarios(),
        api.listarEquiposDisponibles(),
      ]
      if (esSuperAdmin(usuario?.role)) {
        consultas.push(api.listarUsuarios())
      }
      const resultados = await Promise.all(consultas)
      setDatos({
        prestamos: resultados[0],
        prestatarios: resultados[1],
        equipos: resultados[2],
        usuarios: esSuperAdmin(usuario?.role) ? resultados[3] : [],
      })
    } catch (excepcion) {
      setError(excepcion?.message || 'No se pudo cargar el panel.')
    } finally {
      setCargando(false)
    }
  }, [usuario?.role])

  useEffect(() => {
    cargar()
  }, [cargar])

  const resumen = useMemo(() => {
    if (!datos) {
      return null
    }
    const activos = datos.prestamos.filter(prestamoActivo)
    const devueltos = datos.prestamos.length - activos.length
    const equiposOcupados = new Set(activos.map((prestamo) => prestamo.equipmentId).filter(Boolean))
    const equiposDisponibles = datos.equipos.filter(
      (equipo) => equipo.status === 'AVAILABLE' && !equiposOcupados.has(equipo.id),
    )
    const historicosActivos = activos.filter(
      (prestamo) => !prestamo.equipmentId && !prestamo.borrowerId,
    )
    const recientes = [...datos.prestamos].sort((a, b) => b.id - a.id).slice(0, 6)
    return {
      activos,
      devueltos,
      equiposDisponibles,
      historicosActivos,
      recientes,
      prestatariosActivos: datos.prestatarios.filter((p) => p.active).length,
      usuariosActivos: datos.usuarios.filter((u) => u.active).length,
    }
  }, [datos])

  return (
    <>
      <PageHeader
        eyebrow="Panel"
        title={`Hola, ${usuario?.username || 'usuario'}`}
        description="Resumen del inventario disponible en el proveedor, préstamos vigentes e historial registrado en PrestaLab."
        actions={
          <>
            <Link to="/prestamos">
              <Button>
                <Icon name="plus" className="h-4 w-4" />
                Registrar préstamo
              </Button>
            </Link>
            <Link to="/historial">
              <Button variant="secondary">Ver historial</Button>
            </Link>
          </>
        }
      />

      {error ? (
        <Alert tone="error" className="mb-5" title="No se pudo cargar el panel">
          {error}
          <div className="mt-3">
            <Button size="sm" variant="secondary" onClick={cargar}>
              Reintentar
            </Button>
          </div>
        </Alert>
      ) : null}

      {cargando ? (
        <Card>
          <LoadingState label="Cargando resumen…" />
        </Card>
      ) : resumen ? (
        <div className="space-y-6">
          <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
            <StatCard
              label="Préstamos activos"
              value={resumen.activos.length}
              helper={`${resumen.devueltos} devueltos en el historial`}
              icon="loans"
              tone="amber"
            />
            <StatCard
              label="Equipos disponibles"
              value={resumen.equiposDisponibles.length}
              helper={`${datos.equipos.length} equipos disponibles en el proveedor`}
              icon="catalog"
              tone="green"
            />
            <StatCard
              label="Prestatarios activos"
              value={resumen.prestatariosActivos}
              helper={`${datos.prestatarios.length} registrados en total`}
              icon="borrowers"
              tone="blue"
            />
            <StatCard
              label={esSuperAdmin(usuario?.role) ? 'Usuarios activos' : 'Préstamos totales'}
              value={
                esSuperAdmin(usuario?.role) ? resumen.usuariosActivos : resumen.activos.length + resumen.devueltos
              }
              helper={
                esSuperAdmin(usuario?.role)
                  ? `${datos.usuarios.length} cuentas registradas`
                  : 'Incluye registros históricos'
              }
              icon={esSuperAdmin(usuario?.role) ? 'users' : 'history'}
              tone="slate"
            />
          </div>

          <div className="grid gap-6 xl:grid-cols-[1.6fr_1fr]">
            <Card>
              <CardHeader
                title="Préstamos recientes"
                description="Últimos movimientos registrados en el sistema."
                action={
                  <Link to="/historial" className="text-sm font-bold text-brand-700 hover:text-brand-900">
                    Ver todo
                  </Link>
                }
              />
              {resumen.recientes.length === 0 ? (
                <EmptyState
                  title="Todavía no hay préstamos"
                  description="Registra el primer préstamo desde la sección Préstamos."
                  icon="loans"
                  action={
                    <Link to="/prestamos">
                      <Button size="sm">Registrar préstamo</Button>
                    </Link>
                  }
                />
              ) : (
                <TableScroll>
                  <table className={clasesTabla}>
                    <thead>
                      <tr>
                        <th className={clasesTh}>ID</th>
                        <th className={clasesTh}>Equipo</th>
                        <th className={clasesTh}>Responsable</th>
                        <th className={clasesTh}>Estado</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {resumen.recientes.map((prestamo) => (
                        <tr key={prestamo.id} className="hover:bg-slate-50">
                          <td className={clasesTd}>#{prestamo.id}</td>
                          <td className={clasesTd}>
                            <span className="font-medium text-slate-800">{textoEquipo(prestamo)}</span>
                          </td>
                          <td className={clasesTd}>{prestamo.responsable}</td>
                          <td className={clasesTd}>
                            <Badge tone={prestamoActivo(prestamo) ? 'amber' : 'green'}>
                              {estadoPrestamo(prestamo)}
                            </Badge>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </TableScroll>
              )}
            </Card>

            <div className="space-y-4">
              <Card className="border-amber-200 bg-amber-50">
                <div className="p-5">
                  <div className="flex items-start gap-3">
                    <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-amber-100 text-amber-700">
                      <Icon name="alert" className="h-5 w-5" />
                    </span>
                    <div>
                      <h2 className="font-bold text-amber-900">Reconciliación pendiente</h2>
                      <p className="mt-1 text-sm leading-relaxed text-amber-800">
                        Hay {resumen.historicosActivos.length} préstamos activos históricos sin equipo local,
                        prestatario ni referencia externa. Deben revisarse antes de registrar nuevos
                        préstamos.
                      </p>
                      <Link to="/historial" className="mt-3 inline-flex text-sm font-bold text-amber-900 underline">
                        Revisar historial
                      </Link>
                    </div>
                  </div>
                </div>
              </Card>

              <Card>
                <CardHeader title="Operación de préstamos" description="Flujo disponible en PrestaLab." />
                <div className="space-y-3 p-5 text-sm text-slate-600">
                  <div className="flex items-center justify-between gap-3">
                    <span>Alta de préstamo</span>
                    <Badge tone="blue">Disponible</Badge>
                  </div>
                  <div className="flex items-center justify-between gap-3">
                    <span>Devolución y vencimiento</span>
                    <Badge tone="green">Disponible</Badge>
                  </div>
                  <div className="flex items-center justify-between gap-3">
                    <span>Equipos de InventLab</span>
                    <Badge tone="blue">Integrado</Badge>
                  </div>
                  <p className="rounded-lg bg-slate-50 p-3 text-xs leading-relaxed text-slate-500">
                    El selector muestra los equipos que InventLab reporta disponibles y que no tienen
                    un préstamo activo. Al devolver un equipo, vuelve a estar disponible para un nuevo
                    préstamo.
                  </p>
                </div>
              </Card>
            </div>
          </div>
        </div>
      ) : null}
    </>
  )
}
