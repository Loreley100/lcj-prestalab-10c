import axios from 'axios'
import { normalizarError } from './errors'

export const API_BASE_URL = (
  import.meta.env.VITE_API_BASE_URL || '/prestamos-api/api/v1'
).replace(/\/+$/, '')

export const EVENTO_SESION_EXPIRADA = 'prestalab:sesion-expirada'

let tokenEnMemoria = null

export function guardarTokenEnMemoria(token) {
  tokenEnMemoria = token || null
}

export function limpiarTokenEnMemoria() {
  tokenEnMemoria = null
}

export const http = axios.create({
  baseURL: API_BASE_URL,
  timeout: 30000,
  headers: { Accept: 'application/json' },
})

http.interceptors.request.use((config) => {
  if (tokenEnMemoria) {
    config.headers.Authorization = `Bearer ${tokenEnMemoria}`
  }
  return config
})

http.interceptors.response.use(
  (respuesta) => respuesta,
  (error) => {
    const normalizado = normalizarError(error)
    if (normalizado.status === 401 && !error.config?.omitirCierreSesion) {
      window.dispatchEvent(new CustomEvent(EVENTO_SESION_EXPIRADA))
    }
    return Promise.reject(normalizado)
  },
)

const datos = (respuesta) => respuesta.data

export const api = {
  login: (credenciales) =>
    http
      .post('/auth/login', credenciales, { omitirCierreSesion: true })
      .then(datos),
  me: () => http.get('/auth/me').then(datos),

  listarUsuarios: () => http.get('/users').then(datos),
  crearUsuario: (payload) => http.post('/users', payload).then(datos),
  actualizarUsuario: (id, payload) => http.patch(`/users/${id}`, payload).then(datos),
  cambiarEstadoUsuario: (id, activo) =>
    http.patch(`/users/${id}/status`, { active: activo }).then(datos),

  listarPrestatarios: () => http.get('/borrowers').then(datos),
  crearPrestatario: (payload) => http.post('/borrowers', payload).then(datos),
  actualizarPrestatario: (id, payload) =>
    http.patch(`/borrowers/${id}`, payload).then(datos),
  darBajaPrestatario: (id) => http.delete(`/borrowers/${id}`),

  // Contrato definitivo de préstamos (fase 2.4): /loans y /loans/{id}/return.
  listarLoans: () => http.get('/loans').then(datos),
  obtenerLoan: (id) => http.get(`/loans/${id}`).then(datos),
  crearLoan: (payload) => http.post('/loans', payload).then(datos),
  devolverLoan: (id) => http.post(`/loans/${id}/return`).then(datos),

  listarEquiposDisponibles: () => http.get('/equipment-options').then(datos),
}
