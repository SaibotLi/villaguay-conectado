import { Link } from 'react-router-dom'
import News from '../News/News'
import { CityAlertsBanner, WeatherBadge } from '../../components/city/CityStatusStrip'
import {
  Building2,
  CalendarDays,
  Clapperboard,
  Clock,
  ExternalLink,
  HeartPulse,
  MapPin,
  Newspaper,
  PawPrint,
  Phone,
  PlusCircle,
  Store,
} from 'lucide-react'
import { useEvents } from '../../hooks/useEvents'
import useDocumentTitle from '../../hooks/useDocumentTitle'
import { formatDayHeading, getArgentinaTodayIso, sortEventsByFilter } from '../../utils/dateUtils'
import { addDays, expandEvents } from '../../utils/recurrence'
import EventCard from '../../components/event/EventCard'
import Button from '../../components/ui/Button/Button'
import PwaInstallCta from '../../components/ui/PwaInstallCta/PwaInstallCta'
import heroImg from '../../assets/images/hero.webp'
import descubriImg from '../../assets/images/descubri.jpg'
import participaImg from '../../assets/images/participa.jpg'
import proponeImg from '../../assets/images/propone.jpg'
import styles from './Home.module.css'

const RECENT_EVENTS_LIMIT = 3

function Home() {
  const { events, loading, error } = useEvents()
  const todayIso = getArgentinaTodayIso()
  const todayLabel = formatDayHeading(todayIso)
  const expandedEvents = expandEvents(events, addDays(todayIso, -90), addDays(todayIso, 90))
  const todayEventsCount = expandedEvents.filter((event) => event.date === todayIso).length
  const orderedEvents = sortEventsByFilter(expandedEvents, 'all', todayIso)
  const recentEvents = orderedEvents.slice(0, RECENT_EVENTS_LIMIT)

  useDocumentTitle('Inicio')

  return (
    <div className={styles.page}>
      {/* SECCIÓN 1 — HERO */}
      <section className={styles.hero} aria-label="Introducción a VillaguayConectado">
        <img
          src={heroImg}
          width="1024"
          height="571"
          alt="Vecinos y familias compartiendo actividades en la plaza principal de Villaguay"
          className={styles.heroBgImage}
          fetchPriority="high"
        />
        <div className={styles.heroOverlay} />
        <div className={styles.heroContent}>
          <p className={styles.heroEyebrow}>La agenda y guía comunitaria de la ciudad</p>
          <h1 className={styles.heroTitle}>VillaguayConectado</h1>
          <p className={styles.heroSubtitle}>
            Descubrí eventos, comercios y accesos útiles de Villaguay en un solo lugar.
          </p>

          <div className={styles.heroHub}>
            {/* Nivel 1 y 2: Grilla simétrica Eventos (izq.) | Comercios y Servicios (der.) */}
            <div className={styles.heroMainGrid}>
              <Link to="/eventos" className={`${styles.heroAction} ${styles.heroPrimaryTeal}`}>
                <CalendarDays size={18} aria-hidden="true" />
                <span>Ver eventos</span>
              </Link>

              <Link to="/servicios" className={`${styles.heroAction} ${styles.heroPrimaryLight}`}>
                <Store size={18} aria-hidden="true" />
                <span>Ver servicios</span>
              </Link>

              <Link to="/proponer-evento" className={`${styles.heroAction} ${styles.heroGlass}`}>
                <PlusCircle size={17} aria-hidden="true" />
                <span>Proponer evento</span>
              </Link>

              <Link
                to="/contacto?motivo=negocio"
                className={`${styles.heroAction} ${styles.heroGlass}`}
              >
                <Building2 size={17} aria-hidden="true" />
                <span>Registrar mi negocio</span>
              </Link>
            </div>

            {/* Nivel 3: Accesos rápidos ciudadanos integrados dentro del Hero */}
            <nav className={styles.heroQuickDock} aria-label="Accesos rápidos de utilidad">
              <span className={styles.heroQuickLabel}>Consultas rápidas</span>
              <div className={styles.heroQuickRow}>
                <a
                  href="https://farmaciasdeturnovillaguay.com/"
                  target="_blank"
                  rel="noreferrer"
                  className={styles.heroQuickPill}
                >
                  <HeartPulse size={16} aria-hidden="true" />
                  <span>Farmacia de turno</span>
                  <ExternalLink size={13} aria-hidden="true" className={styles.externalIcon} />
                </a>

                <Link to="/telefonos-utiles" className={styles.heroQuickPill}>
                  <Phone size={16} aria-hidden="true" />
                  <span>Teléfonos útiles</span>
                </Link>
              </div>
            </nav>
          </div>
        </div>
      </section>

      {/* TIRA RÁPIDA — HOY EN VILLAGUAY */}
      <section className={styles.todayStrip} aria-label="Hoy en Villaguay">
        <div className={styles.todayHeaderRow}>
          <div className={styles.todayInfo}>
            <span className={styles.todayEyebrow}>Hoy en Villaguay</span>
            <strong className={styles.todayTitle}>{todayLabel}</strong>
            {!loading && todayEventsCount > 0 && (
              <span className={styles.todayStatus}>
                {todayEventsCount} {todayEventsCount === 1 ? 'evento programado' : 'eventos programados'} para hoy
              </span>
            )}
          </div>
          <div className={styles.todayActions}>
            <Link to="/abierto-ahora" className={`${styles.todayChip} ${styles.chipOpen}`}>
              <Clock size={15} aria-hidden="true" />
              <span>Abierto ahora</span>
            </Link>
            <Link to="/eventos" className={`${styles.todayChip} ${styles.chipAgenda}`}>
              <CalendarDays size={15} aria-hidden="true" />
              <span>Agenda</span>
            </Link>
            <Link to="/servicios?vista=mapa" className={styles.todayChip}>
              <MapPin size={15} aria-hidden="true" />
              <span>Mapa</span>
            </Link>
            <Link to="/cine" className={`${styles.todayChip} ${styles.chipCine}`}>
              <Clapperboard size={15} aria-hidden="true" />
              <span>Cine</span>
            </Link>
            <Link to="/comunidad" className={`${styles.todayChip} ${styles.chipLost}`}>
              <PawPrint size={15} aria-hidden="true" />
              <span>Perdidos</span>
            </Link>
            <Link to="/noticias" className={`${styles.todayChip} ${styles.chipNews}`}>
              <Newspaper size={15} aria-hidden="true" />
              <span>Noticias</span>
            </Link>
          </div>
        </div>
        <WeatherBadge />
      </section>

      <CityAlertsBanner />

      {/* SECCIÓN 2 — EVENTOS RECIENTES Y PRÓXIMOS */}
      <section className={styles.recentEvents} aria-labelledby="recent-events-heading">
        <div className={styles.recentEventsHeader}>
          <div>
            <p className={styles.eyebrow}>Agenda comunitaria</p>
            <h2 id="recent-events-heading">Próximos eventos y recientes</h2>
          </div>
          <Link to="/eventos" className={styles.link}>
            Ver todos
          </Link>
        </div>

        {loading && <p className={styles.message}>Cargando eventos...</p>}

        {!loading && error && (
          <p className={styles.message}>
            Ocurrió un problema al cargar los eventos. Intentá nuevamente en unos minutos.
          </p>
        )}

        {!loading && !error && recentEvents.length === 0 && (
          <p className={styles.message}>
            Todavía no hay eventos publicados. Volvé pronto.
          </p>
        )}

        {!loading && !error && recentEvents.length > 0 && (
          <ul className={styles.recentEventsList}>
            {recentEvents.map((event) => (
              <li key={event.id} className={styles.recentEventsItem}>
                <EventCard event={event} />
              </li>
            ))}
          </ul>
        )}
      </section>

      {/* SECCIÓN 3 — ÚLTIMAS NOTICIAS */}
      <News compact />

      {/* SECCIÓN PWA — CTA CONTEXTUAL DE INSTALACIÓN (aparece únicamente si la app puede instalarse) */}
      <PwaInstallCta />

      {/* SECCIÓN 4 - ASÍ FUNCIONA VILLAGUAYCONECTADO */}
      <section className={styles.howItWorks} aria-labelledby="how-it-works-heading">
        <div className={styles.sectionHeader}>
          <p className={styles.eyebrow}>Todo en un mismo lugar</p>
          <h2 id="how-it-works-heading">Así funciona VillaguayConectado</h2>
        </div>

        <div className={styles.stepsList}>
          {/* BLOQUE 01 — DESCUBRÍ */}
          <article className={styles.stepBlock}>
            <div className={styles.stepImageWrapper}>
              <img
                src={descubriImg}
                alt="Vecinos organizando y descubriendo propuestas al aire libre en Villaguay"
                className={styles.stepImage}
                loading="lazy"
              />
            </div>
            <div className={styles.stepContent}>
              <span className={styles.stepNumber}>01</span>
              <h3 className={styles.stepTitle}>Descubrí</h3>
              <p className={styles.stepDescription}>
                Explorá los eventos publicados y encontrá actividades para disfrutar en la ciudad. Desde ferias y festivales hasta talleres y encuentros comunitarios.
              </p>
              <div>
                <Button as={Link} to="/eventos" variant="primary">
                  Ver eventos
                </Button>
              </div>
            </div>
          </article>

          {/* BLOQUE 02 — PARTICIPÁ */}
          <article className={`${styles.stepBlock} ${styles.stepBlockReversed}`}>
            <div className={styles.stepImageWrapper}>
              <img
                src={participaImg}
                alt="Vecinos de todas las edades participando en un taller comunitario de alfarería"
                className={styles.stepImage}
                loading="lazy"
              />
            </div>
            <div className={styles.stepContent}>
              <span className={styles.stepNumber}>02</span>
              <h3 className={styles.stepTitle}>Participá</h3>
              <p className={styles.stepDescription}>
                Guardá los eventos que te interesan, sumate a las iniciativas locales y compartilos con amigos y familia para ser parte de la vida comunitaria.
              </p>
              <div>
                <Button as={Link} to="/eventos" variant="primary">
                  Explorar actividades
                </Button>
              </div>
            </div>
          </article>

          {/* BLOQUE 03 — PROPONÉ */}
          <article className={styles.stepBlock}>
            <div className={styles.stepImageWrapper}>
              <img
                src={proponeImg}
                alt="Organización y preparación de folletos para un taller de arte en la ciudad"
                className={styles.stepImage}
                loading="lazy"
              />
            </div>
            <div className={styles.stepContent}>
              <span className={styles.stepNumber}>03</span>
              <h3 className={styles.stepTitle}>Proponé</h3>
              <p className={styles.stepDescription}>
                ¿Tenés un taller, peña, muestra o actividad? Enviá tu propuesta para que el equipo administrador la revise y se publique en la agenda comunitaria.
              </p>
              <div>
                <Button as={Link} to="/proponer-evento" variant="primary">
                  Proponer evento
                </Button>
              </div>
            </div>
          </article>
        </div>
      </section>
    </div>
  )
}

export default Home
