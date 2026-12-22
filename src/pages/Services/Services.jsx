import { lazy, Suspense, useEffect, useState } from 'react'
import { Link, useParams, useSearchParams } from 'react-router-dom'
import {
  ArrowLeft,
  AtSign,
  Building2,
  Clock,
  ExternalLink,
  Flag,
  Globe,
  LayoutList,
  Map as MapIcon,
  MapPin,
  MessageCircle,
  Navigation,
  Pencil,
  Phone,
  Settings,
  ShieldCheck,
  Star,
  UtensilsCrossed,
} from 'lucide-react'
import Alert from '../../components/ui/Alert/Alert'
import Button from '../../components/ui/Button/Button'
import EmptyState from '../../components/ui/EmptyState/EmptyState'
import FormField from '../../components/ui/FormField/FormField'
import useAuth from '../../hooks/useAuth'
import useDocumentTitle from '../../hooks/useDocumentTitle'
import { useEvents } from '../../hooks/useEvents'
import { usePublicServices } from '../../hooks/usePublicServices'
import { getUserBusinessClaim, submitBusinessClaim } from '../../services/claimService'
import { trackServiceAction } from '../../services/metricsService'
import {
  IS_PUBLIC_REPORTS_ENABLED,
  REPORT_REASONS,
  submitPublicBusinessReport,
} from '../../services/reportService'
import { normalizeSearchText } from '../../utils/searchUtils'
import { getServiceOpenStatus, isServiceOpenNow } from '../../utils/serviceHours'
import PromotedBusinesses from '../News/PromotedBusinesses'
import {
  buildPhoneHref,
  buildWhatsappHref,
  formatInstagramLabel,
} from '../../utils/serviceDirectory'
import styles from './Services.module.css'

const ServicesMap = lazy(() => import('../../components/services/ServicesMap'))

const PAGE_SIZE = 24
const FOOD_CATEGORY = 'Gastronomía'
const FOOD_TYPES = [
  { id: 'bares', label: 'Bares', pattern: /\bbar(?:es)?\b/ },
  { id: 'restaurantes', label: 'Restaurantes', pattern: /\b(?:resto|restaurante|comedor|parrilla)\b/ },
  { id: 'cafeterias', label: 'Cafeterías', pattern: /\b(?:cafe|cafeteria)\b/ },
]

function Services() {
  const { id } = useParams()
  const [params, setParams] = useSearchParams()
  const { user } = useAuth()
  const { services, categories } = usePublicServices()
  const { events } = useEvents()
  const isAdmin = user?.role === 'admin'

  const service = id ? services.find((entry) => entry.id === id) : null
  const query = params.get('q') || ''
  const category = categories.includes(params.get('rubro')) ? params.get('rubro') : ''
  const foodType = category === FOOD_CATEGORY ? FOOD_TYPES.find(({ id }) => id === params.get('subrubro')) : undefined
  const openNow = params.get('abierto') === '1'
  const viewMode = params.get('vista') === 'mapa' ? 'map' : 'list'
  const listUrl = `/servicios${params.size ? `?${params.toString()}` : ''}`

  const [claimOpen, setClaimOpen] = useState(false)
  const [existingClaim, setExistingClaim] = useState(null)
  const [claimValues, setClaimValues] = useState({
    relationship: 'titular',
    contactPhone: '',
    message: '',
  })
  const [claimSubmitting, setClaimSubmitting] = useState(false)
  const [claimFeedback, setClaimFeedback] = useState(null)

  const [reportOpen, setReportOpen] = useState(false)
  const [reportValues, setReportValues] = useState({
    email: '',
    reason: 'ownership_dispute',
    message: '',
  })
  const [reportSubmitting, setReportSubmitting] = useState(false)
  const [reportFeedback, setReportFeedback] = useState(null)

  useEffect(() => {
    let isMounted = true
    async function loadClaim() {
      if (!id || !user?.uid) {
        if (isMounted) setExistingClaim(null)
        return
      }
      try {
        const found = await getUserBusinessClaim(id, user.uid)
        if (isMounted) setExistingClaim(found)
      } catch {
        // Ignora errores transitorios al consultar reclamo previo.
      }
    }
    loadClaim()
    return () => {
      isMounted = false
    }
  }, [id, user?.uid])

  useDocumentTitle(id ? service?.name || 'Servicio no encontrado' : 'Servicios')

  useEffect(() => {
    if (id && service?.id) {
      trackServiceAction(service.id, 'views')
    }
  }, [id, service?.id])

  function updateFilters(changes, replace = true) {
    const next = new URLSearchParams(params)
    for (const [key, value] of Object.entries(changes)) {
      if (value) next.set(key, value)
      else next.delete(key)
    }
    setParams(next, { replace })
  }

  async function handleClaimSubmit(event) {
    event.preventDefault()
    if (!service || !user?.uid || claimSubmitting) return
    setClaimSubmitting(true)
    setClaimFeedback(null)
    try {
      const created = await submitBusinessClaim({
        businessId: service.id,
        businessName: service.name,
        userId: user.uid,
        userEmail: user.email || '',
        userName: user.displayName || '',
        relationship: claimValues.relationship,
        contactPhone: claimValues.contactPhone,
        message: claimValues.message,
      })
      setExistingClaim(created)
      setClaimOpen(false)
      setClaimFeedback({
        variant: 'success',
        message: 'Solicitud enviada. Un administrador verificará tu titularidad y te habilitará la gestión.',
      })
    } catch (err) {
      setClaimFeedback({
        variant: 'error',
        message: err?.message || 'No pudimos enviar el reclamo. Intentá nuevamente.',
      })
    } finally {
      setClaimSubmitting(false)
    }
  }

  async function handleReportSubmit(event) {
    event.preventDefault()
    if (!service || reportSubmitting) return
    setReportSubmitting(true)
    setReportFeedback(null)
    try {
      const result = await submitPublicBusinessReport({
        businessId: service.id,
        businessName: service.name,
        email: reportValues.email,
        reason: reportValues.reason,
        message: reportValues.message,
      })
      setReportOpen(false)
      setReportValues({ email: '', reason: 'ownership_dispute', message: '' })
      setReportFeedback({
        variant: 'success',
        message:
          result?.message ||
          'Te enviamos un enlace a tu correo para confirmar el reporte.',
      })
    } catch (err) {
      setReportFeedback({
        variant: 'error',
        message: err?.message || 'No pudimos enviar el reporte.',
      })
    } finally {
      setReportSubmitting(false)
    }
  }

  if (id) {
    const phoneHref = service?.contactConfirmed ? buildPhoneHref(service.phone) : ''
    const whatsappHref = service?.contactConfirmed ? buildWhatsappHref(service.whatsapp) : ''
    const instagramUrl = service?.contactConfirmed ? service.instagram : ''
    const menuUrl = service?.contactConfirmed ? service.menuUrl : ''
    const websiteUrl = service?.contactConfirmed ? service.website : ''
    const isOwner = Boolean(user?.uid && service?.ownerUid && service.ownerUid === user.uid)
    const detailOpenStatus = service ? getServiceOpenStatus(service.hours) : null

    return (
      <section className={styles.page}>
        <div className={styles.topActions}>
          <Link to={listUrl} className={styles.back}>
            <ArrowLeft size={18} aria-hidden="true" /> Volver a Servicios
          </Link>
          <div className={styles.topRightActions}>
            {isOwner ? (
              <Button as={Link} to="/mi-negocio" variant="primary">
                <ShieldCheck size={16} aria-hidden="true" /> Administrar mi negocio
              </Button>
            ) : null}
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
        </div>

        {service ? (
          <article className={styles.detail}>
            <div className={styles.detailHeader}>
              <div className={styles.cardBadges}>
                {service.category ? <p className={styles.category}>{service.category}</p> : null}
                {detailOpenStatus === 'open' ? (
                  <span className={styles.statusOpen}>Abierto ahora</span>
                ) : detailOpenStatus === 'closed' ? (
                  <span className={styles.statusClosed}>Cerrado ahora</span>
                ) : null}
              </div>
              <h1>{service.name}</h1>
              {service.ownerUid ? (
                <p className={styles.verifiedBadge}>
                  <ShieldCheck size={15} aria-hidden="true" /> Comercio verificado
                </p>
              ) : null}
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
                <Button
                  as="a"
                  href={whatsappHref}
                  target="_blank"
                  rel="noreferrer"
                  variant="primary"
                  onClick={() => trackServiceAction(service.id, 'whatsapp')}
                >
                  <MessageCircle size={16} aria-hidden="true" /> WhatsApp
                </Button>
              ) : null}

              {phoneHref ? (
                <Button
                  as="a"
                  href={phoneHref}
                  variant={whatsappHref ? 'secondary' : 'primary'}
                  onClick={() => trackServiceAction(service.id, 'phone')}
                >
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
                  onClick={() => trackServiceAction(service.id, 'directions')}
                >
                  <Navigation size={16} aria-hidden="true" />
                  {service.mapsStatus === 'search' ? 'Buscar en Maps' : 'Cómo llegar'}
                </Button>
              ) : null}

              {service.reviewUrl ? (
                <Button
                  as="a"
                  variant="secondary"
                  href={service.reviewUrl}
                  target="_blank"
                  rel="noreferrer"
                  onClick={() => trackServiceAction(service.id, 'review')}
                >
                  <Star size={16} aria-hidden="true" /> Dejar una reseña
                </Button>
              ) : null}

              {instagramUrl ? (
                <Button
                  as="a"
                  variant="secondary"
                  href={instagramUrl}
                  target="_blank"
                  rel="noreferrer"
                  onClick={() => trackServiceAction(service.id, 'instagram')}
                >
                  <AtSign size={16} aria-hidden="true" /> Instagram ({formatInstagramLabel(instagramUrl)})
                </Button>
              ) : null}

              {menuUrl ? (
                <Button
                  as="a"
                  variant="secondary"
                  href={menuUrl}
                  target="_blank"
                  rel="noreferrer"
                  onClick={() => trackServiceAction(service.id, 'menu')}
                >
                  <UtensilsCrossed size={16} aria-hidden="true" /> Ver carta
                </Button>
              ) : null}

              {websiteUrl ? (
                <Button
                  as="a"
                  variant="secondary"
                  href={websiteUrl}
                  target="_blank"
                  rel="noreferrer"
                  onClick={() => trackServiceAction(service.id, 'website')}
                >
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

            {(() => {
              const linkedEvents = events.filter((item) => item.businessId === service.id)
              if (linkedEvents.length === 0) return null
              return (
                <div className={styles.hoursBlock}>
                  <h2>Próximos eventos vinculados</h2>
                  <ul className={styles.hours}>
                    {linkedEvents.map((ev) => (
                      <li key={ev.id}>
                        <Link to={`/eventos/${encodeURIComponent(ev.id)}`}>
                          {ev.title} · {ev.date} {ev.time}
                        </Link>
                      </li>
                    ))}
                  </ul>
                </div>
              )
            })()}

            {!service.ownerUid ? (
              <div className={styles.claimBox}>
                {claimFeedback ? <Alert variant={claimFeedback.variant}>{claimFeedback.message}</Alert> : null}

                {existingClaim ? (
                  <p className={styles.note}>
                    {existingClaim.status === 'pending' &&
                      'Tu solicitud de reclamo para esta ficha está en revisión.'}
                    {existingClaim.status === 'rejected' &&
                      'Tu solicitud anterior no fue aprobada. Podés contactarnos para más detalles.'}
                    {existingClaim.status === 'approved' &&
                      'Tu reclamo fue aprobado.'}
                  </p>
                ) : !user ? (
                  <div className={styles.claimPrompt}>
                    <span>¿Sos titular de este negocio?</span>
                    <Button
                      as={Link}
                      to="/login"
                      state={{ redirectTo: `/servicios/${service.id}` }}
                      variant="secondary"
                    >
                      <Building2 size={16} aria-hidden="true" /> Ingresá para reclamar esta ficha
                    </Button>
                  </div>
                ) : !claimOpen ? (
                  <div className={styles.claimPrompt}>
                    <span>¿Sos titular de este negocio?</span>
                    <Button variant="secondary" onClick={() => setClaimOpen(true)}>
                      <Building2 size={16} aria-hidden="true" /> Reclamar esta ficha
                    </Button>
                  </div>
                ) : (
                  <form className={styles.claimForm} onSubmit={handleClaimSubmit}>
                    <h3>Solicitar gestión de {service.name}</h3>
                    <FormField
                      label="Tu vínculo con el comercio"
                      name="relationship"
                      type="select"
                      value={claimValues.relationship}
                      onChange={(e) =>
                        setClaimValues((prev) => ({ ...prev, relationship: e.target.value }))
                      }
                      options={[
                        { id: 'titular', label: 'Titular / Dueño' },
                        { id: 'encargado', label: 'Encargado' },
                        { id: 'autorizado', label: 'Representante autorizado' },
                      ]}
                    />
                    <FormField
                      label="Teléfono o WhatsApp de contacto *"
                      name="contactPhone"
                      type="tel"
                      required
                      value={claimValues.contactPhone}
                      onChange={(e) =>
                        setClaimValues((prev) => ({ ...prev, contactPhone: e.target.value }))
                      }
                      placeholder="Ej. 3455 43-6036"
                    />
                    <FormField
                      label="Mensaje adicional (opcional)"
                      name="message"
                      type="textarea"
                      rows={2}
                      value={claimValues.message}
                      onChange={(e) =>
                        setClaimValues((prev) => ({ ...prev, message: e.target.value }))
                      }
                      placeholder="Horario en el que te podemos contactar o aclaración."
                    />
                    <div className={styles.actions}>
                      <Button type="submit" variant="primary" disabled={claimSubmitting}>
                        {claimSubmitting ? 'Enviando…' : 'Enviar solicitud'}
                      </Button>
                      <Button
                        type="button"
                        variant="ghost"
                        onClick={() => setClaimOpen(false)}
                        disabled={claimSubmitting}
                      >
                        Cancelar
                      </Button>
                    </div>
                  </form>
                )}
              </div>
            ) : null}

            <div className={styles.claimBox}>
              {reportFeedback ? <Alert variant={reportFeedback.variant}>{reportFeedback.message}</Alert> : null}

              {!IS_PUBLIC_REPORTS_ENABLED ? (
                <div className={styles.claimPrompt}>
                  <span>¿Detectaste un error o conflicto con esta ficha?</span>
                  <Button variant="ghost" disabled title="Requiere configurar el servicio de correo en el servidor">
                    <Flag size={16} aria-hidden="true" /> Reportar un problema con esta ficha (desactivado)
                  </Button>
                </div>
              ) : !reportOpen ? (
                <div className={styles.claimPrompt}>
                  <span>¿Detectaste un error o conflicto con esta ficha?</span>
                  <Button variant="ghost" onClick={() => setReportOpen(true)}>
                    <Flag size={16} aria-hidden="true" /> Reportar un problema con esta ficha
                  </Button>
                </div>
              ) : (
                <form className={styles.claimForm} onSubmit={handleReportSubmit}>
                  <h3>Reportar un problema con {service.name}</h3>
                  <FormField
                    label="Tu correo electrónico (te enviaremos un enlace de confirmación) *"
                    name="reportEmail"
                    type="email"
                    required
                    value={reportValues.email}
                    onChange={(e) => setReportValues((prev) => ({ ...prev, email: e.target.value }))}
                    placeholder="tu@correo.com"
                  />
                  <FormField
                    label="Motivo *"
                    name="reportReason"
                    type="select"
                    value={reportValues.reason}
                    onChange={(e) => setReportValues((prev) => ({ ...prev, reason: e.target.value }))}
                    options={REPORT_REASONS}
                  />
                  <FormField
                    label="Mensaje breve *"
                    name="reportMessage"
                    type="textarea"
                    rows={3}
                    required
                    value={reportValues.message}
                    onChange={(e) => setReportValues((prev) => ({ ...prev, message: e.target.value }))}
                    placeholder="Explicanos brevemente qué deberíamos revisar."
                  />
                  <div className={styles.actions}>
                    <Button type="submit" variant="primary" disabled={reportSubmitting}>
                      {reportSubmitting ? 'Enviando…' : 'Enviar reporte'}
                    </Button>
                    <Button
                      type="button"
                      variant="ghost"
                      onClick={() => setReportOpen(false)}
                      disabled={reportSubmitting}
                    >
                      Cancelar
                    </Button>
                  </div>
                </form>
              )}
            </div>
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
  const servicesWithHoursCount = services.filter(
    (entry) => getServiceOpenStatus(entry.hours) !== null,
  ).length
  const results = services.filter((entry) => {
    if (category && entry.category !== category) return false
    if (foodType && !foodType.pattern.test(normalizeSearchText(entry.name))) return false
    if (openNow && !isServiceOpenNow(entry.hours)) return false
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
        <div className={styles.headerRight}>
          <div className={styles.viewSelector} role="group" aria-label="Vista del directorio">
            <button
              type="button"
              className={`${styles.viewButton} ${viewMode === 'list' ? styles.viewButtonActive : ''}`}
              aria-pressed={viewMode === 'list'}
              onClick={() => updateFilters({ vista: '' }, true)}
            >
              <LayoutList size={16} aria-hidden="true" />
              <span>Lista</span>
            </button>
            <button
              type="button"
              className={`${styles.viewButton} ${viewMode === 'map' ? styles.viewButtonActive : ''}`}
              aria-pressed={viewMode === 'map'}
              onClick={() => updateFilters({ vista: 'mapa' }, true)}
            >
              <MapIcon size={16} aria-hidden="true" />
              <span>Mapa</span>
            </button>
          </div>
          {isAdmin ? (
            <Button as={Link} to="/admin/servicios" variant="secondary">
              <Settings size={16} aria-hidden="true" /> Gestionar fichas
            </Button>
          ) : null}
        </div>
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
            onChange={(event) => updateFilters({ rubro: event.target.value, subrubro: '', pagina: '' })}
          >
            <option value="">Todos los rubros</option>
            {categories.map((entry) => (
              <option key={entry} value={entry}>
                {entry}
              </option>
            ))}
          </select>
        </label>
        <button
          type="button"
          className={`${styles.openNowButton} ${openNow ? styles.openNowButtonActive : ''}`}
          aria-pressed={openNow}
          onClick={() => updateFilters({ abierto: openNow ? '' : '1', pagina: '' })}
        >
          <Clock size={16} aria-hidden="true" />
          <span>Abierto ahora</span>
        </button>
      </div>

      {category === FOOD_CATEGORY && (
        <div className={styles.subcategories} role="group" aria-label="Tipos de gastronomía">
          {[{ id: '', label: 'Todos' }, ...FOOD_TYPES].map(({ id, label }) => (
            <button
              key={id}
              type="button"
              className={styles.viewButton}
              aria-pressed={(foodType?.id || '') === id}
              onClick={() => updateFilters({ subrubro: id, pagina: '' })}
            >
              {label}
            </button>
          ))}
        </div>
      )}

      {viewMode === 'map' ? (
        <Suspense fallback={<p role="status">Cargando mapa…</p>}>
          <ServicesMap
            services={results}
            searchParams={params.toString()}
            onShowList={() => updateFilters({ vista: '' })}
          />
        </Suspense>
      ) : (
        <>
          <p className={styles.note} role="status">
            {results.length} {results.length === 1 ? 'servicio encontrado' : 'servicios encontrados'}
          </p>

          {!query.trim() && <PromotedBusinesses placement="services" category={category} services={results} />}
          {visibleServices.length ? (
            <ul className={styles.grid}>
              {visibleServices.map((entry) => {
                const openStatus = getServiceOpenStatus(entry.hours)
                return (
                  <li key={entry.id}>
                    <Link
                      className={styles.card}
                      to={`/servicios/${entry.id}${params.size ? `?${params}` : ''}`}
                    >
                      <div className={styles.cardBadges}>
                        {entry.category ? <span className={styles.category}>{entry.category}</span> : null}
                        {openStatus === 'open' ? (
                          <span className={styles.statusOpen}>Abierto ahora</span>
                        ) : null}
                      </div>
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
                )
              })}
            </ul>
          ) : (
            <EmptyState
              title={
                openNow
                  ? 'No hay comercios abiertos en este momento con horario cargado'
                  : 'No encontramos servicios con esos filtros'
              }
              description={
                openNow
                  ? `Todavía solo ${servicesWithHoursCount} fichas tienen horarios cargados. Podés quitar el filtro para ver todo el directorio.`
                  : 'Probá otro nombre, dirección o rubro.'
              }
            >
              {(query || category || openNow) && (
                <Button
                  variant="secondary"
                  onClick={() => updateFilters({ q: '', rubro: '', subrubro: '', abierto: '', pagina: '' })}
                >
                  {openNow && !query && !category ? 'Ver todos los servicios' : 'Limpiar filtros'}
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
        </>
      )}
    </section>
  )
}

export default Services
