import { Link, Navigate, Outlet, useLocation } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'
import { Alert, Button } from './ui'

function AccesoDenegado() {
  return (
    <div className="mx-auto max-w-xl">
      <Alert tone="error" title="Acceso restringido">
        Esta sección solo está disponible para el rol indicado. Si necesitas acceso, solicita el cambio a un
        super administrador.
      </Alert>
      <div className="mt-4">
        <Link to="/">
          <Button variant="secondary">Volver al panel</Button>
        </Link>
      </div>
    </div>
  )
}

export function ProtectedRoute({ roles }) {
  const { autenticado, usuario } = useAuth()
  const location = useLocation()

  if (!autenticado) {
    return <Navigate to="/login" replace state={{ desde: location.pathname }} />
  }

  if (roles && roles.length > 0 && !roles.includes(usuario?.role)) {
    return <AccesoDenegado />
  }

  return <Outlet />
}
