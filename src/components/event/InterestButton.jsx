import { useLocation, useNavigate } from 'react-router-dom'
import { Heart } from 'lucide-react'
import useAuth from '../../hooks/useAuth'
import { useInterest } from '../../hooks/useInterest'
import Button from '../ui/Button/Button'
import Icon from '../ui/Icon/Icon'
import styles from './InterestButton.module.css'

function InterestButton({ eventId, isPast = false }) {
  const navigate = useNavigate()
  const location = useLocation()
  const { user } = useAuth()
  const { interested, count, loading, toggle, error } = useInterest(eventId, user?.uid)

  const interestedLabel = count === 1
    ? '1 persona interesada'
    : `${count} personas interesadas`

  async function handleClick() {
    if (!user) {
      navigate('/login', {
        state: {
          redirectTo: location.pathname + location.search,
          notice: 'Iniciá sesión para guardar tus eventos de interés.',
        },
      })
      return
    }

    await toggle()
  }

  return (
    <div className={styles.container}>
      <Button
        type="button"
        variant={interested ? "primary" : "secondary"}
        onClick={handleClick}
        disabled={loading || (isPast && !interested)}
        aria-pressed={interested}
      >
        <Icon
          icon={Heart}
          size={16}
          fill={interested ? 'currentColor' : 'none'}
        />
        {interested ? 'Quitar interés' : isPast ? 'Evento finalizado' : 'Me interesa'}
      </Button>
      <p className={styles.count}>{loading ? "Consultando intereses…" : interestedLabel}</p>
      {error && <p className={styles.error} role="alert">{error}</p>}
    </div>
  )
}

export default InterestButton
