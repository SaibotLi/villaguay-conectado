import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { ExternalLink } from 'lucide-react'
import Button from '../../components/ui/Button/Button'
import cityCover from '../../assets/images/hero.jpg'
import { listNews } from '../../services/newsService'
import { NewsSponsor } from './PromotedBusinesses'
import starterNews from './starterNews'
import styles from './News.module.css'

const dateFormat = new Intl.DateTimeFormat('es-AR', { timeZone: 'UTC', dateStyle: 'medium' })

function NewsCard({ item, compact, lead = false }) {
  const Heading = compact ? 'h3' : 'h2'
  return (
    <article className={lead ? `${styles.card} ${styles.lead}` : styles.card}>
      {!compact && <span className={styles.category}>{item.category}</span>}
      <Heading>{item.title}</Heading>
      <p className={styles.meta}>{item.source} · <time dateTime={item.sourceDate}>{dateFormat.format(new Date(item.sourceDate))}</time></p>
      {!compact && <p>{item.summary}</p>}
      <a className={styles.source} href={item.sourceUrl} target="_blank" rel="noopener noreferrer">
        Leer en {item.source} <ExternalLink size={14} aria-hidden="true" />
      </a>
    </article>
  )
}

export default function News({ compact = false }) {
  const [items, setItems] = useState(null)
  const [failed, setFailed] = useState(false)
  useEffect(() => {
    let active = true
    listNews({ size: compact ? 3 : 30 }).then((result) => {
      if (active) setItems(result)
    }).catch(() => {
      if (active) setFailed(true)
    })
    return () => { active = false }
  }, [compact])

  const visibleItems = failed ? starterNews.slice(0, compact ? 3 : undefined) : items
  if (compact && !visibleItems?.length) return null
  const Heading = compact ? 'h2' : 'h1'

  return (
    <section className={styles.section} aria-labelledby="news-heading">
      <div className={compact ? styles.header : styles.cover}>
        {!compact && <img className={styles.coverImage} src={cityCover} alt="" width="1024" height="571" />}
        <Heading id="news-heading">{compact ? 'Últimas noticias' : 'Noticias de Villaguay'}</Heading>
        {compact && <Button as={Link} to="/noticias" variant="secondary">Ver todas las noticias</Button>}
      </div>
      {failed && (
        <p className={styles.meta}>
          Selección inicial de noticias. Para consultar las últimas publicaciones, visitá{' '}
          <a href="https://infor-villaguay.com/" target="_blank" rel="noopener noreferrer">Infor Villaguay</a>.
        </p>
      )}
      {!failed && items === null && <p role="status">Cargando noticias…</p>}
      {items?.length === 0 && <p>Todavía no hay noticias publicadas.</p>}
      {visibleItems?.length > 0 && (compact ? (
        <div className={styles.list}>
          {visibleItems.map((item) => <NewsCard key={item.id || item.sourceUrl} item={item} compact />)}
        </div>
      ) : (
        <div className={styles.newsFeed}>
          <div className={visibleItems.length > 1 || !failed ? styles.editorialTop : undefined}>
            <NewsCard item={visibleItems[0]} lead />
            {(visibleItems.length > 1 || !failed) && (
              <div className={styles.editorialSide}>
                {visibleItems[1] && <NewsCard item={visibleItems[1]} />}
                {!failed && <NewsSponsor />}
              </div>
            )}
          </div>
          {visibleItems.length > 2 && (
            <div className={styles.editorialGrid}>
              {visibleItems.slice(2).map((item) => <NewsCard key={item.id || item.sourceUrl} item={item} />)}
            </div>
          )}
        </div>
      ))}
    </section>
  )
}
