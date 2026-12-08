import { describe, expect, it } from 'vitest'
import { normalizarError, erroresPorCampo } from './errors'

describe('normalizarError', () => {
  it('conserva el mensaje y los errores de campo del backend', () => {
    const error = {
      response: {
        status: 400,
        data: {
          code: 'VALIDATION_ERROR',
          message: 'Revisa los datos',
          fieldErrors: [{ field: 'code', message: 'El código es obligatorio' }],
        },
      },
    }

    expect(normalizarError(error)).toEqual({
      status: 400,
      code: 'VALIDATION_ERROR',
      message: 'Revisa los datos',
      fieldErrors: [{ field: 'code', message: 'El código es obligatorio' }],
    })
  })

  it('traduce un 403 sin cuerpo', () => {
    const error = { response: { status: 403 } }
    expect(normalizarError(error).message).toContain('permisos')
  })

  it('informa un fallo de red sin respuesta', () => {
    const error = new Error('Network Error')
    error.request = {}
    expect(normalizarError(error).status).toBe(0)
    expect(normalizarError(error).code).toBe('NETWORK_ERROR')
  })

  it('mapea fieldErrors por nombre de campo', () => {
    expect(
      erroresPorCampo({
        fieldErrors: [
          { field: 'fullName', message: 'El nombre es obligatorio' },
          { field: 'code', message: 'El código es obligatorio' },
        ],
      }),
    ).toEqual({
      fullName: 'El nombre es obligatorio',
      code: 'El código es obligatorio',
    })
  })
})
