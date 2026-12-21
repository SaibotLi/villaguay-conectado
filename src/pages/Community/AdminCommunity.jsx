import { useEffect, useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { Check, RefreshCw, Trash2 } from 'lucide-react'
import Alert from '../../components/ui/Alert/Alert'
import Badge from '../../components/ui/Badge/Badge'
import Button from '../../components/ui/Button/Button'
import EmptyState from '../../components/ui/EmptyState/EmptyState'
import useDocumentTitle from '../../hooks/useDocumentTitle'
import { deleteCommunityPost, listCommunityPosts, setCommunityPostStatus } from '../../services/communityService'
import {
  communityCategoryLabels,
  communityStatusBadgeVariants,
  communityStatusLabels,
  formatCommunityAge,
} from '../../utils/communityUtils'
import styles from './Community.module.css'

export default function AdminCommunity() {
  useDocumentTitle('Moderar mascotas y perdidos')
  const [posts, setPosts] = useState(null)
  const [statusFilter, setStatusFilter] = useState('pending')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const [notice, setNotice] = useState('')

  async function refresh() {
    setError('')
    try {
      setPosts(await listCommunityPosts({ admin: true }))
    } catch {
      setError('No se pudo cargar el panel. Revisá las reglas de Firestore para community_posts.')
    }
  }

  useEffect(() => {
    let active = true
    listCommunityPosts({ admin: true }).then((result) => {
      if (!active) return
      setPosts(result)
      if (!result.some((item) => item.status === 'pending')) {
        setStatusFilter('approved')
      }
    }).catch(() => {
      if (active) setError('No se pudo cargar el panel. Revisá las reglas de Firestore para community_posts.')
    })
    return () => { active = false }
  }, [])

  async function mutate(action, message) {
    setBusy(true)
    setError('')
    setNotice('')
    try {
      await action()
      setNotice(message)
      setPosts(await listCommunityPosts({ admin: true }))
    } catch (cause) {
      setError(cause.code === 'permission-denied' ? 'Firestore no autorizó la operación.' : cause.message)
    } finally {
      setBusy(false)
    }
  }

  function handleDelete(post) {
    if (!window.confirm(`¿Eliminar el aviso "${post.title}"?`)) return
    void mutate(() => deleteCommunityPost(post.id), 'Aviso eliminado.')
  }

  const counts = useMemo(() => {
    const result = { pending: 0, approved: 0, resolved: 0, rejected: 0, all: 0 }
    for (const item of posts || []) {
      result.all += 1
      if (Object.hasOwn(result, item.status)) result[item.status] += 1
    }
    return result
  }, [posts])

  const filtered = useMemo(() => {
    if (!posts) return []
    if (statusFilter === 'all') return posts
    return posts.filter((item) => item.status === statusFilter)
  }, [posts, statusFilter])

  return (
    <section className={styles.section}>
      <div className={styles.header}>
        <div>
          <h1>Moderar mascotas y perdidos</h1>
          <p className={styles.subtitle}>Aprobá avisos enviados por vecinos, marcalos resueltos o eliminalos.</p>
        </div>
        <div className={styles.actions}>
          <Button variant="secondary" disabled={busy} onClick={() => void refresh()}>
            <RefreshCw size={15} aria-hidden="true" />
            Actualizar
          </Button>
          <Button as={Link} to="/comunidad" variant="ghost">Ver tablero público</Button>
        </div>
      </div>

      {error && <div className={styles.feedback}><Alert variant="error">{error}</Alert></div>}
      {notice && <div className={styles.feedback}><Alert variant="success">{notice}</Alert></div>}

      <div className={styles.filterBar} role="tablist" aria-label="Filtrar por estado">
        {[
          { key: 'pending', label: 'Pendientes', count: counts.pending },
          { key: 'approved', label: 'Publicados', count: counts.approved },
          { key: 'resolved', label: 'Resueltos', count: counts.resolved },
          { key: 'all', label: 'Todos', count: counts.all },
        ].map((tab) => (
          <button
            key={tab.key}
            type="button"
            role="tab"
            aria-selected={statusFilter === tab.key}
            className={`${styles.filterChip} ${statusFilter === tab.key ? styles.filterChipActive : ''}`}
            onClick={() => setStatusFilter(tab.key)}
          >
            {tab.label} ({posts ? tab.count : '—'})
          </button>
        ))}
      </div>

      {!posts && !error && <p role="status" className={styles.meta}>Cargando avisos…</p>}

      {posts && filtered.length === 0 && (
        <EmptyState
          title="No hay avisos en esta vista"
          description="Todo al día por acá."
        />
      )}

      {filtered.length > 0 && (
        <div className={styles.adminList}>
          {filtered.map((post) => (
            <article key={post.id} className={styles.adminCard}>
              <div className={styles.cardTop}>
                <div className={styles.actions}>
                  <Badge variant={communityStatusBadgeVariants[post.status] || 'pending'}>
                    {communityStatusLabels[post.status] || post.status}
                  </Badge>
                  <span className={styles.meta}>
                    {communityCategoryLabels[post.category] || post.category}
                  </span>
                </div>
                <span className={styles.meta}>{formatCommunityAge(post.createdAt)}</span>
              </div>

              <h3>{post.title}</h3>
              {post.description && <p className={styles.description}>{post.description}</p>}
              <p className={styles.meta}>
                {post.zone ? `Zona: ${post.zone} · ` : ''}
                Contacto: {post.contactPhone}{post.contactName ? ` (${post.contactName})` : ''}
              </p>

              <div className={styles.actions}>
                {post.status === 'pending' && (
                  <>
                    <Button disabled={busy} onClick={() => void mutate(() => setCommunityPostStatus(post.id, 'approved'), 'Aviso aprobado y publicado.')}>
                      <Check size={15} aria-hidden="true" />
                      Aprobar
                    </Button>
                    <Button variant="secondary" disabled={busy} onClick={() => void mutate(() => setCommunityPostStatus(post.id, 'rejected'), 'Aviso rechazado.')}>
                      Rechazar
                    </Button>
                  </>
                )}
                {post.status === 'approved' && (
                  <Button variant="secondary" disabled={busy} onClick={() => void mutate(() => setCommunityPostStatus(post.id, 'resolved'), 'Aviso marcado como resuelto.')}>
                    Marcar resuelto
                  </Button>
                )}
                <Button variant="ghost" disabled={busy} onClick={() => handleDelete(post)}>
                  <Trash2 size={14} aria-hidden="true" />
                  Eliminar
                </Button>
              </div>
            </article>
          ))}
        </div>
      )}
    </section>
  )
}
