import { Link } from 'react-router-dom'
import { Button, Card } from '../components/ui'
import { Icon } from '../components/Icon'

export function NotFoundPage() {
  return (
    <Card className="mx-auto max-w-xl p-8 text-center">
      <span className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-slate-100 text-slate-500">
        <Icon name="search" className="h-7 w-7" />
      </span>
      <p className="mt-4 text-sm font-bold uppercase tracking-wide text-brand-600">Error 404</p>
      <h1 className="mt-1 text-2xl font-extrabold text-slate-900">Pantalla no encontrada</h1>
      <p className="mt-2 text-sm text-slate-500">
        La ruta solicitada no existe o fue movida. Vuelve al panel para continuar.
      </p>
      <div className="mt-6">
        <Link to="/">
          <Button>Volver al panel</Button>
        </Link>
      </div>
    </Card>
  )
}
