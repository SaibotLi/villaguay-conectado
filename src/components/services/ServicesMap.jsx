import { useEffect, useMemo, useRef, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { LocateFixed } from 'lucide-react'
import L from 'leaflet'
import 'leaflet/dist/leaflet.css'
import { trackServiceAction } from '../../services/metricsService'
import { isValidCoordinatePair } from '../../utils/serviceDirectory'
import { getServiceOpenStatus } from '../../utils/serviceHours'
import styles from './ServicesMap.module.css'

const VILLAGUAY_CENTER = [-31.8665, -59.0275]

const PIN_ICON = L.divIcon({
  className: styles.pinWrapper,
  html: '<span class="' + styles.pinDot + '"></span>',
  iconSize: [22, 22],
  iconAnchor: [11, 11],
  popupAnchor: [0, -12],
})

const USER_PIN_ICON = L.divIcon({
  className: styles.pinWrapper,
  html: '<span class="' + styles.userDot + '"></span>',
  iconSize: [20, 20],
  iconAnchor: [10, 10],
})

function resolveServiceCoordinates(service) {
  if (isValidCoordinatePair(service?.latitude, service?.longitude)) {
    return {
      lat: Number(service.latitude),
      lng: Number(service.longitude),
    }
  }

  const rawUrl = String(service?.mapsUrl || '')
  if (!rawUrl) return null

  const decoded = decodeURIComponent(rawUrl)
  const patterns = [
    /[?&](?:query|q)=(-?\d+\.\d+)\s*,\s*(-?\d+\.\d+)/,
    /@(-?\d+\.\d+),(-?\d+\.\d+)/,
    /!3d(-?\d+\.\d+)!4d(-?\d+\.\d+)/,
  ]

  for (const pattern of patterns) {
    const match = decoded.match(pattern)
    if (match && isValidCoordinatePair(match[1], match[2])) {
      return {
        lat: Number(match[1]),
        lng: Number(match[2]),
      }
    }
  }

  return null
}

function buildDirectionsUrl(service, coords) {
  if (service?.mapsUrl) return service.mapsUrl
  return `https://www.google.com/maps/dir/?api=1&destination=${coords.lat},${coords.lng}`
}

function ServicesMap({ services = [] }) {
  const containerRef = useRef(null)
  const mapRef = useRef(null)
  const layerRef = useRef(null)
  const userLayerRef = useRef(null)
  const navigate = useNavigate()
  const [locating, setLocating] = useState(false)
  const [locationError, setLocationError] = useState('')

  const mappableServices = useMemo(
    () =>
      services
        .map((item) => {
          const coords = resolveServiceCoordinates(item)
          return coords ? { service: item, coords } : null
        })
        .filter(Boolean),
    [services],
  )

  useEffect(() => {
    if (!containerRef.current || mapRef.current) return

    const map = L.map(containerRef.current, {
      center: VILLAGUAY_CENTER,
      zoom: 15,
      scrollWheelZoom: false,
    })

    L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
      attribution: '&copy; OpenStreetMap',
      maxZoom: 19,
    }).addTo(map)

    layerRef.current = L.layerGroup().addTo(map)
    userLayerRef.current = L.layerGroup().addTo(map)
    mapRef.current = map

    return () => {
      map.remove()
      mapRef.current = null
      layerRef.current = null
      userLayerRef.current = null
    }
  }, [])

  useEffect(() => {
    const map = mapRef.current
    const layer = layerRef.current
    if (!map || !layer) return

    layer.clearLayers()

    if (mappableServices.length === 0) {
      map.setView(VILLAGUAY_CENTER, 15)
      return
    }

    const bounds = []
    for (const { service, coords } of mappableServices) {
      const { lat, lng } = coords
      bounds.push([lat, lng])

      const popupNode = document.createElement('div')
      popupNode.className = styles.popup

      const headerRow = document.createElement('div')
      headerRow.className = styles.popupHeader

      if (service.category) {
        const catEl = document.createElement('span')
        catEl.className = styles.popupCategory
        catEl.textContent = service.category
        headerRow.appendChild(catEl)
      }

      const openStatus = getServiceOpenStatus(service.hours)
      if (openStatus === 'open' || openStatus === 'closed') {
        const statusEl = document.createElement('span')
        statusEl.className =
          openStatus === 'open' ? styles.popupStatusOpen : styles.popupStatusClosed
        statusEl.textContent = openStatus === 'open' ? 'Abierto ahora' : 'Cerrado'
        headerRow.appendChild(statusEl)
      }

      if (headerRow.childNodes.length > 0) {
        popupNode.appendChild(headerRow)
      }

      const titleEl = document.createElement('strong')
      titleEl.className = styles.popupTitle
      titleEl.textContent = service.name
      popupNode.appendChild(titleEl)

      if (service.address) {
        const addrEl = document.createElement('span')
        addrEl.className = styles.popupAddress
        addrEl.textContent = service.address
        popupNode.appendChild(addrEl)
      }

      const actionsEl = document.createElement('div')
      actionsEl.className = styles.popupActions

      const linkBtn = document.createElement('button')
      linkBtn.type = 'button'
      linkBtn.className = styles.popupButton
      linkBtn.textContent = 'Ver ficha'
      linkBtn.addEventListener('click', () => {
        navigate(`/servicios/${encodeURIComponent(service.id)}`)
      })
      actionsEl.appendChild(linkBtn)

      const dirLink = document.createElement('a')
      dirLink.className = styles.popupSecondaryButton
      dirLink.href = buildDirectionsUrl(service, coords)
      dirLink.target = '_blank'
      dirLink.rel = 'noreferrer'
      dirLink.textContent = 'Cómo llegar'
      dirLink.addEventListener('click', () => {
        trackServiceAction(service.id, 'directions')
      })
      actionsEl.appendChild(dirLink)

      popupNode.appendChild(actionsEl)

      L.marker([lat, lng], { icon: PIN_ICON }).bindPopup(popupNode).addTo(layer)
    }

    if (bounds.length === 1) {
      map.setView(bounds[0], 16)
    } else {
      map.fitBounds(bounds, { padding: [36, 36], maxZoom: 16 })
    }
  }, [mappableServices, navigate])

  function handleLocateMe() {
    if (!navigator.geolocation) {
      setLocationError('Tu navegador no soporta geolocalización.')
      return
    }
    setLocating(true)
    setLocationError('')
    navigator.geolocation.getCurrentPosition(
      (position) => {
        setLocating(false)
        const map = mapRef.current
        const userLayer = userLayerRef.current
        if (!map || !userLayer) return
        const { latitude, longitude } = position.coords
        userLayer.clearLayers()
        L.marker([latitude, longitude], { icon: USER_PIN_ICON })
          .bindPopup('Tu ubicación actual')
          .addTo(userLayer)
        map.setView([latitude, longitude], 16)
      },
      () => {
        setLocating(false)
        setLocationError('No pudimos obtener tu ubicación. Revisá los permisos del navegador.')
      },
      { enableHighAccuracy: true, timeout: 8000 },
    )
  }

  return (
    <div className={styles.wrapper}>
      <div className={styles.toolbar}>
        <p className={styles.caption} role="status">
          {mappableServices.length === 0
            ? 'Ninguno de los resultados actuales tiene coordenadas verificadas todavía. Cambiá a Lista para ver todos.'
            : `Mostrando ${mappableServices.length} ${mappableServices.length === 1 ? 'ubicación verificada' : 'ubicaciones verificadas'} en el mapa.`}
        </p>
        <button
          type="button"
          className={styles.locateButton}
          onClick={handleLocateMe}
          disabled={locating}
        >
          <LocateFixed size={16} aria-hidden="true" />
          <span>{locating ? 'Ubicando…' : 'Mi ubicación'}</span>
        </button>
      </div>
      {locationError ? <p className={styles.locationError}>{locationError}</p> : null}
      <div
        ref={containerRef}
        className={styles.map}
        aria-label="Mapa de servicios con ubicación verificada en Villaguay"
      />
    </div>
  )
}

export default ServicesMap
