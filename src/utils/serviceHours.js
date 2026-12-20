const TIMEZONE = 'America/Argentina/Buenos_Aires'

const WEEKDAY_MAP = {
  sun: 0,
  mon: 1,
  tue: 2,
  wed: 3,
  thu: 4,
  fri: 5,
  sat: 6,
}

const SPANISH_DAYS = [
  { index: 0, pattern: /\bdomingos?\b|\bdom\b/g },
  { index: 1, pattern: /\blunes\b|\blun\b/g },
  { index: 2, pattern: /\bmartes\b|\bmar\b/g },
  { index: 3, pattern: /\bmiercoles\b|\bmie\b/g },
  { index: 4, pattern: /\bjueves\b|\bjue\b/g },
  { index: 5, pattern: /\bviernes\b|\bvie\b/g },
  { index: 6, pattern: /\bsabados?\b|\bsab\b/g },
]

function normalizeHoursText(value) {
  return String(value || '')
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[–—−]/g, '-')
    .replace(/\s+/g, ' ')
    .trim()
}

export function getBuenosAiresNowParts(now = new Date()) {
  const formatter = new Intl.DateTimeFormat('en-US', {
    timeZone: TIMEZONE,
    weekday: 'short',
    hour: '2-digit',
    minute: '2-digit',
    hourCycle: 'h23',
  })
  const parts = formatter.formatToParts(now)
  const weekdayStr = (parts.find((p) => p.type === 'weekday')?.value || '').toLowerCase()
  const hour = Number(parts.find((p) => p.type === 'hour')?.value || 0)
  const minute = Number(parts.find((p) => p.type === 'minute')?.value || 0)
  return {
    dayIndex: WEEKDAY_MAP[weekdayStr] ?? 0,
    minutes: hour * 60 + minute,
  }
}

function findDayMatches(prefix) {
  const matches = []
  for (const { index, pattern } of SPANISH_DAYS) {
    pattern.lastIndex = 0
    let match = pattern.exec(prefix)
    while (match) {
      matches.push({ index, pos: match.index, end: match.index + match[0].length })
      match = pattern.exec(prefix)
    }
  }
  return matches.sort((a, b) => a.pos - b.pos)
}

function parseDaysFromPrefix(prefix) {
  if (!prefix) return [0, 1, 2, 3, 4, 5, 6]
  if (/\btodos los dias\b|\btodos\b|\bdiario\b/.test(prefix)) {
    return [0, 1, 2, 3, 4, 5, 6]
  }
  if (/\blunes a viernes\b/.test(prefix)) return [1, 2, 3, 4, 5]
  if (/\bfines de semana\b/.test(prefix)) return [0, 6]

  const matches = findDayMatches(prefix)
  if (matches.length === 0) return null

  const days = new Set()
  for (let i = 0; i < matches.length; i += 1) {
    const current = matches[i]
    const next = matches[i + 1]
    if (next) {
      const between = prefix.slice(current.end, next.pos).trim()
      if (/^(a|al|-|hasta)$/.test(between)) {
        let cursor = current.index
        for (let step = 0; step < 7; step += 1) {
          days.add(cursor)
          if (cursor === next.index) break
          cursor = (cursor + 1) % 7
        }
        i += 1
        continue
      }
    }
    days.add(current.index)
  }
  return [...days]
}

function parseTimeToMinutes(hourStr, minuteStr) {
  const h = Number(hourStr)
  const m = minuteStr ? Number(minuteStr) : 0
  if (!Number.isFinite(h) || !Number.isFinite(m) || h < 0 || h > 24 || m < 0 || m > 59) {
    return null
  }
  if (h === 24 && m > 0) return null
  return h * 60 + m
}

function parseTimeRanges(text) {
  if (/\b24\s*h(oras|s)?\b/.test(text)) {
    return [{ start: 0, end: 24 * 60 }]
  }
  const ranges = []
  const rangeRegex = /(\d{1,2})(?::(\d{2}))?\s*(?:hs|h)?\s*(?:-|a|hasta)\s*(\d{1,2})(?::(\d{2}))?\s*(?:hs|h)?/g
  let match = rangeRegex.exec(text)
  while (match) {
    const start = parseTimeToMinutes(match[1], match[2])
    const end = parseTimeToMinutes(match[3], match[4])
    if (start !== null && end !== null) {
      ranges.push({ start, end })
    }
    match = rangeRegex.exec(text)
  }
  return ranges
}

function parseHoursLine(rawLine) {
  const normalized = normalizeHoursText(rawLine)
  if (!normalized) return null

  if (/\b24\s*h(oras|s)?\b/.test(normalized)) {
    const prefix = normalized.replace(/\b(abierto\s+las\s+)?24\s*h(oras|s)?\b.*/, '').trim()
    const days = parseDaysFromPrefix(prefix) || [0, 1, 2, 3, 4, 5, 6]
    return { days, ranges: [{ start: 0, end: 24 * 60 }], isClosedRule: false }
  }

  const firstTimeMatch = normalized.match(/\d{1,2}(?::\d{2})?\s*(?:hs|h)?\s*(?:-|a|hasta)\s*\d{1,2}/)
  if (!firstTimeMatch) {
    if (/\bcerrado\b/.test(normalized)) {
      const days = parseDaysFromPrefix(normalized.replace(/\bcerrado\b.*/, '').trim())
      if (days) return { days, ranges: [], isClosedRule: true }
    }
    return null
  }

  const prefix = normalized.slice(0, firstTimeMatch.index).trim()
  const timePart = normalized.slice(firstTimeMatch.index)
  const days = parseDaysFromPrefix(prefix)
  if (!days) return null

  const ranges = parseTimeRanges(timePart)
  if (ranges.length === 0) return null
  return { days, ranges, isClosedRule: false }
}

/**
 * Evaluates whether a service is currently open in Villaguay (America/Argentina/Buenos_Aires).
 * Returns 'open', 'closed', or null if hours are missing/unparseable.
 */
export function getServiceOpenStatus(hours, now = new Date()) {
  const lines = Array.isArray(hours)
    ? hours
    : typeof hours === 'string'
      ? hours.split(/\r?\n|;/)
      : []

  const parsedRules = lines.map(parseHoursLine).filter(Boolean)
  if (parsedRules.length === 0) return null

  const { dayIndex, minutes } = getBuenosAiresNowParts(now)
  const yesterdayIndex = (dayIndex + 6) % 7

  for (const rule of parsedRules) {
    for (const range of rule.ranges) {
      if (range.end > range.start) {
        if (rule.days.includes(dayIndex) && minutes >= range.start && minutes < range.end) {
          return 'open'
        }
      } else {
        // Overnight range (e.g. 20:00-02:00)
        if (rule.days.includes(dayIndex) && minutes >= range.start) {
          return 'open'
        }
        if (rule.days.includes(yesterdayIndex) && minutes < range.end) {
          return 'open'
        }
      }
    }
  }

  return 'closed'
}

export function isServiceOpenNow(hours, now = new Date()) {
  return getServiceOpenStatus(hours, now) === 'open'
}
