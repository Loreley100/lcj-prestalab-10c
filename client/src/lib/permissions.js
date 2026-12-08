export const ROL_SUPER_ADMIN = 'SUPER_ADMIN'
export const ROL_ENCARGADO = 'ENCARGADO'

export const ETIQUETAS_ROL = {
  [ROL_SUPER_ADMIN]: 'Super administrador',
  [ROL_ENCARGADO]: 'Encargado',
}

export function esSuperAdmin(rol) {
  return rol === ROL_SUPER_ADMIN
}

export function etiquetaRol(rol) {
  return ETIQUETAS_ROL[rol] || rol || 'Sin rol'
}

export function puedeAdministrarUsuarios(rol) {
  return esSuperAdmin(rol)
}

export function puedeAdministrarPrestatarios(rol) {
  return esSuperAdmin(rol)
}

export function puedeAdministrarCatalogos(rol) {
  return esSuperAdmin(rol)
}

export function puedeConsultarPrestatarios() {
  return true
}

export function puedeOperarPrestamos(rol) {
  return rol === ROL_SUPER_ADMIN || rol === ROL_ENCARGADO
}
