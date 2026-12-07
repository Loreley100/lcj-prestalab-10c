// @vitest-environment jsdom
import { render, screen } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { Layout } from './Layout'
import { AuthProvider } from '../context/AuthContext'
import { ToastProvider } from '../context/ToastContext'

vi.mock('../lib/api', () => ({
  api: {
    login: vi.fn(),
    me: vi.fn(),
    listarLoans: vi.fn(),
    listarPrestatarios: vi.fn(),
    listarEquiposDisponibles: vi.fn(),
    listarUsuarios: vi.fn(),
  },
  EVENTO_SESION_EXPIRADA: 'prestalab:sesion-expirada',
}))

vi.mock('../context/AuthContext', async (importOriginal) => {
  const actual = await importOriginal()
  return {
    ...actual,
    useAuth: () => ({
      usuario: { id: 1, username: 'superadmin', role: 'SUPER_ADMIN' },
      autenticado: true,
      iniciarSesion: vi.fn(),
      cerrarSesion: vi.fn(),
      limpiarMotivoCierre: vi.fn(),
    }),
  }
})

vi.mock('../context/ToastContext', async (importOriginal) => {
  const actual = await importOriginal()
  return {
    ...actual,
    useToast: () => ({ notificar: vi.fn(), quitar: vi.fn() }),
  }
})

describe('Layout (navegación responsive)', () => {
  beforeEach(() => {
    vi.clearAllMocks()
  })

  it('renderiza el menú móvil con el botón de apertura', () => {
    render(
      <MemoryRouter>
        <AuthProvider>
          <ToastProvider>
            <Layout />
          </ToastProvider>
        </AuthProvider>
      </MemoryRouter>,
    )

    expect(screen.getByRole('button', { name: 'Abrir menú' })).toBeTruthy()
  })
})
