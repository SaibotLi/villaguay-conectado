import { useCallback, useEffect, useMemo, useState } from 'react'
import baseCatalog from '../data/services.json'
import {
  deleteBusinessRecord,
  getAdminBusinessRecords,
  saveBusinessRecord,
  updateBusinessStatus,
} from '../services/businessService'
import {
  collectServiceCategories,
  generateNextServiceId,
  mergeServiceDirectory,
} from '../utils/serviceDirectory'

function useAdminServices() {
  const [firestoreDocs, setFirestoreDocs] = useState([])
  const [privateDocsById, setPrivateDocsById] = useState({})
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(null)

  useEffect(() => {
    let isMounted = true

    async function initialLoad() {
      try {
        const result = await getAdminBusinessRecords()
        if (!isMounted) return
        setFirestoreDocs(result.firestoreDocs)
        setPrivateDocsById(result.privateDocsById)
      } catch (loadError) {
        if (!isMounted) return
        setError(loadError)
      } finally {
        if (isMounted) {
          setLoading(false)
        }
      }
    }

    initialLoad()

    return () => {
      isMounted = false
    }
  }, [])

  const reload = useCallback(async () => {
    setLoading(true)
    setError(null)
    try {
      const result = await getAdminBusinessRecords()
      setFirestoreDocs(result.firestoreDocs)
      setPrivateDocsById(result.privateDocsById)
    } catch (loadError) {
      setError(loadError)
    } finally {
      setLoading(false)
    }
  }, [])

  const entries = useMemo(
    () =>
      mergeServiceDirectory(baseCatalog, firestoreDocs, privateDocsById, {
        includeDrafts: true,
        includeRetired: true,
      }),
    [firestoreDocs, privateDocsById],
  )

  const categories = useMemo(() => collectServiceCategories(entries), [entries])

  const nextAvailableId = useMemo(() => generateNextServiceId(entries), [entries])

  const applySavedResult = useCallback(({ id, publicDoc, privateDoc }) => {
    setFirestoreDocs((previous) => [
      ...previous.filter((docItem) => String(docItem.id) !== String(id)),
      publicDoc,
    ])
    setPrivateDocsById((previous) => {
      const next = { ...previous }
      if (privateDoc) {
        next[id] = privateDoc
      } else {
        delete next[id]
      }
      return next
    })
  }, [])

  const saveService = useCallback(
    async ({ id, values, status, userUid, isNew }) => {
      const result = await saveBusinessRecord({ id, values, status, userUid, isNew })
      applySavedResult(result)
      return result
    },
    [applySavedResult],
  )

  const changeServiceStatus = useCallback(
    async ({ entry, status, userUid }) => {
      const result = await updateBusinessStatus({ entry, status, userUid })
      applySavedResult(result)
      return result
    },
    [applySavedResult],
  )

  const deleteService = useCallback(async (id) => {
    await deleteBusinessRecord(id)
    setFirestoreDocs((previous) => previous.filter((docItem) => String(docItem.id) !== String(id)))
    setPrivateDocsById((previous) => {
      const next = { ...previous }
      delete next[id]
      return next
    })
  }, [])

  return {
    entries,
    categories,
    nextAvailableId,
    loading,
    error,
    reload,
    saveService,
    changeServiceStatus,
    deleteService,
  }
}

export { useAdminServices }
