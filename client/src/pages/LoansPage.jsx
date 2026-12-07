import { useCallback, useEffect, useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { api } from '../lib/api'
import { erroresPorCampo } from '../lib/errors'
import { formatearFecha, prestamoActivo, textoEquipo } from '../lib/format'
import { puedeAdministrarPrestatarios } from '../lib/permissions'
import { useAuth } from '../context/AuthContext'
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

export function LoansPage() {
  const { usuario } = useAuth()
  const { notificar } = useToast()
  const [prestamos, setPrestamos] = useState([])
  const [prestatarios, setPrestatarios] = useState([])
  const [equipos, setEquipos] = useState([])
  const [cargando, setCargando] = useState(true)
  const [error, setError] = useState('')
  const [borrowerId, setBorrowerId] = useState('')
  const [equipoId, setEquipoId] = useState('')
  const [responsable, setResponsable] = useState('')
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
        api.listarPrestamos(),
        api.listarPrestatarios(),
        api.listarEquipos(),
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

  const equiposDisponibles = useMemo(() => {
    const ocupados = new Set(activos.map((prestamo) => prestamo.equipoId).filter(Boolean))
    return equipos.filter((equipo) => equipo.activo && !ocupados.has(equipo.id))
  }, [activos, equipos])

  const prestatariosActivos = useMemo(
    () => prestatarios.filter((prestatario) => prestatario.active),
    [prestatarios],
  )

  const cambiarPrestatario = (valor) => {
    setBorrowerId(valor)
    const encontrado = prestatariosActivos.find((prestatario) => String(prestatario.id) === valor)
    if (encontrado) {
      setResponsable(encontrado.fullName)
    }
  }

  const registrar = async (evento) => {
    evento.preventDefault()
    const nuevosErrores = {}
    if (!equipoId) {
      nuevosErrores.equipoId = 'Selecciona un equipo local disponible.'
    }
    if (!responsable.trim()) {
      nuevosErrores.responsable = 'Escribe la persona responsable.'
    }
    if (Object.keys(nuevosErrores).length > 0) {
      setErrores(nuevosErrores)
      return
    }
    setErrores({})
    setErrorFormulario('')
    setEnviando(true)
    try {
      await api.registrarPrestamo({
        equipoId: Number(equipoId),
        responsable: responsable.trim(),
      })
      notificar('Préstamo registrado correctamente.')
      setBorrowerId('')
      setEquipoId('')
      setResponsable('')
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
      await api.devolverPrestamo(porDevolver.id)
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
        description="Registra préstamos con equipos del catálogo local y marca las devoluciones. Ambos roles pueden operar."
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
            description="Solo se muestran equipos locales activos y sin préstamo vigente."
          />
          <form onSubmit={registrar} className="grid gap-4 p-5" noValidate>
            {errorFormulario ? <Alert tone="error">{errorFormulario}</Alert> : null}

            <Field
              label="Prestatario"
              htmlFor="prestamo-prestatario"
              help="Opcional. Al seleccionarlo se completa el responsable; el vínculo formal borrowerId llega en la fase 2.4."
            >
              <Select
                id="prestamo-prestatario"
                value={borrowerId}
                onChange={(evento) => cambiarPrestatario(evento.target.value)}
              >
                <option value="">Sin prestatario registrado</option>
                {prestatariosActivos.map((prestatario) => (
                  <option key={prestatario.id} value={prestatario.id}>
                    {prestatario.fullName} ({prestatario.code})
                  </option>
                ))}
              </Select>
            </Field>

            <Field label="Equipo local" htmlFor="prestamo-equipo" required error={errores.equipoId}>
              <Select
                id="prestamo-equipo"
                value={equipoId}
                onChange={(evento) => setEquipoId(evento.target.value)}
                disabled={equiposDisponibles.length === 0}
              >
                <option value="">
                  {equiposDisponibles.length === 0
                    ? 'No hay equipos disponibles'
                    : 'Selecciona un equipo disponible'}
                </option>
                {equiposDisponibles.map((equipo) => (
                  <option key={equipo.id} value={equipo.id}>
                    {equipo.nombre} — {equipo.codigoInventario}
                  </option>
                ))}
              </Select>
            </Field>

            <Field
              label="Persona responsable"
              htmlFor="prestamo-responsable"
              required
              error={errores.responsable}
              help="Nombre que quedará en el registro actual."
            >
              <Input
                id="prestamo-responsable"
                value={responsable}
                onChange={(evento) => setResponsable(evento.target.value)}
                maxLength={120}
                placeholder="Nombre del responsable"
              />
            </Field>

            <div className="rounded-xl border border-brand-100 bg-brand-50 p-3 text-xs leading-relaxed text-brand-900">
              <p className="font-bold">Contrato en transición</p>
              <p className="mt-1">
                La API actual guarda equipo local y responsable. La asociación a prestatario, el vencimiento
                y la referencia de InventLab se habilitarán en la fase 2.4.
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
                    <th className={clasesTh}>Responsable</th>
                    <th className={clasesTh}>Fecha</th>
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
                          {!prestamo.equipoId && !prestamo.equipmentId ? (
                            <Badge tone="slate">Histórico</Badge>
                          ) : null}
                        </div>
                      </td>
                      <td className={clasesTd}>
                        <p className="font-medium text-slate-800">{prestamo.responsable}</p>
                        <p className="text-xs text-slate-400">
                          {prestamo.borrowerId ? `Prestatario #${prestamo.borrowerId}` : 'Sin vínculo de prestatario'}
                        </p>
                      </td>
                      <td className={clasesTd}>{formatearFecha(prestamo.issuedAt)}</td>
                      <td className={clasesTd}>
                        <Button size="sm" variant="subtle" onClick={() => setPorDevolver(prestamo)}>
                          Marcar devuelto
                        </Button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </TableScroll>
          )}

          <div className="border-t border-slate-100 px-5 py-4 text-xs leading-relaxed text-slate-500">
            La devolución actual usa <code className="rounded bg-slate-100 px-1 py-0.5">PATCH /prestamos/&#123;id&#125;/devolucion</code>.
            El contrato definitivo <code className="rounded bg-slate-100 px-1 py-0.5">POST /loans/&#123;id&#125;/return</code> se
            implementará en la fase 2.4.
          </div>
        </Card>
      </div>

      {puedeAdministrarPrestatarios(usuario?.role) && prestatariosActivos.length === 0 ? (
        <Alert tone="info" className="mt-5">
          Todavía no hay prestatarios activos. Puedes registrar el préstamo escribiendo el responsable manualmente o{' '}
          <Link to="/prestatarios" className="font-bold underline">
            crear un prestatario
          </Link>
          .
        </Alert>
      ) : null}

      <ConfirmDialog
        open={Boolean(porDevolver)}
        title="Confirmar devolución"
        description={
          porDevolver
            ? `${textoEquipo(porDevolver)} · responsable: ${porDevolver.responsable}`
            : ''
        }
        confirmLabel="Registrar devolución"
        tone="primary"
        cargando={devolviendo}
        onCancel={() => setPorDevolver(null)}
        onConfirm={devolver}
      >
        <p>El préstamo pasará a estado devuelto y el equipo quedará disponible para un nuevo préstamo local.</p>
      </ConfirmDialog>
    </>
  )
}
