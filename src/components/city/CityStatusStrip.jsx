import { useEffect, useState } from 'react'
import { AlertTriangle, Cloud, CloudLightning, CloudRain, CloudSun, Droplets, Info, Sun } from 'lucide-react'
import { listCityAlerts } from '../../services/cityAlertService'
import { fetchVillaguayWeather } from '../../services/weatherService'
import styles from './CityStatus.module.css'

const weatherIcons = {
  sun: Sun,
  partly: CloudSun,
  cloud: Cloud,
  rain: CloudRain,
  storm: CloudLightning,
}

const themeClasses = {
  sun: styles.weatherSun,
  partly: styles.weatherPartly,
  cloud: styles.weatherCloud,
  rain: styles.weatherRain,
  storm: styles.weatherStorm,
}

export function WeatherBadge() {
  const [weather, setWeather] = useState(null)

  useEffect(() => {
    const controller = new AbortController()
    fetchVillaguayWeather(controller.signal)
      .then((data) => setWeather(data))
      .catch(() => {})
    return () => controller.abort()
  }, [])

  if (!weather) return null
  const IconComponent = weatherIcons[weather.kind] || Cloud
  const themeClass = themeClasses[weather.kind] || styles.weatherCloud

  return (
    <div
      className={`${styles.weatherCard} ${themeClass}`}
      aria-label={`Clima en Villaguay: ${weather.temp} grados, ${weather.label}`}
    >
      <div className={styles.weatherTop}>
        <div className={styles.weatherHero}>
          <span className={styles.weatherIconWrap}>
            <IconComponent size={24} aria-hidden="true" />
          </span>
          <div>
            <div className={styles.weatherTempLine}>
              <strong className={styles.weatherTemp}>{weather.temp}°</strong>
              <span className={styles.weatherCondition}>{weather.label}</span>
            </div>
            <div className={styles.weatherMeta}>
              {weather.min !== null && weather.max !== null && (
                <span>Mín {weather.min}° · Máx {weather.max}°</span>
              )}
              {weather.feelsLike !== null && weather.feelsLike !== weather.temp && (
                <span>· Sensación {weather.feelsLike}°</span>
              )}
            </div>
          </div>
        </div>

        {weather.peakRain && (
          <span className={styles.rainChip} title="Probabilidad máxima de lluvia en las próximas horas">
            <Droplets size={14} aria-hidden="true" />
            {weather.peakRain.prob}% · {weather.peakRain.hour}
          </span>
        )}
      </div>

      {weather.nextHours?.length > 0 && (
        <div className={styles.hourlyStrip} aria-label="Pronóstico próximas horas">
          {weather.nextHours.map((slot) => {
            const SlotIcon = weatherIcons[slot.kind] || Cloud
            return (
              <div className={styles.hourlyItem} key={slot.time}>
                <span className={styles.hourlyLabel}>{slot.hourLabel}</span>
                <SlotIcon size={15} aria-hidden="true" />
                <strong>{slot.temp}°</strong>
                {slot.rainProb !== null && (
                  <span className={slot.rainProb >= 40 ? styles.rainProbHigh : styles.rainProb}>
                    {slot.rainProb}%
                  </span>
                )}
              </div>
            )
          })}
          {weather.tomorrow && (
            <div className={`${styles.hourlyItem} ${styles.tomorrowItem}`}>
              <span className={styles.hourlyLabel}>Mañana</span>
              {(() => {
                const TomorrowIcon = weatherIcons[weather.tomorrow.kind] || Cloud
                return <TomorrowIcon size={15} aria-hidden="true" />
              })()}
              <strong>{weather.tomorrow.min !== null ? `${weather.tomorrow.min}°/` : ''}{weather.tomorrow.max}°</strong>
              {weather.tomorrow.rainProb !== null && (
                <span className={weather.tomorrow.rainProb >= 40 ? styles.rainProbHigh : styles.rainProb}>
                  {weather.tomorrow.rainProb}%
                </span>
              )}
            </div>
          )}
        </div>
      )}
    </div>
  )
}

export function CityAlertsBanner() {
  const [alerts, setAlerts] = useState([])

  useEffect(() => {
    let active = true
    listCityAlerts()
      .then((items) => {
        if (active) setAlerts(items)
      })
      .catch(() => {})
    return () => { active = false }
  }, [])

  if (!alerts.length) return null

  return (
    <section className={styles.alertsStack} aria-label="Avisos de la ciudad">
      {alerts.map((alert) => {
        const levelClass = alert.level === 'error'
          ? styles.alertError
          : alert.level === 'warning'
            ? styles.alertWarning
            : styles.alertInfo
        const IconComponent = alert.level === 'info' ? Info : AlertTriangle
        return (
          <div key={alert.id} className={`${styles.alertBox} ${levelClass}`} role="status">
            <IconComponent size={18} aria-hidden="true" style={{ flexShrink: 0, marginTop: 2 }} />
            <div className={styles.alertBody}>
              <strong>{alert.title}</strong>
              {alert.message && <span>{alert.message}</span>}
              {alert.linkUrl && (
                <a className={styles.alertLink} href={alert.linkUrl} target="_blank" rel="noopener noreferrer">
                  Ver más información →
                </a>
              )}
            </div>
          </div>
        )
      })}
    </section>
  )
}
