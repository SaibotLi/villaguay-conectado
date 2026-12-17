import { Link, useParams, useSearchParams } from 'react-router-dom'
import {
  ArrowLeft,
  AtSign,
  Clock,
  ExternalLink,
  Globe,
  MapPin,
  MessageCircle,
  Pencil,
  Phone,
  Settings,
  Star,
  UtensilsCrossed,
} from 'lucide-react'
import Button from '../../components/ui/Button/Button'
import EmptyState from '../../components/ui/EmptyState/EmptyState'
import useAuth from '../../hooks/useAuth'
import useDocumentTitle from '../../hooks/useDocumentTitle'
import { usePublicServices } from '../../hooks/usePublicServices'
import { normalizeSearchText } from '../../utils/searchUtils'
import {
  buildPhoneHref,
  buildWhatsappHref,
  formatInstagramLabel,
} from '../../utils/serviceDirectory'
import styles from './Services.module.css'

const PAGE_SIZE = 24

function Services() {
  const { id } = useParams()
  const [params, setParams] = useSearchParams()
  const { user } = useAuth()
  const { services, categories } = usePublicServices()
  const isAdmin = user?.role === 'admin'

  const service = id ? services.find((entry) => entry.id === id) : null
  const query = params.get('q') || ''
  const category = categories.includes(params.get('rubro')) ? params.get('rubro') : ''
  const listUrl = `/servicios${params.size ? `?${params.toString()}` : ''}`

  useDocumentTitle(id ? service?.name || 'Servicio no encontrado' : 'Servicios')

  function updateFilters(changes, replace = true) {
    const next = new URLSearchParams(params)
    for (const [key, value] of Object.entries(changes)) {
      if (value) next.set(key, value)
      else next.delete(key)
    }
    setParams(next, { replace })
  }

  if (id) {
    const phoneHref = service?.contactConfirmed ? buildPhoneHref(service.phone) : ''
    const whatsappHref = service?.contactConfirmed ? buildWhatsappHref(service.whatsapp) : ''
    const instagramUrl = service?.contactConfirmed ? service.instagram : ''
    const menuUrl = service?.contactConfirmed ? service.menuUrl : ''
    const websiteUrl = service?.contactConfirmed ? service.website : ''

    return (
      <section className={styles.page}>
        <div className={styles.topActions}>
          <Link to={listUrl} className={styles.back}>
            <ArrowLeft size={18} aria-hidden="true" /> Volver a Servicios
          </Link>
          {isAdmin && service ? (
            <Button
              as={Link}
              to={`/admin/servicios?editar=${encodeURIComponent(service.id)}`}
              variant="secondary"
            >
              <Pencil size={16} aria-hidden="true" /> Editar en panel
            </Button>
          ) : null}
        </div>

        {service ? (
          <article className={styles.detail}>
            <div className={styles.detailHeader}>
              {service.category ? <p className={styles.category}>{service.category}</p> : null}
              <h1>{service.name}</h1>
            </div>

            {service.description ? (
              <p className={styles.description}>{service.description}</p>
            ) : null}

            {service.address ? (
              <p className={styles.line}>
                <MapPin size={18} aria-hidden="true" /> {service.address}
              </p>
            ) : null}

            {service.hours.length > 0 ? (
              <div className={styles.hoursBlock}>
                <h2 className={styles.line}>
                  <Clock size={18} aria-hidden="true" /> Horarios
                </h2>
                <ul className={styles.hours}>
                  {service.hours.map((hoursLine) => (
                    <li key={hoursLine}>{hoursLine}</li>
                  ))}
                </ul>
              </div>
            ) : null}

            <div className={styles.actions}>
              {whatsappHref ? (
                <Button as="a" href={whatsappHref} target="_blank" rel="noreferrer" variant="primary">
                  <MessageCircle size={16} aria-hidden="true" /> WhatsApp
                </Button>
              ) : null}

              {phoneHref ? (
                <Button as="a" href={phoneHref} variant={whatsappHref ? 'secondary' : 'primary'}>
                  <Phone size={16} aria-hidden="true" /> Llamar · {service.phone}
                </Button>
              ) : null}

              {service.mapsUrl ? (
                <Button
                  as="a"
                  href={service.mapsUrl}
                  target="_blank"
                  rel="noreferrer"
                  variant={whatsappHref || phoneHref ? 'secondary' : 'primary'}
                >
                  <MapPin size={16} aria-hidden="true" />
                  {service.mapsStatus === 'profile' &&
                    (service.reviewUrl
                      ? 'Cómo llegar (Google Maps)'
                      : 'Ver ficha y reseñas en Google Maps')}
                  {service.mapsStatus === 'coordinates' && 'Ver ubicación en Maps'}
                  {service.mapsStatus === 'listed' && 'Ver en Google Maps'}
                  {service.mapsStatus === 'search' && 'Buscar en Maps'}
                </Button>
              ) : null}

              {service.reviewUrl ? (
                <Button as="a" variant="secondary" href={service.reviewUrl} target="_blank" rel="noreferrer">
                  <Star size={16} aria-hidden="true" /> Dejar una reseña
                </Button>
              ) : null}

              {instagramUrl ? (
                <Button as="a" variant="secondary" href={instagramUrl} target="_blank" rel="noreferrer">
                  <AtSign size={16} aria-hidden="true" /> Instagram ({formatInstagramLabel(instagramUrl)})
                </Button>
              ) : null}

              {menuUrl ? (
                <Button as="a" variant="secondary" href={menuUrl} target="_blank" rel="noreferrer">
                  <UtensilsCrossed size={16} aria-hidden="true" /> Ver carta
                </Button>
              ) : null}

              {websiteUrl ? (
                <Button as="a" variant="secondary" href={websiteUrl} target="_blank" rel="noreferrer">
                  <Globe size={16} aria-hidden="true" /> Sitio web <ExternalLink size={14} aria-hidden="true" />
                </Button>
              ) : null}
            </div>

            {service.mapsStatus === 'search' ? (
              <p className={styles.note}>Ubicación pendiente de confirmación.</p>
            ) : null}
            {service.mapsStatus === 'coordinates' ? (
              <p className={styles.note}>Ubicación verificada por coordenadas.</p>
            ) : null}
            {service.mapsStatus === 'listed' ? (
              <p className={styles.note}>El negocio figura en Google Maps.</p>
            ) : null}
          </article>
        ) : (
          <EmptyState
            title="Servicio no encontrado"
            description="La ficha que buscás no existe o fue retirada del directorio público."
          >
            <Button as={Link} to="/servicios" variant="secondary">
              Ver directorio de servicios
            </Button>
          </EmptyState>
        )}
      </section>
    )
  }

  const terms = normalizeSearchText(query).split(/\s+/).filter(Boolean)
  const results = services.filter((entry) => {
    if (category && entry.category !== category) return false
    if (terms.length === 0) return true
    const searchable = normalizeSearchText(
      `${entry.name} ${entry.category} ${entry.address} ${entry.description || ''}`,
    )
    return terms.every((term) => searchable.includes(term))
  })
  const pageCount = Math.max(1, Math.ceil(results.length / PAGE_SIZE))
  const requestedPage = Number(params.get('pagina'))
  const page = Number.isSafeInteger(requestedPage)
    ? Math.max(1, Math.min(requestedPage, pageCount))
    : 1
  const visibleServices = results.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE)

  return (
    <section className={styles.page}>
      <header className={styles.pageHeader}>
        <div>
          <h1>Servicios en Villaguay</h1>
          <p>Encontrá comercios, profesionales e instituciones de la ciudad.</p>
        </div>
        {isAdmin ? (
          <Button as={Link} to="/admin/servicios" variant="secondary">
            <Settings size={16} aria-hidden="true" /> Gestionar fichas
          </Button>
        ) : null}
      </header>

      <div className={styles.filters}>
        <label>
          Buscar servicios
          <input
            type="search"
            value={query}
            placeholder="Nombre, rubro o dirección"
            onChange={(event) => updateFilters({ q: event.target.value, pagina: '' })}
          />
        </label>
        <label>
          Rubro
          <select
            value={category}
            onChange={(event) => updateFilters({ rubro: event.target.value, pagina: '' })}
          >
            <option value="">Todos los rubros</option>
            {categories.map((entry) => (
              <option key={entry} value={entry}>
                {entry}
              </option>
            ))}
          </select>
        </label>
      </div>

      <p className={styles.note} role="status">
        {results.length} {results.length === 1 ? 'servicio encontrado' : 'servicios encontrados'}
      </p>

      {visibleServices.length ? (
        <ul className={styles.grid}>
          {visibleServices.map((entry) => (
            <li key={entry.id}>
              <Link
                className={styles.card}
                to={`/servicios/${entry.id}${params.size ? `?${params}` : ''}`}
              >
                {entry.category ? <span className={styles.category}>{entry.category}</span> : null}
                <strong>{entry.name}</strong>
                {entry.description ? (
                  <span className={styles.cardDescription}>{entry.description}</span>
                ) : null}
                {entry.address ? (
                  <span className={styles.line}>
                    <MapPin size={16} aria-hidden="true" /> {entry.address}
                  </span>
                ) : null}
              </Link>
            </li>
          ))}
        </ul>
      ) : (
        <EmptyState
          title="No encontramos servicios con esos filtros"
          description="Probá otro nombre, dirección o rubro."
        >
          {(query || category) && (
            <Button
              variant="secondary"
              onClick={() => updateFilters({ q: '', rubro: '', pagina: '' })}
            >
              Limpiar filtros
            </Button>
          )}
        </EmptyState>
      )}

      {results.length > PAGE_SIZE ? (
        <nav className={styles.pagination} aria-label="Páginas de servicios">
          <Button
            variant="secondary"
            disabled={page === 1}
            onClick={() => updateFilters({ pagina: String(page - 1) }, false)}
          >
            Anterior
          </Button>
          <span>
            Página {page} de {pageCount}
          </span>
          <Button
            variant="secondary"
            disabled={page === pageCount}
            onClick={() => updateFilters({ pagina: String(page + 1) }, false)}
          >
            Siguiente
          </Button>
        </nav>
      ) : null}
    </section>
  )
}

export default Services
