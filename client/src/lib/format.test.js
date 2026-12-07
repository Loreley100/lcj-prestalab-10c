import { describe, expect, it } from 'vitest'
import { estadoPrestamo, origenEquipo, prestamoActivo, textoEquipo } from './format'

describe('presentación de préstamos', () => {
  it('prioriza el estado contractual y conserva el histórico', () => {
    expect(prestamoActivo({ estado: 'DEVUELTO', status: 'ACTIVE' })).toBe(true)
    expect(prestamoActivo({ estado: 'PRESTADO', status: 'RETURNED' })).toBe(false)
    expect(prestamoActivo({ estado: 'PRESTADO' })).toBe(true)
    expect(estadoPrestamo({ estado: 'DEVUELTO' })).toBe('Devuelto')
  })

  it('distingue catálogo local, histórico e InventLab', () => {
    expect(origenEquipo({ equipoId: 1 })).toBe('Catálogo local')
    expect(origenEquipo({ equipo: 'Proyector A' })).toBe('Histórico')
    expect(origenEquipo({ equipmentId: 42 })).toBe('InventLab')
  })

  it('muestra el código local o externo sin mezclarlos', () => {
    expect(textoEquipo({ equipo: 'Proyector', equipoCodigo: 'INV-1' })).toBe('Proyector (INV-1)')
    expect(textoEquipo({ equipo: 'Proyector', equipoCodigo: 'INV-1', equipmentName: 'Externo' })).toBe('Externo')
  })
})
