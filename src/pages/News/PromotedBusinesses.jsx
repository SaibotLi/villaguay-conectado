import { useEffect, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import { ArrowRight, Megaphone } from 'lucide-react'
import { usePublicServices } from '../../hooks/usePublicServices'
import { listPromotions, trackPromotionAction } from '../../services/promotionService'
import styles from './News.module.css'

function SponsoredCard({ item, business }) {
  const card = useRef(null)
  const counted = useRef(false)
  useEffect(() => {
    if (!card.current || typeof IntersectionObserver === 'undefined') return
    const observer = new IntersectionObserver(([entry]) => {
      if (!counted.current && entry.intersectionRatio >= 0.5 && document.visibilityState === 'visible') {
        counted.current = true
        void trackPromotionAction(item.id, 'impression')
        observer.disconnect()
      }
    }, { threshold: 0.5 })
    observer.observe(card.current)
    return () => observer.disconnect()
  }, [item.id])

  return (
    <article ref={card} className={`${styles.card} ${styles.sponsored}`} aria-label={`Espacio patrocinado: ${business.name}`}>
      <div className={styles.sponsorHeader}>
        <span className={styles.sponsorBadge}>
          <Megaphone size={13} aria-hidden="true" />
          Patrocinado
        </span>
        <span className={styles.sponsorNote}>Comercio local</span>
      </div>
      <h3>{business.name}</h3>
      {business.address && <p className={styles.meta}>{business.address}</p>}
      <Link
        className={styles.sponsorLink}
        to={`/servicios/${encodeURIComponent(business.id)}`}
        onClick={() => void trackPromotionAction(item.id, 'click')}
      >
        Ver ficha
        <ArrowRight size={14} aria-hidden="true" />
      </Link>
    </article>
  )
}

export default function PromotedBusinesses({ placement, category = '', services }) {
  const [campaigns, setCampaigns] = useState([])
  const [now, setNow] = useState(Date.now)
  const [rotation] = useState(Math.random)
  useEffect(() => {
    let active = true
    listPromotions().then((items) => { if (active) setCampaigns(items) }).catch(() => {})
    const timer = window.setInterval(() => setNow(Date.now()), 15000)
    return () => { active = false; window.clearInterval(timer) }
  }, [])

  const limit = placement === 'news' ? 1 : 2
  const eligible = campaigns.filter((item) => (
    item.placement === placement &&
    (!category || item.category === category) &&
    item.startsAt.toMillis() <= now && now < item.endsAt.toMillis()
  )).sort((first, second) => first.id.localeCompare(second.id))
  const entries = new Map(services.map((item) => [item.id, item]))
  const matching = eligible.filter((item) => entries.has(item.businessId))
  const offset = Math.floor(rotation * matching.length)
  const seen = new Set()
  const selected = [...matching.slice(offset), ...matching.slice(0, offset)].filter((item) => {
    if (seen.has(item.businessId)) return false
    seen.add(item.businessId)
    return true
  }).slice(0, limit)
  if (!selected.length) return null

  return (
    <section className={styles.promotions} aria-label="Espacio patrocinado">
      {placement === 'services' && <h2 className={styles.promotionsHeading}>Destacados</h2>}
      <div className={styles.list}>
        {selected.map((item) => <SponsoredCard key={item.id} item={item} business={entries.get(item.businessId)} />)}
      </div>
    </section>
  )
}

export function NewsSponsor() {
  const { services } = usePublicServices()
  return <PromotedBusinesses placement="news" services={services} />
}
