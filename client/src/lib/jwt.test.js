import { describe, expect, it } from 'vitest'
import { calcularExpiracion, leerPayloadJwt, tokenExpirado } from './jwt'

function tokenConPayload(payload) {
  const codificado = Buffer.from(JSON.stringify(payload)).toString('base64url')
  return `cabecera.${codificado}.firma`
}

describe('utilidades JWT', () => {
  it('lee el payload y calcula la expiración desde exp', () => {
    const token = tokenConPayload({ exp: 2000, sub: 'superadmin' })
    expect(leerPayloadJwt(token)?.sub).toBe('superadmin')
    expect(calcularExpiracion(token, 1800, 1000)).toBe(2000 * 1000)
  })

  it('usa expiresIn cuando el token no trae exp', () => {
    const token = tokenConPayload({ sub: 'demo' })
    expect(calcularExpiracion(token, 60, 1000)).toBe(61000)
  })

  it('detecta tokens vencidos', () => {
    const token = tokenConPayload({ exp: 100 })
    expect(tokenExpirado(token, 100 * 1000)).toBe(true)
    expect(tokenExpirado(token, 99 * 1000)).toBe(false)
  })

  it('tolera tokens inválidos', () => {
    expect(leerPayloadJwt('no-es-un-jwt')).toBeNull()
    expect(tokenExpirado('no-es-un-jwt')).toBe(false)
  })
})
