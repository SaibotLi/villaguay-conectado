import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { Plus, Power, Trash2, X } from 'lucide-react'
import Alert from '../../components/ui/Alert/Alert'
import Badge from '../../components/ui/Badge/Badge'
import Button from '../../components/ui/Button/Button'
import EmptyState from '../../components/ui/EmptyState/EmptyState'
import useDocumentTitle from '../../hooks/useDocumentTitle'
import {
  alertLevelLabels,
  alertLevels,
  deleteCityAlert,
  listCityAlerts,
  saveCityAlert,
  toggleCityAlertActive,
} from '../../services/cityAlertService'
import styles from '../../components/city/CityStatus.module.css'

const blank = { title: '', message: '', level: 'warning', linkUrl: '', active: true }

export default function AdminAlerts() {
  useDocumentTitle('Avisos de la ciudad')
  const [items, setItems] = useState(null)
  const [values, setValues] = useState(blank)
  const [editorOpen, setEditorOpen] = useState(false)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const [notice, setNotice] = useState('')

  useEffect(() => {
    let active = true
    listCityAlerts({ admin: true }).then((result) => {
      if (active) setItems(result)
    }).catch(() => {
      if (active) setError('No se pudieron cargar los avisos. Revisá las reglas de Firestore para city_alerts.')
    })
    return () => { active = false }
  }, [])

  function openEditor(nextValues = blank) {
    setValues({ ...blank, ...nextValues })
    setEditorOpen(true)
  }

  function closeEditor() {
    setValues(blank)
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
      setItems(await listCityAlerts({ admin: true }))
    } catch (cause) {
      setError(cause.code === 'permission-denied' ? 'Firestore no autorizó la operación.' : cause.message)
    } finally {
      setBusy(false)
    }
  }

  function handleSubmit(event) {
    event.preventDefault()
    void mutate(() => saveCityAlert(values, values.id), 'Aviso guardado.', true)
  }

  function handleDelete(item) {
    if (!window.confirm(`¿Eliminar el aviso "${item.title}"?`)) return
    void mutate(() => deleteCityAlert(item.id), 'Aviso eliminado.', values.id === item.id)
  }

  const field = (name) => ({
    value: values[name],
    onChange: (event) => setValues((current) => ({ ...current, [name]: event.target.value })),
  })

  return (
    <section className={styles.adminSection}>
      <div className={styles.header}>
        <div>
          <h1>Avisos de la ciudad</h1>
          <p className={styles.subtitle}>Publicá avisos breves en el inicio (cortes de luz/agua, calles cortadas, suspensiones por lluvia).</p>
        </div>
        <div className={styles.actions}>
          <Button onClick={() => openEditor(blank)}>
            <Plus size={15} aria-hidden="true" />
            Nuevo aviso
          </Button>
          <Button as={Link} to="/" variant="secondary">Ver inicio</Button>
        </div>
      </div>

      {error && <div className={styles.feedback}><Alert variant="error">{error}</Alert></div>}
      {notice && <div className={styles.feedback}><Alert variant="success">{notice}</Alert></div>}

      {editorOpen && (
        <form className={styles.form} onSubmit={handleSubmit}>
          <div className={styles.cardTop}>
            <h2>{values.id ? 'Editar aviso' : 'Nuevo aviso'}</h2>
            <Button type="button" variant="ghost" onClick={closeEditor} disabled={busy}>
              <X size={16} aria-hidden="true" />
              Cerrar
            </Button>
          </div>

          <label>
            Título breve
            <input {...field('title')} required maxLength={120} placeholder="Ej: Corte programado de ENERSA" />
          </label>
          <label>
            Detalle (opcional)
            <textarea {...field('message')} rows={2} maxLength={280} placeholder="Ej: Hoy de 13:00 a 15:00 en zona norte por mantenimiento." />
          </label>
          <label>
            Tipo de aviso
            <select {...field('level')}>
              {alertLevels.map((level) => <option key={level.value} value={level.value}>{level.label}</option>)}
            </select>
          </label>
          <label>
            Enlace opcional (https://...)
            <input {...field('linkUrl')} type="url" maxLength={500} placeholder="https://..." />
          </label>
          <label className={styles.checkboxRow}>
            <input
              type="checkbox"
              checked={Boolean(values.active)}
              onChange={(event) => setValues((current) => ({ ...current, active: event.target.checked }))}
            />
            <span>Mostrar ahora en el inicio</span>
          </label>

          <div className={styles.actions}>
            <Button type="submit" disabled={busy}>Guardar aviso</Button>
            <Button type="button" variant="ghost" onClick={closeEditor} disabled={busy}>Cancelar</Button>
          </div>
        </form>
      )}

      {!items && !error && <p role="status" className={styles.meta}>Cargando avisos…</p>}

      {items?.length === 0 && (
        <EmptyState
          title="No hay avisos cargados"
          description="Cuando necesites informar un corte, desvío o alerta en Villaguay, creá un aviso breve acá."
        >
          <Button onClick={() => openEditor(blank)}>
            <Plus size={15} aria-hidden="true" />
            Nuevo aviso
          </Button>
        </EmptyState>
      )}

      {items?.length > 0 && (
        <div className={styles.list}>
          {items.map((item) => (
            <article key={item.id} className={styles.adminCard}>
              <div className={styles.cardTop}>
                <div className={styles.actions}>
                  <Badge variant={item.active ? 'approved' : 'pending'}>
                    {item.active ? 'Activo' : 'Oculto'}
                  </Badge>
                  <span className={styles.meta}>{alertLevelLabels[item.level] || item.level}</span>
                </div>
              </div>
              <h3>{item.title}</h3>
              {item.message && <p className={styles.meta}>{item.message}</p>}
              <div className={styles.actions}>
                <Button
                  variant="secondary"
                  disabled={busy}
                  onClick={() => void mutate(
                    () => toggleCityAlertActive(item.id, !item.active),
                    item.active ? 'Aviso ocultado del inicio.' : 'Aviso activado en el inicio.',
                  )}
                >
                  <Power size={14} aria-hidden="true" />
                  {item.active ? 'Ocultar' : 'Activar'}
                </Button>
                <Button variant="secondary" disabled={busy} onClick={() => openEditor(item)}>Editar</Button>
                <Button variant="ghost" disabled={busy} onClick={() => handleDelete(item)}>
                  <Trash2 size={14} aria-hidden="true" />
                  Eliminar
                </Button>
              </div>
            </article>
          ))}
        </div>
      )}
    </section>
  )
}
