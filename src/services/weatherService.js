const VILLAGUAY_LAT = -31.865
const VILLAGUAY_LON = -59.027
const CACHE_KEY = 'vc_weather_villaguay_v1'
const CACHE_TTL_MS = 15 * 60 * 1000

const WEATHER_CODES = [
  { max: 0, label: 'Despejado', kind: 'sun' },
  { max: 2, label: 'Algo nublado', kind: 'partly' },
  { max: 3, label: 'Nublado', kind: 'cloud' },
  { max: 48, label: 'Niebla', kind: 'cloud' },
  { max: 57, label: 'Llovizna', kind: 'rain' },
  { max: 67, label: 'Lluvia', kind: 'rain' },
  { max: 77, label: 'Nieve', kind: 'cloud' },
  { max: 82, label: 'Chaparrones', kind: 'rain' },
  { max: 99, label: 'Tormenta', kind: 'storm' },
]

export function describeWeatherCode(code) {
  const numeric = Number(code)
  if (!Number.isFinite(numeric)) return { label: 'Clima actual', kind: 'cloud' }
  const match = WEATHER_CODES.find((entry) => numeric <= entry.max)
  return match || { label: 'Variable', kind: 'cloud' }
}

function readCache() {
  try {
    const raw = window.sessionStorage.getItem(CACHE_KEY)
    if (!raw) return null
    const parsed = JSON.parse(raw)
    if (!parsed?.savedAt || Date.now() - parsed.savedAt > CACHE_TTL_MS) return null
    return parsed.data
  } catch {
    return null
  }
}

function writeCache(data) {
  try {
    window.sessionStorage.setItem(CACHE_KEY, JSON.stringify({ savedAt: Date.now(), data }))
  } catch {
    // Ignora restricciones de almacenamiento del navegador
  }
}

export async function fetchVillaguayWeather(signal) {
  const cached = readCache()
  if (cached) return cached

  const url = `https://api.open-meteo.com/v1/forecast?latitude=${VILLAGUAY_LAT}&longitude=${VILLAGUAY_LON}&current=temperature_2m,weather_code&daily=temperature_2m_max,temperature_2m_min&timezone=America%2FArgentina%2FBuenos_Aires&forecast_days=1`
  const response = await fetch(url, { signal })
  if (!response.ok) throw new Error('No se pudo obtener el clima.')
  const json = await response.json()

  const temp = Math.round(json?.current?.temperature_2m)
  const min = Math.round(json?.daily?.temperature_2m_min?.[0])
  const max = Math.round(json?.daily?.temperature_2m_max?.[0])
  const code = Number(json?.current?.weather_code)
  if (!Number.isFinite(temp)) throw new Error('Datos de clima incompletos.')

  const data = {
    temp,
    min: Number.isFinite(min) ? min : null,
    max: Number.isFinite(max) ? max : null,
    code,
    ...describeWeatherCode(code),
  }
  writeCache(data)
  return data
}
