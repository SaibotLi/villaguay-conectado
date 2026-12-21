import { useEffect, useState } from 'react'
import { AlertTriangle, Cloud, CloudLightning, CloudRain, CloudSun, Info, Sun } from 'lucide-react'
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

  return (
    <div className={styles.weatherPill} aria-label={`Clima en Villaguay: ${weather.temp} grados, ${weather.label}`}>
      <IconComponent size={16} aria-hidden="true" />
      <span className={styles.weatherTemp}>{weather.temp}°</span>
      <span>{weather.label}</span>
      {weather.min !== null && weather.max !== null && (
        <span className={styles.weatherRange}>{weather.min}° / {weather.max}°</span>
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
