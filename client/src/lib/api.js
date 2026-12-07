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

  listarPrestamos: () => http.get('/prestamos').then(datos),
  registrarPrestamo: (payload) => http.post('/prestamos', payload).then(datos),
  // Contrato definitivo pendiente (fase 2.4): POST /loans/{id}/return.
  devolverPrestamo: (id) => http.patch(`/prestamos/${id}/devolucion`).then(datos),

  listarCategorias: () => http.get('/categorias').then(datos),
  crearCategoria: (payload) => http.post('/categorias', payload).then(datos),
  actualizarCategoria: (id, payload) =>
    http.put(`/categorias/${id}`, payload).then(datos),
  darBajaCategoria: (id) => http.delete(`/categorias/${id}`),

  listarEquipos: () => http.get('/equipos').then(datos),
  crearEquipo: (payload) => http.post('/equipos', payload).then(datos),
  actualizarEquipo: (id, payload) => http.put(`/equipos/${id}`, payload).then(datos),
  darBajaEquipo: (id) => http.delete(`/equipos/${id}`),
}
