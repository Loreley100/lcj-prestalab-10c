import { useCallback, useEffect, useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { api } from '../lib/api'
import { erroresPorCampo } from '../lib/errors'
import { formatearFecha, prestamoActivo, textoEquipo } from '../lib/format'
import { useToast } from '../context/ToastContext'
import {
  Alert,
  Badge,
  Button,
  Card,
  CardHeader,
  ConfirmDialog,
  EmptyState,
  Field,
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

function aFechaIso(valor) {
  if (!valor) {
    return null
  }
  const iso = new Date(`${valor}:00`).toISOString()
  return Number.isNaN(new Date(iso).getTime()) ? null : iso
}

export function LoansPage() {
  const { notificar } = useToast()
  const [prestamos, setPrestamos] = useState([])
  const [prestatarios, setPrestatarios] = useState([])
  const [equipos, setEquipos] = useState([])
  const [cargando, setCargando] = useState(true)
  const [error, setError] = useState('')
  const [borrowerId, setBorrowerId] = useState('')
  const [equipoId, setEquipoId] = useState('')
  const [dueAt, setDueAt] = useState('')
  const [errores, setErrores] = useState({})
  const [errorFormulario, setErrorFormulario] = useState('')
  const [enviando, setEnviando] = useState(false)
  const [porDevolver, setPorDevolver] = useState(null)
  const [devolviendo, setDevolviendo] = useState(false)

  const cargar = useCallback(async () => {
    setCargando(true)
    setError('')
    try {
      const [listaPrestamos, listaPrestatarios, listaEquipos] = await Promise.all([
        api.listarLoans(),
        api.listarPrestatarios(),
        api.listarEquiposDisponibles(),
      ])
      setPrestamos(listaPrestamos)
      setPrestatarios(listaPrestatarios)
      setEquipos(listaEquipos)
    } catch (excepcion) {
      setError(excepcion?.message || 'No se pudieron cargar los préstamos.')
    } finally {
      setCargando(false)
    }
  }, [])

  useEffect(() => {
    cargar()
  }, [cargar])

  const activos = useMemo(
    () => prestamos.filter(prestamoActivo).sort((a, b) => b.id - a.id),
    [prestamos],
  )

  const equiposDisponibles = useMemo(
    () => {
      const prestados = new Set(activos.map((prestamo) => prestamo.equipmentId).filter(Boolean))
      return equipos.filter(
        (equipo) => equipo.status === 'AVAILABLE' && !prestados.has(equipo.id),
      )
    },
    [equipos, activos],
  )

  const prestatariosActivos = useMemo(
    () => prestatarios.filter((prestatario) => prestatario.active),
    [prestatarios],
  )

  const limpiarErrorCampo = (campo) => {
    setErrores((anteriores) => {
      if (!anteriores[campo]) {
        return anteriores
      }
      const resto = { ...anteriores }
      delete resto[campo]
      return resto
    })
    setErrorFormulario('')
  }

  const registrar = async (evento) => {
    evento.preventDefault()
    const nuevosErrores = {}
    if (!borrowerId) {
      nuevosErrores.borrowerId = 'Selecciona un prestatario activo.'
    }
    if (!equipoId) {
      nuevosErrores.equipoId = 'Selecciona un equipo disponible.'
    }
    if (!dueAt) {
      nuevosErrores.dueAt = 'Define la fecha de vencimiento.'
    }
    if (Object.keys(nuevosErrores).length > 0) {
      setErrores(nuevosErrores)
      return
    }
    const iso = aFechaIso(dueAt)
    if (!iso) {
      setErrores({ dueAt: 'La fecha de vencimiento no es válida.' })
      return
    }
    setErrores({})
    setErrorFormulario('')
    setEnviando(true)
    try {
      await api.crearLoan({
        borrowerId: Number(borrowerId),
        equipmentId: Number(equipoId),
        dueAt: iso,
      })
      notificar('Préstamo registrado correctamente.')
      setBorrowerId('')
      setEquipoId('')
      setDueAt('')
      await cargar()
    } catch (excepcion) {
      setErrores(erroresPorCampo(excepcion))
      setErrorFormulario(excepcion?.message || 'No se pudo registrar el préstamo.')
    } finally {
      setEnviando(false)
    }
  }

  const devolver = async () => {
    if (!porDevolver) {
      return
    }
    setDevolviendo(true)
    try {
      await api.devolverLoan(porDevolver.id)
      notificar('Devolución registrada. El equipo vuelve a estar disponible.')
      setPorDevolver(null)
      await cargar()
    } catch (excepcion) {
      notificar(excepcion?.message || 'No se pudo registrar la devolución.', 'error')
    } finally {
      setDevolviendo(false)
    }
  }

  return (
    <>
      <PageHeader
        eyebrow="Operación"
        title="Préstamos y devoluciones"
        description="Registra préstamos contra el proveedor de InventLab y marca las devoluciones. Ambos roles pueden operar."
        actions={
          <Link to="/historial">
            <Button variant="secondary">
              <Icon name="history" className="h-4 w-4" />
              Ver historial completo
            </Button>
          </Link>
        }
      />

      {error ? (
        <Alert tone="error" className="mb-5" title="No se pudieron cargar los préstamos">
          {error}
          <div className="mt-3">
            <Button size="sm" variant="secondary" onClick={cargar}>
              Reintentar
            </Button>
          </div>
        </Alert>
      ) : null}

      <div className="grid gap-6 xl:grid-cols-[420px_1fr]">
        <Card className="h-fit">
          <CardHeader
            title="Registrar préstamo"
            description="Validamos el prestatario activo y la disponibilidad del equipo en InventLab antes de registrar el préstamo."
          />
          <form onSubmit={registrar} className="grid gap-4 p-5" noValidate>
            {errorFormulario ? <Alert tone="error">{errorFormulario}</Alert> : null}

            <Field
              label="Prestatario"
              htmlFor="prestamo-prestatario"
              required
              error={errores.borrowerId}
            >
              <Select
                id="prestamo-prestatario"
                value={borrowerId}
                onChange={(evento) => {
                  setBorrowerId(evento.target.value)
                  limpiarErrorCampo('borrowerId')
                }}
              >
                <option value="">Selecciona un prestatario</option>
                {prestatariosActivos.map((prestatario) => (
                  <option key={prestatario.id} value={prestatario.id}>
                    {prestatario.fullName} ({prestatario.code})
                  </option>
                ))}
              </Select>
            </Field>

            <Field label="Equipo" htmlFor="prestamo-equipo" required error={errores.equipoId}>
              <Select
                id="prestamo-equipo"
                value={equipoId}
                onChange={(evento) => {
                  setEquipoId(evento.target.value)
                  limpiarErrorCampo('equipoId')
                }}
                disabled={equiposDisponibles.length === 0}
              >
                <option value="">
                  {equiposDisponibles.length === 0
                    ? 'No hay equipos disponibles'
                    : 'Selecciona un equipo disponible'}
                </option>
                {equiposDisponibles.map((equipo) => (
                  <option key={equipo.id} value={equipo.id}>
                    {equipo.name} ({equipo.code})
                  </option>
                ))}
              </Select>
            </Field>

            <Field label="Fecha de vencimiento" htmlFor="prestamo-dueAt" required error={errores.dueAt}>
              <Input
                id="prestamo-dueAt"
                type="datetime-local"
                value={dueAt}
                onChange={(evento) => {
                  setDueAt(evento.target.value)
                  limpiarErrorCampo('dueAt')
                }}
              />
            </Field>

            <div className="rounded-xl border border-brand-100 bg-brand-50 p-3 text-xs leading-relaxed text-brand-900">
              <p className="font-bold">Selección de equipos</p>
              <p className="mt-1">
                Solo verás equipos disponibles en InventLab que no tengan un préstamo activo. Al
                registrar el préstamo, el equipo se retira de la lista hasta que se devuelva.
              </p>
            </div>

            <Button type="submit" cargando={enviando} disabled={equiposDisponibles.length === 0}>
              {enviando ? 'Registrando…' : 'Registrar préstamo'}
            </Button>
          </form>
        </Card>

        <Card>
          <CardHeader
            title="Préstamos activos"
            description={`${activos.length} préstamo${activos.length === 1 ? '' : 's'} vigente${activos.length === 1 ? '' : 's'}.`}
            action={<Badge tone="amber">{equiposDisponibles.length} equipos libres</Badge>}
          />

          {cargando ? (
            <LoadingState label="Cargando préstamos…" />
          ) : activos.length === 0 ? (
            <EmptyState
              title="No hay préstamos activos"
              description="Los préstamos registrados aparecerán aquí hasta que se marquen como devueltos."
              icon="loans"
            />
          ) : (
            <TableScroll>
              <table className={clasesTabla}>
                <thead>
                  <tr>
                    <th className={clasesTh}>ID</th>
                    <th className={clasesTh}>Equipo</th>
                    <th className={clasesTh}>Prestatario</th>
                    <th className={clasesTh}>Vencimiento</th>
                    <th className={clasesTh}>Acción</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {activos.map((prestamo) => (
                    <tr key={prestamo.id} className="hover:bg-slate-50">
                      <td className={clasesTd}>#{prestamo.id}</td>
                      <td className={clasesTd}>
                        <div className="flex items-center gap-2">
                          <span className="font-medium text-slate-900">{textoEquipo(prestamo)}</span>
                          {!prestamo.equipmentId ? <Badge tone="slate">Histórico</Badge> : null}
                        </div>
                      </td>
                      <td className={clasesTd}>
                        {prestamo.borrowerId ? `Prestatario #${prestamo.borrowerId}` : 'Sin vínculo'}
                      </td>
                      <td className={clasesTd}>{formatearFecha(prestamo.dueAt)}</td>
                      <td className={clasesTd}>
                        <Button size="sm" variant="subtle" onClick={() => setPorDevolver(prestamo)}>
                          Devolver
                        </Button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </TableScroll>
          )}

          <div className="border-t border-slate-100 px-5 py-4 text-xs leading-relaxed text-slate-500">
            Al registrar una devolución, el equipo se libera y vuelve a estar disponible para un
            nuevo préstamo si InventLab lo reporta disponible.
          </div>
        </Card>
      </div>

      <ConfirmDialog
        open={Boolean(porDevolver)}
        title="Confirmar devolución"
        description={
          porDevolver
            ? `${textoEquipo(porDevolver)} · responsable: ${porDevolver.responsable ?? '—'}`
            : ''
        }
        confirmLabel="Registrar devolución"
        tone="primary"
        cargando={devolviendo}
        onCancel={() => setPorDevolver(null)}
        onConfirm={devolver}
      >
        <p>El préstamo pasará a estado devuelto y el equipo quedará disponible para un nuevo préstamo.</p>
      </ConfirmDialog>
    </>
  )
}
