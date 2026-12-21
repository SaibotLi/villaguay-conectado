import { useEffect, useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { BedDouble, Camera, Home, MapPin, MessageCircle, RefreshCw } from 'lucide-react'
import Alert from '../../components/ui/Alert/Alert'
import Button from '../../components/ui/Button/Button'
import EmptyState from '../../components/ui/EmptyState/EmptyState'
import useDocumentTitle from '../../hooks/useDocumentTitle'
import { listRentals } from '../../services/rentalService'
import {
  buildWhatsAppUrl,
  filterAndSortRentals,
  formatBedrooms,
  formatExpenses,
  formatRentalPrice,
  formatVerificationLabel,
  rentalPropertyTypeLabels,
  rentalPropertyTypes,
} from '../../utils/rentalUtils'
import styles from './Rentals.module.css'

const initialFilters = {
  query: '',
  propertyType: 'all',
  bedrooms: 'all',
  zone: 'all',
  maxPrice: '',
  sort: 'recent',
}

function RentalCard({ item }) {
  const [failedCover, setFailedCover] = useState(false)
  const coverUrl = !failedCover ? item.imageUrls?.[0] : ''
  const photoCount = item.imageUrls?.length || 0
  const bedroomsText = formatBedrooms(item.bedrooms, item.propertyType)
  const expensesText = formatExpenses(item.expenses, item.currency)
  const whatsAppUrl = buildWhatsAppUrl(
    item.contactPhone,
    `Hola! Vi "${item.title}" en VillaguayConectado y quería consultar disponibilidad.`,
  )

  return (
    <article className={styles.card}>
      <Link to={`/alquileres/${encodeURIComponent(item.id)}`} className={styles.mediaLink}>
        {coverUrl ? (
          <img
            src={coverUrl}
            alt={item.title}
            className={styles.mediaImage}
            loading="lazy"
            decoding="async"
            onError={() => setFailedCover(true)}
          />
        ) : (
          <div className={styles.mediaPlaceholder}>
            <Home size={28} aria-hidden="true" />
            <span>{rentalPropertyTypeLabels[item.propertyType] || 'Propiedad'}</span>
          </div>
        )}
        {photoCount > 1 && (
          <span className={styles.photoCountBadge}>
            <Camera size={12} aria-hidden="true" />
            {photoCount} fotos
          </span>
        )}
      </Link>

      <div className={styles.cardBody}>
        <div className={styles.cardTopRow}>
          <span className={styles.typePill}>{rentalPropertyTypeLabels[item.propertyType] || 'Alquiler'}</span>
          <span className={styles.verifiedText}>{formatVerificationLabel(item.verifiedAt)}</span>
        </div>

        <div className={styles.priceBlock}>
          <span className={styles.price}>{formatRentalPrice(item.price, item.currency)}</span>
          {expensesText && <span className={styles.expenses}>{expensesText}</span>}
        </div>

        <h2 className={styles.cardTitle}>
          <Link to={`/alquileres/${encodeURIComponent(item.id)}`}>{item.title}</Link>
        </h2>

        <div className={styles.metaRow}>
          {item.zone && (
            <span className={styles.metaItem}>
              <MapPin size={14} aria-hidden="true" />
              {item.zone}
            </span>
          )}
          {bedroomsText && (
            <span className={styles.metaItem}>
              <BedDouble size={14} aria-hidden="true" />
              {bedroomsText}
            </span>
          )}
        </div>

        {item.agencyName && <span className={styles.agencyName}>{item.agencyName}</span>}

        <div className={styles.cardActions}>
          <Button as={Link} to={`/alquileres/${encodeURIComponent(item.id)}`} variant="secondary">
            Ver detalle
          </Button>
          {whatsAppUrl && (
            <Button
              as="a"
              href={whatsAppUrl}
              target="_blank"
              rel="noopener noreferrer"
              aria-label={`Consultar por WhatsApp sobre ${item.title}`}
            >
              <MessageCircle size={16} aria-hidden="true" />
              WhatsApp
            </Button>
          )}
        </div>
      </div>
    </article>
  )
}

function RentalsSkeleton() {
  return (
    <div className={styles.grid} role="status" aria-label="Cargando alquileres">
      {[0, 1, 2].map((index) => (
        <div className={styles.skeletonCard} key={index}>
          <div className={`${styles.skeletonBlock} ${styles.skeletonMedia}`} />
          <div className={`${styles.skeletonBlock} ${styles.skeletonShort}`} />
          <div className={`${styles.skeletonBlock} ${styles.skeletonLine}`} />
          <div className={`${styles.skeletonBlock} ${styles.skeletonShort}`} />
        </div>
      ))}
    </div>
  )
}

export default function Rentals() {
  useDocumentTitle('Alquileres en Villaguay')
  const [items, setItems] = useState(null)
  const [error, setError] = useState('')
  const [reloadKey, setReloadKey] = useState(0)
  const [filters, setFilters] = useState(initialFilters)

  useEffect(() => {
    let active = true
    listRentals().then((result) => {
      if (active) {
        setItems(result)
        setError('')
      }
    }).catch(() => {
      if (active) {
        setError('No pudimos cargar los alquileres en este momento. Verificá tu conexión o intentá más tarde.')
      }
    })
    return () => { active = false }
  }, [reloadKey])

  const zoneOptions = useMemo(() => {
    const zones = new Set()
    for (const item of items || []) {
      const value = (item.zone || '').trim()
      if (value) zones.add(value)
    }
    return [...zones].sort((a, b) => a.localeCompare(b, 'es-AR'))
  }, [items])

  const filteredItems = useMemo(
    () => (items ? filterAndSortRentals(items, filters) : []),
    [items, filters],
  )

  const hasActiveFilters = Object.entries(filters).some(
    ([key, value]) => key !== 'sort' && value !== initialFilters[key],
  )

  const updateFilter = (key) => (event) => {
    setFilters((current) => ({ ...current, [key]: event.target.value }))
  }

  return (
    <section className={styles.section} aria-labelledby="rentals-heading">
      <div className={styles.header}>
        <div>
          <h1 id="rentals-heading">Alquileres en Villaguay</h1>
          <p className={styles.subtitle}>
            Propiedades disponibles verificadas con inmobiliarias locales y contacto directo.
          </p>
        </div>
        <Button as={Link} to="/contacto?motivo=alquiler" variant="secondary">
          Publicar propiedad
        </Button>
      </div>

      {error && (
        <div className={styles.feedbackBar}>
          <Alert variant="warning">{error}</Alert>
          <Button
            variant="secondary"
            onClick={() => {
              setItems(null)
              setError('')
              setReloadKey((current) => current + 1)
            }}
          >
            <RefreshCw size={15} aria-hidden="true" />
            Reintentar
          </Button>
        </div>
      )}

      {items?.length > 0 && (
        <div className={styles.filtersCard} aria-label="Filtrar alquileres">
          <div className={styles.filtersGrid}>
            <label className={styles.filterField}>
              Buscar
              <input
                type="search"
                value={filters.query}
                onChange={updateFilter('query')}
                placeholder="Zona, título o inmobiliaria"
              />
            </label>
            <label className={styles.filterField}>
              Tipo
              <select value={filters.propertyType} onChange={updateFilter('propertyType')}>
                <option value="all">Todos</option>
                {rentalPropertyTypes.map((type) => (
                  <option key={type.value} value={type.value}>{type.label}</option>
                ))}
              </select>
            </label>
            <label className={styles.filterField}>
              Dormitorios
              <select value={filters.bedrooms} onChange={updateFilter('bedrooms')}>
                <option value="all">Cualquiera</option>
                <option value="0">Monoambiente</option>
                <option value="1">1 dormitorio</option>
                <option value="2">2 dormitorios</option>
                <option value="3+">3 o más</option>
              </select>
            </label>
            <label className={styles.filterField}>
              Zona
              <select value={filters.zone} onChange={updateFilter('zone')}>
                <option value="all">Todas</option>
                {zoneOptions.map((zone) => <option key={zone} value={zone}>{zone}</option>)}
              </select>
            </label>
            <label className={styles.filterField}>
              Precio máx.
              <input
                type="number"
                min="0"
                step="10000"
                value={filters.maxPrice}
                onChange={updateFilter('maxPrice')}
                placeholder="Sin tope"
              />
            </label>
            <label className={styles.filterField}>
              Ordenar
              <select value={filters.sort} onChange={updateFilter('sort')}>
                <option value="recent">Más recientes</option>
                <option value="price-asc">Menor precio</option>
                <option value="price-desc">Mayor precio</option>
              </select>
            </label>
          </div>
        </div>
      )}

      {!error && items === null && <RentalsSkeleton />}

      {!error && items?.length === 0 && (
        <EmptyState
          title="Todavía no hay alquileres publicados"
          description="Estamos sumando propiedades reales con inmobiliarias de Villaguay. Si tenés propiedades para difundir, escribinos."
        >
          <Button as={Link} to="/contacto?motivo=alquiler">Contactar para publicar</Button>
          <Button as={Link} to="/servicios" variant="secondary">Ver inmobiliarias en Servicios</Button>
        </EmptyState>
      )}

      {items?.length > 0 && (
        <>
          <div className={styles.resultsBar}>
            <span>
              {filteredItems.length} {filteredItems.length === 1 ? 'propiedad encontrada' : 'propiedades encontradas'}
            </span>
            {hasActiveFilters && (
              <Button variant="ghost" onClick={() => setFilters(initialFilters)}>
                Limpiar filtros
              </Button>
            )}
          </div>

          {filteredItems.length === 0 ? (
            <EmptyState
              title="No encontramos propiedades con esos filtros"
              description="Probá cambiar el tipo, la zona o quitar el tope de precio."
            >
              <Button variant="secondary" onClick={() => setFilters(initialFilters)}>
                Limpiar filtros
              </Button>
            </EmptyState>
          ) : (
            <div className={styles.grid}>
              {filteredItems.map((item) => <RentalCard key={item.id} item={item} />)}
            </div>
          )}
        </>
      )}
    </section>
  )
}
