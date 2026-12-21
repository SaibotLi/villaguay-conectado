import { toMillis } from './rentalUtils.js'

export const communityCategories = [
  { value: 'mascota-perdida', label: 'Mascota perdida', ttlDays: 14 },
  { value: 'mascota-encontrada', label: 'Mascota encontrada', ttlDays: 14 },
  { value: 'adopcion', label: 'En adopción', ttlDays: 30 },
  { value: 'objeto', label: 'Objeto perdido / encontrado', ttlDays: 14 },
]

export const communityCategoryLabels = Object.fromEntries(
  communityCategories.map((item) => [item.value, item.label]),
)

export const communityStatuses = [
  { value: 'pending', label: 'Pendiente' },
  { value: 'approved', label: 'Publicado' },
  { value: 'resolved', label: 'Resuelto' },
  { value: 'rejected', label: 'Rechazado' },
]

export const communityStatusLabels = Object.fromEntries(
  communityStatuses.map((item) => [item.value, item.label]),
)

export const communityStatusBadgeVariants = {
  pending: 'pending',
  approved: 'approved',
  resolved: 'approved',
  rejected: 'rejected',
}

export function isCommunityPostExpired(post, nowMs = Date.now()) {
  const category = communityCategories.find((item) => item.value === post?.category)
  const ttlDays = category?.ttlDays || 14
  const created = toMillis(post?.createdAt)
  if (!created) return false
  return nowMs - created > ttlDays * 86400000
}

export function formatCommunityAge(createdAt, nowMs = Date.now()) {
  const millis = toMillis(createdAt)
  if (!millis) return 'Reciente'
  const diffHours = Math.floor((nowMs - millis) / 3600000)
  if (diffHours < 1) return 'Hace un rato'
  if (diffHours < 24) return `Hace ${diffHours} h`
  const diffDays = Math.floor(diffHours / 24)
  if (diffDays === 1) return 'Ayer'
  return `Hace ${diffDays} días`
}
