import { Link, useParams, useSearchParams } from 'react-router-dom'
import { ArrowLeft, Clock, MapPin } from 'lucide-react'
import Button from '../../components/ui/Button/Button'
import useDocumentTitle from '../../hooks/useDocumentTitle'
import { normalizeSearchText } from '../../utils/searchUtils'
import catalog from '../../data/services.json'
import styles from './Services.module.css'

const categories = [...new Set(catalog.map((service) => service.category).filter(Boolean))]
  .sort((first, second) => first.localeCompare(second, 'es'))
const pageSize = 24

function Services() {
  const { id } = useParams()
  const [params, setParams] = useSearchParams()
  const service = id ? catalog.find((entry) => entry.id === id) : null
  const query = params.get('q') || ''
  const category = categories.includes(params.get('rubro')) ? params.get('rubro') : ''
  const listUrl = `/servicios${params.size ? `?${params.toString()}` : ''}`
  useDocumentTitle(service?.name || 'Servicios')

  function updateFilters(changes, replace = true) {
    const next = new URLSearchParams(params)
    for (const [key, value] of Object.entries(changes)) {
      if (value) next.set(key, value)
      else next.delete(key)
    }
    setParams(next, { replace })
  }

  if (id) {
    return (
      <section className={styles.page}>
        <Link to={listUrl} className={styles.back}><ArrowLeft size={18} aria-hidden="true" /> Volver a Servicios</Link>
        {service ? (
          <article className={styles.detail}>
            {service.category && <p className={styles.category}>{service.category}</p>}
            <h1>{service.name}</h1>
            {service.address && <p className={styles.line}><MapPin size={18} aria-hidden="true" /> {service.address}</p>}
            {service.hours.length > 0 && (
              <div>
                <h2 className={styles.line}><Clock size={18} aria-hidden="true" /> Horarios</h2>
                <ul className={styles.hours}>{service.hours.map((hours) => <li key={hours}>{hours}</li>)}</ul>
              </div>
            )}
            <div className={styles.actions}>
              {service.mapsUrl && (
                <Button as="a" href={service.mapsUrl} target="_blank" rel="noreferrer">
                  {service.mapsStatus === 'profile' && 'Ver ficha y reseñas en Google Maps'}
                  {service.mapsStatus === 'coordinates' && 'Ver ubicación en Maps'}
                  {['search', 'listed'].includes(service.mapsStatus) && 'Buscar en Maps'}
                </Button>
              )}
              {service.instagram && (
                <Button as="a" variant="secondary" href={service.instagram} target="_blank" rel="noreferrer">
                  Instagram
                </Button>
              )}
            </div>
            {service.mapsStatus === 'search' && <p className={styles.note}>Ubicación pendiente de confirmación.</p>}
            {service.mapsStatus === 'listed' && <p className={styles.note}>El negocio figura en Google Maps.</p>}
          </article>
        ) : <h1>Servicio no encontrado</h1>}
      </section>
    )
  }

  const terms = normalizeSearchText(query).split(/\s+/).filter(Boolean)
  const results = catalog.filter((entry) => {
    if (category && entry.category !== category) return false
    const searchable = normalizeSearchText(`${entry.name} ${entry.category} ${entry.address}`)
    return terms.every((term) => searchable.includes(term))
  })
  const pageCount = Math.ceil(results.length / pageSize)
  const requestedPage = Number(params.get('pagina'))
  const page = Number.isSafeInteger(requestedPage)
    ? Math.max(1, Math.min(requestedPage, pageCount))
    : 1
  const visibleServices = results.slice((page - 1) * pageSize, page * pageSize)

  return (
    <section className={styles.page}>
      <header>
        <h1>Servicios en Villaguay</h1>
        <p>Encontrá comercios, profesionales e instituciones de la ciudad.</p>
      </header>
      <div className={styles.filters}>
        <label>
          Buscar servicios
          <input type="search" value={query} placeholder="Nombre, rubro o dirección"
            onChange={(event) => updateFilters({ q: event.target.value, pagina: '' })} />
        </label>
        <label>
          Rubro
          <select value={category} onChange={(event) => updateFilters({ rubro: event.target.value, pagina: '' })}>
            <option value="">Todos los rubros</option>
            {categories.map((entry) => <option key={entry}>{entry}</option>)}
          </select>
        </label>
      </div>
      <p className={styles.note} role="status">{results.length} {results.length === 1 ? 'servicio encontrado' : 'servicios encontrados'}</p>
      {visibleServices.length ? (
        <ul className={styles.grid}>
          {visibleServices.map((entry) => (
            <li key={entry.id}>
              <Link className={styles.card} to={`/servicios/${entry.id}${params.size ? `?${params}` : ''}`}>
                {entry.category && <span className={styles.category}>{entry.category}</span>}
                <strong>{entry.name}</strong>
                {entry.address && <span className={styles.line}><MapPin size={16} aria-hidden="true" /> {entry.address}</span>}
              </Link>
            </li>
          ))}
        </ul>
      ) : <p>Probá otro nombre o rubro.</p>}
      {pageCount > 1 && (
        <nav className={styles.pagination} aria-label="Páginas de servicios">
          <Button variant="secondary" disabled={page === 1}
            onClick={() => updateFilters({ pagina: String(page - 1) }, false)}>Anterior</Button>
          <span>Página {page} de {pageCount}</span>
          <Button variant="secondary" disabled={page === pageCount}
            onClick={() => updateFilters({ pagina: String(page + 1) }, false)}>Siguiente</Button>
        </nav>
      )}
    </section>
  )
}

export default Services
