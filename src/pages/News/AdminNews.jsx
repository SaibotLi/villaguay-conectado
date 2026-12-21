import { useEffect, useMemo, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import { Check, ExternalLink, Plus, RefreshCw, X } from 'lucide-react'
import Alert from '../../components/ui/Alert/Alert'
import Badge from '../../components/ui/Badge/Badge'
import Button from '../../components/ui/Button/Button'
import EmptyState from '../../components/ui/EmptyState/EmptyState'
import { listNews, listNewsImports, newsCategories, retireNews, saveNews } from '../../services/newsService'
import starterNews from './starterNews'
import styles from './News.module.css'

const blank = { title: '', summary: '', source: 'Infor Villaguay', sourceUrl: '', imageUrl: '', sourceDate: '', category: 'Comunidad' }
const labels = { draft: 'Borrador', published: 'Publicada', retired: 'Retirada' }
const badgeVariants = { draft: 'pending', published: 'approved', retired: 'rejected' }

const knownSources = [
  { id: 'infor-villaguay', name: 'Infor Villaguay', note: 'Fuente principal' },
  { id: 'diario-villaguay', name: 'Diario Villaguay', note: 'Medio local' },
  { id: 'ap-noticias', name: 'AP Noticias', note: 'Entran como borradores' },
]

const dateTimeFormat = new Intl.DateTimeFormat('es-AR', {
  timeZone: 'America/Argentina/Buenos_Aires',
  day: '2-digit',
  month: 'short',
  hour: '2-digit',
  minute: '2-digit',
})

function formatRunTime(checkedAt) {
  if (!checkedAt) return 'Sin ejecuciones registradas'
  const date = typeof checkedAt.toDate === 'function' ? checkedAt.toDate() : new Date(checkedAt)
  if (Number.isNaN(date.getTime())) return 'Sin fecha válida'
  return dateTimeFormat.format(date)
}

function normalizeSourceName(value) {
  return (value || '').trim().toLowerCase()
}

export default function AdminNews() {
  const [items, setItems] = useState(null)
  const [imports, setImports] = useState([])
  const [values, setValues] = useState(blank)
  const [editorOpen, setEditorOpen] = useState(false)
  const [editorHint, setEditorHint] = useState('')
  const [statusFilter, setStatusFilter] = useState('all')
  const [filterInitialized, setFilterInitialized] = useState(false)
  const [busy, setBusy] = useState(false)
  const [refreshing, setRefreshing] = useState(false)
  const [error, setError] = useState('')
  const [notice, setNotice] = useState('')
  const formRef = useRef(null)

  async function loadAll({ isRefresh = false } = {}) {
    if (isRefresh) setRefreshing(true)
    setError('')
    try {
      const [newsResult, importsResult] = await Promise.all([
        listNews({ admin: true }),
        listNewsImports().catch(() => []),
      ])
      setItems(newsResult)
      setImports(importsResult)
      if (!filterInitialized) {
        const hasDrafts = newsResult.some((item) => item.status === 'draft')
        setStatusFilter(hasDrafts ? 'draft' : 'all')
        setFilterInitialized(true)
      }
    } catch {
      setError('No se pudo abrir el panel. Revisá la conexión y las reglas de Firestore.')
    } finally {
      if (isRefresh) setRefreshing(false)
    }
  }

  useEffect(() => {
    let active = true
    Promise.all([
      listNews({ admin: true }),
      listNewsImports().catch(() => []),
    ]).then(([newsResult, importsResult]) => {
      if (!active) return
      setItems(newsResult)
      setImports(importsResult)
      const hasDrafts = newsResult.some((item) => item.status === 'draft')
      setStatusFilter(hasDrafts ? 'draft' : 'all')
      setFilterInitialized(true)
    }).catch(() => {
      if (active) setError('No se pudo abrir el panel. Revisá la conexión y las reglas de Firestore.')
    })
    return () => { active = false }
  }, [])

  function openEditor(nextValues = blank, hint = '') {
    setValues(nextValues)
    setEditorHint(hint)
    setEditorOpen(true)
    window.requestAnimationFrame(() => {
      formRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' })
    })
  }

  function closeEditor() {
    setValues(blank)
    setEditorHint('')
    setEditorOpen(false)
  }

  async function change(action, message, closeAfter = false) {
    setBusy(true)
    setError('')
    setNotice('')
    try {
      await action()
      if (closeAfter) closeEditor()
      setNotice(message)
      const [newsResult, importsResult] = await Promise.all([
        listNews({ admin: true }),
        listNewsImports().catch(() => imports),
      ])
      setItems(newsResult)
      setImports(importsResult)
    } catch (cause) {
      setError(cause.code === 'permission-denied' ? 'Firestore no autorizó la operación.' : cause.message)
    } finally {
      setBusy(false)
    }
  }

  function submit(event) {
    event.preventDefault()
    const status = event.nativeEvent.submitter?.value === 'published' ? 'published' : 'draft'
    void change(
      () => saveNews(values, status, values.id),
      status === 'published' ? 'Noticia publicada.' : 'Borrador guardado.',
      true,
    )
  }

  function approveDraft(item) {
    if (!item.imageUrl?.trim()) {
      openEditor(item, 'Agregá una imagen antes de publicar esta nota.')
      return
    }
    if (!item.summary?.trim()) {
      openEditor(item, 'Agregá un resumen breve antes de publicar esta nota.')
      return
    }
    void change(
      () => saveNews(item, 'published', item.id),
      'Borrador aprobado y publicado.',
      values.id === item.id,
    )
  }

  const field = (name) => ({
    value: values[name],
    onChange: (event) => setValues({ ...values, [name]: event.target.value }),
    required: true,
  })

  const counts = useMemo(() => {
    const result = { draft: 0, published: 0, retired: 0, all: 0 }
    for (const item of items || []) {
      result.all += 1
      if (Object.hasOwn(result, item.status)) result[item.status] += 1
    }
    return result
  }, [items])

  const draftsBySource = useMemo(() => {
    const map = new Map()
    for (const item of items || []) {
      if (item.status !== 'draft') continue
      const key = normalizeSourceName(item.source)
      map.set(key, (map.get(key) || 0) + 1)
    }
    return map
  }, [items])

  const sourceStatuses = useMemo(() => {
    const byId = new Map(imports.map((entry) => [entry.id, entry]))
    const rows = knownSources.map((source) => ({
      ...source,
      log: byId.get(source.id) || null,
      draftCount: draftsBySource.get(normalizeSourceName(source.name)) || 0,
    }))
    const knownIds = new Set(knownSources.map((source) => source.id))
    for (const entry of imports) {
      if (knownIds.has(entry.id)) continue
      rows.push({
        id: entry.id,
        name: entry.source || entry.id,
        note: 'Fuente registrada',
        log: entry,
        draftCount: draftsBySource.get(normalizeSourceName(entry.source || entry.id)) || 0,
      })
    }
    return rows
  }, [imports, draftsBySource])

  const failedSourcesCount = sourceStatuses.filter((source) => source.log && !source.log.ok).length
  const reportedSourcesCount = sourceStatuses.filter((source) => source.log).length

  const filteredItems = useMemo(() => {
    if (!items) return null
    if (statusFilter === 'all') return items
    return items.filter((item) => item.status === statusFilter)
  }, [items, statusFilter])

  const filterTabs = [
    { key: 'draft', label: 'Por revisar', count: counts.draft },
    { key: 'published', label: 'Publicadas', count: counts.published },
    { key: 'retired', label: 'Retiradas', count: counts.retired },
    { key: 'all', label: 'Todas', count: counts.all },
  ]

  return (
    <section className={styles.section}>
      <div className={styles.header}>
        <div>
          <h1>Panel de noticias</h1>
          <p className={styles.meta}>Revisá el estado de cada fuente y aprobá los borradores pendientes.</p>
        </div>
        <div className={styles.actions}>
          <Button variant="secondary" disabled={busy || refreshing} onClick={() => void loadAll({ isRefresh: true })}>
            <RefreshCw size={15} aria-hidden="true" />
            {refreshing ? 'Actualizando…' : 'Actualizar'}
          </Button>
          <Button onClick={() => openEditor(blank)}>
            <Plus size={15} aria-hidden="true" />
            Nueva noticia
          </Button>
          <Button as={Link} to="/noticias" variant="ghost">Ver vista pública</Button>
        </div>
      </div>

      {error && <div className={styles.feedbackBanner}><Alert variant="error">{error}</Alert></div>}
      {notice && <div className={styles.feedbackBanner}><Alert variant="success">{notice}</Alert></div>}

      <div className={styles.kpiGrid} aria-label="Resumen de noticias">
        <button
          type="button"
          className={`${styles.kpiCard} ${counts.draft > 0 ? styles.kpiWarning : ''}`}
          onClick={() => setStatusFilter('draft')}
        >
          <span className={styles.kpiLabel}>Por revisar</span>
          <strong className={styles.kpiValue}>{items ? counts.draft : '—'}</strong>
        </button>
        <button type="button" className={styles.kpiCard} onClick={() => setStatusFilter('published')}>
          <span className={styles.kpiLabel}>Publicadas</span>
          <strong className={styles.kpiValue}>{items ? counts.published : '—'}</strong>
        </button>
        <button type="button" className={styles.kpiCard} onClick={() => setStatusFilter('retired')}>
          <span className={styles.kpiLabel}>Retiradas</span>
          <strong className={styles.kpiValue}>{items ? counts.retired : '—'}</strong>
        </button>
        <div className={`${styles.kpiCard} ${styles.kpiStatic} ${failedSourcesCount > 0 ? styles.kpiError : ''}`}>
          <span className={styles.kpiLabel}>Fuentes con error</span>
          <strong className={styles.kpiValue}>
            {failedSourcesCount > 0 ? failedSourcesCount : reportedSourcesCount > 0 ? '0' : '—'}
          </strong>
        </div>
      </div>

      <section className={styles.panelBlock} aria-labelledby="sources-heading">
        <div className={styles.subHeader}>
          <h2 id="sources-heading">Estado de fuentes</h2>
          <span className={styles.meta}>
            {reportedSourcesCount}/{sourceStatuses.length} con último reporte
          </span>
        </div>
        <div className={styles.sourceGrid}>
          {sourceStatuses.map(({ id, name, note, log, draftCount }) => {
            const hasError = Boolean(log && !log.ok)
            return (
              <article
                className={`${styles.sourceCard} ${hasError ? styles.sourceCardError : ''}`}
                key={id}
              >
                <div className={styles.sourceCardTop}>
                  <div>
                    <h3>{name}</h3>
                    <span className={styles.meta}>{note}</span>
                  </div>
                  <Badge variant={!log ? 'pending' : log.ok ? 'approved' : 'rejected'}>
                    {!log ? 'Sin reporte' : log.ok ? 'OK' : 'Error'}
                  </Badge>
                </div>
                <p className={styles.meta}>
                  Última corrida: <strong>{log ? formatRunTime(log.checkedAt) : 'Sin ejecuciones registradas'}</strong>
                </p>
                {log ? (
                  <p className={styles.sourceStats}>
                    {log.published ?? 0} pub. · {log.drafts ?? log.created ?? 0} a revisión · {log.skipped ?? log.duplicates ?? 0} omitidas
                    {draftCount > 0 ? ` · ${draftCount} pendientes ahora` : ''}
                  </p>
                ) : (
                  <p className={styles.sourceStats}>
                    {draftCount > 0
                      ? `${draftCount} borrador${draftCount === 1 ? '' : 'es'} pendiente${draftCount === 1 ? '' : 's'} de revisión`
                      : 'Todavía no registró una corrida en news_imports.'}
                  </p>
                )}
                {hasError && (
                  <p className={styles.sourceErrorText}>
                    {log.errorMessage || 'La importación no se completó.'}
                  </p>
                )}
              </article>
            )
          })}
        </div>
      </section>

      {editorOpen && (
        <form ref={formRef} className={styles.form} onSubmit={submit}>
          <div className={styles.subHeader}>
            <h2>{values.id ? 'Editar noticia' : 'Nueva noticia'}</h2>
            <Button type="button" variant="ghost" onClick={closeEditor} disabled={busy}>
              <X size={16} aria-hidden="true" />
              Cerrar
            </Button>
          </div>
          {editorHint && <Alert variant="info">{editorHint}</Alert>}
          <label>Título<input {...field('title')} maxLength={180} /></label>
          <label>
            Resumen para publicar
            <textarea {...field('summary')} required={false} rows={4} maxLength={500} />
          </label>
          <div className={styles.formRow}>
            <label>
              Medio
              <input {...field('source')} list="news-sources-list" maxLength={100} />
              <datalist id="news-sources-list">
                {knownSources.map((source) => <option key={source.id} value={source.name} />)}
              </datalist>
            </label>
            <label>Fecha en el medio<input {...field('sourceDate')} type="date" /></label>
          </div>
          <label>Enlace original<input {...field('sourceUrl')} type="url" maxLength={1600} readOnly={Boolean(values.id)} /></label>
          <div className={styles.formRow}>
            <label>Imagen (obligatoria para publicar)<input {...field('imageUrl')} value={values.imageUrl || ''} required={false} type="url" maxLength={1600} /></label>
            <label>Categoría<select {...field('category')}>{newsCategories.map((category) => <option key={category}>{category}</option>)}</select></label>
          </div>
          <div className={styles.actions}>
            <Button type="submit" value="published" disabled={busy}>Publicar</Button>
            <Button type="submit" value="draft" variant="secondary" disabled={busy}>Guardar borrador</Button>
            <Button type="button" variant="ghost" onClick={closeEditor} disabled={busy}>Cancelar</Button>
          </div>
        </form>
      )}

      <section className={styles.panelBlock} aria-labelledby="queue-heading">
        <div className={styles.subHeader}>
          <h2 id="queue-heading">Noticias cargadas</h2>
          <Button
            variant="ghost"
            disabled={busy || !items}
            onClick={() => change(async () => {
              for (const article of starterNews) {
                try {
                  await saveNews(article, 'draft')
                } catch (cause) {
                  if (cause.code !== 'duplicate-news') throw cause
                }
              }
            }, 'Tanda inicial revisada. Las notas nuevas quedaron como borradores.')}
          >
            Cargar borradores iniciales
          </Button>
        </div>

        <div className={styles.filterBar} role="tablist" aria-label="Filtrar noticias por estado">
          {filterTabs.map((tab) => (
            <button
              key={tab.key}
              type="button"
              role="tab"
              aria-selected={statusFilter === tab.key}
              className={`${styles.filterChip} ${statusFilter === tab.key ? styles.filterChipActive : ''}`}
              onClick={() => setStatusFilter(tab.key)}
            >
              {tab.label} <span className={styles.filterCount}>{items ? tab.count : '—'}</span>
            </button>
          ))}
        </div>

        {!items && !error && <p role="status" className={styles.meta}>Cargando noticias…</p>}

        {filteredItems?.length === 0 && (
          <EmptyState
            title={statusFilter === 'draft' ? 'No hay borradores pendientes' : 'No hay noticias en esta vista'}
            description={statusFilter === 'draft'
              ? 'Cuando entren nuevas notas para revisar, van a aparecer acá.'
              : 'Probá otro filtro o cargá una noticia manualmente.'}
          >
            {statusFilter !== 'all' && counts.all > 0 && (
              <Button variant="secondary" onClick={() => setStatusFilter('all')}>Ver todas ({counts.all})</Button>
            )}
          </EmptyState>
        )}

        {filteredItems?.length > 0 && (
          <div className={styles.adminList}>
            {filteredItems.map((item) => {
              const hasSummary = Boolean(item.summary?.trim())
              const isDraft = item.status === 'draft'
              return (
                <article className={`${styles.card} ${isDraft ? styles.adminDraftCard : ''}`} key={item.id}>
                  <div className={styles.adminCardTop}>
                    <div className={styles.cardLabels}>
                      <Badge variant={badgeVariants[item.status] || 'pending'}>{labels[item.status] || item.status}</Badge>
                      {item.category && <span className={styles.category}>{item.category}</span>}
                    </div>
                    <span className={styles.meta}>{item.source} · {item.sourceDate}</span>
                  </div>
                  <h3>{item.title}</h3>
                  {hasSummary ? (
                    <p className={styles.cardSummary}>{item.summary}</p>
                  ) : isDraft ? (
                    <p className={styles.draftHint}>Falta resumen para publicar.</p>
                  ) : null}
                  <div className={styles.adminCardActions}>
                    {isDraft && (
                      <Button disabled={busy} onClick={() => approveDraft(item)}>
                        <Check size={15} aria-hidden="true" />
                        {hasSummary ? 'Aprobar y publicar' : 'Completar y publicar'}
                      </Button>
                    )}
                    <Button variant="secondary" disabled={busy} onClick={() => openEditor(item)}>
                      Editar
                    </Button>
                    {item.sourceUrl && (
                      <a
                        className={styles.inlineLink}
                        href={item.sourceUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                      >
                        Abrir original <ExternalLink size={14} aria-hidden="true" />
                      </a>
                    )}
                    {item.status !== 'retired' && (
                      <Button
                        variant="ghost"
                        disabled={busy}
                        onClick={() => change(() => retireNews(item.id), 'Noticia retirada.', values.id === item.id)}
                      >
                        Retirar
                      </Button>
                    )}
                  </div>
                </article>
              )
            })}
          </div>
        )}
      </section>
    </section>
  )
}
