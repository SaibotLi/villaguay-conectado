import { useEffect, useMemo, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import { CheckCircle2, ExternalLink, Plus, RefreshCw, Trash2, Upload, X } from 'lucide-react'
import Alert from '../../components/ui/Alert/Alert'
import Badge from '../../components/ui/Badge/Badge'
import Button from '../../components/ui/Button/Button'
import EmptyState from '../../components/ui/EmptyState/EmptyState'
import useAuth from '../../hooks/useAuth'
import useDocumentTitle from '../../hooks/useDocumentTitle'
import { usePublicServices } from '../../hooks/usePublicServices'
import { uploadEventImage } from '../../services/mediaService'
import {
  confirmRentalAvailability,
  deleteRental,
  listRentals,
  saveRental,
  setRentalStatus,
} from '../../services/rentalService'
import {
  formatBedrooms,
  formatExpenses,
  formatRentalPrice,
  formatVerificationLabel,
  MAX_RENTAL_IMAGES,
  rentalPropertyTypeLabels,
  rentalPropertyTypes,
  rentalStatusBadgeVariants,
  rentalStatusLabels,
} from '../../utils/rentalUtils'
import styles from './Rentals.module.css'

const blank = {
  title: '',
  propertyType: 'departamento',
  bedrooms: 1,
  zone: 'Centro',
  addressLabel: '',
  price: '',
  currency: 'ARS',
  expenses: '',
  description: '',
  imageUrls: [],
  businessId: '',
  agencyName: '',
  contactPhone: '',
}

export default function AdminRentals() {
  useDocumentTitle('Panel de alquileres')
  const { user } = useAuth()
  const { services } = usePublicServices()
  const [items, setItems] = useState(null)
  const [values, setValues] = useState(blank)
  const [imageUrlInput, setImageUrlInput] = useState('')
  const [uploadingImage, setUploadingImage] = useState(false)
  const [editorOpen, setEditorOpen] = useState(false)
  const [statusFilter, setStatusFilter] = useState('all')
  const [busy, setBusy] = useState(false)
  const [refreshing, setRefreshing] = useState(false)
  const [error, setError] = useState('')
  const [notice, setNotice] = useState('')
  const formRef = useRef(null)

  const agencies = useMemo(() => {
    const list = [...services]
    return list.sort((a, b) => {
      const aIsAgency = /inmobiliari/i.test(a.category || '') ? 0 : 1
      const bIsAgency = /inmobiliari/i.test(b.category || '') ? 0 : 1
      if (aIsAgency !== bIsAgency) return aIsAgency - bIsAgency
      return (a.name || '').localeCompare(b.name || '', 'es-AR')
    })
  }, [services])

  async function refreshList({ showSpinner = false } = {}) {
    if (showSpinner) setRefreshing(true)
    setError('')
    try {
      setItems(await listRentals({ admin: true }))
    } catch {
      setError('No se pudo cargar el panel de alquileres. Revisá las reglas de Firestore para la colección rentals.')
    } finally {
      if (showSpinner) setRefreshing(false)
    }
  }

  useEffect(() => {
    let active = true
    listRentals({ admin: true }).then((result) => {
      if (active) setItems(result)
    }).catch(() => {
      if (active) {
        setError('No se pudo cargar el panel de alquileres. Revisá las reglas de Firestore para la colección rentals.')
      }
    })
    return () => { active = false }
  }, [])

  function openEditor(nextValues = blank) {
    setValues({
      ...blank,
      ...nextValues,
      imageUrls: Array.isArray(nextValues.imageUrls) ? [...nextValues.imageUrls].slice(0, MAX_RENTAL_IMAGES) : [],
    })
    setImageUrlInput('')
    setEditorOpen(true)
    window.requestAnimationFrame(() => {
      formRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' })
    })
  }

  function closeEditor() {
    setValues(blank)
    setImageUrlInput('')
    setEditorOpen(false)
  }

  async function mutate(action, message, closeAfter = false) {
    setBusy(true)
    setError('')
    setNotice('')
    try {
      await action()
      if (closeAfter) closeEditor()
      setNotice(message)
      setItems(await listRentals({ admin: true }))
    } catch (cause) {
      setError(cause.code === 'permission-denied' ? 'Firestore no autorizó la operación.' : cause.message)
    } finally {
      setBusy(false)
    }
  }

  function handleAgencyChange(event) {
    const businessId = event.target.value
    const selected = services.find((entry) => entry.id === businessId)
    setValues((current) => ({
      ...current,
      businessId,
      agencyName: selected ? selected.name : current.agencyName,
      contactPhone: current.contactPhone || selected?.whatsapp || selected?.phone || '',
    }))
  }

  async function handleFileUpload(event) {
    const files = Array.from(event.target.files || [])
    event.target.value = ''
    if (!files.length) return

    const remaining = MAX_RENTAL_IMAGES - values.imageUrls.length
    if (remaining <= 0) {
      setError(`Podés subir hasta ${MAX_RENTAL_IMAGES} fotos por aviso.`)
      return
    }

    setUploadingImage(true)
    setError('')
    try {
      const uploaded = []
      for (const file of files.slice(0, remaining)) {
        const result = await uploadEventImage(file)
        if (result?.url) uploaded.push(result.url)
      }
      setValues((current) => ({
        ...current,
        imageUrls: [...current.imageUrls, ...uploaded].slice(0, MAX_RENTAL_IMAGES),
      }))
    } catch (cause) {
      setError(cause.message || 'No se pudo subir la foto.')
    } finally {
      setUploadingImage(false)
    }
  }

  function handleAddImageUrl() {
    const trimmed = imageUrlInput.trim()
    if (!trimmed) return
    if (values.imageUrls.length >= MAX_RENTAL_IMAGES) {
      setError(`Podés cargar hasta ${MAX_RENTAL_IMAGES} fotos por aviso.`)
      return
    }
    try {
      const parsed = new URL(trimmed)
      if (parsed.protocol !== 'https:' || parsed.username || parsed.password) {
        throw new Error('La URL de la foto debe comenzar con https://')
      }
      setError('')
      setValues((current) => ({
        ...current,
        imageUrls: current.imageUrls.includes(parsed.href)
          ? current.imageUrls
          : [...current.imageUrls, parsed.href].slice(0, MAX_RENTAL_IMAGES),
      }))
      setImageUrlInput('')
    } catch {
      setError('Ingresá una URL HTTPS válida para la foto.')
    }
  }

  function handleRemoveImage(index) {
    setValues((current) => ({
      ...current,
      imageUrls: current.imageUrls.filter((_, currentIndex) => currentIndex !== index),
    }))
  }

  function handleSubmit(event) {
    event.preventDefault()
    const status = event.nativeEvent.submitter?.value === 'available' ? 'available' : 'draft'
    void mutate(
      () => saveRental(values, status, values.id, user?.uid || ''),
      status === 'available' ? 'Alquiler publicado.' : 'Borrador guardado.',
      true,
    )
  }

  function handleDelete(item) {
    if (!window.confirm(`¿Eliminar el aviso "${item.title}"? Esta acción no se puede deshacer.`)) return
    void mutate(() => deleteRental(item.id), 'Aviso eliminado.', values.id === item.id)
  }

  const counts = useMemo(() => {
    const result = { available: 0, draft: 0, rented: 0, all: 0 }
    for (const item of items || []) {
      result.all += 1
      if (Object.hasOwn(result, item.status)) result[item.status] += 1
    }
    return result
  }, [items])

  const filteredItems = useMemo(() => {
    if (!items) return null
    if (statusFilter === 'all') return items
    return items.filter((item) => item.status === statusFilter)
  }, [items, statusFilter])

  const field = (name) => ({
    value: values[name],
    onChange: (event) => setValues((current) => ({ ...current, [name]: event.target.value })),
  })

  return (
    <section className={styles.section}>
      <div className={styles.header}>
        <div>
          <h1>Panel de alquileres</h1>
          <p className={styles.subtitle}>Cargá propiedades con hasta 3 fotos y confirmá su disponibilidad.</p>
        </div>
        <div className={styles.actions}>
          <Button variant="secondary" disabled={busy || refreshing} onClick={() => void refreshList({ showSpinner: true })}>
            <RefreshCw size={15} aria-hidden="true" />
            {refreshing ? 'Actualizando…' : 'Actualizar'}
          </Button>
          <Button onClick={() => openEditor(blank)}>
            <Plus size={15} aria-hidden="true" />
            Nuevo alquiler
          </Button>
          <Button as={Link} to="/alquileres" variant="ghost">Ver vista pública</Button>
        </div>
      </div>

      {error && <div className={styles.feedbackBanner}><Alert variant="error">{error}</Alert></div>}
      {notice && <div className={styles.feedbackBanner}><Alert variant="success">{notice}</Alert></div>}

      <div className={styles.kpiGrid} aria-label="Resumen de alquileres">
        <button type="button" className={styles.kpiCard} onClick={() => setStatusFilter('available')}>
          <span className={styles.kpiLabel}>Disponibles</span>
          <strong className={styles.kpiValue}>{items ? counts.available : '—'}</strong>
        </button>
        <button type="button" className={styles.kpiCard} onClick={() => setStatusFilter('draft')}>
          <span className={styles.kpiLabel}>Borradores</span>
          <strong className={styles.kpiValue}>{items ? counts.draft : '—'}</strong>
        </button>
        <button type="button" className={styles.kpiCard} onClick={() => setStatusFilter('rented')}>
          <span className={styles.kpiLabel}>Alquilados</span>
          <strong className={styles.kpiValue}>{items ? counts.rented : '—'}</strong>
        </button>
        <button type="button" className={styles.kpiCard} onClick={() => setStatusFilter('all')}>
          <span className={styles.kpiLabel}>Total</span>
          <strong className={styles.kpiValue}>{items ? counts.all : '—'}</strong>
        </button>
      </div>

      {editorOpen && (
        <form ref={formRef} className={styles.form} onSubmit={handleSubmit}>
          <div className={styles.subHeader}>
            <h2>{values.id ? 'Editar alquiler' : 'Nuevo alquiler'}</h2>
            <Button type="button" variant="ghost" onClick={closeEditor} disabled={busy || uploadingImage}>
              <X size={16} aria-hidden="true" />
              Cerrar
            </Button>
          </div>

          <label>
            Título del aviso
            <input {...field('title')} required maxLength={140} placeholder="Ej: Depto 1 dormitorio céntrico con balcón" />
          </label>

          <div className={styles.formRow}>
            <label>
              Tipo de propiedad
              <select {...field('propertyType')}>
                {rentalPropertyTypes.map((type) => (
                  <option key={type.value} value={type.value}>{type.label}</option>
                ))}
              </select>
            </label>
            <label>
              Dormitorios
              <input {...field('bedrooms')} type="number" min="0" max="20" />
            </label>
          </div>

          <div className={styles.formRow}>
            <label>
              Barrio o zona
              <input {...field('zone')} required maxLength={80} placeholder="Ej: Centro, Villa Adela, Zona Este" />
            </label>
            <label>
              Referencia de ubicación (opcional)
              <input {...field('addressLabel')} maxLength={140} placeholder="Ej: A 2 cuadras de Plaza 25 de Mayo" />
            </label>
          </div>

          <div className={styles.formRow}>
            <label>
              Precio mensual
              <input {...field('price')} type="number" min="1" step="1000" required placeholder="350000" />
            </label>
            <div className={styles.formRow}>
              <label>
                Moneda
                <select {...field('currency')}>
                  <option value="ARS">ARS ($)</option>
                  <option value="USD">USD</option>
                </select>
              </label>
              <label>
                Expensas (opcional)
                <input {...field('expenses')} type="number" min="0" step="1000" placeholder="0" />
              </label>
            </div>
          </div>

          <label>
            Inmobiliaria vinculada (opcional)
            <select value={values.businessId} onChange={handleAgencyChange}>
              <option value="">Sin vincular a ficha de Servicios</option>
              {agencies.map((agency) => (
                <option key={agency.id} value={agency.id}>
                  {agency.name}{/inmobiliari/i.test(agency.category || '') ? ' (Inmobiliaria)' : ''}
                </option>
              ))}
            </select>
          </label>

          <div className={styles.formRow}>
            <label>
              Nombre de inmobiliaria / contacto
              <input {...field('agencyName')} maxLength={120} placeholder="Ej: Inmobiliaria Hoet" />
            </label>
            <label>
              WhatsApp / teléfono de consulta
              <input {...field('contactPhone')} maxLength={60} placeholder="Ej: 3455 123456" />
            </label>
          </div>

          <label>
            Descripción y condiciones
            <textarea
              {...field('description')}
              rows={4}
              maxLength={1200}
              placeholder="Ej: Cocina comedor, patio chico, garage. Acepta mascota pequeña. Requisitos: garantía recibo de sueldo."
            />
          </label>

          <div className={styles.imageManager}>
            <div className={styles.subHeader}>
              <strong>Fotos ({values.imageUrls.length}/{MAX_RENTAL_IMAGES})</strong>
              {values.imageUrls.length < MAX_RENTAL_IMAGES && (
                <label className={styles.meta} style={{ cursor: 'pointer', display: 'inline-flex', alignItems: 'center', gap: 6 }}>
                  <Upload size={15} aria-hidden="true" />
                  <span>{uploadingImage ? 'Subiendo…' : 'Subir desde el celular / PC'}</span>
                  <input
                    type="file"
                    accept="image/jpeg,image/png,image/webp"
                    multiple
                    disabled={uploadingImage || busy}
                    onChange={(event) => void handleFileUpload(event)}
                    style={{ display: 'none' }}
                  />
                </label>
              )}
            </div>

            {values.imageUrls.length > 0 && (
              <div className={styles.imageSlots}>
                {values.imageUrls.map((url, index) => (
                  <div className={styles.imageSlot} key={url}>
                    <img src={url} alt={`Foto ${index + 1}`} />
                    <button
                      type="button"
                      className={styles.removeImageBtn}
                      onClick={() => handleRemoveImage(index)}
                      aria-label={`Quitar foto ${index + 1}`}
                    >
                      <X size={14} aria-hidden="true" />
                    </button>
                  </div>
                ))}
              </div>
            )}

            {values.imageUrls.length < MAX_RENTAL_IMAGES && (
              <div className={styles.urlAddRow}>
                <input
                  type="url"
                  value={imageUrlInput}
                  onChange={(event) => setImageUrlInput(event.target.value)}
                  placeholder="O pegá una URL HTTPS de foto"
                />
                <Button type="button" variant="secondary" onClick={handleAddImageUrl} disabled={!imageUrlInput.trim()}>
                  Agregar URL
                </Button>
              </div>
            )}
          </div>

          <div className={styles.actions}>
            <Button type="submit" value="available" disabled={busy || uploadingImage}>
              Publicar disponible
            </Button>
            <Button type="submit" value="draft" variant="secondary" disabled={busy || uploadingImage}>
              Guardar borrador
            </Button>
            <Button type="button" variant="ghost" onClick={closeEditor} disabled={busy || uploadingImage}>
              Cancelar
            </Button>
          </div>
        </form>
      )}

      <div className={styles.filterBar} role="tablist" aria-label="Filtrar alquileres por estado">
        {[
          { key: 'available', label: 'Disponibles', count: counts.available },
          { key: 'draft', label: 'Borradores', count: counts.draft },
          { key: 'rented', label: 'Alquilados', count: counts.rented },
          { key: 'all', label: 'Todos', count: counts.all },
        ].map((tab) => (
          <button
            key={tab.key}
            type="button"
            role="tab"
            aria-selected={statusFilter === tab.key}
            className={`${styles.filterChip} ${statusFilter === tab.key ? styles.filterChipActive : ''}`}
            onClick={() => setStatusFilter(tab.key)}
          >
            {tab.label} ({items ? tab.count : '—'})
          </button>
        ))}
      </div>

      {!items && !error && <p role="status" className={styles.meta}>Cargando alquileres…</p>}

      {filteredItems?.length === 0 && (
        <EmptyState
          title="No hay alquileres en esta vista"
          description="Cargá la primera propiedad real para empezar a probar con inmobiliarias."
        >
          <Button onClick={() => openEditor(blank)}>
            <Plus size={15} aria-hidden="true" />
            Nuevo alquiler
          </Button>
        </EmptyState>
      )}

      {filteredItems?.length > 0 && (
        <div className={styles.adminList}>
          {filteredItems.map((item) => {
            const bedroomsText = formatBedrooms(item.bedrooms, item.propertyType)
            const expensesText = formatExpenses(item.expenses, item.currency)
            return (
              <article className={styles.adminCard} key={item.id}>
                <div className={styles.adminCardTop}>
                  <div className={styles.actions}>
                    <Badge variant={rentalStatusBadgeVariants[item.status] || 'pending'}>
                      {rentalStatusLabels[item.status] || item.status}
                    </Badge>
                    <span className={styles.typePill}>
                      {rentalPropertyTypeLabels[item.propertyType] || 'Alquiler'}
                    </span>
                    <span className={styles.meta}>
                      {item.imageUrls?.length || 0}/{MAX_RENTAL_IMAGES} fotos
                    </span>
                  </div>
                  <span className={styles.meta}>{formatVerificationLabel(item.verifiedAt)}</span>
                </div>

                <h3>{item.title}</h3>
                <p className={styles.meta}>
                  <strong>{formatRentalPrice(item.price, item.currency)}</strong>
                  {expensesText ? ` ${expensesText}` : ''}
                  {item.zone ? ` · ${item.zone}` : ''}
                  {bedroomsText ? ` · ${bedroomsText}` : ''}
                  {item.agencyName ? ` · ${item.agencyName}` : ''}
                </p>

                <div className={styles.actions}>
                  {item.status === 'available' && (
                    <Button
                      variant="secondary"
                      disabled={busy}
                      onClick={() => void mutate(() => confirmRentalAvailability(item.id), 'Disponibilidad confirmada hoy.')}
                    >
                      <CheckCircle2 size={15} aria-hidden="true" />
                      Confirmar hoy
                    </Button>
                  )}
                  {item.status === 'available' ? (
                    <Button
                      variant="secondary"
                      disabled={busy}
                      onClick={() => void mutate(() => setRentalStatus(item.id, 'rented'), 'Marcado como alquilado.')}
                    >
                      Marcar alquilado
                    </Button>
                  ) : (
                    <Button
                      disabled={busy}
                      onClick={() => void mutate(() => setRentalStatus(item.id, 'available'), 'Alquiler publicado como disponible.')}
                    >
                      Publicar disponible
                    </Button>
                  )}
                  <Button variant="secondary" disabled={busy} onClick={() => openEditor(item)}>
                    Editar
                  </Button>
                  {item.status === 'available' && (
                    <Button as={Link} to={`/alquileres/${encodeURIComponent(item.id)}`} variant="ghost">
                      <ExternalLink size={14} aria-hidden="true" />
                      Ver público
                    </Button>
                  )}
                  <Button variant="ghost" disabled={busy} onClick={() => handleDelete(item)}>
                    <Trash2 size={14} aria-hidden="true" />
                    Eliminar
                  </Button>
                </div>
              </article>
            )
          })}
        </div>
      )}
    </section>
  )
}
