import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { CalendarPlus, ExternalLink, ShieldCheck, Store } from 'lucide-react'
import Alert from '../../components/ui/Alert/Alert'
import Badge from '../../components/ui/Badge/Badge'
import Button from '../../components/ui/Button/Button'
import EmptyState from '../../components/ui/EmptyState/EmptyState'
import FormField from '../../components/ui/FormField/FormField'
import useAuth from '../../hooks/useAuth'
import useDocumentTitle from '../../hooks/useDocumentTitle'
import {
  getOwnedBusinesses,
  getUserClaims,
  updateOwnedBusiness,
} from '../../services/claimService'
import { getBusinessMetrics } from '../../services/metricsService'
import { formatHoursInput } from '../../utils/serviceDirectory'
import styles from './MyBusiness.module.css'
import BusinessCampaigns from '../News/BusinessCampaigns'

function claimStatusBadge(status) {
  if (status === 'approved') return { variant: 'approved', label: 'Aprobado' }
  if (status === 'rejected') return { variant: 'rejected', label: 'Rechazado' }
  return { variant: 'pending', label: 'En revisión' }
}

function MyBusiness() {
  useDocumentTitle('Mi negocio')
  const { user } = useAuth()
  const [businesses, setBusinesses] = useState([])
  const [claims, setClaims] = useState([])
  const [selectedId, setSelectedId] = useState('')
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [feedback, setFeedback] = useState(null)
  const [metrics, setMetrics] = useState(null)
  const [formValues, setFormValues] = useState({
    description: '',
    hoursText: '',
    contactConfirmed: false,
    phone: '',
    whatsapp: '',
    instagram: '',
    menuUrl: '',
    website: '',
  })

  useEffect(() => {
    let isMounted = true

    async function load() {
      if (!user?.uid) {
        setLoading(false)
        return
      }
      setLoading(true)
      try {
        const [ownedList, claimList] = await Promise.all([
          getOwnedBusinesses(user.uid),
          getUserClaims(user.uid),
        ])
        if (!isMounted) return
        setBusinesses(ownedList)
        setClaims(claimList)
        if (ownedList.length > 0) {
          const first = ownedList[0]
          setSelectedId(first.id)
          getBusinessMetrics(first.id).then((m) => { if (isMounted) setMetrics(m) })
          setFormValues({
            description: first.description || '',
            hoursText: formatHoursInput(first.hours),
            contactConfirmed: Boolean(first.contactConfirmed),
            phone: first.phone || '',
            whatsapp: first.whatsapp || '',
            instagram: first.instagram || '',
            menuUrl: first.menuUrl || '',
            website: first.website || '',
          })
        }
      } catch {
        if (isMounted) {
          setFeedback({
            variant: 'error',
            message: 'No pudimos cargar tus fichas. Intentá recargar la página.',
          })
        }
      } finally {
        if (isMounted) setLoading(false)
      }
    }

    load()
    return () => {
      isMounted = false
    }
  }, [user?.uid])

  const activeBusiness = businesses.find((item) => item.id === selectedId) || null

  function handleSelectBusiness(nextId) {
    setSelectedId(nextId)
    setFeedback(null)
    const found = businesses.find((item) => item.id === nextId)
    if (found) {
      getBusinessMetrics(found.id).then(setMetrics)
      setFormValues({
        description: found.description || '',
        hoursText: formatHoursInput(found.hours),
        contactConfirmed: Boolean(found.contactConfirmed),
        phone: found.phone || '',
        whatsapp: found.whatsapp || '',
        instagram: found.instagram || '',
        menuUrl: found.menuUrl || '',
        website: found.website || '',
      })
    }
  }

  function handleChange(event) {
    const { name, value, type, checked } = event.target
    setFormValues((prev) => ({
      ...prev,
      [name]: type === 'checkbox' ? checked : value,
    }))
  }

  async function handleSubmit(event) {
    event.preventDefault()
    if (!activeBusiness || !user?.uid || saving) return
    setSaving(true)
    setFeedback(null)
    try {
      await updateOwnedBusiness({
        businessId: activeBusiness.id,
        userId: user.uid,
        values: formValues,
      })
      setBusinesses((prev) =>
        prev.map((item) =>
          item.id === activeBusiness.id
            ? {
                ...item,
                description: formValues.description.trim(),
                contactConfirmed: formValues.contactConfirmed,
                phone: formValues.contactConfirmed ? formValues.phone.trim() : '',
                whatsapp: formValues.contactConfirmed ? formValues.whatsapp.trim() : '',
                instagram: formValues.contactConfirmed ? formValues.instagram.trim() : '',
                menuUrl: formValues.contactConfirmed ? formValues.menuUrl.trim() : '',
                website: formValues.contactConfirmed ? formValues.website.trim() : '',
              }
            : item,
        ),
      )
      setFeedback({
        variant: 'success',
        message: 'Cambios guardados y publicados en tu ficha.',
      })
    } catch {
      setFeedback({
        variant: 'error',
        message: 'No pudimos guardar los cambios. Verificá tu conexión e intentá nuevamente.',
      })
    } finally {
      setSaving(false)
    }
  }

  return (
    <section className={styles.page}>
      <header className={styles.header}>
        <div>
          <h1>Mi negocio</h1>
          <p className={styles.subtitle}>
            Administrá la información pública de tu comercio verificado y difundí actividades.
          </p>
        </div>
        <Button as={Link} to="/proponer-evento" variant="primary">
          <CalendarPlus size={18} aria-hidden="true" /> Proponer evento
        </Button>
      </header>

      {feedback ? <Alert variant={feedback.variant}>{feedback.message}</Alert> : null}

      {loading ? (
        <p>Cargando tus negocios…</p>
      ) : businesses.length === 0 ? (
        <EmptyState
          title="Todavía no tenés un comercio verificado"
          description="Buscá tu negocio en Servicios y tocá “Reclamar esta ficha” para vincularlo a tu cuenta."
        >
          <Button as={Link} to="/servicios" variant="primary">
            <Store size={16} aria-hidden="true" /> Buscar mi negocio
          </Button>
        </EmptyState>
      ) : (
        <div className={styles.card}>
          <div className={styles.businessHeader}>
            <div>
              <span className={styles.verifiedTag}>
                <ShieldCheck size={16} aria-hidden="true" /> Negocio verificado
              </span>
              <h2>{activeBusiness?.name}</h2>
              {activeBusiness?.address ? (
                <p className={styles.address}>{activeBusiness.address}</p>
              ) : null}
            </div>
            <div className={styles.topActions}>
              {businesses.length > 1 ? (
                <select
                  aria-label="Seleccionar negocio"
                  className={styles.select}
                  value={selectedId}
                  onChange={(e) => handleSelectBusiness(e.target.value)}
                >
                  {businesses.map((biz) => (
                    <option key={biz.id} value={biz.id}>
                      {biz.name}
                    </option>
                  ))}
                </select>
              ) : null}
              {activeBusiness ? (
                <Button
                  as={Link}
                  to={`/servicios/${encodeURIComponent(activeBusiness.id)}`}
                  variant="secondary"
                >
                  Ver ficha pública <ExternalLink size={15} aria-hidden="true" />
                </Button>
              ) : null}
            </div>
          </div>

          <form className={styles.form} onSubmit={handleSubmit}>
            <FormField
              label="Descripción / Qué ofrecés"
              name="description"
              type="textarea"
              rows={3}
              value={formValues.description}
              onChange={handleChange}
              placeholder="Contale a los vecinos qué productos o servicios ofrecés."
            />

            <FormField
              label="Horarios de atención (una franja por línea)"
              name="hoursText"
              type="textarea"
              rows={3}
              value={formValues.hoursText}
              onChange={handleChange}
              placeholder={'Lunes a viernes 08:30–12:00 y 16:30–20:30\nSábados 09:00–12:30'}
            />

            <label className={styles.confirmBox}>
              <input
                type="checkbox"
                name="contactConfirmed"
                checked={formValues.contactConfirmed}
                onChange={handleChange}
              />
              <span>Autorizo publicar mis teléfonos, WhatsApp y redes en la ficha pública</span>
            </label>

            <div className={styles.twoCols}>
              <FormField
                label="WhatsApp"
                name="whatsapp"
                type="tel"
                value={formValues.whatsapp}
                onChange={handleChange}
                placeholder="3455 43-6036"
              />
              <FormField
                label="Teléfono"
                name="phone"
                type="tel"
                value={formValues.phone}
                onChange={handleChange}
                placeholder="03455-421000"
              />
            </div>

            <div className={styles.twoCols}>
              <FormField
                label="Instagram"
                name="instagram"
                value={formValues.instagram}
                onChange={handleChange}
                placeholder="@tucomercio"
              />
              <FormField
                label="Carta digital / Catálogo"
                name="menuUrl"
                type="url"
                value={formValues.menuUrl}
                onChange={handleChange}
                placeholder="https://..."
              />
            </div>

            <FormField
              label="Sitio web"
              name="website"
              type="url"
              value={formValues.website}
              onChange={handleChange}
              placeholder="https://..."
            />

            <div className={styles.actions}>
              <Button type="submit" variant="primary" disabled={saving}>
                {saving ? 'Guardando…' : 'Guardar cambios'}
              </Button>
            </div>
          </form>

          {activeBusiness && <BusinessCampaigns key={activeBusiness.id} businessId={activeBusiness.id} />}
          {metrics ? (
            <div className={styles.claimsSection}>
              <h3>Métricas de tu ficha</h3>
              <p className={styles.claimMeta}>
                Vistas: <strong>{metrics.views}</strong> · WhatsApp: <strong>{metrics.whatsapp}</strong> ·
                Llamadas: <strong>{metrics.phone}</strong> · Cómo llegar: <strong>{metrics.directions}</strong> ·
                Aperturas de reseña: <strong>{metrics.review}</strong> · Instagram: <strong>{metrics.instagram}</strong> ·
                Carta: <strong>{metrics.menu}</strong> · Web: <strong>{metrics.website}</strong>
              </p>
            </div>
          ) : null}
        </div>
      )}

      {claims.length > 0 ? (
        <section className={styles.claimsSection} aria-labelledby="my-claims-heading">
          <h2 id="my-claims-heading">Mis solicitudes de reclamo</h2>
          <ul className={styles.claimsList}>
            {claims.map((claim) => {
              const badge = claimStatusBadge(claim.status)
              return (
                <li key={claim.id} className={styles.claimItem}>
                  <div>
                    <strong>{claim.businessName || `Ficha #${claim.businessId}`}</strong>
                    <span className={styles.claimMeta}>
                      Vínculo: {claim.relationship} · Tel: {claim.contactPhone}
                    </span>
                    {claim.reviewNote ? (
                      <span className={styles.claimMeta}>Nota: {claim.reviewNote}</span>
                    ) : null}
                  </div>
                  <Badge variant={badge.variant}>{badge.label}</Badge>
                </li>
              )
            })}
          </ul>
        </section>
      ) : null}
    </section>
  )
}

export default MyBusiness
