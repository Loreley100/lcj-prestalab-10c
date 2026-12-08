import { useCallback, useEffect, useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { api } from '../lib/api'
import { formatearFecha, origenEquipo, prestamoActivo, textoEquipo } from '../lib/format'
import {
  Alert,
  Badge,
  Button,
  Card,
  CardHeader,
  EmptyState,
  Input,
  LoadingState,
  PageHeader,
  Select,
  TableScroll,
  clasesTabla,
  clasesTd,
  clasesTh,
} from '../components/ui'
import { Icon } from '../components/Icon'

export function HistoryPage() {
  const [prestamos, setPrestamos] = useState([])
  const [cargando, setCargando] = useState(true)
  const [error, setError] = useState('')
  const [busqueda, setBusqueda] = useState('')
  const [filtroEstado, setFiltroEstado] = useState('todos')
  const [filtroOrigen, setFiltroOrigen] = useState('todos')

  const cargar = useCallback(async () => {
    setCargando(true)
    setError('')
    try {
      setPrestamos(await api.listarLoans())
    } catch (excepcion) {
      setError(excepcion?.message || 'No se pudo cargar el historial.')
    } finally {
      setCargando(false)
    }
  }, [])

  useEffect(() => {
    cargar()
  }, [cargar])

  const resumen = useMemo(() => {
    const activos = prestamos.filter(prestamoActivo).length
    return {
      total: prestamos.length,
      activos,
      devueltos: prestamos.length - activos,
      historicos: prestamos.filter((prestamo) => !prestamo.equipoId && !prestamo.equipmentId).length,
    }
  }, [prestamos])

  const filtrados = useMemo(() => {
    const texto = busqueda.trim().toLowerCase()
    return prestamos
      .filter((prestamo) => {
        if (texto) {
          const contenido = [
            String(prestamo.id),
            prestamo.equipo,
            prestamo.equipoCodigo,
            prestamo.equipmentName,
            prestamo.equipmentCode,
            prestamo.responsable,
            prestamo.registradoPor,
            prestamo.createdBy,
          ]
            .filter(Boolean)
            .join(' ')
            .toLowerCase()
          if (!contenido.includes(texto)) {
            return false
          }
        }
        if (filtroEstado === 'activos' && !prestamoActivo(prestamo)) {
          return false
        }
        if (filtroEstado === 'devueltos' && prestamoActivo(prestamo)) {
          return false
        }
        if (filtroOrigen !== 'todos' && origenEquipo(prestamo).toLowerCase() !== filtroOrigen) {
          return false
        }
        return true
      })
      .sort((a, b) => b.id - a.id)
  }, [prestamos, busqueda, filtroEstado, filtroOrigen])

  return (
    <>
      <PageHeader
        eyebrow="Trazabilidad"
        title="Historial de préstamos"
        description="Consulta todos los registros, incluidos los históricos anteriores a las migraciones. Las referencias de InventLab se conservan hasta la integración definitiva."
        actions={
          <Link to="/prestamos">
            <Button>
              <Icon name="plus" className="h-4 w-4" />
              Registrar préstamo
            </Button>
          </Link>
        }
      />

      {error ? (
        <Alert tone="error" className="mb-5" title="No se pudo cargar el historial">
          {error}
          <div className="mt-3">
            <Button size="sm" variant="secondary" onClick={cargar}>
              Reintentar
            </Button>
          </div>
        </Alert>
      ) : null}

      <div className="mb-5 grid grid-cols-2 gap-3 sm:grid-cols-4">
        {[
          ['Total', resumen.total, 'slate'],
          ['Activos', resumen.activos, 'amber'],
          ['Devueltos', resumen.devueltos, 'green'],
          ['Históricos', resumen.historicos, 'blue'],
        ].map(([etiqueta, valor, tono]) => (
          <div key={etiqueta} className="rounded-xl border border-slate-200 bg-white px-4 py-3 shadow-sm">
            <p className="text-xs font-bold uppercase tracking-wide text-slate-500">{etiqueta}</p>
            <div className="mt-1 flex items-center gap-2">
              <p className="text-2xl font-extrabold text-slate-900">{valor}</p>
              <Badge tone={tono}>{etiqueta === 'Activos' ? 'vigentes' : 'registros'}</Badge>
            </div>
          </div>
        ))}
      </div>

      <Card>
        <CardHeader
          title="Registros"
          description="Los datos históricos no se reasignan por coincidencia de nombre."
          action={
            <div className="flex flex-col gap-2 sm:flex-row">
              <Select
                value={filtroEstado}
                onChange={(evento) => setFiltroEstado(evento.target.value)}
                aria-label="Filtrar por estado"
              >
                <option value="todos">Todos los estados</option>
                <option value="activos">Activos</option>
                <option value="devueltos">Devueltos</option>
              </Select>
              <Select
                value={filtroOrigen}
                onChange={(evento) => setFiltroOrigen(evento.target.value)}
                aria-label="Filtrar por origen del equipo"
              >
                <option value="todos">Todos los orígenes</option>
                <option value="catálogo local">Catálogo local</option>
                <option value="histórico">Histórico</option>
                <option value="inventlab">InventLab</option>
              </Select>
            </div>
          }
        />

        <div className="border-b border-slate-100 px-4 py-3">
          <div className="relative">
            <Icon name="search" className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <Input
              value={busqueda}
              onChange={(evento) => setBusqueda(evento.target.value)}
              placeholder="Buscar por equipo, responsable o usuario"
              className="pl-9"
              aria-label="Buscar en el historial"
            />
          </div>
        </div>

        {cargando ? (
          <LoadingState label="Cargando historial…" />
        ) : filtrados.length === 0 ? (
          <EmptyState
            title={prestamos.length === 0 ? 'No hay préstamos registrados' : 'Sin resultados'}
            description={
              prestamos.length === 0
                ? 'El historial se llenará a medida que registres préstamos.'
                : 'Cambia el texto o los filtros para ver otros registros.'
            }
            icon="history"
          />
        ) : (
          <TableScroll>
            <table className={clasesTabla}>
              <thead>
                <tr>
                  <th className={clasesTh}>ID</th>
                  <th className={clasesTh}>Equipo</th>
                  <th className={clasesTh}>Origen</th>
                  <th className={clasesTh}>Prestatario</th>
                  <th className={clasesTh}>Responsable</th>
                  <th className={clasesTh}>Estado</th>
                  <th className={clasesTh}>Préstamo</th>
                  <th className={clasesTh}>Devolución</th>
                  <th className={clasesTh}>Registrado por</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {filtrados.map((prestamo) => {
                  const origen = origenEquipo(prestamo)
                  return (
                    <tr key={prestamo.id} className="hover:bg-slate-50">
                      <td className={clasesTd}>#{prestamo.id}</td>
                      <td className={clasesTd}>
                        <span className="font-medium text-slate-900">{textoEquipo(prestamo)}</span>
                      </td>
                      <td className={clasesTd}>
                        <Badge tone={origen === 'InventLab' ? 'blue' : origen === 'Histórico' ? 'slate' : 'green'}>
                          {origen}
                        </Badge>
                      </td>
                      <td className={clasesTd}>
                        {prestamo.borrowerId ? `#${prestamo.borrowerId}` : <span className="text-slate-400">Sin vínculo</span>}
                      </td>
                      <td className={clasesTd}>{prestamo.responsable}</td>
                      <td className={clasesTd}>
                        <Badge tone={prestamoActivo(prestamo) ? 'amber' : 'green'}>
                          {prestamoActivo(prestamo) ? 'Activo' : 'Devuelto'}
                        </Badge>
                      </td>
                      <td className={clasesTd}>{formatearFecha(prestamo.issuedAt)}</td>
                      <td className={clasesTd}>{formatearFecha(prestamo.returnedAt)}</td>
                      <td className={clasesTd}>
                        {prestamo.createdBy || prestamo.registradoPor || <span className="text-slate-400">—</span>}
                      </td>
                    </tr>
                  )
                })}
              </tbody>
            </table>
          </TableScroll>
        )}
      </Card>

      <Alert tone="info" className="mt-5">
        <span className="font-semibold">Contrato definitivo (fase 2.4):</span> el alta de préstamo usa{' '}
        <code className="rounded bg-white/70 px-1 py-0.5">POST /loans</code> con <code className="rounded bg-white/70 px-1 py-0.5">borrowerId</code>,{' '}
        <code className="rounded bg-white/70 px-1 py-0.5">equipmentId</code> y <code className="rounded bg-white/70 px-1 py-0.5">dueAt</code>
        , y la devolución usa <code className="rounded bg-white/70 px-1 py-0.5">POST /loans/&#123;id&#125;/return</code>. La
        validación del proveedor y el control de unicidad activo se ejecutan en backend. Los registros históricos se
        conservan sin alterar.
      </Alert>
    </>
  )
}
