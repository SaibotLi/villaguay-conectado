import { useEffect, useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { Clapperboard, Clock, ExternalLink, Film, MapPin, Play, RefreshCw, Ticket } from 'lucide-react'
import Alert from '../../components/ui/Alert/Alert'
import Button from '../../components/ui/Button/Button'
import EmptyState from '../../components/ui/EmptyState/EmptyState'
import useDocumentTitle from '../../hooks/useDocumentTitle'
import { listCinemaMovies } from '../../services/cinemaService'
import styles from './Cinema.module.css'

function MovieCard({ movie, isUpcoming = false }) {
  const [posterFailed, setPosterFailed] = useState(false)
  const showPoster = Boolean(movie.posterUrl && !posterFailed)

  return (
    <article className={`${styles.card} ${movie.isTwoForOne ? styles.cardPromo : ''}`}>
      <div className={styles.posterWrap}>
        {showPoster ? (
          <img
            src={movie.posterUrl}
            alt={`Póster de ${movie.title}`}
            className={styles.poster}
            loading="lazy"
            decoding="async"
            onError={() => setPosterFailed(true)}
          />
        ) : (
          <div className={styles.posterPlaceholder}>
            <Film size={24} aria-hidden="true" />
            <span>Emilio Berisso</span>
          </div>
        )}
      </div>

      <div className={styles.body}>
        <div className={styles.badges}>
          {movie.isTwoForOne && (
            <span className={styles.badge2x1}>
              <Ticket size={12} aria-hidden="true" />
              2x1
            </span>
          )}
          {movie.format && <span className={styles.chip}>{movie.format}</span>}
          {movie.rating && <span className={styles.chip}>{movie.rating}</span>}
        </div>

        <h3>{movie.title}</h3>

        {movie.showtimes && (
          <div className={styles.showtimesBox}>
            <Clock size={14} aria-hidden="true" />
            <span>{movie.showtimes}</span>
          </div>
        )}

        {movie.promoNote && <p className={styles.promoNote}>{movie.promoNote}</p>}

        {movie.synopsis && <p className={styles.synopsis}>{movie.synopsis}</p>}

        {(movie.trailerUrl || movie.facebookPostUrl) && (
          <div className={styles.actions}>
            {movie.trailerUrl && (
              <Button as="a" href={movie.trailerUrl} target="_blank" rel="noopener noreferrer" variant={isUpcoming ? 'primary' : 'secondary'}>
                <Play size={14} aria-hidden="true" />
                Ver tráiler
              </Button>
            )}
            {movie.facebookPostUrl && (
              <a className={styles.inlineLink} href={movie.facebookPostUrl} target="_blank" rel="noopener noreferrer">
                Ver en Facebook
                <ExternalLink size={13} aria-hidden="true" />
              </a>
            )}
          </div>
        )}
      </div>
    </article>
  )
}

export default function Cinema() {
  useDocumentTitle('Cine Emilio Berisso · Cartelera')
  const [movies, setMovies] = useState(null)
  const [error, setError] = useState('')
  const [reloadKey, setReloadKey] = useState(0)

  useEffect(() => {
    let active = true
    listCinemaMovies().then((result) => {
      if (active) {
        setMovies(result)
        setError('')
      }
    }).catch(() => {
      if (active) {
        setError('No pudimos cargar la cartelera en este momento.')
      }
    })
    return () => { active = false }
  }, [reloadKey])

  const showing = useMemo(() => (movies || []).filter((item) => item.status === 'showing'), [movies])
  const upcoming = useMemo(() => (movies || []).filter((item) => item.status === 'upcoming'), [movies])

  return (
    <section className={styles.section} aria-labelledby="cinema-heading">
      <div className={styles.header}>
        <div>
          <h1 id="cinema-heading">Cine Emilio Berisso</h1>
          <p className={styles.subtitle}>
            Cartelera de la semana, horarios de funciones, noches 2x1 y próximos estrenos en Villaguay.
          </p>
          <span className={styles.venueRow}>
            <MapPin size={15} aria-hidden="true" />
            San Martín 540, Villaguay, Entre Ríos
          </span>
        </div>
        <Button as={Link} to="/eventos" variant="secondary">
          Ver otros eventos
        </Button>
      </div>

      {error && (
        <div className={styles.feedbackBar}>
          <Alert variant="warning">{error}</Alert>
          <Button
            variant="secondary"
            onClick={() => {
              setMovies(null)
              setError('')
              setReloadKey((current) => current + 1)
            }}
          >
            <RefreshCw size={15} aria-hidden="true" />
            Reintentar
          </Button>
        </div>
      )}

      {!error && movies === null && <p role="status" className={styles.meta}>Cargando cartelera…</p>}

      {!error && movies?.length === 0 && (
        <EmptyState
          title="Todavía no hay funciones cargadas para esta semana"
          description="Actualizamos la cartelera con las publicaciones del Cine Emilio Berisso."
        >
          <Button as={Link} to="/eventos">Explorar la agenda</Button>
        </EmptyState>
      )}

      {showing.length > 0 && (
        <section className={styles.block} aria-labelledby="showing-heading">
          <div className={styles.subHeader}>
            <h2 id="showing-heading">
              <Clapperboard size={20} aria-hidden="true" />
              En cartelera
            </h2>
          </div>
          <div className={styles.grid}>
            {showing.map((movie) => <MovieCard key={movie.id} movie={movie} />)}
          </div>
        </section>
      )}

      {upcoming.length > 0 && (
        <section className={styles.block} aria-labelledby="upcoming-heading">
          <div className={styles.subHeader}>
            <h2 id="upcoming-heading">
              <Film size={20} aria-hidden="true" />
              Próximos estrenos
            </h2>
          </div>
          <div className={styles.grid}>
            {upcoming.map((movie) => <MovieCard key={movie.id} movie={movie} isUpcoming />)}
          </div>
        </section>
      )}
    </section>
  )
}
