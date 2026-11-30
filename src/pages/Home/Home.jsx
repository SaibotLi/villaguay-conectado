import { Link } from 'react-router-dom'
import { useEvents } from '../../hooks/useEvents'
import useDocumentTitle from '../../hooks/useDocumentTitle'
import EventCard from '../../components/event/EventCard'
import Button from '../../components/ui/Button/Button'
import PwaInstallCta from '../../components/ui/PwaInstallCta/PwaInstallCta'
import heroImg from '../../assets/images/hero.jpg'
import descubriImg from '../../assets/images/descubri.jpg'
import participaImg from '../../assets/images/participa.jpg'
import proponeImg from '../../assets/images/propone.jpg'
import styles from './Home.module.css'

const RECENT_EVENTS_LIMIT = 3

function Home() {
  const { events, loading, error } = useEvents()
  const recentEvents = events.slice(0, RECENT_EVENTS_LIMIT)

  useDocumentTitle('Inicio')

  return (
    <div className={styles.page}>
      {/* SECCI�N 1 - HERO */}
      <section className={styles.hero} aria-label="Introducci�n a VillaguayConectado">
        <img
          src={heroImg}
          alt="Vecinos y familias compartiendo actividades en la plaza principal de Villaguay"
          className={styles.heroBgImage}
          fetchPriority="high"
        />
        <div className={styles.heroOverlay} />
        <div className={styles.heroContent}>
          <p className={styles.heroEyebrow}>La agenda comunitaria de la ciudad</p>
          <h1 className={styles.heroTitle}>VillaguayConectado</h1>
          <p className={styles.heroSubtitle}>
            Descubr� todos los eventos de la ciudad en un solo lugar.
          </p>
          <div className={styles.heroActions}>
            <Button as={Link} to="/eventos" variant="primary" className={styles.heroButton}>
              Ver eventos
            </Button>
            <Button as={Link} to="/proponer-evento" variant="accent" className={styles.heroButton}>
              Proponer evento
            </Button>
          </div>
        </div>
      </section>

      {/* SECCI�N 2 - AS� FUNCIONA VILLAGUAYCONECTADO */}
      <section className={styles.howItWorks} aria-labelledby="how-it-works-heading">
        <div className={styles.sectionHeader}>
          <p className={styles.eyebrow}>Todo en un mismo lugar</p>
          <h2 id="how-it-works-heading">As� funciona VillaguayConectado</h2>
        </div>

        <div className={styles.stepsList}>
          {/* BLOQUE 01 - DESCUBR� */}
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
              <h3 className={styles.stepTitle}>Descubr�</h3>
              <p className={styles.stepDescription}>
                Explor� los eventos publicados y encontr� actividades para disfrutar en la ciudad. Desde ferias y festivales hasta talleres y encuentros comunitarios.
              </p>
              <div>
                <Button as={Link} to="/eventos" variant="primary">
                  Ver eventos
                </Button>
              </div>
            </div>
          </article>

          {/* BLOQUE 02 - PARTICIP� */}
          <article className={`${styles.stepBlock} ${styles.stepBlockReversed}`}>
            <div className={styles.stepImageWrapper}>
              <img
                src={participaImg}
                alt="Vecinos de todas las edades participando en un taller comunitario de alfarer�a"
                className={styles.stepImage}
                loading="lazy"
              />
            </div>
            <div className={styles.stepContent}>
              <span className={styles.stepNumber}>02</span>
              <h3 className={styles.stepTitle}>Particip�</h3>
              <p className={styles.stepDescription}>
                Guard� los eventos que te interesan, sumate a las iniciativas locales y compartilos con amigos y familia para ser parte de la vida comunitaria.
              </p>
              <div>
                <Button as={Link} to="/eventos" variant="primary">
                  Explorar actividades
                </Button>
              </div>
            </div>
          </article>

          {/* BLOQUE 03 - PROPON� */}
          <article className={styles.stepBlock}>
            <div className={styles.stepImageWrapper}>
              <img
                src={proponeImg}
                alt="Organizaci�n y preparaci�n de folletos para un taller de arte en la ciudad"
                className={styles.stepImage}
                loading="lazy"
              />
            </div>
            <div className={styles.stepContent}>
              <span className={styles.stepNumber}>03</span>
              <h3 className={styles.stepTitle}>Propon�</h3>
              <p className={styles.stepDescription}>
                �Ten�s un taller, pe�a, muestra o actividad? Envi� tu propuesta para que el equipo administrador la revise y se publique en la agenda comunitaria.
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

      {/* SECCI�N PWA - CTA CONTEXTUAL DE INSTALACI�N (aparece �nicamente si la app puede instalarse) */}
      <PwaInstallCta />

      {/* SECCI�N 3 - EVENTOS RECIENTES */}
      <section className={styles.recentEvents} aria-labelledby="recent-events-heading">
        <div className={styles.recentEventsHeader}>
          <div>
            <p className={styles.eyebrow}>Agenda comunitaria</p>
            <h2 id="recent-events-heading">Eventos recientemente publicados</h2>
          </div>
          <Link to="/eventos" className={styles.link}>
            Ver todos
          </Link>
        </div>

        {loading && <p className={styles.message}>Cargando eventos...</p>}

        {!loading && error && (
          <p className={styles.message}>
            Ocurri� un problema al cargar los eventos. Intent� nuevamente en unos minutos.
          </p>
        )}

        {!loading && !error && recentEvents.length === 0 && (
          <p className={styles.message}>
            Todav�a no hay eventos publicados. Volv� pronto.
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
    </div>
  )
}

export default Home
