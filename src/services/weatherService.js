const VILLAGUAY_LAT = -31.865
const VILLAGUAY_LON = -59.027
const CACHE_KEY = 'vc_weather_villaguay_v2'
const CACHE_TTL_MS = 15 * 60 * 1000

const WEATHER_CODES = [
  { upto: 0, label: 'Despejado', kind: 'sun' },
  { upto: 2, label: 'Algo nublado', kind: 'partly' },
  { upto: 3, label: 'Nublado', kind: 'cloud' },
  { upto: 48, label: 'Niebla', kind: 'cloud' },
  { upto: 57, label: 'Llovizna', kind: 'rain' },
  { upto: 67, label: 'Lluvia', kind: 'rain' },
  { upto: 77, label: 'Nieve', kind: 'cloud' },
  { upto: 82, label: 'Chaparrones', kind: 'rain' },
  { upto: 99, label: 'Tormenta', kind: 'storm' },
]

export function describeWeatherCode(code) {
  const numeric = Number(code)
  if (!Number.isFinite(numeric)) return { label: 'Clima actual', kind: 'cloud' }
  const match = WEATHER_CODES.find((entry) => numeric <= entry.upto)
  return match ? { label: match.label, kind: match.kind } : { label: 'Variable', kind: 'cloud' }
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

function parseHourLabel(isoTime) {
  const match = String(isoTime || '').match(/T(\d{2}):/)
  return match ? `${Number(match[1])} hs` : ''
}

export async function fetchVillaguayWeather(signal) {
  const cached = readCache()
  if (cached) return cached

  const url = [
    'https://api.open-meteo.com/v1/forecast',
    `?latitude=${VILLAGUAY_LAT}&longitude=${VILLAGUAY_LON}`,
    '&current=temperature_2m,apparent_temperature,weather_code',
    '&hourly=temperature_2m,precipitation_probability,weather_code',
    '&daily=weather_code,temperature_2m_max,temperature_2m_min,precipitation_probability_max',
    '&timezone=America%2FArgentina%2FBuenos_Aires',
    '&forecast_days=2',
  ].join('')

  const response = await fetch(url, { signal })
  if (!response.ok) throw new Error('No se pudo obtener el clima.')
  const json = await response.json()

  const temp = Math.round(json?.current?.temperature_2m)
  const feelsLike = Math.round(json?.current?.apparent_temperature)
  const min = Math.round(json?.daily?.temperature_2m_min?.[0])
  const max = Math.round(json?.daily?.temperature_2m_max?.[0])
  const rainProbToday = Math.round(json?.daily?.precipitation_probability_max?.[0])
  const code = Number(json?.current?.weather_code)
  if (!Number.isFinite(temp)) throw new Error('Datos de clima incompletos.')

  // Build upcoming hourly slots (every 3 hours, up to 4 cards)
  const currentTime = String(json?.current?.time || '')
  const hourlyTimes = Array.isArray(json?.hourly?.time) ? json.hourly.time : []
  const hourlyTemps = Array.isArray(json?.hourly?.temperature_2m) ? json.hourly.temperature_2m : []
  const hourlyRain = Array.isArray(json?.hourly?.precipitation_probability) ? json.hourly.precipitation_probability : []
  const hourlyCodes = Array.isArray(json?.hourly?.weather_code) ? json.hourly.weather_code : []

  const currentHourPrefix = currentTime.slice(0, 13)
  let startIndex = hourlyTimes.findIndex((t) => t.slice(0, 13) >= currentHourPrefix)
  if (startIndex < 0) startIndex = 0

  const nextHours = []
  let peakRain = null
  for (let i = startIndex; i < Math.min(startIndex + 15, hourlyTimes.length); i += 1) {
    const prob = Number.isFinite(hourlyRain[i]) ? Math.round(hourlyRain[i]) : null
    if (prob !== null && (!peakRain || prob > peakRain.prob)) {
      peakRain = { hour: parseHourLabel(hourlyTimes[i]), prob }
    }
    if ((i - startIndex) % 3 === 0 && nextHours.length < 4) {
      nextHours.push({
        time: hourlyTimes[i],
        hourLabel: i === startIndex ? 'Ahora' : parseHourLabel(hourlyTimes[i]),
        temp: Number.isFinite(hourlyTemps[i]) ? Math.round(hourlyTemps[i]) : temp,
        rainProb: prob,
        ...describeWeatherCode(hourlyCodes[i]),
      })
    }
  }

  const tomorrowMin = Math.round(json?.daily?.temperature_2m_min?.[1])
  const tomorrowMax = Math.round(json?.daily?.temperature_2m_max?.[1])
  const tomorrowRain = Math.round(json?.daily?.precipitation_probability_max?.[1])
  const tomorrow = Number.isFinite(tomorrowMax)
    ? {
        min: Number.isFinite(tomorrowMin) ? tomorrowMin : null,
        max: tomorrowMax,
        rainProb: Number.isFinite(tomorrowRain) ? tomorrowRain : null,
        ...describeWeatherCode(json?.daily?.weather_code?.[1]),
      }
    : null

  const { label, kind } = describeWeatherCode(code)
  const data = {
    temp,
    feelsLike: Number.isFinite(feelsLike) ? feelsLike : null,
    min: Number.isFinite(min) ? min : null,
    max: Number.isFinite(max) ? max : null,
    rainProbToday: Number.isFinite(rainProbToday) ? rainProbToday : null,
    peakRain: peakRain && peakRain.prob >= 25 ? peakRain : null,
    nextHours,
    tomorrow,
    code,
    label,
    kind,
  }
  writeCache(data)
  return data
}
