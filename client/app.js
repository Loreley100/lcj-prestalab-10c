const API_PRESTAMOS = '/prestamos-api/prestamos';
const API_LOGIN = '/prestamos-api/auth/login';
const API_CATEGORIAS = '/prestamos-api/categorias';
const API_EQUIPOS = '/prestamos-api/equipos';

let token = null;
let rolActual = null;
let categorias = [];
let equipos = [];
let prestamos = [];

const panelLogin = document.getElementById('panel-login');
const panelApp = document.getElementById('panel-app');
const panelLista = document.getElementById('panel-lista');
const panelCatalogos = document.getElementById('panel-catalogos');

const formularioLogin = document.getElementById('formulario-login');
const loginUsuario = document.getElementById('login-usuario');
const loginClave = document.getElementById('login-clave');
const botonLogin = document.getElementById('botonLogin');
const mensajeLogin = document.getElementById('mensaje-login');

const formulario = document.getElementById('formulario');
const equipoSelect = document.getElementById('equipo');
const responsableInput = document.getElementById('responsable');
const botonRegistrar = document.getElementById('botonRegistrar');
const botonCerrarSesion = document.getElementById('botonCerrarSesion');
const tituloPrestamos = document.getElementById('titulo-prestamos');
const notaSoloLectura = document.getElementById('nota-solo-lectura');
const mensaje = document.getElementById('mensaje');
const cargando = document.getElementById('cargando');
const lista = document.getElementById('lista');

const rolEtiqueta = document.getElementById('rol-etiqueta');

const formularioCategoria = document.getElementById('formulario-categoria');
const categoriaId = document.getElementById('categoria-id');
const categoriaNombre = document.getElementById('categoria-nombre');
const botonGuardarCategoria = document.getElementById('boton-guardar-categoria');
const botonCancelarCategoria = document.getElementById('boton-cancelar-categoria');
const mensajeCategorias = document.getElementById('mensaje-categorias');
const listaCategorias = document.getElementById('lista-categorias');

const formularioEquipo = document.getElementById('formulario-equipo');
const equipoId = document.getElementById('equipo-id');
const equipoCodigo = document.getElementById('equipo-codigo');
const equipoNombre = document.getElementById('equipo-nombre');
const equipoCategoria = document.getElementById('equipo-categoria');
const botonGuardarEquipo = document.getElementById('boton-guardar-equipo');
const botonCancelarEquipo = document.getElementById('boton-cancelar-equipo');
const mensajeEquipos = document.getElementById('mensaje-equipos');
const listaEquipos = document.getElementById('lista-equipos');

let enviando = false;

function esSuperadmin() {
  return rolActual === 'SUPERADMIN';
}

function esEncargado() {
  return rolActual === 'ENCARGADO';
}

function mostrarMensaje(elemento, texto, tipo) {
  elemento.textContent = texto;
  elemento.className = 'mensaje' + (tipo ? ' ' + tipo : '');
}

function headersConToken() {
  const h = { 'Content-Type': 'application/json' };
  if (token) {
    h['Authorization'] = 'Bearer ' + token;
  }
  return h;
}

function mostrarLogin() {
  token = null;
  rolActual = null;
  categorias = [];
  equipos = [];
  prestamos = [];
  panelLogin.classList.remove('oculto');
  panelApp.classList.add('oculto');
  panelLista.classList.add('oculto');
  panelCatalogos.classList.add('oculto');
  formularioLogin.reset();
  formularioCategoria.classList.add('oculto');
  formularioEquipo.classList.add('oculto');
  cancelarEdicionCategoria();
  cancelarEdicionEquipo();
  mostrarMensaje(mensajeLogin, '', '');
}

function mostrarApp() {
  const encargado = esEncargado();

  panelLogin.classList.add('oculto');
  panelApp.classList.remove('oculto');
  panelLista.classList.remove('oculto');
  panelCatalogos.classList.remove('oculto');

  rolEtiqueta.textContent = esSuperadmin() ? 'SuperAdmin' : 'Encargado';
  tituloPrestamos.textContent = encargado ? 'Registrar préstamo' : 'Consulta de préstamos';
  formulario.classList.toggle('oculto', !encargado);
  notaSoloLectura.classList.toggle('oculto', encargado);

  formularioCategoria.classList.toggle('oculto', !esSuperadmin());
  formularioEquipo.classList.toggle('oculto', !esSuperadmin());

  cargarPrestamos();
  cargarCatalogos();
}

async function manejarRespuesta(respuesta, esperarJson) {
  if (respuesta.status === 401) {
    mostrarLogin();
    mostrarMensaje(mensajeLogin, 'Sesión expirada. Inicia sesión de nuevo.', 'error');
    throw new Error('No autorizado');
  }

  if (!respuesta.ok) {
    let detalle = 'Error en la solicitud';
    try {
      const error = await respuesta.json();
      if (error.message) {
        detalle = error.message;
      } else if (error.error) {
        detalle = error.error;
      }
    } catch (e) {
      // Ignorar cuerpo no JSON
    }
    throw new Error(detalle);
  }

  if (esperarJson && respuesta.status !== 204) {
    return await respuesta.json();
  }
  return null;
}

/* ------------------------- Préstamos ------------------------- */

async function cargarPrestamos() {
  cargando.style.display = 'block';
  lista.innerHTML = '';
  try {
    const respuesta = await fetch(API_PRESTAMOS, { headers: headersConToken() });
    prestamos = await manejarRespuesta(respuesta, true);
    renderizar(prestamos);
    cargando.style.display = 'none';
    actualizarSelectorEquipos();
  } catch (error) {
    if (error.message !== 'No autorizado') {
      cargando.textContent = 'Error al cargar los préstamos.';
      mostrarMensaje(mensaje, error.message, 'error');
    }
  }
}

function textoEquipo(prestamo) {
  if (prestamo.equipoCodigo) {
    return `${prestamo.equipo} (${prestamo.equipoCodigo})`;
  }
  return prestamo.equipo;
}

function renderizar(prestamos) {
  lista.innerHTML = '';
  if (prestamos.length === 0) {
    const fila = document.createElement('tr');
    const celda = document.createElement('td');
    celda.colSpan = 6;
    celda.className = 'texto-tenue';
    celda.textContent = 'No hay préstamos registrados.';
    fila.appendChild(celda);
    lista.appendChild(fila);
    return;
  }

  prestamos.forEach((prestamo) => {
    const fila = document.createElement('tr');

    const id = document.createElement('td');
    id.textContent = prestamo.id;
    fila.appendChild(id);

    const equipo = document.createElement('td');
    equipo.textContent = textoEquipo(prestamo);
    if (!prestamo.equipoId) {
      const marca = document.createElement('span');
      marca.className = 'marca-historico';
      marca.textContent = ' histórico';
      equipo.appendChild(marca);
    }
    fila.appendChild(equipo);

    const responsable = document.createElement('td');
    responsable.textContent = prestamo.responsable;
    fila.appendChild(responsable);

    const registradoPor = document.createElement('td');
    registradoPor.textContent = prestamo.registradoPor || '—';
    if (!prestamo.registradoPor) {
      registradoPor.className = 'texto-tenue';
    }
    fila.appendChild(registradoPor);

    const estado = document.createElement('td');
    estado.textContent = prestamo.estado === 'DEVUELTO' ? 'Devuelto' : 'Prestado';
    estado.className = prestamo.estado === 'DEVUELTO' ? 'estado-devuelto' : 'estado-prestado';
    fila.appendChild(estado);

    const accion = document.createElement('td');
    if (esEncargado() && prestamo.estado !== 'DEVUELTO') {
      const boton = document.createElement('button');
      boton.type = 'button';
      boton.className = 'boton-pequeno';
      boton.textContent = 'Marcar devuelto';
      boton.addEventListener('click', () => devolverPrestamo(prestamo.id, boton));
      accion.appendChild(boton);
    } else {
      accion.textContent = '—';
      accion.className = 'texto-tenue';
    }
    fila.appendChild(accion);

    lista.appendChild(fila);
  });
}

function actualizarSelectorEquipos() {
  if (!equipoSelect) {
    return;
  }
  const seleccionado = equipoSelect.value;
  const ocupados = new Set(
    prestamos
      .filter((p) => p.estado !== 'DEVUELTO' && p.equipoId != null)
      .map((p) => p.equipoId)
  );
  const disponibles = equipos.filter((e) => e.activo && !ocupados.has(e.id));

  equipoSelect.innerHTML = '';
  const inicial = document.createElement('option');
  inicial.value = '';

  if (disponibles.length === 0) {
    inicial.textContent = 'No hay equipos disponibles';
    equipoSelect.appendChild(inicial);
    equipoSelect.disabled = true;
    return;
  }

  equipoSelect.disabled = false;
  inicial.textContent = 'Selecciona un equipo disponible';
  equipoSelect.appendChild(inicial);

  disponibles.forEach((equipo) => {
    const opcion = document.createElement('option');
    opcion.value = equipo.id;
    opcion.textContent = `${equipo.nombre} — ${equipo.codigoInventario}`;
    equipoSelect.appendChild(opcion);
  });

  if (seleccionado && disponibles.some((e) => String(e.id) === seleccionado)) {
    equipoSelect.value = seleccionado;
  }
}

async function devolverPrestamo(id, boton) {
  boton.disabled = true;
  try {
    const respuesta = await fetch(`${API_PRESTAMOS}/${id}/devolucion`, {
      method: 'PATCH',
      headers: headersConToken()
    });
    await manejarRespuesta(respuesta, false);
    mostrarMensaje(mensaje, 'Préstamo devuelto correctamente.', 'exito');
    await cargarPrestamos();
    await cargarEquipos();
  } catch (error) {
    if (error.message !== 'No autorizado') {
      mostrarMensaje(mensaje, error.message, 'error');
      boton.disabled = false;
    }
  }
}

/* ------------------------- Catálogos ------------------------- */

function crearBotonAccion(texto, clase, alHacerClic) {
  const boton = document.createElement('button');
  boton.type = 'button';
  boton.textContent = texto;
  boton.className = clase;
  boton.addEventListener('click', alHacerClic);
  return boton;
}

function crearBadgeEstado(activo, femenino) {
  const badge = document.createElement('span');
  badge.className = activo ? 'badge-activo' : 'badge-baja';
  if (activo) {
    badge.textContent = femenino ? 'Activa' : 'Activo';
  } else {
    badge.textContent = 'De baja';
  }
  return badge;
}

async function cargarCatalogos() {
  await Promise.all([cargarCategorias(), cargarEquipos()]);
}

async function cargarCategorias() {
  try {
    const respuesta = await fetch(API_CATEGORIAS, { headers: headersConToken() });
    categorias = await manejarRespuesta(respuesta, true);
    renderCategorias();
    llenarSelectCategorias();
  } catch (error) {
    if (error.message !== 'No autorizado') {
      mostrarMensaje(mensajeCategorias, 'Error al cargar las categorías: ' + error.message, 'error');
    }
  }
}

async function cargarEquipos() {
  try {
    const respuesta = await fetch(API_EQUIPOS, { headers: headersConToken() });
    equipos = await manejarRespuesta(respuesta, true);
    renderEquipos();
    actualizarSelectorEquipos();
  } catch (error) {
    if (error.message !== 'No autorizado') {
      mostrarMensaje(mensajeEquipos, 'Error al cargar los equipos: ' + error.message, 'error');
    }
  }
}

function renderCategorias() {
  listaCategorias.innerHTML = '';

  if (categorias.length === 0) {
    const fila = document.createElement('tr');
    const celda = document.createElement('td');
    celda.colSpan = 4;
    celda.className = 'texto-tenue';
    celda.textContent = 'No hay categorías registradas.';
    fila.appendChild(celda);
    listaCategorias.appendChild(fila);
    return;
  }

  categorias.forEach((categoria) => {
    const fila = document.createElement('tr');

    const id = document.createElement('td');
    id.textContent = categoria.id;
    fila.appendChild(id);

    const nombre = document.createElement('td');
    nombre.textContent = categoria.nombre;
    fila.appendChild(nombre);

    const estado = document.createElement('td');
    estado.appendChild(crearBadgeEstado(categoria.activo, true));
    fila.appendChild(estado);

    const acciones = document.createElement('td');
    acciones.className = 'acciones-tabla';
    if (esSuperadmin()) {
      acciones.appendChild(crearBotonAccion('Editar', 'boton-pequeno boton-secundario', () =>
        iniciarEdicionCategoria(categoria)));
      if (categoria.activo) {
        acciones.appendChild(crearBotonAccion('Dar de baja', 'boton-pequeno boton-peligro', () =>
          darDeBajaCategoria(categoria)));
      }
    } else {
      acciones.textContent = '—';
      acciones.className = 'texto-tenue';
    }
    fila.appendChild(acciones);

    listaCategorias.appendChild(fila);
  });
}

function renderEquipos() {
  listaEquipos.innerHTML = '';

  if (equipos.length === 0) {
    const fila = document.createElement('tr');
    const celda = document.createElement('td');
    celda.colSpan = 6;
    celda.className = 'texto-tenue';
    celda.textContent = 'No hay equipos registrados.';
    fila.appendChild(celda);
    listaEquipos.appendChild(fila);
    return;
  }

  equipos.forEach((equipo) => {
    const fila = document.createElement('tr');

    const id = document.createElement('td');
    id.textContent = equipo.id;
    fila.appendChild(id);

    const codigo = document.createElement('td');
    codigo.textContent = equipo.codigoInventario;
    fila.appendChild(codigo);

    const nombre = document.createElement('td');
    nombre.textContent = equipo.nombre;
    fila.appendChild(nombre);

    const categoria = document.createElement('td');
    categoria.textContent = equipo.categoriaNombre;
    fila.appendChild(categoria);

    const estado = document.createElement('td');
    estado.appendChild(crearBadgeEstado(equipo.activo, false));
    fila.appendChild(estado);

    const acciones = document.createElement('td');
    acciones.className = 'acciones-tabla';
    if (esSuperadmin()) {
      acciones.appendChild(crearBotonAccion('Editar', 'boton-pequeno boton-secundario', () =>
        iniciarEdicionEquipo(equipo)));
      if (equipo.activo) {
        acciones.appendChild(crearBotonAccion('Dar de baja', 'boton-pequeno boton-peligro', () =>
          darDeBajaEquipo(equipo)));
      }
    } else {
      acciones.textContent = '—';
      acciones.className = 'texto-tenue';
    }
    fila.appendChild(acciones);

    listaEquipos.appendChild(fila);
  });
}

function llenarSelectCategorias() {
  const seleccionada = equipoCategoria.value;
  equipoCategoria.innerHTML = '';
  const inicial = document.createElement('option');
  inicial.value = '';
  inicial.textContent = 'Selecciona una categoría';
  equipoCategoria.appendChild(inicial);

  categorias.forEach((categoria) => {
    const opcion = document.createElement('option');
    opcion.value = categoria.id;
    opcion.textContent = categoria.nombre + (categoria.activo ? '' : ' (dada de baja)');
    equipoCategoria.appendChild(opcion);
  });

  if (seleccionada) {
    equipoCategoria.value = seleccionada;
  }
}

function iniciarEdicionCategoria(categoria) {
  categoriaId.value = categoria.id;
  categoriaNombre.value = categoria.nombre;
  botonGuardarCategoria.textContent = 'Guardar cambios';
  formularioCategoria.scrollIntoView({ behavior: 'smooth', block: 'center' });
  categoriaNombre.focus();
}

function cancelarEdicionCategoria() {
  formularioCategoria.reset();
  categoriaId.value = '';
  botonGuardarCategoria.textContent = 'Guardar categoría';
}

async function guardarCategoria(evento) {
  evento.preventDefault();
  const nombre = categoriaNombre.value.trim();
  if (!nombre) {
    mostrarMensaje(mensajeCategorias, 'Escribe el nombre de la categoría.', 'error');
    return;
  }

  const id = categoriaId.value;
  const editando = Boolean(id);
  const url = editando ? `${API_CATEGORIAS}/${id}` : API_CATEGORIAS;

  botonGuardarCategoria.disabled = true;
  try {
    const respuesta = await fetch(url, {
      method: editando ? 'PUT' : 'POST',
      headers: headersConToken(),
      body: JSON.stringify({ nombre })
    });
    await manejarRespuesta(respuesta, false);
    cancelarEdicionCategoria();
    mostrarMensaje(mensajeCategorias,
      editando ? 'Categoría actualizada correctamente.' : 'Categoría creada correctamente.', 'exito');
    await cargarCategorias();
    await cargarEquipos();
  } catch (error) {
    if (error.message !== 'No autorizado') {
      mostrarMensaje(mensajeCategorias, error.message, 'error');
    }
  } finally {
    botonGuardarCategoria.disabled = false;
  }
}

async function darDeBajaCategoria(categoria) {
  const confirmado = window.confirm(
    `¿Dar de baja la categoría "${categoria.nombre}"? Dejará de estar disponible para nuevos equipos.`);
  if (!confirmado) {
    return;
  }

  try {
    const respuesta = await fetch(`${API_CATEGORIAS}/${categoria.id}`, {
      method: 'DELETE',
      headers: headersConToken()
    });
    await manejarRespuesta(respuesta, false);
    mostrarMensaje(mensajeCategorias, 'Categoría dada de baja correctamente.', 'exito');
    await cargarCategorias();
    await cargarEquipos();
  } catch (error) {
    if (error.message !== 'No autorizado') {
      mostrarMensaje(mensajeCategorias, error.message, 'error');
    }
  }
}

function iniciarEdicionEquipo(equipo) {
  equipoId.value = equipo.id;
  equipoCodigo.value = equipo.codigoInventario;
  equipoNombre.value = equipo.nombre;
  equipoCategoria.value = String(equipo.categoriaId);
  botonGuardarEquipo.textContent = 'Guardar cambios';
  formularioEquipo.scrollIntoView({ behavior: 'smooth', block: 'center' });
  equipoCodigo.focus();
}

function cancelarEdicionEquipo() {
  formularioEquipo.reset();
  equipoId.value = '';
  botonGuardarEquipo.textContent = 'Guardar equipo';
}

async function guardarEquipo(evento) {
  evento.preventDefault();
  const codigo = equipoCodigo.value.trim();
  const nombre = equipoNombre.value.trim();
  const categoria = equipoCategoria.value;

  if (!codigo || !nombre || !categoria) {
    mostrarMensaje(mensajeEquipos, 'Completa código, nombre y categoría.', 'error');
    return;
  }

  const id = equipoId.value;
  const editando = Boolean(id);
  const url = editando ? `${API_EQUIPOS}/${id}` : API_EQUIPOS;

  botonGuardarEquipo.disabled = true;
  try {
    const respuesta = await fetch(url, {
      method: editando ? 'PUT' : 'POST',
      headers: headersConToken(),
      body: JSON.stringify({
        codigoInventario: codigo,
        nombre,
        categoriaId: Number(categoria)
      })
    });
    await manejarRespuesta(respuesta, false);
    cancelarEdicionEquipo();
    mostrarMensaje(mensajeEquipos,
      editando ? 'Equipo actualizado correctamente.' : 'Equipo creado correctamente.', 'exito');
    await cargarEquipos();
    await cargarCategorias();
  } catch (error) {
    if (error.message !== 'No autorizado') {
      mostrarMensaje(mensajeEquipos, error.message, 'error');
    }
  } finally {
    botonGuardarEquipo.disabled = false;
  }
}

async function darDeBajaEquipo(equipo) {
  const confirmado = window.confirm(
    `¿Dar de baja el equipo "${equipo.nombre}" (${equipo.codigoInventario})? ` +
    'Se conservará su historial de préstamos.');
  if (!confirmado) {
    return;
  }

  try {
    const respuesta = await fetch(`${API_EQUIPOS}/${equipo.id}`, {
      method: 'DELETE',
      headers: headersConToken()
    });
    await manejarRespuesta(respuesta, false);
    mostrarMensaje(mensajeEquipos, 'Equipo dado de baja correctamente.', 'exito');
    await cargarEquipos();
    await cargarCategorias();
  } catch (error) {
    if (error.message !== 'No autorizado') {
      mostrarMensaje(mensajeEquipos, error.message, 'error');
    }
  }
}

/* ------------------------- Sesión y préstamos ------------------------- */

formularioLogin.addEventListener('submit', async (evento) => {
  evento.preventDefault();
  if (enviando) {
    return;
  }

  const username = loginUsuario.value.trim();
  const password = loginClave.value;
  if (!username || !password) {
    mostrarMensaje(mensajeLogin, 'Completa usuario y contraseña.', 'error');
    return;
  }

  enviando = true;
  botonLogin.disabled = true;
  mostrarMensaje(mensajeLogin, 'Iniciando sesión...', '');

  try {
    const respuesta = await fetch(API_LOGIN, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ username, password })
    });

    if (respuesta.status === 200) {
      const data = await respuesta.json();
      token = data.token;
      rolActual = data.rol;
      mostrarMensaje(mensajeLogin, 'Bienvenido, rol ' + data.rol + '.', 'exito');
      setTimeout(mostrarApp, 500);
    } else {
      let detalle = 'Credenciales incorrectas.';
      try {
        const error = await respuesta.json();
        if (error.message) {
          detalle = error.message;
        }
      } catch (e) {
        // Ignorar cuerpo no JSON
      }
      mostrarMensaje(mensajeLogin, detalle, 'error');
    }
  } catch (error) {
    mostrarMensaje(mensajeLogin, 'Error de conexión con la API.', 'error');
  } finally {
    enviando = false;
    botonLogin.disabled = false;
  }
});

botonCerrarSesion.addEventListener('click', () => {
  mostrarLogin();
});

formulario.addEventListener('submit', async (evento) => {
  evento.preventDefault();
  if (enviando || !token) {
    return;
  }

  const equipoIdSeleccionado = equipoSelect.value;
  const responsable = responsableInput.value.trim();
  if (!equipoIdSeleccionado || !responsable) {
    mostrarMensaje(mensaje, 'Selecciona un equipo y escribe la persona responsable.', 'error');
    return;
  }

  enviando = true;
  botonRegistrar.disabled = true;
  mostrarMensaje(mensaje, 'Registrando préstamo...', '');

  try {
    const respuesta = await fetch(API_PRESTAMOS, {
      method: 'POST',
      headers: headersConToken(),
      body: JSON.stringify({
        equipoId: Number(equipoIdSeleccionado),
        responsable
      })
    });

    const data = await manejarRespuesta(respuesta, true);
    if (data) {
      mostrarMensaje(mensaje, 'Préstamo registrado correctamente.', 'exito');
      formulario.reset();
      await cargarPrestamos();
      await cargarEquipos();
    }
  } catch (error) {
    if (error.message !== 'No autorizado') {
      mostrarMensaje(mensaje, error.message, 'error');
      await cargarPrestamos();
      await cargarEquipos();
    }
  } finally {
    enviando = false;
    botonRegistrar.disabled = false;
  }
});

formularioCategoria.addEventListener('submit', guardarCategoria);
formularioEquipo.addEventListener('submit', guardarEquipo);
botonCancelarCategoria.addEventListener('click', cancelarEdicionCategoria);
botonCancelarEquipo.addEventListener('click', cancelarEdicionEquipo);

mostrarLogin();
