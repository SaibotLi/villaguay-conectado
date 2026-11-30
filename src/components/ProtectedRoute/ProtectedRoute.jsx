import { Navigate, useLocation } from 'react-router-dom'
import useAuth from '../../hooks/useAuth'

function ProtectedRoute({ children, requiredRole }) {
  const { user, loading } = useAuth()
  const location = useLocation()

  // Espera a que el contexto termine de resolver el estado de autenticacion.
  if (loading) {
    return <p>Cargando...</p>
  }

  // Redirige a login cuando no existe una sesion iniciada.
  if (!user) {
    return <Navigate to="/login" replace state={{ redirectTo: location.pathname + location.search, notice: "Iniciá sesión para continuar." }} />
  }

  // Restringe el acceso cuando el rol requerido no coincide.
  if (requiredRole && user.role !== requiredRole) {
    return <Navigate to="/" replace />
  }

  // Renderiza la ruta cuando el acceso es valido.
  return children
}

export default ProtectedRoute
