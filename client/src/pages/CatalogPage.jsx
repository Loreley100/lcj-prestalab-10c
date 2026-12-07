import { useCallback, useEffect, useState } from 'react'
import { api } from '../lib/api'
import { erroresPorCampo } from '../lib/errors'
import { puedeAdministrarCatalogos } from '../lib/permissions'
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

function FormularioCategoria({ categoria, onGuardar, onCancelar, guardando }) {
  const [nombre, setNombre] = useState(categoria?.nombre || '')
  const [error, setError] = useState('')
  const [errorGeneral, setErrorGeneral] = useState('')

  const enviar = async (evento) => {
    evento.preventDefault()
    if (!nombre.trim()) {
      setError('El nombre de la categoría es obligatorio.')
      return
    }
    setError('')
    setErrorGeneral('')
    try {
      await onGuardar({ nombre: nombre.trim() })
    } catch (excepcion) {
      setError(erroresPorCampo(excepcion).nombre || '')
      setErrorGeneral(excepcion?.message || 'No se pudo guardar la categoría.')
    }
  }

  return (
    <form onSubmit={enviar} className="grid gap-4" noValidate>
      {errorGeneral ? <Alert tone="error">{errorGeneral}</Alert> : null}
      <Field label="Nombre de la categoría" htmlFor="categoria-nombre" required error={error}>
        <Input
          id="categoria-nombre"
          value={nombre}
          onChange={(evento) => setNombre(evento.target.value)}
          maxLength={120}
          placeholder="Proyección"
          autoFocus
        />
      </Field>
      <div className="mt-1 flex flex-wrap justify-end gap-2">
        <Button variant="secondary" onClick={onCancelar} disabled={guardando}>
          Cancelar
        </Button>
        <Button type="submit" cargando={guardando}>
          {categoria ? 'Guardar cambios' : 'Crear categoría'}
        </Button>
      </div>
    </form>
  )
}

function FormularioEquipo({ equipo, categorias, onGuardar, onCancelar, guardando }) {
  const [codigoInventario, setCodigoInventario] = useState(equipo?.codigoInventario || '')
  const [nombre, setNombre] = useState(equipo?.nombre || '')
  const [categoriaId, setCategoriaId] = useState(equipo?.categoriaId ? String(equipo.categoriaId) : '')
  const [errores, setErrores] = useState({})
  const [errorGeneral, setErrorGeneral] = useState('')

  const enviar = async (evento) => {
    evento.preventDefault()
    const nuevosErrores = {}
    if (!codigoInventario.trim()) {
      nuevosErrores.codigoInventario = 'El código de inventario es obligatorio.'
    }
    if (!nombre.trim()) {
      nuevosErrores.nombre = 'El nombre del equipo es obligatorio.'
    }
    if (!categoriaId) {
      nuevosErrores.categoriaId = 'Selecciona una categoría.'
    }
    if (Object.keys(nuevosErrores).length > 0) {
      setErrores(nuevosErrores)
      return
    }
    setErrores({})
    setErrorGeneral('')
    try {
      await onGuardar({
        codigoInventario: codigoInventario.trim(),
        nombre: nombre.trim(),
        categoriaId: Number(categoriaId),
      })
    } catch (excepcion) {
      setErrores(erroresPorCampo(excepcion))
      setErrorGeneral(excepcion?.message || 'No se pudo guardar el equipo.')
    }
  }

  return (
    <form onSubmit={enviar} className="grid gap-4" noValidate>
      {errorGeneral ? <Alert tone="error">{errorGeneral}</Alert> : null}
      <Field
        label="Código de inventario local"
        htmlFor="equipo-codigo"
        required
        error={errores.codigoInventario}
        help="Código interno de PrestaLab. No es un equipo de InventLab."
      >
        <Input
          id="equipo-codigo"
          value={codigoInventario}
          onChange={(evento) => setCodigoInventario(evento.target.value)}
          maxLength={50}
          placeholder="INV-001"
          autoFocus
        />
      </Field>
      <Field label="Nombre del equipo" htmlFor="equipo-nombre" required error={errores.nombre}>
        <Input
          id="equipo-nombre"
          value={nombre}
          onChange={(evento) => setNombre(evento.target.value)}
          maxLength={120}
          placeholder="Proyector Sony"
        />
      </Field>
      <Field label="Categoría" htmlFor="equipo-categoria" required error={errores.categoriaId}>
        <Select id="equipo-categoria" value={categoriaId} onChange={(evento) => setCategoriaId(evento.target.value)}>
          <option value="">Selecciona una categoría</option>
          {categorias
            .filter((categoria) => categoria.activo || String(categoria.id) === String(equipo?.categoriaId))
            .map((categoria) => (
              <option key={categoria.id} value={categoria.id}>
                {categoria.nombre}
              </option>
            ))}
        </Select>
      </Field>
      <div className="mt-1 flex flex-wrap justify-end gap-2">
        <Button variant="secondary" onClick={onCancelar} disabled={guardando}>
          Cancelar
        </Button>
        <Button type="submit" cargando={guardando}>
          {equipo ? 'Guardar cambios' : 'Crear equipo'}
        </Button>
      </div>
    </form>
  )
}

export function CatalogPage() {
  const { usuario } = useAuth()
  const { notificar } = useToast()
  const puedeAdministrar = puedeAdministrarCatalogos(usuario?.role)
  const [categorias, setCategorias] = useState([])
  const [equipos, setEquipos] = useState([])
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
      const [listaCategorias, listaEquipos] = await Promise.all([
        api.listarCategorias(),
        api.listarEquipos(),
      ])
      setCategorias(listaCategorias)
      setEquipos(listaEquipos)
    } catch (excepcion) {
      setError(excepcion?.message || 'No se pudo cargar el catálogo local.')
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
      if (modal.tipo === 'categoria') {
        if (modal.modo === 'editar') {
          await api.actualizarCategoria(modal.item.id, payload)
          notificar('Categoría actualizada.')
        } else {
          await api.crearCategoria(payload)
          notificar('Categoría creada.')
        }
      } else if (modal.modo === 'editar') {
        await api.actualizarEquipo(modal.item.id, payload)
        notificar('Equipo actualizado.')
      } else {
        await api.crearEquipo(payload)
        notificar('Equipo creado.')
      }
      setModal(null)
      await cargar()
    } finally {
      setGuardando(false)
    }
  }

  const eliminar = async () => {
    setProcesando(true)
    try {
      if (confirmacion.tipo === 'categoria') {
        await api.darBajaCategoria(confirmacion.item.id)
        notificar('Categoría dada de baja.')
      } else {
        await api.darBajaEquipo(confirmacion.item.id)
        notificar('Equipo dado de baja.')
      }
      setConfirmacion(null)
      await cargar()
    } catch (excepcion) {
      notificar(excepcion?.message || 'No se pudo dar de baja el registro.', 'error')
    } finally {
      setProcesando(false)
    }
  }

  return (
    <>
      <PageHeader
        eyebrow="Catálogo local"
        title="Categorías y equipos"
        description="Catálogo propio de PrestaLab para registrar préstamos locales. No representa el inventario de InventLab."
        actions={
          puedeAdministrar ? (
            <>
              <Button variant="secondary" onClick={() => setModal({ tipo: 'categoria', modo: 'crear' })}>
                <Icon name="plus" className="h-4 w-4" />
                Categoría
              </Button>
              <Button onClick={() => setModal({ tipo: 'equipo', modo: 'crear' })}>
                <Icon name="plus" className="h-4 w-4" />
                Equipo
              </Button>
            </>
          ) : null
        }
      />

      <Alert tone="info" className="mb-5">
        Los códigos y nombres de esta pantalla son referencias locales. La consulta y reserva de equipos en
        InventLab se implementará después de la reconciliación de la fase 2.4.
      </Alert>

      {!puedeAdministrar ? (
        <Alert tone="warning" className="mb-5">
          Tu rol permite consultar el catálogo, pero no modificarlo.
        </Alert>
      ) : null}

      {error ? (
        <Alert tone="error" className="mb-5" title="No se pudo cargar el catálogo">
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
          <LoadingState label="Cargando catálogo local…" />
        </Card>
      ) : (
        <div className="grid gap-6 xl:grid-cols-[0.8fr_1.4fr]">
          <Card>
            <CardHeader
              title="Categorías"
              description={`${categorias.length} registradas`}
              action={
                puedeAdministrar ? (
                  <Button size="sm" variant="secondary" onClick={() => setModal({ tipo: 'categoria', modo: 'crear' })}>
                    Nueva
                  </Button>
                ) : null
              }
            />
            {categorias.length === 0 ? (
              <EmptyState title="Sin categorías" description="Crea una categoría para agrupar equipos." icon="catalog" />
            ) : (
              <TableScroll>
                <table className={clasesTabla}>
                  <thead>
                    <tr>
                      <th className={clasesTh}>ID</th>
                      <th className={clasesTh}>Nombre</th>
                      <th className={clasesTh}>Estado</th>
                      {puedeAdministrar ? <th className={clasesTh}>Acciones</th> : null}
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {categorias.map((categoria) => (
                      <tr key={categoria.id} className="hover:bg-slate-50">
                        <td className={clasesTd}>#{categoria.id}</td>
                        <td className={clasesTd}>
                          <span className="font-medium text-slate-900">{categoria.nombre}</span>
                        </td>
                        <td className={clasesTd}>
                          <StatusBadge activo={categoria.activo} />
                        </td>
                        {puedeAdministrar ? (
                          <td className={clasesTd}>
                            <div className="flex flex-wrap gap-2">
                              <Button
                                size="sm"
                                variant="secondary"
                                onClick={() => setModal({ tipo: 'categoria', modo: 'editar', item: categoria })}
                              >
                                Editar
                              </Button>
                              {categoria.activo ? (
                                <Button
                                  size="sm"
                                  variant="danger"
                                  onClick={() => setConfirmacion({ tipo: 'categoria', item: categoria })}
                                >
                                  Baja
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

          <Card>
            <CardHeader
              title="Equipos locales"
              description={`${equipos.length} unidades registradas`}
              action={
                puedeAdministrar ? (
                  <Button size="sm" variant="secondary" onClick={() => setModal({ tipo: 'equipo', modo: 'crear' })}>
                    Nuevo
                  </Button>
                ) : null
              }
            />
            {equipos.length === 0 ? (
              <EmptyState
                title="Sin equipos locales"
                description="Crea un equipo para poder registrar préstamos."
                icon="catalog"
              />
            ) : (
              <TableScroll>
                <table className={clasesTabla}>
                  <thead>
                    <tr>
                      <th className={clasesTh}>ID</th>
                      <th className={clasesTh}>Código</th>
                      <th className={clasesTh}>Nombre</th>
                      <th className={clasesTh}>Categoría</th>
                      <th className={clasesTh}>Estado</th>
                      {puedeAdministrar ? <th className={clasesTh}>Acciones</th> : null}
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {equipos.map((equipo) => (
                      <tr key={equipo.id} className="hover:bg-slate-50">
                        <td className={clasesTd}>#{equipo.id}</td>
                        <td className={clasesTd}>
                          <span className="font-mono text-xs font-semibold text-slate-800">{equipo.codigoInventario}</span>
                        </td>
                        <td className={clasesTd}>{equipo.nombre}</td>
                        <td className={clasesTd}>
                          <Badge tone="slate">{equipo.categoriaNombre}</Badge>
                        </td>
                        <td className={clasesTd}>
                          <StatusBadge activo={equipo.activo} />
                        </td>
                        {puedeAdministrar ? (
                          <td className={clasesTd}>
                            <div className="flex flex-wrap gap-2">
                              <Button
                                size="sm"
                                variant="secondary"
                                onClick={() => setModal({ tipo: 'equipo', modo: 'editar', item: equipo })}
                              >
                                Editar
                              </Button>
                              {equipo.activo ? (
                                <Button
                                  size="sm"
                                  variant="danger"
                                  onClick={() => setConfirmacion({ tipo: 'equipo', item: equipo })}
                                >
                                  Baja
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
        </div>
      )}

      <Modal
        open={Boolean(modal)}
        title={
          modal?.tipo === 'categoria'
            ? modal.modo === 'editar'
              ? 'Editar categoría'
              : 'Nueva categoría'
            : modal?.modo === 'editar'
              ? 'Editar equipo local'
              : 'Nuevo equipo local'
        }
        description={
          modal?.tipo === 'categoria'
            ? 'Las categorías agrupan equipos del catálogo local.'
            : 'El equipo pertenece al catálogo local de PrestaLab, no a InventLab.'
        }
        onClose={() => (guardando ? null : setModal(null))}
      >
        {modal?.tipo === 'categoria' ? (
          <FormularioCategoria
            key={modal.modo === 'editar' ? `cat-${modal.item.id}` : 'cat-nueva'}
            categoria={modal.modo === 'editar' ? modal.item : null}
            guardando={guardando}
            onGuardar={guardar}
            onCancelar={() => setModal(null)}
          />
        ) : modal?.tipo === 'equipo' ? (
          <FormularioEquipo
            key={modal.modo === 'editar' ? `eq-${modal.item.id}` : 'eq-nuevo'}
            equipo={modal.modo === 'editar' ? modal.item : null}
            categorias={categorias}
            guardando={guardando}
            onGuardar={guardar}
            onCancelar={() => setModal(null)}
          />
        ) : null}
      </Modal>

      <ConfirmDialog
        open={Boolean(confirmacion)}
        title={confirmacion?.tipo === 'categoria' ? 'Dar de baja la categoría' : 'Dar de baja el equipo'}
        description={
          confirmacion
            ? `"${confirmacion.tipo === 'categoria' ? confirmacion.item.nombre : confirmacion.item.nombre}" quedará inactivo.`
            : ''
        }
        confirmLabel="Dar de baja"
        cargando={procesando}
        onCancel={() => setConfirmacion(null)}
        onConfirm={eliminar}
      >
        <p>La baja es lógica y conserva el historial. Un equipo con préstamo activo no puede darse de baja.</p>
      </ConfirmDialog>
    </>
  )
}
