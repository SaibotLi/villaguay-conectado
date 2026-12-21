import { useEffect, useMemo, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import { Plus, RefreshCw, Ticket, Trash2, Upload, X } from 'lucide-react'
import Alert from '../../components/ui/Alert/Alert'
import Badge from '../../components/ui/Badge/Badge'
import Button from '../../components/ui/Button/Button'
import EmptyState from '../../components/ui/EmptyState/EmptyState'
import useDocumentTitle from '../../hooks/useDocumentTitle'
import { uploadEventImage } from '../../services/mediaService'
import {
  cinemaStatusBadgeVariants,
  cinemaStatusLabels,
  deleteCinemaMovie,
  listCinemaMovies,
  saveCinemaMovie,
  toggleCinemaTwoForOne,
  updateCinemaMovieStatus,
} from '../../services/cinemaService'
import styles from './Cinema.module.css'

const blank = {
  title: '',
  showtimes: '',
  format: '2D · Castellano',
  rating: 'ATP',
  isTwoForOne: false,
  promoNote: '',
  synopsis: '',
  posterUrl: '',
  trailerUrl: '',
  facebookPostUrl: '',
}

export default function AdminCinema() {
  useDocumentTitle('Panel de cine')
  const [movies, setMovies] = useState(null)
  const [values, setValues] = useState(blank)
  const [editorOpen, setEditorOpen] = useState(false)
  const [statusFilter, setStatusFilter] = useState('showing')
  const [uploading, setUploading] = useState(false)
  const [busy, setBusy] = useState(false)
  const [refreshing, setRefreshing] = useState(false)
  const [error, setError] = useState('')
  const [notice, setNotice] = useState('')
  const formRef = useRef(null)

  async function refresh({ showSpinner = false } = {}) {
    if (showSpinner) setRefreshing(true)
    setError('')
    try {
      setMovies(await listCinemaMovies({ admin: true }))
    } catch {
      setError('No se pudo cargar el panel de cine. Revisá las reglas de Firestore para cinema_movies.')
    } finally {
      if (showSpinner) setRefreshing(false)
    }
  }

  useEffect(() => {
    let active = true
    listCinemaMovies({ admin: true }).then((result) => {
      if (active) setMovies(result)
    }).catch(() => {
      if (active) {
        setError('No se pudo cargar el panel de cine. Revisá las reglas de Firestore para cinema_movies.')
      }
    })
    return () => { active = false }
  }, [])

  function openEditor(nextValues = blank) {
    setValues({ ...blank, ...nextValues })
    setEditorOpen(true)
    window.requestAnimationFrame(() => {
      formRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' })
    })
  }

  function closeEditor() {
    setValues(blank)
    setEditorOpen(false)
  }

  async function mutate(action, message, closeAfter = false) {
    setBusy(true)
    setError('')
    setNotice('')
    try {
      await action()
      if (closeAfter) closeEditor()
      setNotice(message)
      setMovies(await listCinemaMovies({ admin: true }))
    } catch (cause) {
      setError(cause.code === 'permission-denied' ? 'Firestore no autorizó la operación.' : cause.message)
    } finally {
      setBusy(false)
    }
  }

  async function handlePosterUpload(event) {
    const file = event.target.files?.[0]
    event.target.value = ''
    if (!file) return
    setUploading(true)
    setError('')
    try {
      const result = await uploadEventImage(file)
      if (result?.url) {
        setValues((current) => ({ ...current, posterUrl: result.url }))
      }
    } catch (cause) {
      setError(cause.message || 'No se pudo subir el póster.')
    } finally {
      setUploading(false)
    }
  }

  function handleSubmit(event) {
    event.preventDefault()
    const status = event.nativeEvent.submitter?.value === 'upcoming' ? 'upcoming' : 'showing'
    void mutate(
      () => saveCinemaMovie(values, status, values.id),
      status === 'upcoming' ? 'Estreno guardado.' : 'Película publicada en cartelera.',
      true,
    )
  }

  function handleDelete(movie) {
    if (!window.confirm(`¿Eliminar "${movie.title}"?`)) return
    void mutate(() => deleteCinemaMovie(movie.id), 'Película eliminada.', values.id === movie.id)
  }

  const counts = useMemo(() => {
    const result = { showing: 0, upcoming: 0, archived: 0, all: 0 }
    for (const movie of movies || []) {
      result.all += 1
      if (Object.hasOwn(result, movie.status)) result[movie.status] += 1
    }
    return result
  }, [movies])

  const filtered = useMemo(() => {
    if (!movies) return null
    if (statusFilter === 'all') return movies
    return movies.filter((movie) => movie.status === statusFilter)
  }, [movies, statusFilter])

  const field = (name) => ({
    value: values[name],
    onChange: (event) => setValues((current) => ({ ...current, [name]: event.target.value })),
  })

  return (
    <section className={styles.section}>
      <div className={styles.header}>
        <div>
          <h1>Panel de Cine Emilio Berisso</h1>
          <p className={styles.subtitle}>Cargá funciones de la semana, próximos estrenos y destacá noches 2x1.</p>
        </div>
        <div className={styles.actions}>
          <Button variant="secondary" disabled={busy || refreshing} onClick={() => void refresh({ showSpinner: true })}>
            <RefreshCw size={15} aria-hidden="true" />
            {refreshing ? 'Actualizando…' : 'Actualizar'}
          </Button>
          <Button onClick={() => openEditor(blank)}>
            <Plus size={15} aria-hidden="true" />
            Agregar película
          </Button>
          <Button as={Link} to="/cine" variant="ghost">Ver cartelera</Button>
        </div>
      </div>

      {error && <div className={styles.feedbackBanner}><Alert variant="error">{error}</Alert></div>}
      {notice && <div className={styles.feedbackBanner}><Alert variant="success">{notice}</Alert></div>}

      <div className={styles.kpiGrid} aria-label="Resumen de cartelera">
        <button type="button" className={styles.kpiCard} onClick={() => setStatusFilter('showing')}>
          <span className={styles.kpiLabel}>En cartelera</span>
          <strong className={styles.kpiValue}>{movies ? counts.showing : '—'}</strong>
        </button>
        <button type="button" className={styles.kpiCard} onClick={() => setStatusFilter('upcoming')}>
          <span className={styles.kpiLabel}>Próximos estrenos</span>
          <strong className={styles.kpiValue}>{movies ? counts.upcoming : '—'}</strong>
        </button>
        <button type="button" className={styles.kpiCard} onClick={() => setStatusFilter('archived')}>
          <span className={styles.kpiLabel}>Archivadas</span>
          <strong className={styles.kpiValue}>{movies ? counts.archived : '—'}</strong>
        </button>
      </div>

      {editorOpen && (
        <form ref={formRef} className={styles.form} onSubmit={handleSubmit}>
          <div className={styles.subHeader}>
            <h2>{values.id ? 'Editar película' : 'Nueva película'}</h2>
            <Button type="button" variant="ghost" onClick={closeEditor} disabled={busy || uploading}>
              <X size={16} aria-hidden="true" />
              Cerrar
            </Button>
          </div>

          <label>
            Título
            <input {...field('title')} required maxLength={140} placeholder="Ej: Intensamente 2" />
          </label>

          <label>
            Días y horarios (o fecha de estreno)
            <input {...field('showtimes')} maxLength={240} placeholder="Ej: Jue a Dom · 20:00 y 22:30" />
          </label>

          <div className={styles.formRow}>
            <label>
              Formato / idioma
              <input {...field('format')} maxLength={60} placeholder="Ej: 2D · Castellano / 3D Subtitulada" />
            </label>
            <label>
              Clasificación
              <select {...field('rating')}>
                <option value="ATP">ATP</option>
                <option value="+13">+13</option>
                <option value="+16">+16</option>
                <option value="+18">+18</option>
              </select>
            </label>
          </div>

          <label className={styles.checkboxRow}>
            <input
              type="checkbox"
              checked={Boolean(values.isTwoForOne)}
              onChange={(event) => setValues((current) => ({ ...current, isTwoForOne: event.target.checked }))}
            />
            <span>Destacar con etiqueta <strong>2x1</strong></span>
          </label>

          <label>
            Nota de promoción o entrada (opcional)
            <input {...field('promoNote')} maxLength={140} placeholder="Ej: 2x1 miércoles y jueves · Entrada $..." />
          </label>

          <label>
            Sinopsis breve (opcional)
            <textarea {...field('synopsis')} rows={3} maxLength={800} />
          </label>

          <label>
            Póster (opcional)
            <div className={styles.uploadRow}>
              <input {...field('posterUrl')} type="url" maxLength={1600} placeholder="Pegá una URL https:// o subí imagen" />
              <label className={styles.inlineLink} style={{ cursor: 'pointer' }}>
                <Upload size={15} aria-hidden="true" />
                <span>{uploading ? 'Subiendo…' : 'Subir póster'}</span>
                <input
                  type="file"
                  accept="image/jpeg,image/png,image/webp"
                  disabled={uploading || busy}
                  onChange={(event) => void handlePosterUpload(event)}
                  style={{ display: 'none' }}
                />
              </label>
            </div>
          </label>

          <div className={styles.formRow}>
            <label>
              Tráiler YouTube (opcional)
              <input {...field('trailerUrl')} type="url" maxLength={1600} placeholder="https://youtube.com/..." />
            </label>
            <label>
              Publicación de Facebook del cine (opcional)
              <input {...field('facebookPostUrl')} type="url" maxLength={1600} placeholder="https://facebook.com/..." />
            </label>
          </div>

          <div className={styles.actions}>
            <Button type="submit" value="showing" disabled={busy || uploading}>
              Publicar en cartelera
            </Button>
            <Button type="submit" value="upcoming" variant="secondary" disabled={busy || uploading}>
              Guardar como estreno
            </Button>
            <Button type="button" variant="ghost" onClick={closeEditor} disabled={busy || uploading}>
              Cancelar
            </Button>
          </div>
        </form>
      )}

      <div className={styles.filterBar} role="tablist" aria-label="Filtrar películas por estado">
        {[
          { key: 'showing', label: 'En cartelera', count: counts.showing },
          { key: 'upcoming', label: 'Próximos estrenos', count: counts.upcoming },
          { key: 'archived', label: 'Archivadas', count: counts.archived },
          { key: 'all', label: 'Todas', count: counts.all },
        ].map((tab) => (
          <button
            key={tab.key}
            type="button"
            role="tab"
            aria-selected={statusFilter === tab.key}
            className={`${styles.filterChip} ${statusFilter === tab.key ? styles.filterChipActive : ''}`}
            onClick={() => setStatusFilter(tab.key)}
          >
            {tab.label} ({movies ? tab.count : '—'})
          </button>
        ))}
      </div>

      {!movies && !error && <p role="status" className={styles.meta}>Cargando películas…</p>}

      {filtered?.length === 0 && (
        <EmptyState
          title="No hay películas en esta vista"
          description="Agregá las funciones de esta semana copiándolas del Facebook del Cine Emilio Berisso."
        >
          <Button onClick={() => openEditor(blank)}>
            <Plus size={15} aria-hidden="true" />
            Agregar película
          </Button>
        </EmptyState>
      )}

      {filtered?.length > 0 && (
        <div className={styles.adminList}>
          {filtered.map((movie) => (
            <article className={styles.adminCard} key={movie.id}>
              <div className={styles.adminCardTop}>
                <div className={styles.badges}>
                  <Badge variant={cinemaStatusBadgeVariants[movie.status] || 'pending'}>
                    {cinemaStatusLabels[movie.status] || movie.status}
                  </Badge>
                  {movie.isTwoForOne && (
                    <span className={styles.badge2x1}>
                      <Ticket size={12} aria-hidden="true" />
                      2x1
                    </span>
                  )}
                  {movie.format && <span className={styles.chip}>{movie.format}</span>}
                </div>
                {movie.showtimes && <span className={styles.meta}>{movie.showtimes}</span>}
              </div>

              <h3>{movie.title}</h3>

              <div className={styles.actions}>
                {movie.status !== 'showing' && (
                  <Button
                    disabled={busy}
                    onClick={() => void mutate(() => updateCinemaMovieStatus(movie.id, 'showing'), 'Pasada a cartelera.')}
                  >
                    Pasar a cartelera
                  </Button>
                )}
                <Button
                  variant="secondary"
                  disabled={busy}
                  onClick={() => void mutate(
                    () => toggleCinemaTwoForOne(movie.id, !movie.isTwoForOne),
                    movie.isTwoForOne ? 'Etiqueta 2x1 quitada.' : 'Destacada con 2x1.',
                  )}
                >
                  <Ticket size={14} aria-hidden="true" />
                  {movie.isTwoForOne ? 'Quitar 2x1' : 'Marcar 2x1'}
                </Button>
                <Button variant="secondary" disabled={busy} onClick={() => openEditor(movie)}>
                  Editar
                </Button>
                {movie.status !== 'archived' && (
                  <Button
                    variant="ghost"
                    disabled={busy}
                    onClick={() => void mutate(() => updateCinemaMovieStatus(movie.id, 'archived'), 'Película archivada.')}
                  >
                    Archivar
                  </Button>
                )}
                <Button variant="ghost" disabled={busy} onClick={() => handleDelete(movie)}>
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
