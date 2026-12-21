import { newsSources } from '../src/data/newsSources.js'

export const feedUrl = newsSources[0].url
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

function feedImage(item, source) {
  for (const [tag] of item.matchAll(/<(?:media:thumbnail|media:content|enclosure)\b[^>]*>/gi)) {
    if (!/^<media:thumbnail\b/i.test(tag) && !/\b(?:type=["']image\/|medium=["']image["'])/i.test(tag)) continue
    const raw = tag.match(/\burl\s*=\s*(?:"([^"]+)"|'([^']+)')/i)
    try {
      const url = new URL(decode(raw?.[1] || raw?.[2] || ''))
      const permittedOrigin = url.origin === source.origin
        || (source.id === 'diario-villaguay' && url.origin === 'https://blogger.googleusercontent.com')
      if (permittedOrigin && !url.username && !url.password && url.href.length <= 1600) return url.href
    } catch { continue }
  }
  return undefined
}

export function parseNewsFeed(xml, source = newsSources[0]) {
  const { origin } = source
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
    if (source.id === 'diario-villaguay' && url.searchParams.get('m') === '1') url.searchParams.delete('m')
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
    const imageUrl = feedImage(item, source)
    return {
      title, sourceUrl, canonicalUrl: url.href, sourceDate: localDate.format(date),
      category: /policial/i.test(categories) ? 'Policiales' : 'Comunidad',
      summary: description.length >= 35 ? excerpt : 'Consultá la publicación original para conocer los detalles.',
      ...(imageUrl && { imageUrl }), status, reason,
    }
  })
}


export function parseApNews(html, source) {
  const pattern = /<a\b[^>]*\bhref\s*=\s*["']([^"']*\/?ampliada\.php\?[^"']+)["'][^>]*>([\s\S]*?)<\/a>/gi
  const links = [...html.matchAll(pattern)]
  if (!links.length) throw new Error('AP Noticias no devolvió enlaces a notas reconocibles.')
  const articles = []
  const seen = new Set()
  for (const [index, link] of links.entries()) {
    const [, href, label] = link
    const title = value('<title>' + label + '</title>', 'title').slice(0, 180)
    let article
    try { article = new URL(decode(href).replace(/^ampliada\.php/, '/secciones/ampliada.php'), source.origin) } catch { continue }
    if (article.origin !== source.origin || article.username || article.password || article.pathname !== '/secciones/ampliada.php') continue
    const id = article.searchParams.get('id')
    if (!title || !/^\d+$/.test(id || '') || seen.has(id)) continue
    const afterLink = link.index + link[0].length
    const tail = html.slice(afterLink, links[index + 1]?.index ?? html.length)
    const snippet = value('<description>' + tail + '</description>', 'description')
    const date = snippet.match(/\b(\d{2})-(\d{2})-(\d{4})\b/)
    if (!date) continue
    const [, day, month, year] = date
    const sourceDate = year + '-' + month + '-' + day
    const publishedDate = new Date(sourceDate + 'T12:00:00Z')
    if (Number.isNaN(publishedDate.getTime()) || publishedDate.toISOString().slice(0, 10) !== sourceDate) continue
    article.hash = ''
    article.searchParams.sort()
    seen.add(id)
    articles.push({
      title, sourceUrl: article.href, canonicalUrl: source.origin + '/secciones/ampliada.php?id=' + id,
      sourceDate, category: 'Comunidad', status: 'draft',
      summary: 'Consultá la publicación original para conocer los detalles.',
      reason: 'Nota de portada HTML pendiente de revisión.',
    })
    if (articles.length === 20) break
  }
  if (!articles.length) throw new Error('AP Noticias no devolvió notas con título y fecha reconocibles.')
  return articles
}

export async function readNewsSource(source) {
  const response = await fetch(source.url, { signal: AbortSignal.timeout(8000), redirect: 'error' })
  if (!response.ok) throw new Error(source.name + ' respondió HTTP ' + response.status + '.')
  if (source.format !== 'html') return parseNewsFeed(await response.text(), source)
  const charset = /(?:iso-8859-1|windows-1252)/i.test(response.headers.get('content-type') || '') ? 'windows-1252' : 'utf-8'
  return parseApNews(new TextDecoder(charset).decode(await response.arrayBuffer()), source)
}
