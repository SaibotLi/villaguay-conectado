import { useEffect, useMemo, useRef, useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import {
  AlertTriangle,
  Archive,
  ArrowLeft,
  CheckCircle,
  ExternalLink,
  EyeOff,
  FileText,
  LocateFixed,
  MapPin,
  Pencil,
  Plus,
  Search,
  ShieldCheck,
  Store,
  Trash2,
  X,
} from 'lucide-react'
import Alert from '../../components/ui/Alert/Alert'
import Badge from '../../components/ui/Badge/Badge'
import Button from '../../components/ui/Button/Button'
import EmptyState from '../../components/ui/EmptyState/EmptyState'
import FormField from '../../components/ui/FormField/FormField'
import Icon from '../../components/ui/Icon/Icon'
import useAuth from '../../hooks/useAuth'
import useDocumentTitle from '../../hooks/useDocumentTitle'
import { useAdminServices } from '../../hooks/useAdminServices'
import {
  approveBusinessClaim,
  getAllClaimsForAdmin,
  rejectBusinessClaim,
} from '../../services/claimService'
import {
  REPORT_REASONS,
  getConfirmedReportsForAdmin,
  resolveBusinessReport,
} from '../../services/reportService'
import { normalizeSearchText } from '../../utils/searchUtils'
import {
  MAPS_STATUS_OPTIONS,
  buildMapsUrlForEntry,
  findPotentialDuplicates,
  formatHoursInput,
  validateBusinessForm,
} from '../../utils/serviceDirectory'
import styles from './AdminServices.module.css'

const PAGE_SIZE = 24
const CUSTOM_CATEGORY_VALUE = '__custom__'

const EMPTY_FORM = {
  name: '',
  categorySelect: '',
  customCategory: '',
  address: '',
  description: '',
  hoursText: '',
  mapsStatus: 'search',
  mapsUrl: '',
  reviewUrl: '',
  latitude: '',
  longitude: '',
  contactConfirmed: false,
  phone: '',
  whatsapp: '',
  instagram: '',
  menuUrl: '',
  website: '',
  ownerUid: '',
  confirmedBy: '',
  internalNotes: '',
}

function entryToFormValues(entry, knownCategories) {
  if (!entry) return { ...EMPTY_FORM }
  const privateData = entry.privateData || {}
  const category = entry.category || ''
  const isKnownCategory = !category || knownCategories.includes(category)

  return {
    name: entry.name || '',
    categorySelect: isKnownCategory ? category : CUSTOM_CATEGORY_VALUE,
    customCategory: isKnownCategory ? '' : category,
    address: entry.address || '',
    description: entry.description || '',
    hoursText: formatHoursInput(entry.hours),
    mapsStatus: entry.mapsStatus || 'search',
    mapsUrl: entry.mapsUrl || '',
    reviewUrl: entry.reviewUrl || '',
    latitude: entry.latitude || '',
    longitude: entry.longitude || '',
    contactConfirmed: Boolean(entry.contactConfirmed),
    phone: entry.contactConfirmed ? entry.phone || '' : privateData.draftPhone || entry.phone || '',
    whatsapp: entry.contactConfirmed
      ? entry.whatsapp || ''
      : privateData.draftWhatsapp || entry.whatsapp || '',
    instagram: entry.contactConfirmed
      ? entry.instagram || ''
      : privateData.draftInstagram || entry.instagram || '',
    menuUrl: entry.contactConfirmed
      ? entry.menuUrl || ''
      : privateData.draftMenuUrl || entry.menuUrl || '',
    website: entry.contactConfirmed
      ? entry.website || ''
      : privateData.draftWebsite || entry.website || '',
    ownerUid: entry.ownerUid || '',
    confirmedBy: privateData.confirmedBy || '',
    internalNotes: privateData.internalNotes || '',
  }
}

function statusBadgeConfig(status) {
  if (status === 'retired') return { variant: 'rejected', label: 'Retirada' }
  if (status === 'draft') return { variant: 'pending', label: 'Borrador' }
  return { variant: 'approved', label: 'Publicada' }
}

function mapsStatusShortLabel(mapsStatus) {
  if (mapsStatus === 'profile') return 'Maps: Ficha confirmada'
  if (mapsStatus === 'coordinates') return 'Maps: Coordenadas'
  if (mapsStatus === 'listed') return 'Maps: Búsqueda confirmada'
  if (mapsStatus === 'none') return 'Sin Maps'
  return 'Maps: Pendiente'
}

function AdminServices() {
  useDocumentTitle('Panel de servicios')
  const { user } = useAuth()
  const {
    entries,
    categories,
    nextAvailableId,
    loading,
    error,
    reload,
    saveService,
    changeServiceStatus,
    deleteService,
  } = useAdminServices()

  const [searchParams, setSearchParams] = useSearchParams()
  const editorRef = useRef(null)
  const lockRef = useRef(false)

  const editingIdParam = searchParams.get('editar') || ''
  const isCreatingParam = searchParams.get('nueva') === '1'
  const statusFilter = searchParams.get('estado') || 'all'
  const categoryFilter = searchParams.get('rubro') || ''
  const searchQuery = searchParams.get('q') || ''
  const requestedPage = Number(searchParams.get('pagina'))

  const [formValues, setFormValues] = useState(EMPTY_FORM)
  const [formErrors, setFormErrors] = useState({})
  const [feedback, setFeedback] = useState(null)
  const [busyAction, setBusyAction] = useState('')
  const [locatingGps, setLocatingGps] = useState(false)
  const [syncedEditorKey, setSyncedEditorKey] = useState('')
  const [claims, setClaims] = useState([])
  const [reports, setReports] = useState([])

  useEffect(() => {
    let isMounted = true
    async function loadAdminQueues() {
      try {
        const [claimsList, reportsList] = await Promise.all([
          getAllClaimsForAdmin(),
          getConfirmedReportsForAdmin().catch(() => []),
        ])
        if (isMounted) {
          setClaims(claimsList)
          setReports(reportsList)
        }
      } catch {
        // Si aún no hay reclamos o falta permiso, no bloquea el panel.
      }
    }
    loadAdminQueues()
    return () => {
      isMounted = false
    }
  }, [])

  const pendingClaims = useMemo(
    () => claims.filter((item) => item.status === 'pending'),
    [claims],
  )

  async function handleClaimDecision(claim, decision) {
    if (lockRef.current || !user?.uid) return
    const targetEntry = entries.find((item) => item.id === claim.businessId)
    if (decision === 'approved' && !targetEntry) {
      setFeedback({
        variant: 'error',
        message: `No encontramos la ficha #${claim.businessId} para vincular el reclamo.`,
      })
      return
    }
    lockRef.current = true
    setBusyAction(`claim:${claim.id}`)
    setFeedback(null)
    try {
      if (decision === 'approved') {
        await approveBusinessClaim({
          claim,
          entry: targetEntry,
          adminUid: user.uid,
        })
        await reload()
        setFeedback({
          variant: 'success',
          message: `Reclamo aprobado: "${targetEntry.name}" quedó vinculado a ${claim.userName || claim.userEmail || claim.userId}.`,
        })
      } else {
        await rejectBusinessClaim({
          claimId: claim.id,
          adminUid: user.uid,
        })
        setFeedback({
          variant: 'success',
          message: `Reclamo rechazado para "${claim.businessName}".`,
        })
      }
      setClaims((prev) =>
        prev.map((item) =>
          item.id === claim.id ? { ...item, status: decision } : item,
        ),
      )
    } catch (claimError) {
      if (claimError?.code === 'claim-conflict' || claimError?.code === 'claim-already-processed') {
        await reload()
        getAllClaimsForAdmin().then(setClaims).catch(() => {})
      }
      setFeedback({
        variant: 'error',
        message: claimError?.message || 'No pudimos procesar el reclamo. Revisá permisos e intentá nuevamente.',
      })
    } finally {
      lockRef.current = false
      setBusyAction('')
    }
  }

  async function handleDeleteService(entry) {
    if (lockRef.current || entry.inBaseCatalog) return
    if (
      !window.confirm(
        `¿Eliminar definitivamente "${entry.name}" (#${entry.id}) de Firestore? Esta acción no se puede deshacer.`,
      )
    ) {
      return
    }
    lockRef.current = true
    setBusyAction(`${entry.id}:delete`)
    setFeedback(null)
    try {
      await deleteService(entry.id)
      if (editingIdParam === entry.id) {
        closeEditor()
      }
      setFeedback({
        variant: 'success',
        message: `"${entry.name}" (#${entry.id}) fue eliminada definitivamente.`,
      })
    } catch {
      setFeedback({
        variant: 'error',
        message: 'No pudimos eliminar la ficha. Verificá permisos e intentá nuevamente.',
      })
    } finally {
      lockRef.current = false
      setBusyAction('')
    }
  }

  async function handleResolveReport(report, nextStatus) {
    if (lockRef.current || !user?.uid) return
    lockRef.current = true
    setBusyAction(`report:${report.id}`)
    setFeedback(null)
    try {
      await resolveBusinessReport({
        reportId: report.id,
        adminUid: user.uid,
        status: nextStatus,
      })
      setReports((prev) => prev.filter((item) => item.id !== report.id))
      setFeedback({
        variant: 'success',
        message: `Reporte sobre "${report.businessName}" marcado como ${nextStatus === 'dismissed' ? 'desestimado' : 'resuelto'}.`,
      })
    } catch {
      setFeedback({
        variant: 'error',
        message: 'No pudimos actualizar el estado del reporte.',
      })
    } finally {
      lockRef.current = false
      setBusyAction('')
    }
  }

  async function handleDeleteService(entry) {
    if (lockRef.current || entry.inBaseCatalog) return
    if (
      !window.confirm(
        `¿Eliminar definitivamente "${entry.name}" (#${entry.id}) de Firestore? Esta acción no se puede deshacer.`,
      )
    ) {
      return
    }
    lockRef.current = true
    setBusyAction(`${entry.id}:delete`)
    setFeedback(null)
    try {
      await deleteService(entry.id)
      if (editingIdParam === entry.id) {
        closeEditor()
      }
      setFeedback({
        variant: 'success',
        message: `"${entry.name}" (#${entry.id}) fue eliminada definitivamente.`,
      })
    } catch {
      setFeedback({
        variant: 'error',
        message: 'No pudimos eliminar la ficha. Verificá permisos e intentá nuevamente.',
      })
    } finally {
      lockRef.current = false
      setBusyAction('')
    }
  }

  const editingEntry = useMemo(
    () => (editingIdParam ? entries.find((item) => item.id === editingIdParam) || null : null),
    [entries, editingIdParam],
  )

  const editorMode = isCreatingParam ? 'create' : editingIdParam ? 'edit' : null
  const currentEditorKey =
    editorMode === 'edit'
      ? `edit:${editingIdParam}:${editingEntry ? 'ready' : 'missing'}:${loading ? 'loading' : 'loaded'}`
      : editorMode === 'create'
        ? 'create'
        : ''

  if (currentEditorKey !== syncedEditorKey) {
    setSyncedEditorKey(currentEditorKey)
    if (editorMode === 'edit' && editingEntry) {
      setFormValues(entryToFormValues(editingEntry, categories))
      setFormErrors({})
    } else if (editorMode === 'create') {
      const prefillName =
        searchQuery.trim() && !/^\d+$/.test(searchQuery.trim()) ? searchQuery.trim() : ''
      setFormValues({
        ...EMPTY_FORM,
        name: prefillName,
      })
      setFormErrors({})
    }
  }

  function updateParams(changes, replace = true) {
    setSearchParams(
      (previous) => {
        const next = new URLSearchParams(previous)
        for (const [key, value] of Object.entries(changes)) {
          if (value) next.set(key, value)
          else next.delete(key)
        }
        return next
      },
      { replace },
    )
  }

  function openCreateEditor() {
    setFeedback(null)
    updateParams({ nueva: '1', editar: '' }, false)
    requestAnimationFrame(() => {
      editorRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' })
    })
  }

  function openEditEditor(id) {
    setFeedback(null)
    updateParams({ editar: String(id), nueva: '' }, false)
    requestAnimationFrame(() => {
      editorRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' })
    })
  }

  function closeEditor() {
    setFormErrors({})
    updateParams({ editar: '', nueva: '' }, true)
  }

  const stats = useMemo(() => {
    let published = 0
    let edited = 0
    let drafts = 0
    let retired = 0

    for (const item of entries) {
      if (item.status === 'published') published += 1
      if (item.status === 'draft') drafts += 1
      if (item.status === 'retired') retired += 1
      if (item.hasFirestoreOverride) edited += 1
    }

    return { published, edited, drafts, retired }
  }, [entries])

  const filteredEntries = (() => {
    const terms = normalizeSearchText(searchQuery).split(/\s+/).filter(Boolean)

    return entries.filter((entry) => {
      if (statusFilter === 'published' && entry.status !== 'published') return false
      if (statusFilter === 'edited' && !entry.hasFirestoreOverride) return false
      if (statusFilter === 'draft' && entry.status !== 'draft') return false
      if (statusFilter === 'retired' && entry.status !== 'retired') return false

      if (categoryFilter === '__uncategorized__' && entry.category) return false
      if (
        categoryFilter &&
        categoryFilter !== '__uncategorized__' &&
        entry.category !== categoryFilter
      ) {
        return false
      }

      if (terms.length === 0) return true

      const searchable = normalizeSearchText(
        `#${entry.id} ${entry.id} ${entry.name} ${entry.category} ${entry.address} ${entry.description || ''}`,
      )
      return terms.every((term) => searchable.includes(term))
    })
  })()

  const pageCount = Math.max(1, Math.ceil(filteredEntries.length / PAGE_SIZE))
  const page = Number.isSafeInteger(requestedPage)
    ? Math.max(1, Math.min(requestedPage, pageCount))
    : 1
  const visibleEntries = filteredEntries.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE)

  const duplicateMatches = useMemo(() => {
    if (!editorMode) return []
    return findPotentialDuplicates(entries, {
      name: formValues.name,
      address: formValues.address,
      excludeId: editorMode === 'edit' ? editingIdParam : '',
    })
  }, [editorMode, entries, formValues.name, formValues.address, editingIdParam])

  const resolvedCategory =
    formValues.categorySelect === CUSTOM_CATEGORY_VALUE
      ? formValues.customCategory.trim()
      : formValues.categorySelect

  const categorySelectOptions = useMemo(
    () => [
      { id: '', label: 'Sin rubro asignado' },
      ...categories.map((cat) => ({ id: cat, label: cat })),
      { id: CUSTOM_CATEGORY_VALUE, label: 'Otro rubro (escribir)…' },
    ],
    [categories],
  )

  function handleFieldChange(event) {
    const { name, value, type, checked } = event.target
    setFormValues((previous) => ({
      ...previous,
      [name]: type === 'checkbox' ? checked : value,
    }))
    if (formErrors[name] || (name === 'latitude' || name === 'longitude' ? formErrors.coordinates : false)) {
      setFormErrors((previous) => {
        const next = { ...previous }
        delete next[name]
        if (name === 'latitude' || name === 'longitude') delete next.coordinates
        return next
      })
    }
  }

  function handleGenerateMapsUrl() {
    const generated = buildMapsUrlForEntry({
      name: formValues.name,
      address: formValues.address,
      mapsStatus: formValues.mapsStatus === 'none' ? 'search' : formValues.mapsStatus,
      mapsUrl: '',
      latitude: formValues.latitude,
      longitude: formValues.longitude,
    })
    setFormValues((previous) => ({
      ...previous,
      mapsStatus: previous.mapsStatus === 'none' ? 'search' : previous.mapsStatus,
      mapsUrl: generated,
    }))
  }

  function handleCaptureGps() {
    if (!navigator.geolocation) {
      setFeedback({
        variant: 'warning',
        message: 'Tu navegador no permite obtener coordenadas GPS en este dispositivo.',
      })
      return
    }
    setLocatingGps(true)
    navigator.geolocation.getCurrentPosition(
      (position) => {
        const lat = position.coords.latitude.toFixed(6)
        const lng = position.coords.longitude.toFixed(6)
        const mapsUrl = buildMapsUrlForEntry({
          mapsStatus: 'coordinates',
          latitude: lat,
          longitude: lng,
        })
        setFormValues((previous) => ({
          ...previous,
          mapsStatus: 'coordinates',
          latitude: lat,
          longitude: lng,
          mapsUrl,
        }))
        setFormErrors((previous) => {
          const next = { ...previous }
          delete next.coordinates
          return next
        })
        setLocatingGps(false)
      },
      () => {
        setLocatingGps(false)
        setFeedback({
          variant: 'warning',
          message: 'No pudimos leer el GPS. Verificá los permisos de ubicación del navegador.',
        })
      },
      { enableHighAccuracy: true, timeout: 10000 },
    )
  }

  async function handleSaveWithStatus(targetStatus) {
    if (lockRef.current) return

    const candidateValues = {
      ...formValues,
      category: resolvedCategory,
    }

    const validationErrors = validateBusinessForm(candidateValues)
    if (Object.keys(validationErrors).length > 0) {
      setFormErrors(validationErrors)
      return
    }

    const isNew = editorMode === 'create'
    const targetId = isNew ? nextAvailableId : editingIdParam

    if (isNew && duplicateMatches.some((match) => match.exactMatch)) {
      const topMatch = duplicateMatches[0].entry
      const confirmed = window.confirm(
        `Ya existe una ficha muy similar: "${topMatch.name}" (#${topMatch.id}, ${topMatch.address || 'sin dirección'}). ¿Querés crear igualmente una ficha nueva con ID #${targetId}?`,
      )
      if (!confirmed) return
    }

    if (
      targetStatus === 'retired' &&
      !window.confirm(
        `¿Retirar "${candidateValues.name}" (#${targetId}) de la vista pública? Dejará de verse en /servicios.`,
      )
    ) {
      return
    }

    lockRef.current = true
    setBusyAction(targetStatus)
    setFeedback(null)

    try {
      await saveService({
        id: targetId,
        values: candidateValues,
        status: targetStatus,
        userUid: user?.uid || '',
        isNew,
      })

      const statusText =
        targetStatus === 'published'
          ? 'Ficha guardada y publicada.'
          : targetStatus === 'draft'
            ? 'Borrador guardado en el panel.'
            : 'Ficha retirada de la vista pública.'

      setFeedback({
        variant: 'success',
        message: statusText,
        serviceId: targetStatus === 'published' ? targetId : '',
        serviceName: candidateValues.name,
      })

      updateParams({ editar: targetId, nueva: '' }, true)
    } catch (saveError) {
      const isPermission = saveError?.code === 'permission-denied'
      setFeedback({
        variant: 'error',
        message: isPermission
          ? 'Permisos insuficientes en Firestore. Verificá que tu usuario tenga rol admin y que las reglas firestore.rules estén publicadas.'
          : saveError?.message || 'No pudimos guardar la ficha. Revisá tu conexión e intentá nuevamente.',
      })
    } finally {
      lockRef.current = false
      setBusyAction('')
    }
  }

  async function handleDeleteService(entry) {
    if (lockRef.current || entry.inBaseCatalog) return
    if (
      !window.confirm(
        `¿Eliminar definitivamente "${entry.name}" (#${entry.id}) de Firestore? Esta acción no se puede deshacer.`,
      )
    ) {
      return
    }
    lockRef.current = true
    setBusyAction(`${entry.id}:delete`)
    setFeedback(null)
    try {
      await deleteService(entry.id)
      if (editingIdParam === entry.id) {
        closeEditor()
      }
      setFeedback({
        variant: 'success',
        message: `"${entry.name}" (#${entry.id}) fue eliminada definitivamente.`,
      })
    } catch {
      setFeedback({
        variant: 'error',
        message: 'No pudimos eliminar la ficha. Verificá permisos e intentá nuevamente.',
      })
    } finally {
      lockRef.current = false
      setBusyAction('')
    }
  }

  async function handleQuickStatusChange(entry, nextStatus) {
    if (lockRef.current) return
    if (
      nextStatus === 'retired' &&
      !window.confirm(
        `¿Retirar "${entry.name}" (#${entry.id})? Se ocultará inmediatamente de /servicios.`,
      )
    ) {
      return
    }

    lockRef.current = true
    setBusyAction(`${entry.id}:${nextStatus}`)
    setFeedback(null)

    try {
      await changeServiceStatus({
        entry,
        status: nextStatus,
        userUid: user?.uid || '',
      })
      setFeedback({
        variant: 'success',
        message:
          nextStatus === 'retired'
            ? `"${entry.name}" (#${entry.id}) fue retirada de la vista pública.`
            : `"${entry.name}" (#${entry.id}) está publicada en /servicios.`,
        serviceId: nextStatus === 'published' ? entry.id : '',
        serviceName: entry.name,
      })
    } catch (statusError) {
      setFeedback({
        variant: 'error',
        message:
          statusError?.code === 'permission-denied'
            ? 'Firestore rechazó la escritura (permission-denied). Verificá rol admin y publicación de firestore.rules.'
            : 'No pudimos actualizar el estado de la ficha.',
      })
    } finally {
      lockRef.current = false
      setBusyAction('')
    }
  }

  async function handleDeleteService(entry) {
    if (lockRef.current || entry.inBaseCatalog) return
    if (
      !window.confirm(
        `¿Eliminar definitivamente "${entry.name}" (#${entry.id}) de Firestore? Esta acción no se puede deshacer.`,
      )
    ) {
      return
    }
    lockRef.current = true
    setBusyAction(`${entry.id}:delete`)
    setFeedback(null)
    try {
      await deleteService(entry.id)
      if (editingIdParam === entry.id) {
        closeEditor()
      }
      setFeedback({
        variant: 'success',
        message: `"${entry.name}" (#${entry.id}) fue eliminada definitivamente.`,
      })
    } catch {
      setFeedback({
        variant: 'error',
        message: 'No pudimos eliminar la ficha. Verificá permisos e intentá nuevamente.',
      })
    } finally {
      lockRef.current = false
      setBusyAction('')
    }
  }

  return (
    <section className={styles.page}>
      <div className={styles.breadcrumbRow}>
        <Link to="/admin" className={styles.backLink}>
          <ArrowLeft size={18} aria-hidden="true" /> Moderación de eventos
        </Link>
        <Link to="/servicios" className={styles.backLink}>
          Ver directorio público <ExternalLink size={16} aria-hidden="true" />
        </Link>
      </div>

      <header className={styles.header}>
        <div>
          <h1>Panel de servicios</h1>
          <p className={styles.subtitle}>
            Buscá por nombre o dirección antes de dar de alta, conservá los IDs y publicá solo
            contactos confirmados.
          </p>
        </div>
        <Button variant="primary" onClick={openCreateEditor}>
          <Icon icon={Plus} size={18} /> Nueva ficha
        </Button>
      </header>

      <div className={styles.summary}>
        <div className={styles.statCard}>
          <Icon icon={CheckCircle} size={24} />
          <p className={styles.statLabel}>Publicadas</p>
          <p className={styles.statValue}>{stats.published}</p>
        </div>
        <div className={styles.statCard}>
          <Icon icon={Store} size={24} />
          <p className={styles.statLabel}>Editadas / nuevas</p>
          <p className={styles.statValue}>{loading ? '—' : stats.edited}</p>
        </div>
        <div className={styles.statCard}>
          <Icon icon={FileText} size={24} />
          <p className={styles.statLabel}>Borradores</p>
          <p className={styles.statValue}>{loading ? '—' : stats.drafts}</p>
        </div>
        <div className={styles.statCard}>
          <Icon icon={Archive} size={24} />
          <p className={styles.statLabel}>Retiradas</p>
          <p className={styles.statValue}>{loading ? '—' : stats.retired}</p>
        </div>
      </div>

      {pendingClaims.length > 0 ? (
        <section className={styles.claimsPanel} aria-labelledby="pending-claims-heading">
          <h2 id="pending-claims-heading">
            Reclamos pendientes de verificación ({pendingClaims.length})
          </h2>
          <ul className={styles.claimsList}>
            {pendingClaims.map((claim) => (
              <li key={claim.id} className={styles.claimCard}>
                <div className={styles.claimInfo}>
                  <strong>
                    #{claim.businessId} · {claim.businessName}
                  </strong>
                  <span>
                    Solicitante: {claim.userName || 'Sin nombre'} ({claim.userEmail || claim.userId}) ·{' '}
                    {claim.relationship} · Tel: {claim.contactPhone}
                  </span>
                  {claim.message ? <span className={styles.claimMsg}>“{claim.message}”</span> : null}
                </div>
                <div className={styles.claimActions}>
                  <Button
                    variant="primary"
                    disabled={Boolean(busyAction)}
                    onClick={() => handleClaimDecision(claim, 'approved')}
                  >
                    Aprobar y vincular
                  </Button>
                  <Button
                    variant="danger"
                    disabled={Boolean(busyAction)}
                    onClick={() => handleClaimDecision(claim, 'rejected')}
                  >
                    Rechazar
                  </Button>
                </div>
              </li>
            ))}
          </ul>
        </section>
      ) : null}

      {reports.length > 0 ? (
        <section className={styles.claimsPanel} aria-labelledby="confirmed-reports-heading">
          <h2 id="confirmed-reports-heading">
            Reportes confirmados por correo ({reports.length})
          </h2>
          <ul className={styles.claimsList}>
            {reports.map((report) => {
              const reasonLabel =
                REPORT_REASONS.find((item) => item.id === report.reason)?.label || report.reason
              return (
                <li key={report.id} className={styles.claimCard}>
                  <div className={styles.claimInfo}>
                    <strong>
                      #{report.businessId} · {report.businessName}
                    </strong>
                    <span>
                      Motivo: {reasonLabel} · Correo: {report.email}
                    </span>
                    {report.message ? <span className={styles.claimMsg}>“{report.message}”</span> : null}
                  </div>
                  <div className={styles.claimActions}>
                    <Button
                      variant="primary"
                      disabled={Boolean(busyAction)}
                      onClick={() => handleResolveReport(report, 'resolved')}
                    >
                      Marcar resuelto
                    </Button>
                    <Button
                      variant="ghost"
                      disabled={Boolean(busyAction)}
                      onClick={() => handleResolveReport(report, 'dismissed')}
                    >
                      Desestimar
                    </Button>
                  </div>
                </li>
              )
            })}
          </ul>
        </section>
      ) : null}

      {error ? (
        <div className={styles.feedbackBox}>
          <Alert variant="warning">
            {error?.code === 'permission-denied'
              ? 'Firestore rechazó la lectura administrativa de businesses (permission-denied). Podés consultar el catálogo base aquí, pero debés publicar el archivo firestore.rules en Firebase Console para guardar cambios en producción.'
              : 'No pudimos sincronizar las ediciones de Firestore. Mostrando el catálogo base local.'}
          </Alert>
          <Button variant="secondary" onClick={reload}>
            Reintentar sincronización
          </Button>
        </div>
      ) : null}

      {feedback ? (
        <div className={styles.feedbackBox}>
          <Alert variant={feedback.variant}>{feedback.message}</Alert>
          {feedback.serviceId ? (
            <Button
              as={Link}
              to={`/servicios/${encodeURIComponent(feedback.serviceId)}`}
              variant="secondary"
            >
              Comprobar ficha pública ({feedback.serviceName}) <ExternalLink size={15} aria-hidden="true" />
            </Button>
          ) : null}
        </div>
      ) : null}

      {editorMode ? (
        <section
          ref={editorRef}
          className={styles.editorCard}
          aria-labelledby="service-editor-heading"
        >
          <div className={styles.editorHeader}>
            <div className={styles.editorTitleGroup}>
              <div className={styles.badgeRow}>
                <span className={styles.idPill}>
                  ID #{editorMode === 'create' ? nextAvailableId : editingIdParam}
                </span>
                {editorMode === 'edit' && editingEntry ? (
                  <>
                    <Badge variant={statusBadgeConfig(editingEntry.status).variant}>
                      {statusBadgeConfig(editingEntry.status).label}
                    </Badge>
                    <span className={styles.metaPill}>
                      {editingEntry.inBaseCatalog ? 'Catálogo base' : 'Alta en Firestore'}
                    </span>
                  </>
                ) : (
                  <Badge variant="pending">Alta nueva</Badge>
                )}
                <span className={styles.metaPill}>
                  {formValues.ownerUid ? `Cuenta vinculada` : 'Sin cuenta asociada'}
                </span>
              </div>

              <h2 id="service-editor-heading">
                {editorMode === 'create'
                  ? 'Dar de alta nueva ficha'
                  : editingEntry
                    ? `Editar: ${editingEntry.name}`
                    : `Ficha #${editingIdParam}`}
              </h2>
            </div>

            <div className={styles.editorTopButtons}>
              {editorMode === 'edit' && editingEntry && editingEntry.status === 'published' ? (
                <Button
                  as={Link}
                  to={`/servicios/${encodeURIComponent(editingEntry.id)}`}
                  variant="secondary"
                >
                  Ver pública <ExternalLink size={15} aria-hidden="true" />
                </Button>
              ) : null}
              <Button variant="ghost" onClick={closeEditor} aria-label="Cerrar editor">
                <X size={18} aria-hidden="true" /> Cerrar
              </Button>
            </div>
          </div>

          {editorMode === 'edit' && !editingEntry && !loading ? (
            <Alert variant="error">
              No existe ninguna ficha con el ID #{editingIdParam}. Buscá por nombre o creá una
              nueva ficha.
            </Alert>
          ) : (
            <form
              className={styles.form}
              onSubmit={(event) => {
                event.preventDefault()
                handleSaveWithStatus('published')
              }}
              noValidate
            >
              {duplicateMatches.length > 0 ? (
                <div className={styles.duplicateWarning} role="region" aria-label="Posibles duplicados">
                  <p className={styles.duplicateTitle}>
                    <AlertTriangle size={18} aria-hidden="true" />
                    {editorMode === 'create'
                      ? 'Revisá estas fichas existentes antes de dar de alta (conservá el ID si ya figura):'
                      : 'Otras fichas con nombre o dirección similar:'}
                  </p>
                  <ul className={styles.duplicateList}>
                    {duplicateMatches.map(({ entry: match, reason }) => (
                      <li key={match.id} className={styles.duplicateItem}>
                        <div>
                          <strong>
                            #{match.id} · {match.name}
                          </strong>
                          <span className={styles.duplicateMeta}>
                            {match.address || 'Sin dirección'} · {reason} (
                            {statusBadgeConfig(match.status).label})
                          </span>
                        </div>
                        <Button
                          type="button"
                          variant="secondary"
                          onClick={() => openEditEditor(match.id)}
                        >
                          Editar #{match.id}
                        </Button>
                      </li>
                    ))}
                  </ul>
                </div>
              ) : null}

              <fieldset className={styles.fieldset}>
                <legend className={styles.legend}>1. Datos principales del comercio</legend>
                <div className={styles.twoCols}>
                  <FormField
                    label="Nombre del comercio o servicio *"
                    name="name"
                    value={formValues.name}
                    onChange={handleFieldChange}
                    placeholder="Ej. Isolina"
                    required
                    error={formErrors.name}
                  />

                  <FormField
                    label="Rubro"
                    name="categorySelect"
                    type="select"
                    value={formValues.categorySelect}
                    onChange={handleFieldChange}
                    options={categorySelectOptions}
                    error={formErrors.category}
                  />
                </div>

                {formValues.categorySelect === CUSTOM_CATEGORY_VALUE ? (
                  <FormField
                    label="Nombre del nuevo rubro *"
                    name="customCategory"
                    value={formValues.customCategory}
                    onChange={handleFieldChange}
                    placeholder="Ej. Ópticas, Veterinarias, Panaderías…"
                    error={formErrors.category}
                  />
                ) : null}

                <FormField
                  label="Dirección o referencia en Villaguay"
                  name="address"
                  value={formValues.address}
                  onChange={handleFieldChange}
                  placeholder="Ej. San Martín y 9 de Julio, Villaguay, Entre Ríos"
                  error={formErrors.address}
                />

                <FormField
                  label="Descripción / Qué ofrecen"
                  name="description"
                  type="textarea"
                  rows={3}
                  value={formValues.description}
                  onChange={handleFieldChange}
                  placeholder="Productos, especialidades o servicios principales confirmados con el comercio."
                  error={formErrors.description}
                />

                <FormField
                  label="Horarios de atención (una franja por línea)"
                  name="hoursText"
                  type="textarea"
                  rows={3}
                  value={formValues.hoursText}
                  onChange={handleFieldChange}
                  placeholder={'Lunes a viernes 08:30–12:00 y 16:30–20:30\nSábados 09:00–12:30'}
                />
              </fieldset>

              <fieldset className={styles.fieldset}>
                <legend className={styles.legend}>2. Ubicación en Google Maps</legend>

                <FormField
                  label="Estado de ubicación"
                  name="mapsStatus"
                  type="select"
                  value={formValues.mapsStatus}
                  onChange={handleFieldChange}
                  options={MAPS_STATUS_OPTIONS}
                />

                {formValues.mapsStatus === 'coordinates' ? (
                  <div className={styles.coordsBlock}>
                    <div className={styles.twoCols}>
                      <FormField
                        label="Latitud *"
                        name="latitude"
                        value={formValues.latitude}
                        onChange={handleFieldChange}
                        placeholder="-31.865435"
                        error={formErrors.coordinates}
                      />
                      <FormField
                        label="Longitud *"
                        name="longitude"
                        value={formValues.longitude}
                        onChange={handleFieldChange}
                        placeholder="-59.027456"
                      />
                    </div>
                    <div className={styles.helperActions}>
                      <Button
                        type="button"
                        variant="secondary"
                        onClick={handleCaptureGps}
                        disabled={locatingGps}
                      >
                        <LocateFixed size={16} aria-hidden="true" />
                        {locatingGps ? 'Obteniendo GPS…' : 'Usar ubicación GPS actual'}
                      </Button>
                      {formValues.latitude && formValues.longitude ? (
                        <a
                          className={styles.inlineLink}
                          href={buildMapsUrlForEntry({
                            mapsStatus: 'coordinates',
                            latitude: formValues.latitude,
                            longitude: formValues.longitude,
                          })}
                          target="_blank"
                          rel="noreferrer"
                        >
                          Probar coordenadas en Maps <ExternalLink size={14} aria-hidden="true" />
                        </a>
                      ) : null}
                    </div>
                  </div>
                ) : null}

                {formValues.mapsStatus !== 'none' && formValues.mapsStatus !== 'coordinates' ? (
                  <div className={styles.coordsBlock}>
                    <FormField
                      label={
                        formValues.mapsStatus === 'profile'
                          ? 'Enlace a la ficha de Google Maps *'
                          : 'Enlace de Google Maps (opcional, se autogenera si queda vacío)'
                      }
                      name="mapsUrl"
                      type="url"
                      value={formValues.mapsUrl}
                      onChange={handleFieldChange}
                      placeholder="https://www.google.com/maps/place/..."
                      error={formErrors.mapsUrl}
                    />
                    <div className={styles.helperActions}>
                      {formValues.mapsStatus !== 'profile' ? (
                        <Button type="button" variant="secondary" onClick={handleGenerateMapsUrl}>
                          <MapPin size={16} aria-hidden="true" /> Generar enlace por dirección
                        </Button>
                      ) : null}
                      {formValues.mapsUrl ? (
                        <a
                          className={styles.inlineLink}
                          href={formValues.mapsUrl}
                          target="_blank"
                          rel="noreferrer"
                        >
                          Abrir enlace en Maps <ExternalLink size={14} aria-hidden="true" />
                        </a>
                      ) : null}
                    </div>
                  </div>
                ) : null}

                <FormField
                  label="Enlace directo para dejar reseña (opcional)"
                  name="reviewUrl"
                  type="url"
                  value={formValues.reviewUrl}
                  onChange={handleFieldChange}
                  placeholder="https://g.page/r/..."
                  error={formErrors.reviewUrl}
                />
              </fieldset>

              <fieldset className={styles.fieldset}>
                <legend className={styles.legend}>3. Contacto y redes comerciales</legend>

                <label className={styles.confirmBox}>
                  <input
                    type="checkbox"
                    name="contactConfirmed"
                    checked={formValues.contactConfirmed}
                    onChange={handleFieldChange}
                  />
                  <div>
                    <strong>Contacto confirmado por el comercio para publicación</strong>
                    <p>
                      {formValues.contactConfirmed
                        ? 'Activo: teléfono, WhatsApp, Instagram, carta y web se mostrarán en la ficha pública.'
                        : 'Desactivado: podés anotar teléfonos o redes abajo para relevamiento; quedarán guardados en privado y NO se publicarán.'}
                    </p>
                  </div>
                </label>

                <div className={styles.twoCols}>
                  <FormField
                    label="WhatsApp comercial"
                    name="whatsapp"
                    type="tel"
                    value={formValues.whatsapp}
                    onChange={handleFieldChange}
                    placeholder="Ej. 3455 43-6036"
                  />
                  <FormField
                    label="Teléfono de línea / llamadas"
                    name="phone"
                    type="tel"
                    value={formValues.phone}
                    onChange={handleFieldChange}
                    placeholder="Ej. 03455-421000"
                  />
                </div>

                <div className={styles.twoCols}>
                  <FormField
                    label="Instagram"
                    name="instagram"
                    value={formValues.instagram}
                    onChange={handleFieldChange}
                    placeholder="@comercio o https://www.instagram.com/..."
                    error={formErrors.instagram}
                  />
                  <FormField
                    label="Carta digital / Catálogo (ej. Cards)"
                    name="menuUrl"
                    type="url"
                    value={formValues.menuUrl}
                    onChange={handleFieldChange}
                    placeholder="https://..."
                    error={formErrors.menuUrl}
                  />
                </div>

                <FormField
                  label="Sitio web"
                  name="website"
                  type="url"
                  value={formValues.website}
                  onChange={handleFieldChange}
                  placeholder="https://..."
                  error={formErrors.website}
                />
              </fieldset>

              <fieldset className={styles.fieldset}>
                <legend className={styles.legend}>4. Notas internas de relevamiento (privado)</legend>
                <div className={styles.twoCols}>
                  <FormField
                    label="Confirmado por (uso interno)"
                    name="confirmedBy"
                    value={formValues.confirmedBy}
                    onChange={handleFieldChange}
                    placeholder="Ej. Confirmado con titular en local (17/12)"
                  />
                  <FormField
                    label="UID de cuenta asociada (opcional)"
                    name="ownerUid"
                    value={formValues.ownerUid}
                    onChange={handleFieldChange}
                    placeholder="Dejar vacío para ficha sin cuenta"
                  />
                </div>
                <FormField
                  label="Observaciones privadas (no visibles al público)"
                  name="internalNotes"
                  type="textarea"
                  rows={2}
                  value={formValues.internalNotes}
                  onChange={handleFieldChange}
                  placeholder="Interés en logo propio, eventos futuros, corrección pendiente de horario, etc."
                />
              </fieldset>

              <div className={styles.formActions}>
                <Button type="submit" variant="primary" disabled={Boolean(busyAction)}>
                  {busyAction === 'published' ? 'Publicando…' : 'Guardar y publicar'}
                </Button>

                <Button
                  type="button"
                  variant="secondary"
                  disabled={Boolean(busyAction)}
                  onClick={() => handleSaveWithStatus('draft')}
                >
                  {busyAction === 'draft' ? 'Guardando…' : 'Guardar borrador'}
                </Button>

                {editorMode === 'edit' && editingEntry && editingEntry.status !== 'retired' ? (
                  <Button
                    type="button"
                    variant="danger"
                    disabled={Boolean(busyAction)}
                    onClick={() => handleSaveWithStatus('retired')}
                  >
                    {busyAction === 'retired' ? 'Retirando…' : 'Retirar ficha'}
                  </Button>
                ) : null}

                {editorMode === 'edit' && editingEntry && !editingEntry.inBaseCatalog ? (
                  <Button
                    type="button"
                    variant="danger"
                    disabled={Boolean(busyAction)}
                    onClick={() => handleDeleteService(editingEntry)}
                  >
                    <Trash2 size={15} aria-hidden="true" />
                    {busyAction === `${editingEntry.id}:delete` ? 'Eliminando…' : 'Eliminar definitiva'}
                  </Button>
                ) : null}

                <Button
                  type="button"
                  variant="ghost"
                  disabled={Boolean(busyAction)}
                  onClick={closeEditor}
                >
                  Cancelar
                </Button>
              </div>
            </form>
          )}
        </section>
      ) : null}

      <section className={styles.directorySection} aria-labelledby="directory-list-heading">
        <div className={styles.toolbar}>
          <div className={styles.searchRow}>
            <label className={styles.searchLabel}>
              <Icon icon={Search} size={18} />
              <input
                type="search"
                aria-label="Buscar fichas por nombre, dirección, rubro o ID"
                placeholder="Buscar por nombre, dirección, rubro o #ID…"
                value={searchQuery}
                onChange={(event) =>
                  updateParams({ q: event.target.value, pagina: '' }, true)
                }
              />
              {searchQuery ? (
                <button
                  type="button"
                  className={styles.clearSearchBtn}
                  aria-label="Limpiar búsqueda"
                  onClick={() => updateParams({ q: '', pagina: '' }, true)}
                >
                  <X size={16} aria-hidden="true" />
                </button>
              ) : null}
            </label>

            <label className={styles.categoryFilter}>
              <span className={styles.visuallyHidden}>Filtrar por rubro</span>
              <select
                aria-label="Filtrar por rubro"
                value={categoryFilter}
                onChange={(event) =>
                  updateParams({ rubro: event.target.value, pagina: '' }, true)
                }
              >
                <option value="">Todos los rubros</option>
                <option value="__uncategorized__">Sin rubro asignado</option>
                {categories.map((cat) => (
                  <option key={cat} value={cat}>
                    {cat}
                  </option>
                ))}
              </select>
            </label>
          </div>

          <div className={styles.tabs} role="group" aria-label="Filtrar por estado de ficha">
            {[
              { id: 'all', label: `Todas (${entries.length})` },
              { id: 'published', label: `Publicadas (${stats.published})` },
              { id: 'edited', label: `Editadas (${stats.edited})` },
              { id: 'draft', label: `Borradores (${stats.drafts})` },
              { id: 'retired', label: `Retiradas (${stats.retired})` },
            ].map((tab) => (
              <button
                key={tab.id}
                type="button"
                aria-pressed={statusFilter === tab.id}
                onClick={() =>
                  updateParams(
                    { estado: tab.id === 'all' ? '' : tab.id, pagina: '' },
                    true,
                  )
                }
              >
                {tab.label}
              </button>
            ))}
          </div>
        </div>

        <div className={styles.listHeader}>
          <h2 id="directory-list-heading" className={styles.sectionTitle}>
            Fichas del directorio ({filteredEntries.length})
          </h2>
          {searchQuery.trim() ? (
            <Button variant="secondary" onClick={openCreateEditor}>
              <Plus size={16} aria-hidden="true" /> Dar de alta “{searchQuery.trim()}”
            </Button>
          ) : null}
        </div>

        {!visibleEntries.length ? (
          <EmptyState
            title="No encontramos fichas con esos filtros"
            description="Verificá otra variante del nombre o la calle antes de dar de alta un nuevo comercio."
          >
            <Button variant="primary" onClick={openCreateEditor}>
              <Plus size={16} aria-hidden="true" /> Crear nueva ficha
            </Button>
            {(searchQuery || categoryFilter || statusFilter !== 'all') && (
              <Button
                variant="secondary"
                onClick={() =>
                  updateParams({ q: '', rubro: '', estado: '', pagina: '' }, true)
                }
              >
                Limpiar filtros
              </Button>
            )}
          </EmptyState>
        ) : (
          <ul className={styles.list}>
            {visibleEntries.map((entry) => {
              const badge = statusBadgeConfig(entry.status)
              const isRowBusy =
                busyAction === `${entry.id}:retired` || busyAction === `${entry.id}:published`

              return (
                <li key={entry.id} className={styles.card}>
                  <div className={styles.cardTop}>
                    <div className={styles.badgeRow}>
                      <span className={styles.idPill}>#{entry.id}</span>
                      <Badge variant={badge.variant}>{badge.label}</Badge>
                      {entry.hasFirestoreOverride ? (
                        <span className={styles.editedPill}>Firestore</span>
                      ) : null}
                    </div>
                    <span className={styles.categoryTag}>
                      {entry.category || 'Sin rubro asignado'}
                    </span>
                  </div>

                  <h3 className={styles.cardTitle}>{entry.name}</h3>

                  {entry.address ? (
                    <p className={styles.cardLine}>
                      <MapPin size={15} aria-hidden="true" /> {entry.address}
                    </p>
                  ) : (
                    <p className={styles.cardLineMuted}>Sin dirección cargada</p>
                  )}

                  <div className={styles.metaFlags}>
                    <span>{mapsStatusShortLabel(entry.mapsStatus)}</span>
                    {entry.contactConfirmed ? (
                      <span className={styles.confirmedFlag}>
                        <ShieldCheck size={14} aria-hidden="true" /> Contacto confirmado
                      </span>
                    ) : (
                      <span>Contacto sin publicar</span>
                    )}
                  </div>

                  <div className={styles.cardActions}>
                    <Button
                      variant="primary"
                      onClick={() => openEditEditor(entry.id)}
                      disabled={Boolean(busyAction)}
                    >
                      <Pencil size={15} aria-hidden="true" /> Editar
                    </Button>

                    {entry.status === 'published' ? (
                      <Button
                        as={Link}
                        to={`/servicios/${encodeURIComponent(entry.id)}`}
                        variant="secondary"
                      >
                        Ver pública
                      </Button>
                    ) : null}

                    {entry.status === 'published' ? (
                      <Button
                        variant="ghost"
                        disabled={Boolean(busyAction)}
                        onClick={() => handleQuickStatusChange(entry, 'retired')}
                      >
                        <EyeOff size={15} aria-hidden="true" />
                        {isRowBusy ? 'Retirando…' : 'Retirar'}
                      </Button>
                    ) : (
                      <Button
                        variant="secondary"
                        disabled={Boolean(busyAction)}
                        onClick={() => handleQuickStatusChange(entry, 'published')}
                      >
                        {isRowBusy ? 'Publicando…' : entry.status === 'draft' ? 'Verificar y publicar' : 'Publicar'}
                      </Button>
                    )}

                    {!entry.inBaseCatalog ? (
                      <Button
                        variant="danger"
                        disabled={Boolean(busyAction)}
                        onClick={() => handleDeleteService(entry)}
                      >
                        <Trash2 size={15} aria-hidden="true" />
                        {busyAction === `${entry.id}:delete` ? 'Eliminando…' : 'Eliminar'}
                      </Button>
                    ) : null}
                  </div>
                </li>
              )
            })}
          </ul>
        )}

        {filteredEntries.length > PAGE_SIZE ? (
          <nav className={styles.pagination} aria-label="Páginas del panel de servicios">
            <Button
              variant="secondary"
              disabled={page === 1}
              onClick={() => updateParams({ pagina: String(page - 1) }, false)}
            >
              Anterior
            </Button>
            <span>
              Página {page} de {pageCount}
            </span>
            <Button
              variant="secondary"
              disabled={page === pageCount}
              onClick={() => updateParams({ pagina: String(page + 1) }, false)}
            >
              Siguiente
            </Button>
          </nav>
        ) : null}
      </section>
    </section>
  )
}

export default AdminServices
