// @vitest-environment jsdom
import { fireEvent, render, screen, waitFor } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { BorrowersPage } from './BorrowersPage'
import { api } from '../lib/api'

vi.mock('../lib/api', () => ({
  api: {
    listarPrestatarios: vi.fn(),
    crearPrestatario: vi.fn(),
    actualizarPrestatario: vi.fn(),
    darBajaPrestatario: vi.fn(),
  },
}))

vi.mock('../context/AuthContext', () => ({
  useAuth: () => ({ usuario: { id: 1, username: 'superadmin', role: 'SUPER_ADMIN' }, autenticado: true }),
}))

vi.mock('../context/ToastContext', () => ({
  useToast: () => ({ notificar: vi.fn(), quitar: vi.fn() }),
}))

describe('BorrowersPage (formularios reales fase 2.3/2.4)', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    vi.mocked(api.listarPrestatarios).mockResolvedValue([])
    vi.mocked(api.crearPrestatario).mockResolvedValue({})
  })

  it('crea un prestatario validando campos obligatorios y enviando el payload correcto', async () => {
    render(
      <MemoryRouter>
        <BorrowersPage />
      </MemoryRouter>,
    )

    fireEvent.click(await screen.findByRole('button', { name: /Nuevo prestatario/ }))

    const formulario = document.querySelector('form')
    expect(formulario).toBeTruthy()

    fireEvent.submit(formulario)

    await waitFor(() => expect(screen.getByText(/El código es obligatorio/)).toBeTruthy())

    fireEvent.change(screen.getByLabelText(/Código/), { target: { value: 'EST-002' } })
    await waitFor(() => expect(screen.queryByText(/El código es obligatorio/)).toBeNull())
    expect(screen.getByText(/El nombre completo es obligatorio/)).toBeTruthy()
    fireEvent.change(screen.getByLabelText(/Nombre completo/), { target: { value: 'Ana Perez' } })
    fireEvent.change(screen.getByLabelText(/Tipo/), { target: { value: 'STUDENT' } })

    fireEvent.submit(formulario)

    await waitFor(() => expect(api.crearPrestatario).toHaveBeenCalledTimes(1))
    expect(api.crearPrestatario).toHaveBeenCalledWith({
      code: 'EST-002',
      fullName: 'Ana Perez',
      type: 'STUDENT',
    })
  })
})
