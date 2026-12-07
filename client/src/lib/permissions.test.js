import { describe, expect, it } from 'vitest'
import {
  puedeAdministrarCatalogos,
  puedeAdministrarPrestatarios,
  puedeAdministrarUsuarios,
  puedeConsultarPrestatarios,
  puedeOperarPrestamos,
  ROL_ENCARGADO,
  ROL_SUPER_ADMIN,
} from './permissions'

describe('matriz de permisos del frontend', () => {
  it('SUPER_ADMIN administra usuarios, prestatarios y catálogos', () => {
    expect(puedeAdministrarUsuarios(ROL_SUPER_ADMIN)).toBe(true)
    expect(puedeAdministrarPrestatarios(ROL_SUPER_ADMIN)).toBe(true)
    expect(puedeAdministrarCatalogos(ROL_SUPER_ADMIN)).toBe(true)
  })

  it('ENCARGADO solo consulta prestatarios y no administra', () => {
    expect(puedeConsultarPrestatarios()).toBe(true)
    expect(puedeAdministrarUsuarios(ROL_ENCARGADO)).toBe(false)
    expect(puedeAdministrarPrestatarios(ROL_ENCARGADO)).toBe(false)
    expect(puedeAdministrarCatalogos(ROL_ENCARGADO)).toBe(false)
  })

  it('ambos roles operan préstamos y devoluciones', () => {
    expect(puedeOperarPrestamos(ROL_SUPER_ADMIN)).toBe(true)
    expect(puedeOperarPrestamos(ROL_ENCARGADO)).toBe(true)
  })
})
