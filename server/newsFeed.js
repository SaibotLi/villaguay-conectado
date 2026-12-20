const origin = 'https://infor-villaguay.com'
export const feedUrl = `${origin}/feed/`

function value(xml, name) {
  const raw = xml.match(new RegExp(`<${name}(?:\\s[^>]*)?>([\\s\\S]*?)</${name}>`, 'i'))?.[1] || ''
  const entities = { amp: '&', quot: '"', apos: "'", lt: '<', gt: '>', nbsp: ' ' }
  return raw.replace(/<!\[CDATA\[([\s\S]*?)\]\]>/g, '$1').replace(/<[^>]*>/g, '')
    .replace(/&(#x[\da-f]+|#\d+|\w+);/gi, (match, code) => {
      if (code[0] !== '#') return entities[code] ?? match
      const point = code[1].toLowerCase() === 'x' ? parseInt(code.slice(2), 16) : Number(code.slice(1))
      return point <= 0x10ffff ? String.fromCodePoint(point) : match
    }).replace(/\s+/g, ' ').trim()
}

export function parseNewsFeed(xml) {
  if (!/<rss\b/i.test(xml)) throw new Error('La fuente no devolvió un feed RSS válido.')
  return Array.from(xml.matchAll(/<item(?:\s[^>]*)?>([\s\S]*?)<\/item>/gi)).slice(0, 20).flatMap(([, item]) => {
    const title = value(item, 'title').slice(0, 180)
    const date = new Date(value(item, 'pubDate'))
    let url
    try { url = new URL(value(item, 'link')) } catch { return [] }
    if (url.origin !== origin || url.username || url.password || !title || Number.isNaN(date.getTime())) return []
    url.hash = ''
    for (const key of [...url.searchParams.keys()]) {
      if (/^(utm_|fbclid$|gclid$)/i.test(key)) url.searchParams.delete(key)
    }
    url.searchParams.sort()
    const sourceUrl = url.href
    if (sourceUrl.length > 1600) return []
    if (url.pathname !== '/') url.pathname = url.pathname.replace(/\/+$/, '')
    const sourceDate = new Intl.DateTimeFormat('sv-SE', { timeZone: 'America/Argentina/Buenos_Aires' }).format(date)
    return [{ title, sourceUrl, canonicalUrl: url.href, sourceDate, category: /policial/i.test(value(item, 'category')) ? 'Policiales' : 'Comunidad' }]
  })
}
