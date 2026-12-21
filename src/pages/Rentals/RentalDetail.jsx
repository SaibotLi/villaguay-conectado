import { useEffect, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import {
  ArrowLeft,
  BedDouble,
  Check,
  ChevronLeft,
  ChevronRight,
  Copy,
  Home,
  MapPin,
  MessageCircle,
  Store,
} from 'lucide-react'
import Alert from '../../components/ui/Alert/Alert'
import Button from '../../components/ui/Button/Button'
import EmptyState from '../../components/ui/EmptyState/EmptyState'
import useDocumentTitle from '../../hooks/useDocumentTitle'
import { getRental } from '../../services/rentalService'
import {
  buildWhatsAppUrl,
  formatBedrooms,
  formatExpenses,
  formatRentalPrice,
  formatVerificationLabel,
  rentalPropertyTypeLabels,
} from '../../utils/rentalUtils'
import styles from './Rentals.module.css'

export default function RentalDetail() {
  const { id } = useParams()
  const [result, setResult] = useState({ id: null, item: null, error: '' })
  const [activeIndex, setActiveIndex] = useState(0)
  const [copied, setCopied] = useState(false)

  const loading = result.id !== id
  const item = loading ? null : result.item
  const error = loading ? '' : result.error

  useDocumentTitle(item ? `${item.title} · Alquileres` : 'Detalle de alquiler')

  useEffect(() => {
    let active = true
    getRental(id).then((fetched) => {
      if (!active) return
      setActiveIndex(0)
      setResult({
        id,
        item: fetched && fetched.status === 'available' ? fetched : null,
        error: '',
      })
    }).catch(() => {
      if (!active) return
      setResult({
        id,
        item: null,
        error: 'No pudimos cargar esta propiedad. Es posible que ya no esté disponible.',
      })
    })
    return () => { active = false }
  }, [id])

  async function handleCopyLink() {
    try {
      await navigator.clipboard.writeText(window.location.href)
      setCopied(true)
      window.setTimeout(() => setCopied(false), 2200)
    } catch {
      setCopied(false)
    }
  }

  if (loading) {
    return (
      <section className={styles.section}>
        <p role="status" className={styles.meta}>Cargando propiedad…</p>
      </section>
    )
  }

  if (error) {
    return (
      <section className={styles.section}>
        <Link to="/alquileres" className={styles.backLink}>
          <ArrowLeft size={16} aria-hidden="true" />
          Volver a alquileres
        </Link>
        <Alert variant="warning">{error}</Alert>
      </section>
    )
  }

  if (!item) {
    return (
      <section className={styles.section}>
        <EmptyState
          title="Esta propiedad ya no está disponible"
          description="Puede haberse alquilado o retirado. Mirá otras opciones disponibles en Villaguay."
        >
          <Button as={Link} to="/alquileres">Ver alquileres disponibles</Button>
        </EmptyState>
      </section>
    )
  }

  const images = Array.isArray(item.imageUrls) ? item.imageUrls.slice(0, 3) : []
  const safeIndex = images.length ? activeIndex % images.length : 0
  const bedroomsText = formatBedrooms(item.bedrooms, item.propertyType)
  const expensesText = formatExpenses(item.expenses, item.currency)
  const whatsAppUrl = buildWhatsAppUrl(
    item.contactPhone,
    `Hola! Vi "${item.title}" en VillaguayConectado (${window.location.href}) y quería consultar disponibilidad.`,
  )

  return (
    <section className={styles.section}>
      <Link to="/alquileres" className={styles.backLink}>
        <ArrowLeft size={16} aria-hidden="true" />
        Volver a alquileres
      </Link>

      <div className={styles.detailLayout}>
        <div className={styles.detailMain}>
          <div className={styles.galleryCard}>
            <div className={styles.galleryStage}>
              {images.length > 0 ? (
                <img
                  src={images[safeIndex]}
                  alt={`${item.title} — foto ${safeIndex + 1} de ${images.length}`}
                  className={styles.galleryImage}
                />
              ) : (
                <div className={styles.mediaPlaceholder}>
                  <Home size={42} aria-hidden="true" />
                  <span>{rentalPropertyTypeLabels[item.propertyType] || 'Propiedad sin fotos'}</span>
                </div>
              )}

              {images.length > 1 && (
                <>
                  <button
                    type="button"
                    className={`${styles.galleryNav} ${styles.galleryPrev}`}
                    onClick={() => setActiveIndex((current) => (current - 1 + images.length) % images.length)}
                    aria-label="Foto anterior"
                  >
                    <ChevronLeft size={20} aria-hidden="true" />
                  </button>
                  <button
                    type="button"
                    className={`${styles.galleryNav} ${styles.galleryNext}`}
                    onClick={() => setActiveIndex((current) => (current + 1) % images.length)}
                    aria-label="Foto siguiente"
                  >
                    <ChevronRight size={20} aria-hidden="true" />
                  </button>
                </>
              )}
            </div>

            {images.length > 1 && (
              <div className={styles.thumbsRow} role="tablist" aria-label="Fotos de la propiedad">
                {images.map((url, index) => (
                  <button
                    key={url}
                    type="button"
                    role="tab"
                    aria-selected={index === safeIndex}
                    className={`${styles.thumbButton} ${index === safeIndex ? styles.thumbButtonActive : ''}`}
                    onClick={() => setActiveIndex(index)}
                  >
                    <img src={url} alt={`Miniatura ${index + 1}`} />
                  </button>
                ))}
              </div>
            )}
          </div>

          <article className={styles.infoCard}>
            <div className={styles.cardTopRow}>
              <span className={styles.typePill}>
                {rentalPropertyTypeLabels[item.propertyType] || 'Alquiler'}
              </span>
              <span className={styles.verifiedText}>{formatVerificationLabel(item.verifiedAt)}</span>
            </div>

            <div>
              <div className={styles.detailPrice}>{formatRentalPrice(item.price, item.currency)}</div>
              {expensesText && <p className={styles.expenses}>{expensesText}</p>}
            </div>

            <h1 className={styles.detailTitle}>{item.title}</h1>

            <div className={styles.metaRow}>
              {item.zone && (
                <span className={styles.metaItem}>
                  <MapPin size={15} aria-hidden="true" />
                  {item.zone}
                  {item.addressLabel ? ` · ${item.addressLabel}` : ''}
                </span>
              )}
              {bedroomsText && (
                <span className={styles.metaItem}>
                  <BedDouble size={15} aria-hidden="true" />
                  {bedroomsText}
                </span>
              )}
            </div>

            {item.description && (
              <p className={styles.detailDescription}>{item.description}</p>
            )}
          </article>
        </div>

        <aside className={styles.contactCard} aria-label="Contacto de la propiedad">
          <h2>Consultar disponibilidad</h2>
          <p className={styles.meta}>
            {item.agencyName ? `Publicado con ${item.agencyName}` : 'Contacto verificado'}
          </p>

          <div className={styles.contactActions}>
            {whatsAppUrl && (
              <Button as="a" href={whatsAppUrl} target="_blank" rel="noopener noreferrer">
                <MessageCircle size={16} aria-hidden="true" />
                Consultar por WhatsApp
              </Button>
            )}
            {item.businessId && (
              <Button as={Link} to={`/servicios/${encodeURIComponent(item.businessId)}`} variant="secondary">
                <Store size={16} aria-hidden="true" />
                Ver ficha de la inmobiliaria
              </Button>
            )}
            <Button type="button" variant="ghost" onClick={() => void handleCopyLink()}>
              {copied ? <Check size={16} aria-hidden="true" /> : <Copy size={16} aria-hidden="true" />}
              {copied ? 'Enlace copiado' : 'Copiar enlace'}
            </Button>
          </div>

          <p className={styles.safetyNote}>
            VillaguayConectado conecta vecinos con inmobiliarias locales y no intermedia en pagos, reservas ni contratos.
          </p>
        </aside>
      </div>
    </section>
  )
}
