import { Link } from 'react-router-dom'
import { Calendar, MapPin } from 'lucide-react'
import EventImage from '../EventImage/EventImage'
import Badge from '../ui/Badge/Badge'
import Button from '../ui/Button/Button'
import Icon from '../ui/Icon/Icon'
import { formatDisplayDate } from '../../utils/dateUtils'
import CategoryBadge from './CategoryBadge'
import { isRecurring, recurrenceLabel } from '../../utils/recurrence'
import styles from './AdminCard.module.css'

function AdminEventCard({ event, onApprove, onReject, disabled, busy }) {
  return (
    <article className={styles.card}>
      <div className={styles.imageWrapper}>
        <EventImage event={event} />
      </div>

      <div className={styles.headerRow}>
        <CategoryBadge category={event.category} />
        {isRecurring(event) && <span className={styles.recurrenceBadge}>{recurrenceLabel(event)}</span>}
        <h3 className={styles.title}>{event.title}</h3>
        <Badge variant="pending">Pendiente</Badge>
      </div>

      <div className={styles.metaGroup}>
        <p className={styles.meta}>
          <Icon icon={Calendar} size={15} />
          <span>{formatDisplayDate(event.date)} · {event.time}{event.endTime ? " – " + event.endTime : ""}</span>
        </p>
        <p className={styles.meta}>
          <Icon icon={MapPin} size={15} />
          <span>{event.location}</span>
        </p>
      </div>

      <p className={styles.description}>{event.description}</p>
      {busy && <p role="status">Procesando…</p>}
      <div className={styles.actions}>
        <Button type="button" variant="primary" disabled={disabled} onClick={() => onApprove(event.id)}>
          Aprobar
        </Button>
        <Button type="button" variant="danger" disabled={disabled} onClick={() => onReject(event.id)}>
          Rechazar
        </Button>
        {!disabled && <Button as={Link} to={`/admin/eventos/${event.id}/editar`} variant="secondary">Editar propuesta</Button>}
      </div>
    </article>
  )
}

export default AdminEventCard
