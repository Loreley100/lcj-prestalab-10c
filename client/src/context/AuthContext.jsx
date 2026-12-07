import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react'
import { api, EVENTO_SESION_EXPIRADA, guardarTokenEnMemoria, limpiarTokenEnMemoria } from '../lib/api'
import { calcularExpiracion, tokenExpirado } from '../lib/jwt'

const AuthContext = createContext(null)

export function AuthProvider({ children }) {
  const [sesion, setSesion] = useState(null)
  const [motivoCierre, setMotivoCierre] = useState('')

  const cerrarSesion = useCallback((motivo = '') => {
    limpiarTokenEnMemoria()
    setSesion(null)
    setMotivoCierre(motivo)
  }, [])

  const iniciarSesion = useCallback(async (username, password) => {
    const respuesta = await api.login({ username, password })
    if (!respuesta?.accessToken || !respuesta?.user) {
      throw new Error('La respuesta de autenticación no es válida.')
    }
    guardarTokenEnMemoria(respuesta.accessToken)
    const expiraEn = calcularExpiracion(respuesta.accessToken, respuesta.expiresIn)
    setSesion({
      token: respuesta.accessToken,
      user: respuesta.user,
      expiraEn,
    })
    setMotivoCierre('')
    return respuesta
  }, [])

  useEffect(() => {
    const alExpirarPeticion = () => cerrarSesion('Tu sesión expiró. Inicia sesión de nuevo.')
    window.addEventListener(EVENTO_SESION_EXPIRADA, alExpirarPeticion)
    return () => window.removeEventListener(EVENTO_SESION_EXPIRADA, alExpirarPeticion)
  }, [cerrarSesion])

  useEffect(() => {
    if (!sesion) {
      return undefined
    }
    if (tokenExpirado(sesion.token)) {
      cerrarSesion('Tu sesión expiró. Inicia sesión de nuevo.')
      return undefined
    }
    const restante = sesion.expiraEn - Date.now()
    if (restante <= 0) {
      cerrarSesion('Tu sesión expiró. Inicia sesión de nuevo.')
      return undefined
    }
    const temporizador = window.setTimeout(() => {
      cerrarSesion('Tu sesión expiró. Inicia sesión de nuevo.')
    }, restante)
    return () => window.clearTimeout(temporizador)
  }, [sesion, cerrarSesion])

  const valor = useMemo(
    () => ({
      sesion,
      usuario: sesion?.user ?? null,
      autenticado: Boolean(sesion),
      motivoCierre,
      iniciarSesion,
      cerrarSesion,
      limpiarMotivoCierre: () => setMotivoCierre(''),
    }),
    [sesion, motivoCierre, iniciarSesion, cerrarSesion],
  )

  return <AuthContext.Provider value={valor}>{children}</AuthContext.Provider>
}

export function useAuth() {
  const contexto = useContext(AuthContext)
  if (!contexto) {
    throw new Error('useAuth debe usarse dentro de AuthProvider')
  }
  return contexto
}
