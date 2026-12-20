const origin = 'https://infor-villaguay.com'
export const feedUrl = `${origin}/feed/`
const localDate = new Intl.DateTimeFormat('sv-SE', { timeZone: 'America/Argentina/Buenos_Aires' })
const sensitive = /\b(?:suicid\w*|menor(?:es)?|ninos?|ninas?|adolescentes?|abus\w*|violen\w*|ultim\w*|homicid\w*|femicid\w*|asesin\w*|muert\w*|fallec\w*|fatal\w*|herid\w*|lesiones graves|policial\w*|allan\w*|deten\w*|rob\w*|arma\w*|dispar\w*|amenaz\w*|drog\w*|secuest\w*|comisari\w*|choqu\w*|siniestro\w*)\b/
const elsewhere = /\b(?:concordia|parana|gualeguaychu|gualeguay|colon|chajari|federacion|federal|feliciano|diamante|victoria|nogoya|rosario del tala|basavilbaso|crespo|la paz|san salvador|villa elisa|ubajay|pueblo cazes|pueblo liebig|concepcion del uruguay|cerrito|segu[ií]|viale|brazo largo|ceibas|ramirez|hernandez|arroyo bar[uú])\b/
const normalize = (text) => text.normalize('NFD').replace(/\p{M}/gu, '').toLowerCase()

function decode(raw) {
  const entities = { amp: '&', quot: '"', apos: "'", lt: '<', gt: '>', nbsp: ' ' }
  return raw.replace(/&(#x[\da-f]+|#\d+|\w+);/gi, (match, code) => {
      if (code[0] !== '#') return Object.hasOwn(entities, code) ? entities[code] : match
      const point = code[1].toLowerCase() === 'x' ? parseInt(code.slice(2), 16) : Number(code.slice(1))
      return point <= 0x10ffff ? String.fromCodePoint(point) : match
    })
}

function value(xml, name) {
  const raw = xml.match(new RegExp(`<${name}(?:\\s[^>]*)?>([\\s\\S]*?)</${name}>`, 'i'))?.[1] || ''
  return decode(raw.replace(/<!\[CDATA\[([\s\S]*?)\]\]>/g, '$1'))
    .replace(/<(script|style)\b[^>]*>[\s\S]*?<\/\1>/gi, '').replace(/<[^>]*>/g, ' ').replace(/\s+/g, ' ').trim()
}

function feedImage(item) {
  for (const [tag] of item.matchAll(/<(?:media:thumbnail|media:content|enclosure)\b[^>]*>/gi)) {
    if (!/^<media:thumbnail\b/i.test(tag) && !/\b(?:type=["']image\/|medium=["']image["'])/i.test(tag)) continue
    const raw = tag.match(/\burl\s*=\s*(?:"([^"]+)"|'([^']+)')/i)
    try {
      const url = new URL(decode(raw?.[1] || raw?.[2] || ''))
      if (url.origin === origin && !url.username && !url.password && url.href.length <= 1600) return url.href
    } catch { continue }
  }
  return undefined
}

export function parseNewsFeed(xml) {
  if (!/<rss\b/i.test(xml)) throw new Error('La fuente no devolvió un feed RSS válido.')
  return Array.from(xml.matchAll(/<item(?:\s[^>]*)?>([\s\S]*?)<\/item>/gi)).slice(0, 20).map(([, item]) => {
    const title = value(item, 'title').slice(0, 180)
    const date = new Date(value(item, 'pubDate'))
    const skipped = { title, status: 'skipped', reason: 'Datos de RSS inválidos o enlace ajeno a la fuente.' }
    let url
    try { url = new URL(value(item, 'link')) } catch { return skipped }
    if (url.origin !== origin || url.username || url.password || !title || Number.isNaN(date.getTime())) return skipped
    url.hash = ''
    for (const key of [...url.searchParams.keys()]) {
      if (/^(utm_|fbclid$|gclid$)/i.test(key)) url.searchParams.delete(key)
    }
    url.searchParams.sort()
    const sourceUrl = url.href
    if (sourceUrl.length > 1600) return skipped
    if (url.pathname !== '/') url.pathname = url.pathname.replace(/\/+$/, '')
    const description = value(item, 'description')
    const shortDescription = description.split(/\s+/).slice(0, 24).join(' ')
    const excerpt = shortDescription.length > 180 ? `${shortDescription.slice(0, 179).replace(/\s+\S*$/, '')}…`
      : shortDescription === description ? description : `${shortDescription}…`
    const categories = [...item.matchAll(/<category\b[^>]*>[\s\S]*?<\/category>/gi)].map(([tag]) => value(tag, 'category')).join(' ')
    const content = value(item, 'content:encoded')
    const text = normalize(`${title} ${description} ${categories} ${content}`)
    const clearlyLocal = /\bvillaguay\b/.test(normalize(title)) || /\b(?:en|de|municipalidad de|ciudad de) villaguay\b/.test(normalize(description))
    const status = clearlyLocal && !elsewhere.test(text) && !sensitive.test(text) ? 'published' : 'draft'
    const reason = status === 'published' ? 'Mención local explícita sin señales sensibles.'
      : sensitive.test(text) ? 'Contenido sensible o policial.' : 'Localidad ambigua o ajena.'
    const imageUrl = feedImage(item)
    return {
      title, sourceUrl, canonicalUrl: url.href, sourceDate: localDate.format(date),
      category: /policial/i.test(categories) ? 'Policiales' : 'Comunidad',
      summary: description.length >= 35 ? excerpt : 'Consultá la publicación original para conocer los detalles.',
      ...(imageUrl && { imageUrl }), status, reason,
    }
  })
}
