import { useEffect, useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { Check, MapPin, MessageCircle, Package, PawPrint, Plus, RefreshCw, Upload, X } from 'lucide-react'
import Alert from '../../components/ui/Alert/Alert'
import Button from '../../components/ui/Button/Button'
import EmptyState from '../../components/ui/EmptyState/EmptyState'
import useAuth from '../../hooks/useAuth'
import useDocumentTitle from '../../hooks/useDocumentTitle'
import { createCommunityPost, listCommunityPosts, setCommunityPostStatus } from '../../services/communityService'
import { uploadEventImage } from '../../services/mediaService'
import {
  communityCategories,
  communityCategoryLabels,
  formatCommunityAge,
} from '../../utils/communityUtils'
import { buildWhatsAppUrl } from '../../utils/rentalUtils'
import styles from './Community.module.css'

const pillClasses = {
  'mascota-perdida': styles.pillLost,
  'mascota-encontrada': styles.pillFound,
  adopcion: styles.pillAdoption,
  objeto: styles.pillObject,
}

const blank = {
  category: 'mascota-perdida',
  title: '',
  description: '',
  zone: '',
  contactName: '',
  contactPhone: '',
  imageUrl: '',
}

function CommunityCard({ post, canResolve, onResolve, busy }) {
  const [failedPhoto, setFailedPhoto] = useState(false)
  const showPhoto = Boolean(post.imageUrl && !failedPhoto)
  const waUrl = buildWhatsAppUrl(
    post.contactPhone,
    `Hola! Vi tu aviso "${post.title}" en VillaguayConectado.`,
  )
  const isPet = post.category !== 'objeto'

  return (
    <article className={styles.card}>
      <div className={styles.media}>
        {showPhoto ? (
          <img
            src={post.imageUrl}
            alt={post.title}
            loading="lazy"
            decoding="async"
            onError={() => setFailedPhoto(true)}
          />
        ) : (
          <div className={styles.mediaPlaceholder}>
            {isPet ? <PawPrint size={28} aria-hidden="true" /> : <Package size={28} aria-hidden="true" />}
            <span>{communityCategoryLabels[post.category] || 'Comunidad'}</span>
          </div>
        )}
      </div>

      <div className={styles.body}>
        <div className={styles.cardTop}>
          <span className={`${styles.pill} ${pillClasses[post.category] || styles.pillObject}`}>
            {communityCategoryLabels[post.category] || 'Comunidad'}
          </span>
          <span className={styles.meta}>{formatCommunityAge(post.createdAt)}</span>
        </div>

        <h2>{post.title}</h2>
        {post.description && <p className={styles.description}>{post.description}</p>}

        {post.zone && (
          <span className={styles.meta}>
            <MapPin size={14} aria-hidden="true" />
            {post.zone}
          </span>
        )}

        <div className={styles.actions}>
          {waUrl && (
            <Button as="a" href={waUrl} target="_blank" rel="noopener noreferrer">
              <MessageCircle size={15} aria-hidden="true" />
              WhatsApp
            </Button>
          )}
          {canResolve && (
            <Button variant="secondary" disabled={busy} onClick={() => onResolve(post)}>
              <Check size={15} aria-hidden="true" />
              Resuelto
            </Button>
          )}
        </div>
      </div>
    </article>
  )
}

export default function Community() {
  useDocumentTitle('Mascotas y perdidos · Villaguay')
  const { user } = useAuth()
  const isAdmin = user?.role === 'admin'
  const [posts, setPosts] = useState(null)
  const [category, setCategory] = useState('all')
  const [formOpen, setFormOpen] = useState(false)
  const [values, setValues] = useState(blank)
  const [uploading, setUploading] = useState(false)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const [notice, setNotice] = useState('')
  const [reloadKey, setReloadKey] = useState(0)

  useEffect(() => {
    let active = true
    listCommunityPosts().then((result) => {
      if (active) {
        setPosts(result)
        setError('')
      }
    }).catch(() => {
      if (active) setError('No pudimos cargar los avisos en este momento.')
    })
    return () => { active = false }
  }, [reloadKey])

  const filtered = useMemo(() => {
    if (!posts) return []
    if (category === 'all') return posts
    return posts.filter((item) => item.category === category)
  }, [posts, category])

  async function handleFileUpload(event) {
    const file = event.target.files?.[0]
    event.target.value = ''
    if (!file) return
    setUploading(true)
    setError('')
    try {
      const result = await uploadEventImage(file)
      if (result?.url) {
        setValues((current) => ({ ...current, imageUrl: result.url }))
      }
    } catch (cause) {
      setError(cause.message || 'No se pudo subir la foto.')
    } finally {
      setUploading(false)
    }
  }

  async function handleSubmit(event) {
    event.preventDefault()
    if (!user) return
    setBusy(true)
    setError('')
    setNotice('')
    try {
      await createCommunityPost(values, { userUid: user.uid, isAdmin })
      setValues(blank)
      setFormOpen(false)
      setNotice(isAdmin
        ? 'Aviso publicado en el tablero.'
        : '¡Recibido! Tu aviso quedó pendiente de revisión y va a aparecer apenas se apruebe.')
      setReloadKey((current) => current + 1)
    } catch (cause) {
      setError(cause.code === 'permission-denied' ? 'No se pudo guardar el aviso.' : cause.message)
    } finally {
      setBusy(false)
    }
  }

  async function handleResolve(post) {
    if (!window.confirm(`¿Marcar "${post.title}" como resuelto? Dejará de verse en el tablero público.`)) return
    setBusy(true)
    setError('')
    try {
      await setCommunityPostStatus(post.id, 'resolved')
      setNotice('Aviso marcado como resuelto. ¡Qué buena noticia!')
      setReloadKey((current) => current + 1)
    } catch {
      setError('No pudimos actualizar el aviso.')
    } finally {
      setBusy(false)
    }
  }

  const field = (name) => ({
    value: values[name],
    onChange: (event) => setValues((current) => ({ ...current, [name]: event.target.value })),
  })

  return (
    <section className={styles.section} aria-labelledby="community-heading">
      <div className={styles.header}>
        <div>
          <h1 id="community-heading">Mascotas y perdidos</h1>
          <p className={styles.subtitle}>
            Mascotas perdidas, encontradas, en adopción y objetos extraviados en Villaguay.
          </p>
        </div>
        <div className={styles.actions}>
          {user ? (
            <Button onClick={() => setFormOpen((open) => !open)}>
              {formOpen ? <X size={16} aria-hidden="true" /> : <Plus size={16} aria-hidden="true" />}
              {formOpen ? 'Cerrar formulario' : 'Publicar aviso'}
            </Button>
          ) : (
            <Button as={Link} to="/login">Ingresar para publicar</Button>
          )}
          {isAdmin && (
            <Button as={Link} to="/admin/comunidad" variant="secondary">Moderar avisos</Button>
          )}
        </div>
      </div>

      {error && (
        <div className={styles.feedback}>
          <Alert variant="warning">{error}</Alert>
        </div>
      )}
      {notice && (
        <div className={styles.feedback}>
          <Alert variant="success">{notice}</Alert>
        </div>
      )}

      {formOpen && user && (
        <form className={styles.form} onSubmit={handleSubmit}>
          <div className={styles.subHeader}>
            <h2>Nuevo aviso</h2>
            <Button type="button" variant="ghost" onClick={() => setFormOpen(false)}>
              <X size={16} aria-hidden="true" />
              Cerrar
            </Button>
          </div>
          {!isAdmin && (
            <Alert variant="info">
              Para evitar spam, los avisos se revisan antes de publicarse. Perdidos y encontrados duran 14 días; adopciones, 30 días.
            </Alert>
          )}

          <div className={styles.formRow}>
            <label>
              Tipo de aviso
              <select {...field('category')}>
                {communityCategories.map((cat) => (
                  <option key={cat.value} value={cat.value}>{cat.label}</option>
                ))}
              </select>
            </label>
            <label>
              Barrio o zona
              <input {...field('zone')} maxLength={80} placeholder="Ej: Centro, cerca de la plaza" />
            </label>
          </div>

          <label>
            Título breve
            <input {...field('title')} required maxLength={120} placeholder="Ej: Perro mestizo marrón perdido cerca del hospital" />
          </label>

          <label>
            Descripción
            <textarea
              {...field('description')}
              rows={3}
              maxLength={800}
              placeholder="Ej: Llevaba collar rojo, responde al nombre Rocco. Muy dócil."
            />
          </label>

          <div className={styles.formRow}>
            <label>
              Tu nombre (opcional)
              <input {...field('contactName')} maxLength={80} placeholder="Ej: María" />
            </label>
            <label>
              WhatsApp / teléfono de contacto
              <input {...field('contactPhone')} required maxLength={60} placeholder="Ej: 3455 123456" />
            </label>
          </div>

          <label>
            Foto (opcional, muy recomendada)
            <div className={styles.uploadRow}>
              <input {...field('imageUrl')} type="url" maxLength={1600} placeholder="Subí una foto o pegá una URL https://" />
              <label className={styles.inlineLink}>
                <Upload size={15} aria-hidden="true" />
                <span>{uploading ? 'Subiendo…' : 'Subir foto'}</span>
                <input
                  type="file"
                  accept="image/jpeg,image/png,image/webp"
                  disabled={uploading || busy}
                  onChange={(event) => void handleFileUpload(event)}
                  style={{ display: 'none' }}
                />
              </label>
            </div>
          </label>

          <div className={styles.actions}>
            <Button type="submit" disabled={busy || uploading}>
              {isAdmin ? 'Publicar ahora' : 'Enviar a revisión'}
            </Button>
            <Button type="button" variant="ghost" onClick={() => setFormOpen(false)} disabled={busy || uploading}>
              Cancelar
            </Button>
          </div>
        </form>
      )}

      <div className={styles.filterBar} role="tablist" aria-label="Filtrar avisos">
        <button
          type="button"
          role="tab"
          aria-selected={category === 'all'}
          className={`${styles.filterChip} ${category === 'all' ? styles.filterChipActive : ''}`}
          onClick={() => setCategory('all')}
        >
          Todos ({posts ? posts.length : '—'})
        </button>
        {communityCategories.map((cat) => {
          const count = posts ? posts.filter((item) => item.category === cat.value).length : 0
          return (
            <button
              key={cat.value}
              type="button"
              role="tab"
              aria-selected={category === cat.value}
              className={`${styles.filterChip} ${category === cat.value ? styles.filterChipActive : ''}`}
              onClick={() => setCategory(cat.value)}
            >
              {cat.label} ({posts ? count : '—'})
            </button>
          )
        })}
      </div>

      {!error && posts === null && <p role="status" className={styles.meta}>Cargando avisos…</p>}

      {posts && filtered.length === 0 && (
        <EmptyState
          title="No hay avisos activos en esta categoría"
          description="Si perdiste o encontraste una mascota u objeto, o querés dar en adopción, publicalo acá."
        >
          {user ? (
            <Button onClick={() => setFormOpen(true)}>Publicar aviso</Button>
          ) : (
            <Button as={Link} to="/login">Ingresar para publicar</Button>
          )}
          {error && (
            <Button variant="secondary" onClick={() => setReloadKey((c) => c + 1)}>
              <RefreshCw size={15} aria-hidden="true" />
              Reintentar
            </Button>
          )}
        </EmptyState>
      )}

      {filtered.length > 0 && (
        <div className={styles.grid}>
          {filtered.map((post) => (
            <CommunityCard
              key={post.id}
              post={post}
              canResolve={Boolean(user && (isAdmin || post.createdBy === user.uid))}
              onResolve={handleResolve}
              busy={busy}
            />
          ))}
        </div>
      )}
    </section>
  )
}
