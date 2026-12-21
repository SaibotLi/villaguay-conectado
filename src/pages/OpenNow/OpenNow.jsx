import { useEffect, useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import {
  Clock,
  ExternalLink,
  HeartPulse,
  MapPin,
  MessageCircle,
  Moon,
  Phone,
  ShieldAlert,
  Store,
  Utensils,
} from 'lucide-react'
import Button from '../../components/ui/Button/Button'
import EmptyState from '../../components/ui/EmptyState/EmptyState'
import useDocumentTitle from '../../hooks/useDocumentTitle'
import { usePublicServices } from '../../hooks/usePublicServices'
import { buildWhatsAppUrl } from '../../utils/rentalUtils'
import { getServiceOpenStatus } from '../../utils/serviceHours'
import styles from './OpenNow.module.css'

const timeFormatter = new Intl.DateTimeFormat('es-AR', {
  timeZone: 'America/Argentina/Buenos_Aires',
  weekday: 'long',
  hour: '2-digit',
  minute: '2-digit',
  hourCycle: 'h23',
})

function is24Hours(hours) {
  const text = Array.isArray(hours) ? hours.join(' ') : String(hours || '')
  return /\b24\s*h(oras|s)?\b/i.test(text)
}

function classifyGroup(item) {
  if (is24Hours(item.hours)) return 'always'
  const category = (item.category || '').toLowerCase()
  const name = (item.name || '').toLowerCase()
  const text = `${category} ${name}`
  if (/boliche|bar\b|bares|trago/.test(text)) {
    return 'nightlife'
  }
  if (/gastronom|rotiser|helader|pizzer|cafe|café|restauran|panader/.test(text)) {
    return 'food'
  }
  if (/kiosc|autoservicio|supermercado|despensa|almacen|almacén/.test(text)) {
    return 'kiosks'
  }
  return 'other'
}

const groupMeta = [
  { key: 'always', label: 'Abiertos las 24 horas', chipLabel: '24 hs', icon: Clock },
  { key: 'food', label: 'Comida y gastronomía', chipLabel: 'Comida', icon: Utensils },
  { key: 'nightlife', label: 'Bares y boliches', chipLabel: 'Bares y boliches', icon: Moon },
  { key: 'kiosks', label: 'Kioscos y almacenes', chipLabel: 'Kioscos', icon: Store },
  { key: 'other', label: 'Otros comercios y servicios', chipLabel: 'Otros', icon: Store },
]

function OpenServiceCard({ item }) {
  const alwaysOpen = is24Hours(item.hours)
  const phone = item.phone || ''
  const whatsapp = item.whatsapp || ''
  const waUrl = whatsapp ? buildWhatsAppUrl(whatsapp, `Hola! Los encontré abiertos ahora en VillaguayConectado.`) : ''
  const telHref = phone ? `tel:${String(phone).replace(/\D+/g, '')}` : ''
  const hoursLine = Array.isArray(item.hours) ? item.hours[0] : ''

  return (
    <article className={styles.card}>
      <div className={styles.cardTop}>
        {item.category && <span className={styles.category}>{item.category}</span>}
        <span className={alwaysOpen ? styles.badge24 : styles.badgeOpen}>
          {alwaysOpen ? '24 hs' : 'Abierto ahora'}
        </span>
      </div>

      <h3>{item.name}</h3>

      {item.address && (
        <span className={styles.meta}>
          <MapPin size={14} aria-hidden="true" />
          {item.address}
        </span>
      )}

      {hoursLine && <p className={styles.hoursPreview}>{hoursLine}</p>}

      <div className={styles.actions}>
        <Button as={Link} to={`/servicios/${encodeURIComponent(item.id)}`} variant="secondary">
          Ver ficha
        </Button>
        {waUrl && (
          <Button as="a" href={waUrl} target="_blank" rel="noopener noreferrer">
            <MessageCircle size={15} aria-hidden="true" />
            WhatsApp
          </Button>
        )}
        {!waUrl && telHref && (
          <Button as="a" href={telHref} variant="secondary">
            <Phone size={15} aria-hidden="true" />
            Llamar
          </Button>
        )}
      </div>
    </article>
  )
}

export default function OpenNow() {
  useDocumentTitle('Abierto ahora en Villaguay')
  const { services } = usePublicServices()
  const [now, setNow] = useState(() => new Date())
  const [selectedGroup, setSelectedGroup] = useState('all')

  useEffect(() => {
    const timer = window.setInterval(() => setNow(new Date()), 60000)
    return () => window.clearInterval(timer)
  }, [])

  const openServices = useMemo(() => (
    services
      .filter((item) => getServiceOpenStatus(item.hours, now) === 'open')
      .map((item) => ({ ...item, openGroup: classifyGroup(item) }))
      .sort((a, b) => (a.name || '').localeCompare(b.name || '', 'es-AR'))
  ), [services, now])

  const grouped = useMemo(() => {
    const map = { always: [], food: [], nightlife: [], kiosks: [], other: [] }
    for (const item of openServices) {
      map[item.openGroup].push(item)
    }
    return map
  }, [openServices])

  const activeGroups = groupMeta.filter((group) => grouped[group.key].length > 0)
  const visibleGroups = selectedGroup === 'all'
    ? activeGroups
    : activeGroups.filter((group) => group.key === selectedGroup)

  const formattedNow = timeFormatter.format(now)

  return (
    <section className={styles.section} aria-labelledby="open-now-heading">
      <div className={styles.header}>
        <div>
          <h1 id="open-now-heading">Abierto ahora en Villaguay</h1>
          <p className={styles.subtitle}>
            Locales con horario verificado abiertos en este momento, farmacia de turno y guardias.
          </p>
        </div>
        <div className={styles.clockPill} aria-live="polite">
          <span className={styles.pulseDot} aria-hidden="true" />
          <span>{formattedNow} · {openServices.length} abiertos</span>
        </div>
      </div>

      {/* Salvavidas siempre visibles */}
      <div className={styles.lifelineGrid} aria-label="Accesos rápidos de guardia">
        <article className={`${styles.lifelineCard} ${styles.lifelinePharmacy}`}>
          <div className={styles.lifelineInfo}>
            <strong>
              <HeartPulse size={16} aria-hidden="true" style={{ verticalAlign: '-2px', marginRight: 6 }} />
              Farmacia de turno hoy
            </strong>
            <span>Consultá cuál está abierta ahora y próximas fechas</span>
          </div>
          <Button
            as="a"
            href="https://farmaciasdeturnovillaguay.com/"
            target="_blank"
            rel="noopener noreferrer"
          >
            Ver farmacia
            <ExternalLink size={14} aria-hidden="true" />
          </Button>
        </article>

        <article className={`${styles.lifelineCard} ${styles.lifelineEmergency}`}>
          <div className={styles.lifelineInfo}>
            <strong>
              <ShieldAlert size={16} aria-hidden="true" style={{ verticalAlign: '-2px', marginRight: 6 }} />
              Guardias y emergencias 24 hs
            </strong>
            <span>Llamá en un toque o mirá todos los números</span>
          </div>
          <div className={styles.emergencyLinks}>
            <a className={styles.emergencyChip} href="tel:100"><Phone size={12} aria-hidden="true" />100</a>
            <a className={styles.emergencyChip} href="tel:101"><Phone size={12} aria-hidden="true" />101</a>
            <a className={styles.emergencyChip} href="tel:107"><Phone size={12} aria-hidden="true" />107</a>
            <a className={styles.emergencyChip} href="tel:08007770080">ENERSA</a>
            <Link className={styles.emergencyChip} to="/telefonos-utiles">Ver más</Link>
          </div>
        </article>
      </div>

      {activeGroups.length > 1 && (
        <div className={styles.filterBar} role="tablist" aria-label="Filtrar locales abiertos">
          <button
            type="button"
            role="tab"
            aria-selected={selectedGroup === 'all'}
            className={`${styles.filterChip} ${selectedGroup === 'all' ? styles.filterChipActive : ''}`}
            onClick={() => setSelectedGroup('all')}
          >
            Todos <span className={styles.filterCount}>{openServices.length}</span>
          </button>
          {activeGroups.map(({ key, chipLabel }) => (
            <button
              key={key}
              type="button"
              role="tab"
              aria-selected={selectedGroup === key}
              className={`${styles.filterChip} ${selectedGroup === key ? styles.filterChipActive : ''}`}
              onClick={() => setSelectedGroup(key)}
            >
              {chipLabel} <span className={styles.filterCount}>{grouped[key].length}</span>
            </button>
          ))}
        </div>
      )}

      {openServices.length === 0 ? (
        <EmptyState
          title="No hay comercios con horario cargado abiertos ahora"
          description="Todavía estamos completando horarios de locales nocturnos y 24 hs. Arriba tenés farmacia de turno y emergencias."
        >
          <Button as={Link} to="/servicios">Explorar todos los servicios</Button>
          <Button as={Link} to="/contacto?motivo=negocio" variant="secondary">Sumar horario de mi local</Button>
        </EmptyState>
      ) : (
        visibleGroups.map(({ key, label, icon: GroupIcon }) => (
          <section className={styles.groupSection} key={key} aria-labelledby={`open-group-${key}`}>
            <div className={styles.groupHeader}>
              <h2 id={`open-group-${key}`} className={styles.groupTitle}>
                <GroupIcon size={20} aria-hidden="true" />
                {label}
              </h2>
              <span className={styles.groupCount}>
                {grouped[key].length} {grouped[key].length === 1 ? 'lugar' : 'lugares'}
              </span>
            </div>
            <div className={styles.grid}>
              {grouped[key].map((item) => <OpenServiceCard key={item.id} item={item} />)}
            </div>
          </section>
        ))
      )}

      <div className={styles.noteCard}>
        <p>
          Solo se muestran comercios con horario confirmado. ¿Tenés un kiosco 24 hs, rotisería o remis y no aparecés?
        </p>
        <Button as={Link} to="/contacto?motivo=negocio" variant="secondary">
          Avisanos para sumarte
        </Button>
      </div>
    </section>
  )
}
