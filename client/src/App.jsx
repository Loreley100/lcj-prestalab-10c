import { BrowserRouter, Route, Routes } from 'react-router-dom'
import { AuthProvider } from './context/AuthContext'
import { ToastProvider } from './context/ToastContext'
import { Layout } from './components/Layout'
import { ProtectedRoute } from './components/ProtectedRoute'
import { ROL_SUPER_ADMIN } from './lib/permissions'
import { LoginPage } from './pages/LoginPage'
import { DashboardPage } from './pages/DashboardPage'
import { UsersPage } from './pages/UsersPage'
import { BorrowersPage } from './pages/BorrowersPage'
import { LoansPage } from './pages/LoansPage'
import { HistoryPage } from './pages/HistoryPage'
import { CatalogPage } from './pages/CatalogPage'
import { NotFoundPage } from './pages/NotFoundPage'

function normalizarBase(valor) {
  const base = valor && valor.trim() ? valor.trim() : '/prestamos/'
  const sinBarraFinal = base.replace(/\/+$/, '')
  return sinBarraFinal || '/'
}

const basename = normalizarBase(import.meta.env.VITE_ROUTER_BASENAME || import.meta.env.VITE_BASE_PATH)

export default function App() {
  return (
    <BrowserRouter basename={basename}>
      <AuthProvider>
        <ToastProvider>
          <Routes>
            <Route path="/login" element={<LoginPage />} />
            <Route element={<ProtectedRoute />}>
              <Route element={<Layout />}>
                <Route index element={<DashboardPage />} />
                <Route path="prestamos" element={<LoansPage />} />
                <Route path="historial" element={<HistoryPage />} />
                <Route path="prestatarios" element={<BorrowersPage />} />
                <Route path="catalogos" element={<CatalogPage />} />
                <Route element={<ProtectedRoute roles={[ROL_SUPER_ADMIN]} />}>
                  <Route path="usuarios" element={<UsersPage />} />
                </Route>
                <Route path="*" element={<NotFoundPage />} />
              </Route>
            </Route>
          </Routes>
        </ToastProvider>
      </AuthProvider>
    </BrowserRouter>
  )
}
