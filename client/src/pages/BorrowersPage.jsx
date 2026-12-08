import { useCallback, useEffect, useMemo, useState } from 'react'
import { api } from '../lib/api'
import { erroresPorCampo } from '../lib/errors'
import { puedeAdministrarPrestatarios } from '../lib/permissions'
import { useAuth } from '../context/AuthContext'
import { useToast } from '../context/ToastContext'
import {
  Alert,
  Badge,
  Button,
  Card,
  ConfirmDialog,
  EmptyState,
  Field,
  Input,
  LoadingState,
  Modal,
  PageHeader,
  Select,
  StatusBadge,
  TableScroll,
  clasesTabla,
  clasesTd,
  clasesTh,
} from '../components/ui'
import { Icon } from '../components/Icon'

const TIPOS = {
  STUDENT: 'Estudiante',
  TEACHER: 'Docente',
}

function FormularioPrestatario({ prestatario, onGuardar, onCancelar, guardando }) {
  const [code, setCode] = useState(prestatario?.code || '')
  const [fullName, setFullName] = useState(prestatario?.fullName || '')
  const [type, setType] = useState(prestatario?.type || 'STUDENT')
  const [errores, setErrores] = useState({})
  const [errorGeneral, setErrorGeneral] = useState('')
  const esEdicion = Boolean(prestatario)

  const limpiarErrorCampo = (campo) => {
    setErrores((anteriores) => {
      if (!anteriores[campo]) {
        return anteriores
      }
      const resto = { ...anteriores }
      delete resto[campo]
      return resto
    })
    setErrorGeneral('')
  }

  const enviar = async (evento) => {
    evento.preventDefault()
    const nuevosErrores = {}
    if (!code.trim()) {
      nuevosErrores.code = 'El código es obligatorio.'
    }
    if (!fullName.trim()) {
      nuevosErrores.fullName = 'El nombre completo es obligatorio.'
    }
    if (Object.keys(nuevosErrores).length > 0) {
      setErrores(nuevosErrores)
      return
    }
    setErrores({})
    setErrorGeneral('')
    try {
      await onGuardar({ code: code.trim(), fullName: fullName.trim(), type })
    } catch (excepcion) {
      setErrores(erroresPorCampo(excepcion))
      setErrorGeneral(excepcion?.message || 'No se pudo guardar el prestatario.')
    }
  }

  return (
    <form onSubmit={enviar} className="grid gap-4" noValidate>
      {errorGeneral ? <Alert tone="error">{errorGeneral}</Alert> : null}

      <Field
        label="Código"
        htmlFor="prestatario-code"
        required
        error={errores.code}
        help="Identificador único, por ejemplo matrícula o número de empleado."
      >
        <Input
          id="prestatario-code"
          value={code}
          onChange={(evento) => {
            setCode(evento.target.value)
            limpiarErrorCampo('code')
          }}
          maxLength={50}
          placeholder="EST-001"
          autoFocus
        />
      </Field>

      <Field label="Nombre completo" htmlFor="prestatario-name" required error={errores.fullName}>
        <Input
          id="prestatario-name"
          value={fullName}
          onChange={(evento) => {
            setFullName(evento.target.value)
            limpiarErrorCampo('fullName')
          }}
          maxLength={150}
          placeholder="Nombre y apellidos"
        />
      </Field>

      <Field label="Tipo" htmlFor="prestatario-type" required error={errores.type}>
        <Select id="prestatario-type" value={type} onChange={(evento) => {
          setType(evento.target.value)
          limpiarErrorCampo('type')
        }}>
          <option value="STUDENT">Estudiante</option>
          <option value="TEACHER">Docente</option>
        </Select>
      </Field>

      <div className="mt-1 flex flex-wrap justify-end gap-2">
        <Button variant="secondary" onClick={onCancelar} disabled={guardando}>
          Cancelar
        </Button>
        <Button type="submit" cargando={guardando}>
          {esEdicion ? 'Guardar cambios' : 'Crear prestatario'}
        </Button>
      </div>
    </form>
  )
}

export function BorrowersPage() {
  const { usuario } = useAuth()
  const { notificar } = useToast()
  const puedeAdministrar = puedeAdministrarPrestatarios(usuario?.role)
  const [prestatarios, setPrestatarios] = useState([])
  const [cargando, setCargando] = useState(true)
  const [error, setError] = useState('')
  const [busqueda, setBusqueda] = useState('')
  const [filtroEstado, setFiltroEstado] = useState('todos')
  const [filtroTipo, setFiltroTipo] = useState('todos')
  const [modal, setModal] = useState(null)
  const [guardando, setGuardando] = useState(false)
  const [confirmacion, setConfirmacion] = useState(null)
  const [procesando, setProcesando] = useState(false)

  const cargar = useCallback(async () => {
    setCargando(true)
    setError('')
    try {
      setPrestatarios(await api.listarPrestatarios())
    } catch (excepcion) {
      setError(excepcion?.message || 'No se pudieron cargar los prestatarios.')
    } finally {
      setCargando(false)
    }
  }, [])

  useEffect(() => {
    cargar()
  }, [cargar])

  const filtrados = useMemo(() => {
    const texto = busqueda.trim().toLowerCase()
    return prestatarios.filter((prestatario) => {
      if (texto) {
        const coincide =
          prestatario.code.toLowerCase().includes(texto) ||
          prestatario.fullName.toLowerCase().includes(texto)
        if (!coincide) {
          return false
        }
      }
      if (filtroEstado === 'activos' && !prestatario.active) {
        return false
      }
      if (filtroEstado === 'inactivos' && prestatario.active) {
        return false
      }
      if (filtroTipo !== 'todos' && prestatario.type !== filtroTipo) {
        return false
      }
      return true
    })
  }, [prestatarios, busqueda, filtroEstado, filtroTipo])

  const guardar = async (payload) => {
    setGuardando(true)
    try {
      if (modal?.tipo === 'editar') {
        await api.actualizarPrestatario(modal.prestatario.id, payload)
        notificar('Prestatario actualizado correctamente.')
      } else {
        await api.crearPrestatario(payload)
        notificar('Prestatario creado correctamente.')
      }
      setModal(null)
      await cargar()
    } finally {
      setGuardando(false)
    }
  }

  const aplicarBaja = async () => {
    setProcesando(true)
    try {
      await api.darBajaPrestatario(confirmacion.prestatario.id)
      notificar('Prestatario dado de baja. Su historial se conserva.')
      setConfirmacion(null)
      await cargar()
    } catch (excepcion) {
      notificar(excepcion?.message || 'No se pudo dar de baja al prestatario.', 'error')
    } finally {
      setProcesando(false)
    }
  }

  return (
    <>
      <PageHeader
        eyebrow={puedeAdministrar ? 'Administración' : 'Consulta'}
        title="Prestatarios"
        description={
          puedeAdministrar
            ? 'Administra estudiantes y docentes. La baja es lógica y conserva el historial.'
            : 'Consulta los prestatarios registrados. Solo el super administrador puede modificarlos.'
        }
        actions={
          puedeAdministrar ? (
            <Button onClick={() => setModal({ tipo: 'crear' })}>
              <Icon name="plus" className="h-4 w-4" />
              Nuevo prestatario
            </Button>
          ) : null
        }
      />

      {!puedeAdministrar ? (
        <Alert tone="info" className="mb-5">
          Tu rol permite consultar prestatarios, pero no crear, editar ni dar de baja.
        </Alert>
      ) : null}

      {error ? (
        <Alert tone="error" className="mb-5" title="No se pudieron cargar los prestatarios">
          {error}
          <div className="mt-3">
            <Button size="sm" variant="secondary" onClick={cargar}>
              Reintentar
            </Button>
          </div>
        </Alert>
      ) : null}

      <Card>
        <div className="flex flex-col gap-3 border-b border-slate-100 px-4 py-4 sm:flex-row sm:items-center">
          <div className="relative flex-1">
            <Icon name="search" className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <Input
              value={busqueda}
              onChange={(evento) => setBusqueda(evento.target.value)}
              placeholder="Buscar por código o nombre"
              className="pl-9"
              aria-label="Buscar prestatarios"
            />
          </div>
          <div className="grid grid-cols-2 gap-2 sm:flex">
            <Select value={filtroEstado} onChange={(evento) => setFiltroEstado(evento.target.value)} aria-label="Filtrar por estado">
              <option value="todos">Todos los estados</option>
              <option value="activos">Activos</option>
              <option value="inactivos">Inactivos</option>
            </Select>
            <Select value={filtroTipo} onChange={(evento) => setFiltroTipo(evento.target.value)} aria-label="Filtrar por tipo">
              <option value="todos">Todos los tipos</option>
              <option value="STUDENT">Estudiantes</option>
              <option value="TEACHER">Docentes</option>
            </Select>
          </div>
        </div>

        {cargando ? (
          <LoadingState label="Cargando prestatarios…" />
        ) : filtrados.length === 0 ? (
          <EmptyState
            title={prestatarios.length === 0 ? 'No hay prestatarios registrados' : 'Sin resultados'}
            description={
              prestatarios.length === 0
                ? 'Registra el primer estudiante o docente para asociarlo a los préstamos.'
                : 'Prueba con otro texto o cambia los filtros.'
            }
            icon="borrowers"
            action={
              prestatarios.length === 0 && puedeAdministrar ? (
                <Button size="sm" onClick={() => setModal({ tipo: 'crear' })}>
                  Nuevo prestatario
                </Button>
              ) : null
            }
          />
        ) : (
          <TableScroll>
            <table className={clasesTabla}>
              <thead>
                <tr>
                  <th className={clasesTh}>ID</th>
                  <th className={clasesTh}>Código</th>
                  <th className={clasesTh}>Nombre completo</th>
                  <th className={clasesTh}>Tipo</th>
                  <th className={clasesTh}>Estado</th>
                  {puedeAdministrar ? <th className={clasesTh}>Acciones</th> : null}
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {filtrados.map((prestatario) => (
                  <tr key={prestatario.id} className="hover:bg-slate-50">
                    <td className={clasesTd}>#{prestatario.id}</td>
                    <td className={clasesTd}>
                      <span className="font-mono text-xs font-semibold text-slate-800">{prestatario.code}</span>
                    </td>
                    <td className={clasesTd}>
                      <span className="font-medium text-slate-900">{prestatario.fullName}</span>
                    </td>
                    <td className={clasesTd}>
                      <Badge tone={prestatario.type === 'TEACHER' ? 'blue' : 'slate'}>
                        {TIPOS[prestatario.type] || prestatario.type}
                      </Badge>
                    </td>
                    <td className={clasesTd}>
                      <StatusBadge activo={prestatario.active} />
                    </td>
                    {puedeAdministrar ? (
                      <td className={clasesTd}>
                        <div className="flex flex-wrap gap-2">
                          <Button
                            size="sm"
                            variant="secondary"
                            onClick={() => setModal({ tipo: 'editar', prestatario })}
                          >
                            Editar
                          </Button>
                          {prestatario.active ? (
                            <Button
                              size="sm"
                              variant="danger"
                              onClick={() => setConfirmacion({ prestatario })}
                            >
                              Dar de baja
                            </Button>
                          ) : null}
                        </div>
                      </td>
                    ) : null}
                  </tr>
                ))}
              </tbody>
            </table>
          </TableScroll>
        )}
      </Card>

      <Modal
        open={Boolean(modal)}
        title={modal?.tipo === 'editar' ? 'Editar prestatario' : 'Nuevo prestatario'}
        description="El código debe ser único en todo el catálogo, incluso para registros inactivos."
        onClose={() => (guardando ? null : setModal(null))}
      >
        {modal ? (
          <FormularioPrestatario
            key={modal.tipo === 'editar' ? `editar-${modal.prestatario.id}` : 'crear'}
            prestatario={modal.prestatario}
            guardando={guardando}
            onGuardar={guardar}
            onCancelar={() => setModal(null)}
          />
        ) : null}
      </Modal>

      <ConfirmDialog
        open={Boolean(confirmacion)}
        title="Dar de baja al prestatario"
        description={
          confirmacion
            ? `"${confirmacion.prestatario.fullName}" quedará inactivo y no podrá seleccionarse en nuevos préstamos.`
            : ''
        }
        confirmLabel="Dar de baja"
        cargando={procesando}
        onCancel={() => setConfirmacion(null)}
        onConfirm={aplicarBaja}
      >
        <p>La baja es lógica: no se borra la fila ni se altera el historial existente.</p>
      </ConfirmDialog>
    </>
  )
}
