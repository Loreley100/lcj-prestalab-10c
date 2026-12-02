const API_PRESTAMOS = '/prestamos-api/prestamos';
const API_LOGIN = '/prestamos-api/auth/login';

let token = null;

const panelLogin = document.getElementById('panel-login');
const panelApp = document.getElementById('panel-app');
const panelLista = document.getElementById('panel-lista');

const formularioLogin = document.getElementById('formulario-login');
const loginUsuario = document.getElementById('login-usuario');
const loginClave = document.getElementById('login-clave');
const botonLogin = document.getElementById('botonLogin');
const mensajeLogin = document.getElementById('mensaje-login');

const formulario = document.getElementById('formulario');
const equipoInput = document.getElementById('equipo');
const responsableInput = document.getElementById('responsable');
const botonRegistrar = document.getElementById('botonRegistrar');
const botonCerrarSesion = document.getElementById('botonCerrarSesion');
const mensaje = document.getElementById('mensaje');
const cargando = document.getElementById('cargando');
const lista = document.getElementById('lista');

let enviando = false;

function mostrarMensaje(elemento, texto, tipo) {
  elemento.textContent = texto;
  elemento.className = 'mensaje' + (tipo ? ' ' + tipo : '');
}

function mostrarLogin() {
  token = null;
  panelLogin.classList.remove('oculto');
  panelApp.classList.add('oculto');
  panelLista.classList.add('oculto');
  formularioLogin.reset();
  mostrarMensaje(mensajeLogin, '', '');
}

function mostrarApp() {
  panelLogin.classList.add('oculto');
  panelApp.classList.remove('oculto');
  panelLista.classList.remove('oculto');
  cargarPrestamos();
}

function headersConToken() {
  const h = { 'Content-Type': 'application/json' };
  if (token) {
    h['Authorization'] = 'Bearer ' + token;
  }
  return h;
}

async function manejarRespuesta(respuesta, accionExito) {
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
  return accionExito ? await respuesta.json() : null;
}

async function cargarPrestamos() {
  cargando.style.display = 'block';
  lista.innerHTML = '';
  try {
    const respuesta = await fetch(API_PRESTAMOS, { headers: headersConToken() });
    const prestamos = await manejarRespuesta(respuesta, true);
    renderizar(prestamos);
    cargando.style.display = 'none';
  } catch (error) {
    if (error.message !== 'No autorizado') {
      cargando.textContent = 'Error al cargar los préstamos.';
      mostrarMensaje(mensaje, error.message, 'error');
    }
  }
}

function renderizar(prestamos) {
  lista.innerHTML = '';
  prestamos.forEach((prestamo) => {
    const fila = document.createElement('tr');

    const id = document.createElement('td');
    id.textContent = prestamo.id;
    fila.appendChild(id);

    const equipo = document.createElement('td');
    equipo.textContent = prestamo.equipo;
    fila.appendChild(equipo);

    const responsable = document.createElement('td');
    responsable.textContent = prestamo.responsable;
    fila.appendChild(responsable);

    const estado = document.createElement('td');
    estado.textContent = prestamo.estado === 'DEVUELTO' ? 'Devuelto' : 'Prestado';
    estado.className = prestamo.estado === 'DEVUELTO' ? 'estado-devuelto' : 'estado-prestado';
    fila.appendChild(estado);

    const accion = document.createElement('td');
    if (prestamo.estado !== 'DEVUELTO') {
      const boton = document.createElement('button');
      boton.type = 'button';
      boton.textContent = 'Marcar devuelto';
      boton.addEventListener('click', () => devolverPrestamo(prestamo.id, boton));
      accion.appendChild(boton);
    } else {
      accion.textContent = 'Devuelto';
    }
    fila.appendChild(accion);

    lista.appendChild(fila);
  });
}

async function devolverPrestamo(id, boton) {
  boton.disabled = true;
  try {
    const respuesta = await fetch(`${API_PRESTAMOS}/${id}/devolucion`, {
      method: 'PATCH',
      headers: headersConToken()
    });
    await manejarRespuesta(respuesta, false);
    await cargarPrestamos();
  } catch (error) {
    if (error.message !== 'No autorizado') {
      mostrarMensaje(mensaje, error.message, 'error');
      boton.disabled = false;
    }
  }
}

formularioLogin.addEventListener('submit', async (evento) => {
  evento.preventDefault();
  if (enviando) {
    return;
  }

  const username = loginUsuario.value.trim();
  const password = loginClave.value.trim();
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
      mostrarMensaje(mensajeLogin, 'Bienvenido, rol ' + data.rol + '.', 'exito');
      setTimeout(mostrarApp, 600);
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
  token = null;
  mostrarLogin();
});

formulario.addEventListener('submit', async (evento) => {
  evento.preventDefault();
  if (enviando || !token) {
    return;
  }

  const equipo = equipoInput.value.trim();
  const responsable = responsableInput.value.trim();
  if (!equipo || !responsable) {
    mostrarMensaje(mensaje, 'Completa equipo y responsable.', 'error');
    return;
  }

  enviando = true;
  botonRegistrar.disabled = true;
  mostrarMensaje(mensaje, 'Registrando préstamo...', '');

  try {
    const respuesta = await fetch(API_PRESTAMOS, {
      method: 'POST',
      headers: headersConToken(),
      body: JSON.stringify({ equipo, responsable })
    });

    const data = await manejarRespuesta(respuesta, true);
    if (data) {
      mostrarMensaje(mensaje, 'Préstamo registrado correctamente.', 'exito');
      formulario.reset();
      await cargarPrestamos();
    }
  } catch (error) {
    if (error.message !== 'No autorizado') {
      mostrarMensaje(mensaje, error.message, 'error');
    }
  } finally {
    enviando = false;
    botonRegistrar.disabled = false;
  }
});

mostrarLogin();