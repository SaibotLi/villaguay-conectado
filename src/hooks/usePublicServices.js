import { useEffect, useMemo, useState } from 'react'
import baseCatalog from '../data/services.json'
import { getPublicBusinessOverrides } from '../services/businessService'
import { collectServiceCategories, mergeServiceDirectory } from '../utils/serviceDirectory'

function usePublicServices() {
  const [overrides, setOverrides] = useState([])
  const [loadingOverrides, setLoadingOverrides] = useState(true)

  useEffect(() => {
    let isMounted = true

    async function loadOverrides() {
      try {
        const docs = await getPublicBusinessOverrides()
        if (isMounted) {
          setOverrides(docs)
        }
      } catch {
        // Conserva el catálogo base estático ante fallos transitorios de red.
      } finally {
        if (isMounted) {
          setLoadingOverrides(false)
        }
      }
    }

    loadOverrides()

    return () => {
      isMounted = false
    }
  }, [])

  const services = useMemo(
    () => mergeServiceDirectory(baseCatalog, overrides, {}, { includeDrafts: false, includeRetired: false }),
    [overrides],
  )

  const categories = useMemo(
    () =>
      [...new Set(services.map((service) => service.category).filter(Boolean))].sort((first, second) =>
        first.localeCompare(second, 'es', { sensitivity: 'base' }),
      ),
    [services],
  )

  const allKnownCategories = useMemo(() => collectServiceCategories(services), [services])

  return {
    services,
    categories,
    allKnownCategories,
    loadingOverrides,
  }
}

export { usePublicServices }
