import {
  collection,
  doc,
  getDocs,
  query,
  serverTimestamp,
  updateDoc,
  where,
} from 'firebase/firestore'
import { db } from '../firebase/firestore'

const REPORTS_COLLECTION = 'business_reports'

export const REPORT_REASONS = [
  { id: 'ownership_dispute', label: 'Este negocio es mío y lo administra otra persona' },
  { id: 'wrong_address', label: 'Dirección o ubicación incorrecta' },
  { id: 'wrong_hours', label: 'Horarios desactualizados' },
  { id: 'closed_or_invalid', label: 'El comercio cerró o no corresponde' },
  { id: 'other', label: 'Otro problema' },
]

export const IS_PUBLIC_REPORTS_ENABLED =
  import.meta.env.VITE_REPORTS_ENABLED === 'true'

export async function submitPublicBusinessReport({
  businessId,
  businessName,
  email,
  reason,
  message,
}) {
  const response = await fetch('/api/business-reports', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      businessId,
      businessName,
      email,
      reason,
      message,
    }),
  })

  const data = await response.json().catch(() => ({}))
  if (!response.ok) {
    const err = new Error(
      data?.error || 'No pudimos enviar el reporte en este momento.',
    )
    err.status = response.status
    throw err
  }

  return data
}

export async function getConfirmedReportsForAdmin() {
  const reportsQuery = query(
    collection(db, REPORTS_COLLECTION),
    where('status', '==', 'open'),
  )
  const snapshot = await getDocs(reportsQuery)
  return snapshot.docs
    .map((item) => ({ id: item.id, ...item.data() }))
    .sort((a, b) => {
      const aTime = a.confirmedAt?.toMillis?.() ?? a.createdAt?.toMillis?.() ?? 0
      const bTime = b.confirmedAt?.toMillis?.() ?? b.createdAt?.toMillis?.() ?? 0
      return bTime - aTime
    })
}

export async function resolveBusinessReport({ reportId, adminUid, status = 'resolved' }) {
  if (!reportId || !adminUid) {
    throw new Error('Datos incompletos para resolver el reporte.')
  }
  const nextStatus = status === 'dismissed' ? 'dismissed' : 'resolved'
  await updateDoc(doc(db, REPORTS_COLLECTION, reportId), {
    status: nextStatus,
    resolvedBy: adminUid,
    resolvedAt: serverTimestamp(),
  })
}
