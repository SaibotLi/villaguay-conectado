import { useMemo, useRef, useState } from 'react'
import { ClipboardList, CheckCircle, Search, Plus, Store, Trash2 } from 'lucide-react'
import { Link } from 'react-router-dom'
import useDocumentTitle from '../../hooks/useDocumentTitle'
import styles from './Admin.module.css'
import { usePendingEvents } from '../../hooks/usePendingEvents'
import { useApprovedEvents } from '../../hooks/useApprovedEvents'
import AdminEventCard from '../../components/event/AdminEventCard'
import AdminPublishedEventCard from '../../components/event/AdminPublishedEventCard'
import Alert from '../../components/ui/Alert/Alert'
import EmptyState from '../../components/ui/EmptyState/EmptyState'
import Button from '../../components/ui/Button/Button'
import Icon from '../../components/ui/Icon/Icon'
import { matchesSearchQuery } from '../../utils/searchUtils'

function Admin() {
  useDocumentTitle('Panel de administración')
  const { events: pendingEvents, loading: pendingLoading, error: pendingError, approvePendingEvent, rejectPendingEvent } = usePendingEvents()
  const { events: approvedEvents, loading: approvedLoading, error: approvedError, deleteApprovedEvent, addApprovedEvent } = useApprovedEvents()
  const [view, setView] = useState('pending')
  const [query, setQuery] = useState('')
  const [feedback, setFeedback] = useState(null)
  const [busy, setBusy] = useState('')
  const lock = useRef(false)
  const pending = view === 'pending'
  const events = pending ? pendingEvents : approvedEvents
  const loading = pending ? pendingLoading : approvedLoading
  const error = pending ? pendingError : approvedError
  const demoEvents = useMemo(
    () => approvedEvents.filter(event => /^\s*\[DEMO\]/i.test(event.title || '')),
    [approvedEvents],
  )
  const filtered = useMemo(() => events.filter(event => matchesSearchQuery(event, query)), [events, query])

  async function handleDeleteAllDemo() {
    if (lock.current || !demoEvents.length) return
    if (!window.confirm(`¿Eliminar los ${demoEvents.length} eventos [DEMO] publicados? Esta acción no se puede deshacer.`)) return
    lock.current = true
    setBusy('demo-cleanup')
    setFeedback(null)
    try {
      for (const demo of demoEvents) {
        await deleteApprovedEvent(demo.id)
      }
      setFeedback({ variant: 'success', message: `Se eliminaron ${demoEvents.length} eventos [DEMO] de la agenda.` })
    } catch {
      setFeedback({ variant: 'error', message: 'No pudimos eliminar todos los eventos [DEMO]. Intentá nuevamente.' })
    } finally {
      lock.current = false
      setBusy('')
    }
  }

  async function perform(event, action) {
    if (lock.current || pendingLoading || approvedLoading) return
    if (action === 'approve' && approvedError) {
      setFeedback({ variant: 'error', message: 'No se pudo cargar el listado publicado. Recargá antes de aprobar.' })
      return
    }
    if (action === 'reject' && !window.confirm('¿Rechazar la propuesta "' + event.title + '"? No se publicará.')) return
    if (action === 'delete' && !window.confirm('¿Eliminar "' + event.title + '"? Si es recurrente, se eliminará toda la serie. Esta acción no se puede deshacer.')) return
    lock.current = true
    setBusy(event.id)
    setFeedback(null)
    try {
      if (action === 'approve') {
        await approvePendingEvent(event.id)
        addApprovedEvent({ ...event, status: 'approved' })
      } else if (action === 'reject') {
        await rejectPendingEvent(event.id)
      } else {
        await deleteApprovedEvent(event.id)
      }
      setFeedback({ variant: 'success', message: action === 'approve' ? 'Evento aprobado y publicado en la agenda.' : action === 'reject' ? 'Propuesta rechazada.' : 'Evento eliminado.' })
    } catch {
      setFeedback({ variant: 'error', message: 'No pudimos completar la operación. Revisá tu conexión y permisos e intentá nuevamente.' })
    } finally {
      lock.current = false
      setBusy('')
    }
  }

  return (
    <section className={styles.page}>
      <header className={styles.header}>
        <div><h1>Panel de administración</h1><p className={styles.subtitle}>Moderá propuestas y mantené actualizada la agenda de Villaguay.</p></div>
        <div className={styles.headerActions}>
          <Button as={Link} to="/admin/servicios" variant="secondary"><Icon icon={Store} size={18} />Panel de servicios</Button>
          <Button as={Link} to="/admin/alquileres" variant="secondary">Panel de alquileres</Button>
          <Button as={Link} to="/admin/cine" variant="secondary">Panel de cine</Button>
          <Button as={Link} to="/admin/comunidad" variant="secondary">Mascotas y perdidos</Button>
          <Button as={Link} to="/admin/avisos" variant="secondary">Avisos ciudad</Button>
          <Button as={Link} to="/admin/historia" variant="secondary">Generar historia</Button>
          <Button as={Link} to="/admin/noticias" variant="secondary">Panel de noticias</Button>
          <Button as={Link} to="/admin/destacados" variant="secondary">Panel de destacados</Button>
          <Button as={Link} to="/proponer-evento" variant="primary"><Icon icon={Plus} size={18} />Nueva propuesta</Button>
        </div>
      </header>
      <div className={styles.summary}>
        <div className={styles.statCard}><Icon icon={ClipboardList} size={24} /><p className={styles.statLabel}>Pendientes de revisión</p><p className={styles.statValue}>{pendingLoading || pendingError ? '—' : pendingEvents.length}</p></div>
        <div className={styles.statCard}><Icon icon={CheckCircle} size={24} /><p className={styles.statLabel}>Publicados en agenda</p><p className={styles.statValue}>{approvedLoading || approvedError ? '—' : approvedEvents.length}</p></div>
      </div>
      {feedback && <Alert variant={feedback.variant}>{feedback.message}</Alert>}
      <section className={styles.section}>
        <div className={styles.toolbar}>
          <div className={styles.tabs} role="group" aria-label="Estado de eventos">
            <button type="button" aria-pressed={pending} onClick={() => setView('pending')}>Pendientes ({pendingEvents.length})</button>
            <button type="button" aria-pressed={!pending} onClick={() => setView('approved')}>Publicados ({approvedEvents.length})</button>
          </div>
          {!pending && demoEvents.length > 0 && (
            <Button variant="danger" disabled={Boolean(busy)} onClick={handleDeleteAllDemo}>
              <Icon icon={Trash2} size={16} />
              {busy === 'demo-cleanup' ? 'Eliminando [DEMO]…' : `Eliminar ${demoEvents.length} [DEMO]`}
            </Button>
          )}
          <label className={styles.search}><Icon icon={Search} size={18} /><input aria-label="Buscar propuestas o eventos" type="search" placeholder="Buscar por título o lugar…" value={query} onChange={e => setQuery(e.target.value)} /></label>
        </div>
        <h2 className={styles.sectionTitle}>{pending ? 'Propuestas por revisar' : 'Eventos publicados'}</h2>
        {loading ? <p className={styles.message}>Cargando eventos...</p> : error ? <Alert variant="error">No pudimos cargar los eventos. Intentá recargar la página.</Alert> : !filtered.length ? (
          <EmptyState title={query.trim() ? 'No hay coincidencias' : pending ? 'Todo al día' : 'No hay eventos publicados'} description={query.trim() ? 'Probá otra búsqueda.' : pending ? 'Las nuevas propuestas de la comunidad aparecerán acá.' : 'Los eventos aprobados quedarán visibles en la agenda.'}>
            {query && <Button variant="secondary" onClick={() => setQuery('')}>Limpiar búsqueda</Button>}
          </EmptyState>
        ) : (
          <ul className={styles.list}>
            {filtered.map(event => <li key={event.id} className={styles.item}>
              {pending ? <AdminEventCard event={event} disabled={Boolean(busy) || approvedLoading} busy={busy === event.id} onApprove={() => perform(event, 'approve')} onReject={() => perform(event, 'reject')} /> : <AdminPublishedEventCard event={event} disabled={Boolean(busy) || pendingLoading} busy={busy === event.id} onDelete={() => perform(event, 'delete')} />}
            </li>)}
          </ul>
        )}
      </section>
    </section>
  )
}

export default Admin
