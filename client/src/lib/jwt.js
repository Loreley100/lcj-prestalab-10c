function base64UrlADecimal(segmento) {
  const reemplazado = segmento.replace(/-/g, '+').replace(/_/g, '/')
  const relleno = reemplazado.padEnd(Math.ceil(reemplazado.length / 4) * 4, '=')
  return atob(relleno)
}

export function leerPayloadJwt(token) {
  if (!token || typeof token !== 'string') {
    return null
  }
  const partes = token.split('.')
  if (partes.length < 2) {
    return null
  }
  try {
    return JSON.parse(base64UrlADecimal(partes[1]))
  } catch {
    return null
  }
}

export function calcularExpiracion(token, expiresInSegundos = 1800, ahora = Date.now()) {
  const payload = leerPayloadJwt(token)
  if (payload?.exp) {
    return payload.exp * 1000
  }
  return ahora + Number(expiresInSegundos || 1800) * 1000
}

export function tokenExpirado(token, ahora = Date.now()) {
  const payload = leerPayloadJwt(token)
  if (!payload?.exp) {
    return false
  }
  return payload.exp * 1000 <= ahora
}
