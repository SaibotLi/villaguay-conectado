import { lazy, Suspense, useEffect, useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { ExternalLink, RefreshCw } from 'lucide-react'
import Alert from '../../components/ui/Alert/Alert'
import Button from '../../components/ui/Button/Button'
import EmptyState from '../../components/ui/EmptyState/EmptyState'
import cityCover from '../../assets/images/hero.webp'
import { listNews } from '../../services/newsService'
import starterNews from './starterNews'
import styles from './News.module.css'

const NewsSponsor = lazy(() => import('./PromotedBusinesses').then(({ NewsSponsor }) => ({ default: NewsSponsor })))

const dateFormat = new Intl.DateTimeFormat('es-AR', { timeZone: 'UTC', dateStyle: 'medium' })
const localDate = new Intl.DateTimeFormat('sv-SE', { timeZone: 'America/Argentina/Buenos_Aires' })
const photoFiles = [
  'WhatsApp-Image-2026-12-19-at-10.30.55-768x1018.jpeg',
  'WhatsApp-Image-2026-12-19-at-09.15.52-1-768x1021.jpeg',
  'fravega-768x462.jpg',
  'IMG-20261217-WA0188-768x1000.jpg',
  'IMG-20261217-WA0187-1024x444.jpg',
]
const articleKey = (url) => (url || '').replace(/\/$/, '')
const sourcePhotos = new Map(starterNews.map((item, index) => [
  articleKey(item.sourceUrl),
  `https://infor-villaguay.com/wp-content/uploads/2026/12/${photoFiles[index]}`,
]))

function formatSourceDate(value) {
  if (!value) return ''
  const parsed = new Date(value)
  if (Number.isNaN(parsed.getTime())) return value
  return dateFormat.format(parsed)
}

function NewsCard({ item, compact, lead = false }) {
  const Heading = compact ? 'h3' : 'h2'
  const photo = item.imageUrl || sourcePhotos.get(articleKey(item.sourceUrl))
  const [failedPhoto, setFailedPhoto] = useState(null)
  const showPhoto = Boolean(photo && photo !== failedPhoto)
  const formattedDate = formatSourceDate(item.sourceDate)
  const cardClasses = [
    styles.card,
    styles.cardLink,
    lead ? styles.lead : '',
    !compact && !showPhoto ? styles.cardTextOnly : '',
  ].filter(Boolean).join(' ')

  return (
    <a
      className={cardClasses}
      href={item.sourceUrl}
      target="_blank"
      rel="noopener noreferrer"
    >
      {showPhoto && (
        <div className={lead ? `${styles.mediaFrame} ${styles.leadMedia}` : styles.mediaFrame}>
          <img
            src={photo}
            alt=""
            width="640"
            height="360"
            loading={lead ? 'eager' : 'lazy'}
            decoding="async"
            referrerPolicy="no-referrer"
            className={styles.articleImage}
            onError={() => setFailedPhoto(photo)}
          />
        </div>
      )}
      <div className={styles.cardBody}>
        {!compact && (
          <div className={styles.cardLabels}>
            {lead && <span className={styles.leadLabel}>Principal</span>}
            {item.category && <span className={styles.category}>{item.category}</span>}
          </div>
        )}
        <Heading className={styles.cardTitleText}>{item.title}</Heading>
        <p className={styles.sourceRow}>
          <span className={styles.sourceName}>{item.source}</span>
          {formattedDate && (
            <>
              <span className={styles.metaDot} aria-hidden="true">·</span>
              <time dateTime={item.sourceDate}>{formattedDate}</time>
            </>
          )}
        </p>
        {!compact && item.summary && <p className={lead ? styles.leadSummary : styles.cardSummary}>{item.summary}</p>}
        <span className={styles.source}>
          Leer en {item.source} <ExternalLink size={14} aria-hidden="true" />
        </span>
      </div>
    </a>
  )
}

function NewsSkeleton() {
  return (
    <div className={styles.newsFeed} role="status" aria-label="Cargando noticias">
      <div className={styles.editorialTop}>
        <div className={`${styles.skeletonCard} ${styles.skeletonLead}`}>
          <div className={`${styles.skeletonBlock} ${styles.skeletonMedia}`} />
          <div className={`${styles.skeletonBlock} ${styles.skeletonPill}`} />
          <div className={`${styles.skeletonBlock} ${styles.skeletonTitleLg}`} />
          <div className={`${styles.skeletonBlock} ${styles.skeletonLine}`} />
          <div className={`${styles.skeletonBlock} ${styles.skeletonLineShort}`} />
        </div>
        <div className={styles.editorialSide}>
          <div className={styles.skeletonCard}>
            <div className={`${styles.skeletonBlock} ${styles.skeletonMedia}`} />
            <div className={`${styles.skeletonBlock} ${styles.skeletonPill}`} />
            <div className={`${styles.skeletonBlock} ${styles.skeletonTitle}`} />
            <div className={`${styles.skeletonBlock} ${styles.skeletonLine}`} />
          </div>
        </div>
      </div>
      <div className={styles.editorialGrid}>
        {[0, 1, 2].map((index) => (
          <div className={styles.skeletonCard} key={index}>
            <div className={`${styles.skeletonBlock} ${styles.skeletonPill}`} />
            <div className={`${styles.skeletonBlock} ${styles.skeletonTitle}`} />
            <div className={`${styles.skeletonBlock} ${styles.skeletonLine}`} />
            <div className={`${styles.skeletonBlock} ${styles.skeletonLineShort}`} />
          </div>
        ))}
      </div>
      <span className={styles.srOnly}>Cargando noticias…</span>
    </div>
  )
}

export default function News({ compact = false }) {
  const [items, setItems] = useState(null)
  const [failed, setFailed] = useState(false)
  const [reloadKey, setReloadKey] = useState(0)
  const [selectedSource, setSelectedSource] = useState('all')
  const [today] = useState(() => localDate.format(new Date()))

  useEffect(() => {
    let active = true
    listNews({ size: compact ? 3 : 30 }).then((result) => {
      if (active) {
        setItems(result)
        setFailed(false)
      }
    }).catch(() => {
      if (active) setFailed(true)
    })
    return () => { active = false }
  }, [compact, reloadKey])

  const visibleItems = failed ? starterNews.slice(0, compact ? 3 : undefined) : items

  const sourceOptions = useMemo(() => {
    if (compact || !visibleItems?.length) return []
    const counts = new Map()
    for (const item of visibleItems) {
      if (!item.source) continue
      counts.set(item.source, (counts.get(item.source) || 0) + 1)
    }
    return [...counts.entries()].map(([name, count]) => ({ name, count }))
  }, [compact, visibleItems])

  const activeSource = sourceOptions.some((option) => option.name === selectedSource) ? selectedSource : 'all'

  const displayedItems = useMemo(() => {
    if (!visibleItems) return null
    if (activeSource === 'all') return visibleItems
    return visibleItems.filter((item) => item.source === activeSource)
  }, [visibleItems, activeSource])

  const latestDate = visibleItems?.[0]?.sourceDate
  const parsedLatest = latestDate ? Date.parse(latestDate) : Number.NaN
  const stale = !Number.isNaN(parsedLatest) && Date.parse(today) - parsedLatest >= 3 * 86400000
  if (compact && !visibleItems?.length) return null
  const Heading = compact ? 'h2' : 'h1'

  const handleRetry = () => {
    setItems(null)
    setFailed(false)
    setReloadKey((current) => current + 1)
  }

  return (
    <section className={styles.section} aria-labelledby="news-heading">
      <div className={compact ? styles.header : styles.cover}>
        {!compact && <img className={styles.coverImage} src={cityCover} alt="" width="1024" height="571" />}
        <div className={compact ? undefined : styles.coverContent}>
          <Heading id="news-heading">{compact ? 'Últimas noticias' : 'Noticias de Villaguay'}</Heading>
          {!compact && (
            <p className={styles.coverSubtitle}>Novedades locales con enlace directo al medio original.</p>
          )}
        </div>
        {compact && <Button as={Link} to="/noticias" variant="secondary">Ver todas las noticias</Button>}
      </div>

      {failed && (
        <div className={styles.feedbackBar}>
          <Alert variant="warning">
            No pudimos actualizar las noticias en vivo. Mostramos la selección inicial; también podés consultar{' '}
            <a href="https://infor-villaguay.com/" target="_blank" rel="noopener noreferrer">Infor Villaguay</a>.
          </Alert>
          {!compact && (
            <Button variant="secondary" onClick={handleRetry}>
              <RefreshCw size={15} aria-hidden="true" />
              Reintentar
            </Button>
          )}
        </div>
      )}

      {!compact && !failed && stale && latestDate && (
        <div className={styles.feedbackBanner}>
          <Alert variant="info">
            Sin novedades recientes. Última publicación cargada:{' '}
            <time dateTime={latestDate}>{formatSourceDate(latestDate)}</time>.
          </Alert>
        </div>
      )}

      {!compact && sourceOptions.length >= 2 && (
        <div className={styles.filterBar} role="tablist" aria-label="Filtrar por fuente">
          <button
            type="button"
            role="tab"
            aria-selected={activeSource === 'all'}
            className={`${styles.filterChip} ${activeSource === 'all' ? styles.filterChipActive : ''}`}
            onClick={() => setSelectedSource('all')}
          >
            Todas <span className={styles.filterCount}>{visibleItems.length}</span>
          </button>
          {sourceOptions.map(({ name, count }) => (
            <button
              key={name}
              type="button"
              role="tab"
              aria-selected={activeSource === name}
              className={`${styles.filterChip} ${activeSource === name ? styles.filterChipActive : ''}`}
              onClick={() => setSelectedSource(name)}
            >
              {name} <span className={styles.filterCount}>{count}</span>
            </button>
          ))}
        </div>
      )}

      {!failed && items === null && (compact ? <p role="status">Cargando noticias…</p> : <NewsSkeleton />)}

      {!failed && items?.length === 0 && (
        <EmptyState
          title="Todavía no hay noticias publicadas"
          description="Cuando haya novedades confirmadas de Villaguay, van a aparecer acá."
        />
      )}

      {displayedItems?.length > 0 && (compact ? (
        <div className={styles.list}>
          {displayedItems.map((item) => <NewsCard key={item.id || item.sourceUrl} item={item} compact />)}
        </div>
      ) : (
        <div className={styles.newsFeed}>
          <div className={displayedItems.length > 1 || !failed ? styles.editorialTop : undefined}>
            <NewsCard item={displayedItems[0]} lead />
            {(displayedItems.length > 1 || !failed) && (
              <div className={styles.editorialSide}>
                {displayedItems[1] && <NewsCard item={displayedItems[1]} />}
                {!failed && <Suspense fallback={null}><NewsSponsor /></Suspense>}
              </div>
            )}
          </div>
          {displayedItems.length > 2 && (
            <div className={styles.editorialGrid}>
              {displayedItems.slice(2).map((item) => <NewsCard key={item.id || item.sourceUrl} item={item} />)}
            </div>
          )}
        </div>
      ))}
    </section>
  )
}
