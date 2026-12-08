// @vitest-environment jsdom
import { fireEvent, render, screen, waitFor } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { UsersPage } from './UsersPage'
import { api } from '../lib/api'

vi.mock('../lib/api', () => ({
  api: {
    listarUsuarios: vi.fn(),
    crearUsuario: vi.fn(),
    actualizarUsuario: vi.fn(),
    cambiarEstadoUsuario: vi.fn(),
  },
}))

vi.mock('../context/AuthContext', () => ({
  useAuth: () => ({ usuario: { id: 1, username: 'superadmin', role: 'SUPER_ADMIN' }, autenticado: true }),
}))

vi.mock('../context/ToastContext', () => ({
  useToast: () => ({ notificar: vi.fn(), quitar: vi.fn() }),
}))

describe('UsersPage (formularios reales fase 2.3/2.4)', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    vi.mocked(api.listarUsuarios).mockResolvedValue([])
    vi.mocked(api.crearUsuario).mockResolvedValue({})
  })

  it('crea un usuario validando campos obligatorios y enviando el payload correcto', async () => {
    render(
      <MemoryRouter>
        <UsersPage />
      </MemoryRouter>,
    )

    fireEvent.click(await screen.findByRole('button', { name: /Nuevo usuario/ }))

    const formulario = document.querySelector('form')
    expect(formulario).toBeTruthy()

    fireEvent.submit(formulario)

    await waitFor(() => expect(screen.getByText(/El nombre de usuario es obligatorio/)).toBeTruthy())

    fireEvent.change(screen.getByLabelText(/Nombre de usuario/), { target: { value: 'encargado.lab' } })
    await waitFor(() => expect(screen.queryByText(/El nombre de usuario es obligatorio/)).toBeNull())
    expect(screen.getByText(/La contraseña debe tener al menos 8 caracteres/)).toBeTruthy()
    fireEvent.change(screen.getByLabelText(/Contraseña inicial/), { target: { value: 'password123' } })
    fireEvent.change(screen.getByLabelText(/Rol/), { target: { value: 'ENCARGADO' } })

    fireEvent.submit(formulario)

    await waitFor(() => expect(api.crearUsuario).toHaveBeenCalledTimes(1))
    expect(api.crearUsuario).toHaveBeenCalledWith({
      username: 'encargado.lab',
      password: 'password123',
      role: 'ENCARGADO',
    })
  })
})
