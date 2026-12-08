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

const EQUIPO_42 = {
  id: 42,
  code: 'EQ-001',
  name: 'Multímetro digital',
  category: 'Electrónica',
  laboratory: 'Lab A',
  status: 'AVAILABLE',
}

const EQUIPO_43 = {
  id: 43,
  code: 'EQ-002',
  name: 'Osciloscopio',
  category: 'Electrónica',
  laboratory: 'Lab A',
  status: 'AVAILABLE',
}

const PRESTAMO_ACTIVO = {
  id: 10,
  status: 'ACTIVE',
  equipo: 'Multímetro',
  equipoId: null,
  equipmentId: 42,
  equipmentCode: 'EQ-001',
  equipmentName: 'Multímetro digital',
  borrowerId: 1,
  responsable: 'Ana Perez',
  issuedAt: '2026-12-01T10:00:00',
  dueAt: '2026-12-08T10:00:00',
  returnedAt: null,
  createdBy: 'superadmin',
  estado: 'PRESTADO',
}

function renderizarPagina() {
  render(
    <MemoryRouter>
      <LoansPage />
    </MemoryRouter>,
  )
}

async function seleccionarPrestamo() {
  fireEvent.change(await screen.findByLabelText(/Prestatario/), { target: { value: '1' } })
  fireEvent.change(screen.getByLabelText(/Equipo/), { target: { value: '42' } })
  fireEvent.change(screen.getByLabelText(/Fecha de vencimiento/), {
    target: { value: '2026-12-06T10:00' },
  })
}

describe('LoansPage (operación de préstamos con InventLab)', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    vi.mocked(api.listarLoans).mockResolvedValue([])
    vi.mocked(api.listarPrestatarios).mockResolvedValue([
      { id: 1, code: 'EST-001', fullName: 'Ana Perez', type: 'STUDENT', active: true },
    ])
    vi.mocked(api.listarEquiposDisponibles).mockResolvedValue([EQUIPO_42])
    vi.mocked(api.crearLoan).mockResolvedValue({})
    vi.mocked(api.devolverLoan).mockResolvedValue({})
  })

  afterEach(() => {
    cleanup()
  })

  it('muestra el estado de carga y luego los préstamos activos', async () => {
    vi.mocked(api.listarLoans).mockResolvedValue([PRESTAMO_ACTIVO])

    renderizarPagina()

    expect(api.listarLoans).toHaveBeenCalled()
    expect((await screen.findAllByText(/Multímetro digital/)).length).toBeGreaterThan(0)

    expect(screen.getAllByText(/Equipo/).length).toBeGreaterThan(0)
    expect(screen.getByText(/Devolver/)).toBeTruthy()
  })

  it('registra un préstamo, limpia la selección y refresca las opciones', async () => {
    vi.mocked(api.listarEquiposDisponibles)
      .mockResolvedValueOnce([EQUIPO_42, EQUIPO_43])
      .mockResolvedValueOnce([EQUIPO_43])

    renderizarPagina()
    await seleccionarPrestamo()

    const equipo = screen.getByLabelText(/Equipo/)
    expect(equipo.value).toBe('42')

    fireEvent.submit(document.querySelector('form'))

    await waitFor(() => expect(api.crearLoan).toHaveBeenCalledTimes(1))
    expect(api.crearLoan).toHaveBeenCalledWith({
      borrowerId: 1,
      equipmentId: 42,
      dueAt: new Date('2026-12-06T10:00:00').toISOString(),
    })

    await waitFor(() => expect(api.listarEquiposDisponibles).toHaveBeenCalledTimes(2))
    await waitFor(() => expect(screen.getByLabelText(/Equipo/).value).toBe(''))
    expect(screen.queryByRole('option', { name: /Multímetro digital/ })).toBeNull()
    expect(screen.getByRole('option', { name: /Osciloscopio/ })).toBeTruthy()
  })

  it('excluye del selector los equipos con préstamo activo aunque el proveedor los reporte disponibles', async () => {
    vi.mocked(api.listarLoans).mockResolvedValue([PRESTAMO_ACTIVO])
    vi.mocked(api.listarEquiposDisponibles).mockResolvedValue([EQUIPO_42, EQUIPO_43])

    renderizarPagina()

    await waitFor(() => expect(screen.getByRole('option', { name: /Osciloscopio/ })).toBeTruthy())
    expect(screen.queryByRole('option', { name: /Multímetro digital/ })).toBeNull()
  })

  it('muestra el conflicto 409 cuando el equipo deja de estar disponible', async () => {
    vi.mocked(api.crearLoan).mockRejectedValue({
      status: 409,
      code: 'ERROR',
      message: 'El equipo no está disponible en este momento',
      fieldErrors: [],
    })

    renderizarPagina()
    await seleccionarPrestamo()

    fireEvent.submit(document.querySelector('form'))

    expect((await screen.findAllByText(/El equipo no está disponible en este momento/)).length).toBeGreaterThan(0)
    expect(screen.getByLabelText(/Equipo/).value).toBe('42')
  })

  it('vuelve a ofrecer el equipo después de registrar su devolución', async () => {
    vi.mocked(api.listarLoans)
      .mockResolvedValueOnce([PRESTAMO_ACTIVO])
      .mockResolvedValueOnce([])
    vi.mocked(api.listarEquiposDisponibles)
      .mockResolvedValueOnce([EQUIPO_43])
      .mockResolvedValueOnce([EQUIPO_42, EQUIPO_43])

    renderizarPagina()

    expect(screen.queryByRole('option', { name: /Multímetro digital/ })).toBeNull()

    fireEvent.click(await screen.findByRole('button', { name: /Devolver/ }))
    fireEvent.click(await screen.findByRole('button', { name: /Registrar devolución/ }))

    await waitFor(() => expect(api.devolverLoan).toHaveBeenCalledWith(10))
    await waitFor(() =>
      expect(screen.getByRole('option', { name: /Multímetro digital/ })).toBeTruthy(),
    )
  })

  it('oculta el mensaje de validación al corregir el campo', async () => {
    renderizarPagina()

    fireEvent.submit(document.querySelector('form'))
    expect(await screen.findByText(/Selecciona un prestatario activo/)).toBeTruthy()

    fireEvent.change(screen.getByLabelText(/Prestatario/), { target: { value: '1' } })

    await waitFor(() => expect(screen.queryByText(/Selecciona un prestatario activo/)).toBeNull())
  })
})
