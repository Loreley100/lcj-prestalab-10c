const API = '/prestamos-api/prestamos';

const formulario = document.getElementById('formulario');
const equipoInput = document.getElementById('equipo');
const responsableInput = document.getElementById('responsable');
const botonRegistrar = document.getElementById('botonRegistrar');
const mensaje = document.getElementById('mensaje');
const cargando = document.getElementById('cargando');
const lista = document.getElementById('lista');

let enviando = false;

function mostrarMensaje(texto, tipo) {
  mensaje.textContent = texto;
  mensaje.className = 'mensaje' + (tipo ? ' ' + tipo : '');
}

async function cargarPrestamos() {
  cargando.style.display = 'block';
  try {
    const respuesta = await fetch(API);
    if (!respuesta.ok) {
      throw new Error('No fue posible cargar los préstamos');
    }
    const prestamos = await respuesta.json();
    renderizar(prestamos);
    cargando.style.display = 'none';
  } catch (error) {
    cargando.textContent = 'Error al cargar los préstamos.';
    mostrarMensaje(error.message, 'error');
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
    const respuesta = await fetch(`${API}/${id}/devolucion`, { method: 'PATCH' });
    if (!respuesta.ok) {
      throw new Error('No fue posible marcar el préstamo como devuelto');
    }
    await cargarPrestamos();
  } catch (error) {
    mostrarMensaje(error.message, 'error');
    boton.disabled = false;
  }
}

formulario.addEventListener('submit', async (evento) => {
  evento.preventDefault();
  if (enviando) {
    return;
  }

  const equipo = equipoInput.value.trim();
  const responsable = responsableInput.value.trim();
  if (!equipo || !responsable) {
    mostrarMensaje('Completa equipo y responsable.', 'error');
    return;
  }

  enviando = true;
  botonRegistrar.disabled = true;
  mostrarMensaje('Registrando prestamo...', '');

  try {
    const respuesta = await fetch(API, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ equipo, responsable })
    });

    if (respuesta.status === 201) {
      mostrarMensaje('Préstamo registrado correctamente.', 'exito');
      formulario.reset();
      await cargarPrestamos();
    } else {
      let detalle = 'No fue posible registrar el préstamo';
      try {
        const error = await respuesta.json();
        if (error.message) {
          detalle = error.message;
        }
      } catch (e) {
        // Ignorar cuerpo no JSON
      }
      mostrarMensaje(detalle, 'error');
    }
  } catch (error) {
    mostrarMensaje('Error de conexion con la API.', 'error');
  } finally {
    enviando = false;
    botonRegistrar.disabled = false;
  }
});

cargarPrestamos();