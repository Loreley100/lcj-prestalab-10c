export function formatearFecha(valor) {
  if (!valor) {
    return '—'
  }
  const fecha = new Date(valor)
  if (Number.isNaN(fecha.getTime())) {
    return '—'
  }
  return new Intl.DateTimeFormat('es-MX', {
    dateStyle: 'medium',
    timeStyle: 'short',
  }).format(fecha)
}

export function formatearFechaCorta(valor) {
  if (!valor) {
    return '—'
  }
  const fecha = new Date(valor)
  if (Number.isNaN(fecha.getTime())) {
    return '—'
  }
  return new Intl.DateTimeFormat('es-MX', { dateStyle: 'medium' }).format(fecha)
}

export function iniciales(nombre) {
  const texto = (nombre || '').trim()
  if (!texto) {
    return 'PL'
  }
  return texto
    .split(/\s+/)
    .slice(0, 2)
    .map((parte) => parte[0]?.toUpperCase() ?? '')
    .join('')
}

export function prestamoActivo(prestamo) {
  if (!prestamo) {
    return false
  }
  if (prestamo.status) {
    return prestamo.status === 'ACTIVE'
  }
  return prestamo.estado !== 'DEVUELTO'
}

export function estadoPrestamo(prestamo) {
  return prestamoActivo(prestamo) ? 'Activo' : 'Devuelto'
}

export function textoEquipo(prestamo) {
  if (!prestamo) {
    return '—'
  }
  if (prestamo.equipmentName) {
    return prestamo.equipmentCode
      ? `${prestamo.equipmentName} (${prestamo.equipmentCode})`
      : prestamo.equipmentName
  }
  if (prestamo.equipoCodigo) {
    return `${prestamo.equipo} (${prestamo.equipoCodigo})`
  }
  return prestamo.equipo || '—'
}

export function origenEquipo(prestamo) {
  if (prestamo?.equipmentId || prestamo?.equipmentCode || prestamo?.equipmentName) {
    return 'InventLab'
  }
  if (prestamo?.equipoId) {
    return 'Catálogo local'
  }
  return 'Histórico'
}
