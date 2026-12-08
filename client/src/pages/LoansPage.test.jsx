// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import { beforeEach, afterEach, describe, expect, it, vi } from 'vitest'
import { LoansPage } from './LoansPage'
import { api } from '../lib/api'

vi.mock('../lib/api', () => ({
  api: {
    listarLoans: vi.fn(),
    listarPrestatarios: vi.fn(),
    listarEquiposDisponibles: vi.fn(),
    crearLoan: vi.fn(),
    devolverLoan: vi.fn(),
  },
}))

vi.mock('../context/AuthContext', () => ({
  useAuth: () => ({ usuario: { id: 1, username: 'superadmin', role: 'SUPER_ADMIN' }, autenticado: true }),
}))

vi.mock('../context/ToastContext', () => ({
  useToast: () => ({ notificar: vi.fn(), quitar: vi.fn() }),
}))

describe('LoansPage (contrato definitivo fase 2.4)', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    vi.mocked(api.listarLoans).mockResolvedValue([])
    vi.mocked(api.listarPrestatarios).mockResolvedValue([
      { id: 1, code: 'EST-001', fullName: 'Ana Perez', type: 'STUDENT', active: true },
    ])
    vi.mocked(api.listarEquiposDisponibles).mockResolvedValue([
      { id: 42, code: 'EQ-001', name: 'Multímetro digital', category: 'Electrónica', laboratory: 'Lab A', status: 'AVAILABLE' },
    ])
    vi.mocked(api.crearLoan).mockResolvedValue({})
    vi.mocked(api.devolverLoan).mockResolvedValue({})
  })

  afterEach(() => {
    cleanup()
  })

  it('muestra el estado de carga y luego los préstamos activos', async () => {
    vi.mocked(api.listarLoans).mockResolvedValue([
      { id: 10, status: 'ACTIVE', equipo: 'Multímetro', equipoId: null, equipmentId: 42, equipmentCode: 'EQ-001', equipmentName: 'Multímetro digital', borrowerId: 1, responsable: 'Ana Perez', issuedAt: '2026-12-01T10:00:00', dueAt: '2026-12-08T10:00:00', returnedAt: null, createdBy: 'superadmin', estado: 'PRESTADO' },
    ])

    render(
      <MemoryRouter>
        <LoansPage />
      </MemoryRouter>,
    )

    expect(api.listarLoans).toHaveBeenCalled()
    expect((await screen.findAllByText(/Multímetro digital/)).length).toBeGreaterThan(0)

    expect(screen.getAllByText(/Equipo/).length).toBeGreaterThan(0)
    expect(screen.getByText(/Devolver/)).toBeTruthy()
  })

  it('registra un préstamo contra el contrato /loans con fixtures aislados', async () => {
    render(
      <MemoryRouter>
        <LoansPage />
      </MemoryRouter>,
    )

    const prestatario = await screen.findByLabelText(/Prestatario/)
    fireEvent.change(prestatario, { target: { value: '1' } })

    const equipo = screen.getByLabelText(/Equipo/)
    fireEvent.change(equipo, { target: { value: '42' } })

    const vencimiento = screen.getByLabelText(/Fecha de vencimiento/)
    fireEvent.change(vencimiento, { target: { value: '2026-12-06T10:00' } })

    const form = document.querySelector('form')
    fireEvent.submit(form)

    await waitFor(() => expect(api.crearLoan).toHaveBeenCalledTimes(1))
    expect(api.crearLoan).toHaveBeenCalledWith({
      borrowerId: 1,
      equipmentId: 42,
      dueAt: new Date('2026-12-06T10:00:00').toISOString(),
    })
  })

  it('abre la confirmación y registra la devolución contra POST /loans/{id}/return', async () => {
    vi.mocked(api.listarLoans).mockResolvedValue([
      { id: 10, status: 'ACTIVE', equipo: 'Multímetro', equipoId: null, equipmentId: 42, equipmentCode: 'EQ-001', equipmentName: 'Multímetro digital', borrowerId: 1, responsable: 'Ana Perez', issuedAt: '2026-12-01T10:00:00', dueAt: '2026-12-08T10:00:00', returnedAt: null, createdBy: 'superadmin', estado: 'PRESTADO' },
    ])

    render(
      <MemoryRouter>
        <LoansPage />
      </MemoryRouter>,
    )

    const botonDevolver = await screen.findByRole('button', { name: /Devolver/ })
    fireEvent.click(botonDevolver)

    const botonConfirmar = await screen.findByRole('button', { name: /Registrar devolución/ })
    fireEvent.click(botonConfirmar)

    await waitFor(() => expect(api.devolverLoan).toHaveBeenCalledWith(10))
  })
})
