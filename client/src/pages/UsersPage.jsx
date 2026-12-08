import { useCallback, useEffect, useState } from 'react'
import { api } from '../lib/api'
import { erroresPorCampo } from '../lib/errors'
import { etiquetaRol, ROL_ENCARGADO, ROL_SUPER_ADMIN } from '../lib/permissions'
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

function FormularioUsuario({ usuario, onGuardar, onCancelar, guardando }) {
  const [username, setUsername] = useState(usuario?.username || '')
  const [password, setPassword] = useState('')
  const [role, setRole] = useState(usuario?.role || ROL_ENCARGADO)
  const [errores, setErrores] = useState({})
  const [errorGeneral, setErrorGeneral] = useState('')
  const esEdicion = Boolean(usuario)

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
    if (!username.trim()) {
      nuevosErrores.username = 'El nombre de usuario es obligatorio.'
    }
    if (!esEdicion && password.length < 8) {
      nuevosErrores.password = 'La contraseña debe tener al menos 8 caracteres.'
    }
    if (Object.keys(nuevosErrores).length > 0) {
      setErrores(nuevosErrores)
      return
    }
    setErrores({})
    setErrorGeneral('')
    try {
      if (esEdicion) {
        await onGuardar({ username: username.trim(), role })
      } else {
        await onGuardar({ username: username.trim(), password, role })
      }
    } catch (excepcion) {
      setErrores(erroresPorCampo(excepcion))
      setErrorGeneral(excepcion?.message || 'No se pudo guardar el usuario.')
    }
  }

  return (
    <form onSubmit={enviar} className="grid gap-4" noValidate>
      {errorGeneral ? <Alert tone="error">{errorGeneral}</Alert> : null}

      <Field label="Nombre de usuario" htmlFor="usuario-username" required error={errores.username}>
        <Input
          id="usuario-username"
          value={username}
          onChange={(evento) => {
            setUsername(evento.target.value)
            limpiarErrorCampo('username')
          }}
          maxLength={100}
          placeholder="ej. encargado.lab"
          autoFocus
        />
      </Field>

      {!esEdicion ? (
        <Field
          label="Contraseña inicial"
          htmlFor="usuario-password"
          required
          error={errores.password}
          help="Entre 8 y 72 caracteres. No se puede consultar después."
        >
          <Input
            id="usuario-password"
            type="password"
            value={password}
            onChange={(evento) => {
              setPassword(evento.target.value)
              limpiarErrorCampo('password')
            }}
            autoComplete="new-password"
            maxLength={72}
          />
        </Field>
      ) : null}

      <Field label="Rol" htmlFor="usuario-role" required error={errores.role}>
        <Select id="usuario-role" value={role} onChange={(evento) => {
          setRole(evento.target.value)
          limpiarErrorCampo('role')
        }}>
          <option value={ROL_ENCARGADO}>Encargado</option>
          <option value={ROL_SUPER_ADMIN}>Super administrador</option>
        </Select>
      </Field>

      {esEdicion && usuario.role === ROL_SUPER_ADMIN && role === ROL_ENCARGADO ? (
        <Alert tone="warning">
          El servidor impedirá degradar al último super administrador activo.
        </Alert>
      ) : null}

      <div className="mt-1 flex flex-wrap justify-end gap-2">
        <Button variant="secondary" onClick={onCancelar} disabled={guardando}>
          Cancelar
        </Button>
        <Button type="submit" cargando={guardando}>
          {esEdicion ? 'Guardar cambios' : 'Crear usuario'}
        </Button>
      </div>
    </form>
  )
}

export function UsersPage() {
  const { usuario: usuarioActual } = useAuth()
  const { notificar } = useToast()
  const [usuarios, setUsuarios] = useState([])
  const [cargando, setCargando] = useState(true)
  const [error, setError] = useState('')
  const [modal, setModal] = useState(null)
  const [guardando, setGuardando] = useState(false)
  const [confirmacion, setConfirmacion] = useState(null)
  const [procesando, setProcesando] = useState(false)

  const cargar = useCallback(async () => {
    setCargando(true)
    setError('')
    try {
      setUsuarios(await api.listarUsuarios())
    } catch (excepcion) {
      setError(excepcion?.message || 'No se pudieron cargar los usuarios.')
    } finally {
      setCargando(false)
    }
  }, [])

  useEffect(() => {
    cargar()
  }, [cargar])

  const guardar = async (payload) => {
    setGuardando(true)
    try {
      if (modal?.tipo === 'editar') {
        await api.actualizarUsuario(modal.usuario.id, payload)
        notificar('Usuario actualizado correctamente.')
      } else {
        await api.crearUsuario(payload)
        notificar('Usuario creado correctamente.')
      }
      setModal(null)
      await cargar()
    } finally {
      setGuardando(false)
    }
  }

  const cambiarEstado = async (usuario, activo) => {
    setProcesando(true)
    try {
      await api.cambiarEstadoUsuario(usuario.id, activo)
      notificar(activo ? 'Usuario reactivado.' : 'Usuario desactivado.')
      setConfirmacion(null)
      await cargar()
    } catch (excepcion) {
      notificar(excepcion?.message || 'No se pudo cambiar el estado.', 'error')
    } finally {
      setProcesando(false)
    }
  }

  const pedirDesactivacion = (usuario) => {
    setConfirmacion({
      titulo: 'Desactivar usuario',
      descripcion: `La cuenta "${usuario.username}" dejará de poder iniciar sesión y sus tokens vigentes perderán acceso.`,
      confirmLabel: 'Desactivar usuario',
      onConfirm: () => cambiarEstado(usuario, false),
    })
  }

  return (
    <>
      <PageHeader
        eyebrow="Seguridad"
        title="Administración de usuarios"
        description="Crea cuentas y controla roles y estado. El servidor protege al último super administrador activo."
        actions={
          <Button onClick={() => setModal({ tipo: 'crear' })}>
            <Icon name="plus" className="h-4 w-4" />
            Nuevo usuario
          </Button>
        }
      />

      {error ? (
        <Alert tone="error" className="mb-5" title="No se pudieron cargar los usuarios">
          {error}
          <div className="mt-3">
            <Button size="sm" variant="secondary" onClick={cargar}>
              Reintentar
            </Button>
          </div>
        </Alert>
      ) : null}

      <Card>
        {cargando ? (
          <LoadingState label="Cargando usuarios…" />
        ) : usuarios.length === 0 ? (
          <EmptyState
            title="No hay usuarios registrados"
            description="Crea la primera cuenta para operar el sistema."
            icon="users"
            action={<Button size="sm" onClick={() => setModal({ tipo: 'crear' })}>Nuevo usuario</Button>}
          />
        ) : (
          <TableScroll>
            <table className={clasesTabla}>
              <thead>
                <tr>
                  <th className={clasesTh}>ID</th>
                  <th className={clasesTh}>Usuario</th>
                  <th className={clasesTh}>Rol</th>
                  <th className={clasesTh}>Estado</th>
                  <th className={clasesTh}>Acciones</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {usuarios.map((usuario) => (
                  <tr key={usuario.id} className="hover:bg-slate-50">
                    <td className={clasesTd}>#{usuario.id}</td>
                    <td className={clasesTd}>
                      <div className="flex items-center gap-2">
                        <span className="font-semibold text-slate-900">{usuario.username}</span>
                        {usuario.id === usuarioActual?.id ? <Badge tone="blue">Tu cuenta</Badge> : null}
                      </div>
                    </td>
                    <td className={clasesTd}>
                      <Badge tone={usuario.role === ROL_SUPER_ADMIN ? 'blue' : 'slate'}>
                        {etiquetaRol(usuario.role)}
                      </Badge>
                    </td>
                    <td className={clasesTd}>
                      <StatusBadge activo={usuario.active} />
                    </td>
                    <td className={clasesTd}>
                      <div className="flex flex-wrap gap-2">
                        <Button
                          size="sm"
                          variant="secondary"
                          onClick={() => setModal({ tipo: 'editar', usuario })}
                        >
                          Editar
                        </Button>
                        {usuario.active ? (
                          <Button size="sm" variant="danger" onClick={() => pedirDesactivacion(usuario)}>
                            Desactivar
                          </Button>
                        ) : (
                          <Button size="sm" variant="subtle" onClick={() => cambiarEstado(usuario, true)}>
                            Reactivar
                          </Button>
                        )}
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </TableScroll>
        )}
      </Card>

      <Modal
        open={Boolean(modal)}
        title={modal?.tipo === 'editar' ? 'Editar usuario' : 'Nuevo usuario'}
        description={
          modal?.tipo === 'editar'
            ? 'Actualiza el nombre o el rol. La contraseña no se modifica desde esta pantalla.'
            : 'La cuenta podrá iniciar sesión con la contraseña inicial indicada.'
        }
        onClose={() => (guardando ? null : setModal(null))}
      >
        {modal ? (
          <FormularioUsuario
            key={modal.tipo === 'editar' ? `editar-${modal.usuario.id}` : 'crear'}
            usuario={modal.usuario}
            guardando={guardando}
            onGuardar={guardar}
            onCancelar={() => setModal(null)}
          />
        ) : null}
      </Modal>

      <ConfirmDialog
        open={Boolean(confirmacion)}
        title={confirmacion?.titulo}
        description={confirmacion?.descripcion}
        confirmLabel={confirmacion?.confirmLabel}
        cargando={procesando}
        onCancel={() => setConfirmacion(null)}
        onConfirm={() => confirmacion?.onConfirm()}
      >
        <p>Esta acción se aplica de inmediato sobre el acceso del usuario.</p>
      </ConfirmDialog>
    </>
  )
}
