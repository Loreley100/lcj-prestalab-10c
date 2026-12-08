const MENSAJES_POR_ESTADO = {
  0: 'No se pudo conectar con el servidor. Revisa tu conexión e inténtalo de nuevo.',
  400: 'Revisa los datos del formulario.',
  401: 'Tu sesión expiró o las credenciales no son válidas.',
  403: 'No tienes permisos para realizar esta operación.',
  404: 'El recurso solicitado no existe.',
  409: 'La operación entra en conflicto con los datos actuales.',
  500: 'Ocurrió un error en el servidor. Inténtalo más tarde.',
  503: 'El servicio no está disponible. Inténtalo más tarde.',
}

export function mensajeDeError(error) {
  if (!error) {
    return MENSAJES_POR_ESTADO[500]
  }

  if (typeof error === 'string') {
    return error
  }

  const respuesta = error.response || error
  const estado = respuesta?.status ?? 0
  const datos = respuesta?.data

  if (datos && typeof datos === 'object') {
    if (datos.message) {
      return datos.message
    }
    if (Array.isArray(datos.fieldErrors) && datos.fieldErrors.length > 0) {
      return datos.fieldErrors.map((item) => item.message).join(' ')
    }
    if (datos.error) {
      return datos.error
    }
  }

  if (estado === 0) {
    return error.message && !error.response
      ? 'No se pudo conectar con el servidor. Revisa tu conexión e inténtalo de nuevo.'
      : MENSAJES_POR_ESTADO[0]
  }

  return MENSAJES_POR_ESTADO[estado] || 'Error inesperado. Inténtalo de nuevo.'
}

export function normalizarError(error) {
  const respuesta = error?.response || error
  const estado = respuesta?.status ?? 0
  const datos = respuesta?.data

  return {
    status: estado,
    code: datos?.code || (estado === 0 ? 'NETWORK_ERROR' : 'ERROR'),
    message: mensajeDeError(error),
    fieldErrors: Array.isArray(datos?.fieldErrors) ? datos.fieldErrors : [],
  }
}

export function erroresPorCampo(error) {
  const resultado = {}
  if (Array.isArray(error?.fieldErrors)) {
    for (const item of error.fieldErrors) {
      if (item?.field) {
        resultado[item.field] = item.message
      }
    }
  }
  return resultado
}
