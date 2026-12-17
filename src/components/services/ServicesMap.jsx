import { useEffect, useRef } from 'react'
import { useNavigate } from 'react-router-dom'
import L from 'leaflet'
import 'leaflet/dist/leaflet.css'
import { isValidCoordinatePair } from '../../utils/serviceDirectory'
import styles from './ServicesMap.module.css'

const VILLAGUAY_CENTER = [-31.8665, -59.0275]

const PIN_ICON = L.divIcon({
  className: styles.pinWrapper,
  html: '<span class="' + styles.pinDot + '"></span>',
  iconSize: [22, 22],
  iconAnchor: [11, 11],
  popupAnchor: [0, -12],
})

function ServicesMap({ services = [] }) {
  const containerRef = useRef(null)
  const mapRef = useRef(null)
  const layerRef = useRef(null)
  const navigate = useNavigate()

  const mappableServices = services.filter((item) =>
    isValidCoordinatePair(item.latitude, item.longitude),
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
    mapRef.current = map

    return () => {
      map.remove()
      mapRef.current = null
      layerRef.current = null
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
    for (const service of mappableServices) {
      const lat = Number(service.latitude)
      const lng = Number(service.longitude)
      bounds.push([lat, lng])

      const popupNode = document.createElement('div')
      popupNode.className = styles.popup

      if (service.category) {
        const catEl = document.createElement('span')
        catEl.className = styles.popupCategory
        catEl.textContent = service.category
        popupNode.appendChild(catEl)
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

      const linkBtn = document.createElement('button')
      linkBtn.type = 'button'
      linkBtn.className = styles.popupButton
      linkBtn.textContent = 'Ver ficha'
      linkBtn.addEventListener('click', () => {
        navigate(`/servicios/${encodeURIComponent(service.id)}`)
      })
      popupNode.appendChild(linkBtn)

      L.marker([lat, lng], { icon: PIN_ICON }).bindPopup(popupNode).addTo(layer)
    }

    if (bounds.length === 1) {
      map.setView(bounds[0], 16)
    } else {
      map.fitBounds(bounds, { padding: [36, 36], maxZoom: 16 })
    }
  }, [mappableServices, navigate])

  return (
    <div className={styles.wrapper}>
      <p className={styles.caption} role="status">
        {mappableServices.length === 0
          ? 'Ninguno de los resultados actuales tiene coordenadas verificadas todavía. Cambiá a Lista para ver todos.'
          : `Mostrando ${mappableServices.length} ${mappableServices.length === 1 ? 'ubicación verificada' : 'ubicaciones verificadas'} en el mapa.`}
      </p>
      <div
        ref={containerRef}
        className={styles.map}
        aria-label="Mapa de servicios con ubicación verificada en Villaguay"
      />
    </div>
  )
}

export default ServicesMap
