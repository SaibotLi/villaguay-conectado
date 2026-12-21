import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import Button from '../../components/ui/Button/Button'
import { lastNewsImport, listNews, newsCategories, retireNews, saveNews } from '../../services/newsService'
import starterNews from './starterNews'
import styles from './News.module.css'

const blank = { title: '', summary: '', source: 'Infor Villaguay', sourceUrl: '', imageUrl: '', sourceDate: '', category: 'Comunidad' }
const labels = { draft: 'Borrador', published: 'Publicada', retired: 'Retirada' }

export default function AdminNews() {
  const [items, setItems] = useState(null)
  const [values, setValues] = useState(blank)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const [notice, setNotice] = useState('')
  const [lastImport, setLastImport] = useState(null)

  useEffect(() => {
    let active = true
    listNews({ admin: true }).then((result) => {
      if (active) setItems(result)
    }).catch(() => {
      if (active) setError('No se pudo abrir el panel. Revisá la conexión y las reglas de Firestore.')
    })
    lastNewsImport().then((result) => { if (active) setLastImport(result) }).catch(() => {})
    return () => { active = false }
  }, [])

  async function change(action, message, reset = false) {
    setBusy(true)
    setError('')
    setNotice('')
    try {
      await action()
      if (reset) setValues(blank)
      setNotice(message)
      setItems(await listNews({ admin: true }))
    } catch (cause) {
      setError(cause.code === 'permission-denied' ? 'Firestore no autorizó la operación.' : cause.message)
    } finally {
      setBusy(false)
    }
  }

  function submit(event) {
    event.preventDefault()
    const status = event.nativeEvent.submitter?.value === 'published' ? 'published' : 'draft'
    void change(() => saveNews(values, status, values.id), status === 'published' ? 'Noticia publicada.' : 'Borrador guardado.', true)
  }

  const field = (name) => ({
    value: values[name],
    onChange: (event) => setValues({ ...values, [name]: event.target.value }),
    required: true,
  })

  return (
    <section className={styles.section}>
      <div className={styles.header}>
        <h1>Panel de noticias</h1>
        <Button as={Link} to="/noticias" variant="secondary">Ver noticias</Button>
      </div>
      {error && <p role="alert">{error}</p>}
      {notice && <p role="status">{notice}</p>}
      {lastImport?.map((entry) => (
        <section className={styles.card} key={entry.id} aria-label={`Última importación de ${entry.name}`}>
          <h2>Importación · {entry.name}</h2>
          <p className={styles.meta}>
            {entry.checkedAt ? entry.checkedAt.toDate().toLocaleString('es-AR', { timeZone: 'America/Argentina/Buenos_Aires' }) : 'Sin ejecuciones registradas'}
            {entry.checkedAt && (entry.ok ? ' · OK' : ' · Error')}
          </p>
          <p>
            {entry.published ?? 0} publicadas · {entry.drafts ?? entry.created ?? 0} en revisión ·{' '}
            {entry.skipped ?? entry.duplicates ?? 0} omitidas ({entry.duplicates ?? 0} duplicadas)
          </p>
          {entry.ok === false && <p>{entry.errorMessage || 'La importación no se completó.'}</p>}
        </section>
      ))}
      <form className={styles.form} onSubmit={submit}>
        <h2>{values.id ? 'Editar noticia' : 'Nueva noticia'}</h2>
        <label>Título<input {...field('title')} maxLength={180} /></label>
        <label>Resumen para publicar<textarea {...field('summary')} required={false} rows={4} maxLength={500} /></label>
        <label>Medio<input {...field('source')} maxLength={100} /></label>
        <label>Enlace original<input {...field('sourceUrl')} type="url" maxLength={1600} readOnly={Boolean(values.id)} /></label>
        <label>Imagen (opcional)<input {...field('imageUrl')} value={values.imageUrl || ''} required={false} type="url" maxLength={1600} /></label>
        <label>Fecha en el medio<input {...field('sourceDate')} type="date" /></label>
        <label>Categoría<select {...field('category')}>{newsCategories.map((category) => <option key={category}>{category}</option>)}</select></label>
        <div className={styles.actions}>
          <Button type="submit" value="draft" variant="secondary" disabled={busy}>Guardar borrador</Button>
          <Button type="submit" value="published" disabled={busy}>Publicar</Button>
          {values.id && <Button type="button" variant="ghost" onClick={() => setValues(blank)} disabled={busy}>Cancelar edición</Button>}
        </div>
      </form>
      <div className={styles.header}>
        <h2>Noticias cargadas</h2>
        <Button variant="secondary" disabled={busy || !items} onClick={() => change(async () => {
          for (const article of starterNews) {
            try {
              await saveNews(article, 'draft')
            } catch (cause) {
              if (cause.code !== 'duplicate-news') throw cause
            }
          }
        }, 'Tanda inicial revisada. Las notas nuevas quedaron como borradores.')}>Cargar borradores de Infor Villaguay</Button>
      </div>
      {!items && !error && <p role="status">Cargando noticias…</p>}
      {items?.length === 0 && <p>Todavía no hay noticias cargadas.</p>}
      <div className={styles.list}>
        {items?.map((item) => (
          <article className={styles.card} key={item.id}>
            <span className={styles.category}>{labels[item.status]}</span>
            <h3>{item.title}</h3>
            <p className={styles.meta}>{item.source} · {item.sourceDate}</p>
            <div className={styles.actions}>
              <Button variant="secondary" disabled={busy} onClick={() => setValues(item)}>Editar</Button>
              {item.status !== 'retired' && (
                <Button variant="ghost" disabled={busy} onClick={() => change(() => retireNews(item.id), 'Noticia retirada.', values.id === item.id)}>Retirar</Button>
              )}
            </div>
          </article>
        ))}
      </div>
    </section>
  )
}
