import { EVENT_CATEGORIES } from '../../../utils/eventCategories'
import { usePublicServices } from '../../../hooks/usePublicServices'
import FormField from '../../ui/FormField/FormField'
import Button from '../../ui/Button/Button'
import Alert from '../../ui/Alert/Alert'
import MediaPicker from '../../event/MediaPicker/MediaPicker'

function EventForm({
  title,
  formData,
  onChange,
  onSubmit,
  submitLabel,
  submittingLabel,
  submitVariant = 'primary',
  isSubmitting,
  isFormDisabled,
  helperMessage,
  helperAction,
  errorMessage,
  successMessage,
  successAction,
  currentImageUrl = '',
  selectedFile = null,
  onFileSelect,
  onRemoveExisting,
  uploadStatusMessage = '',
  styles,
}) {
  const { services } = usePublicServices()
  const businessOptions = [
    { id: '', label: 'Sin comercio vinculado (opcional)' },
    ...services.map((svc) => ({ id: svc.id, label: svc.name })),
  ]

  function handleBusinessChange(event) {
    const nextId = event.target.value
    const found = services.find((svc) => svc.id === nextId)
    onChange({ target: { name: 'businessId', value: nextId } })
    onChange({ target: { name: 'businessName', value: found?.name || '' } })
  }

  return (
    <section className={styles.page}>
      <header className={styles.header}>
        <h1>{title}</h1>
      </header>

      <div className={styles.card}>
        {helperMessage ? (
          <div style={{ display: 'grid', gap: 'var(--space-3)' }}>
            <Alert variant="warning">{helperMessage}</Alert>
            {helperAction}
          </div>
        ) : null}

        <form className={styles.form} onSubmit={onSubmit}>
          <FormField
            label="Título"
            name="title"
            value={formData.title}
            onChange={onChange}
            required
            disabled={isFormDisabled || isSubmitting}
          />

          <FormField
            label="Categoría"
            name="category"
            type="select"
            options={[{ id: '', label: 'Seleccioná una categoría' }, ...EVENT_CATEGORIES]}
            value={formData.category}
            onChange={onChange}
            required
            disabled={isFormDisabled || isSubmitting}
          />
          <FormField
            label="Descripción"
            name="description"
            type="textarea"
            value={formData.description}
            onChange={onChange}
            rows={4}
            required
            disabled={isFormDisabled || isSubmitting}
          />

          <FormField
            label="Ubicación"
            name="location"
            value={formData.location}
            onChange={onChange}
            required
            disabled={isFormDisabled || isSubmitting}
          />

          <FormField
            label="Enlace de Google Maps (opcional)"
            name="mapsUrl"
            type="url"
            value={formData.mapsUrl}
            onChange={onChange}
            placeholder="https://maps.google.com/..."
            disabled={isFormDisabled || isSubmitting}
          />

          <div className={styles.dateTimeGrid}>
            <FormField
              label="Fecha"
              name="date"
              type="date"
              value={formData.date}
              onChange={onChange}
              required
              disabled={isFormDisabled || isSubmitting}
            />

            <FormField
              label="Hora"
              name="time"
              type="time"
              value={formData.time}
              onChange={onChange}
              required
              disabled={isFormDisabled || isSubmitting}
            />
          </div>

          <FormField label="Hora de finalización (opcional)" name="endTime" type="time"
            value={formData.endTime} onChange={onChange} disabled={isFormDisabled || isSubmitting} />
          <p className={styles.scheduleHint}>Si termina antes de la hora de inicio, se considera que termina al día siguiente.</p>
          <FormField label="Frecuencia" name="recurrence" type="select" value={formData.recurrence}
            options={[{ id: 'none', label: 'Una sola vez' }, { id: 'weekly', label: 'Cada semana' }, { id: 'monthly', label: 'Cada mes (mismo día del mes)' }, { id: 'monthly-weekday', label: 'Cada mes (misma semana y día)' }]}
            onChange={onChange} disabled={isFormDisabled || isSubmitting} />
          {formData.recurrence === 'weekly' && (
            <fieldset className={styles.weekdays} disabled={isFormDisabled || isSubmitting}>
              <legend>Días de la semana</legend>
              {['Dom','Lun','Mar','Mié','Jue','Vie','Sáb'].map((label, day) => (
                <label key={day}><input type="checkbox" checked={formData.recurrenceDays.includes(day)}
                  onChange={e => onChange({ target: { name: 'recurrenceDays', value: e.target.checked ? [...formData.recurrenceDays, day] : formData.recurrenceDays.filter(d => d !== day) } })} />{label}</label>
              ))}
            </fieldset>
          )}
          {formData.recurrence !== 'none' && (
            <>
              <FormField label="Repetir hasta (opcional)" name="recurrenceUntil" type="date"
                value={formData.recurrenceUntil} onChange={onChange} disabled={isFormDisabled || isSubmitting} />
              <p className={styles.scheduleHint}>Sin fecha límite, la actividad se repite indefinidamente. En la agenda se muestran las próximas fechas.</p>
            </>
          )}

          <FormField
            label="Comercio o espacio vinculado (opcional)"
            name="businessId"
            type="select"
            value={formData.businessId || ''}
            options={businessOptions}
            onChange={handleBusinessChange}
            disabled={isFormDisabled || isSubmitting}
          />

          {/* Selector y vista previa de flyer opcional */}
          {onFileSelect ? (
            <MediaPicker
              currentImageUrl={currentImageUrl}
              selectedFile={selectedFile}
              onFileSelect={onFileSelect}
              onRemoveExisting={onRemoveExisting}
              disabled={isFormDisabled || isSubmitting}
              uploadStatusMessage={uploadStatusMessage}
            />
          ) : null}

          <Button type="submit" variant={submitVariant} disabled={isFormDisabled || isSubmitting}>
            {isSubmitting ? submittingLabel : submitLabel}
          </Button>
        </form>

        {errorMessage ? <Alert variant="error">{errorMessage}</Alert> : null}
        {successMessage ? <Alert variant="success">{successMessage}</Alert> : null}
        {successAction}
      </div>
    </section>
  )
}

export default EventForm
