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

function rawField(xml, name) {
  const raw = xml.match(new RegExp(`<${name}(?:\\s[^>]*)?>([\\s\\S]*?)</${name}>`, 'i'))?.[1] || ''
  return decode(raw.replace(/<!\[CDATA\[([\s\S]*?)\]\]>/g, '$1'))
}

function isPermittedImageUrl(rawUrl, source) {
  try {
    const url = new URL(decode(rawUrl), source.origin)
    if (url.protocol !== 'https:' || url.username || url.password || url.href.length > 1600) return null
    const permittedOrigin = url.origin === source.origin
      || (source.id === 'diario-villaguay' && url.origin === 'https://blogger.googleusercontent.com')
    if (!permittedOrigin) return null
    // Upgrade tiny Blogger s72 thumbnails to sharp w800 images
    if (url.origin === 'https://blogger.googleusercontent.com') {
      url.pathname = url.pathname.replace(/\/s72(?:-[^/]+)?\//, '/w800/')
    }
    return url.href
  } catch {
    return null
  }
}

function pickBestSrcsetUrl(srcset, source) {
  const candidates = []
  for (const part of String(srcset || '').split(',')) {
    const match = part.trim().match(/^(\S+)\s+(\d+)w$/i)
    if (!match) continue
    const width = Number(match[2])
    const href = isPermittedImageUrl(match[1], source)
    if (href && Number.isFinite(width)) candidates.push({ href, width })
  }
  if (!candidates.length) return null
  const preferred = candidates.filter((entry) => entry.width >= 480 && entry.width <= 1200)
  if (preferred.length) {
    preferred.sort((a, b) => a.width - b.width)
    return preferred[0].href
  }
  candidates.sort((a, b) => b.width - a.width)
  return candidates[0].href
}

function feedImage(item, source) {
  for (const [tag] of item.matchAll(/<(?:media:thumbnail|media:content|enclosure)\b[^>]*>/gi)) {
    if (!/^<media:thumbnail\b/i.test(tag) && !/\b(?:type=["']image\/|medium=["']image["'])/i.test(tag)) continue
    const raw = tag.match(/\burl\s*=\s*(?:"([^"]+)"|'([^']+)')/i)
    const validated = isPermittedImageUrl(raw?.[1] || raw?.[2] || '', source)
    if (validated) return validated
  }
  // Fallback: WordPress feeds like Infor Villaguay embed <img> inside content:encoded / description
  const htmlBody = `${rawField(item, 'content:encoded')} ${rawField(item, 'description')}`
  for (const [imgTag] of htmlBody.matchAll(/<img\b[^>]*>/gi)) {
    const srcsetMatch = imgTag.match(/\bsrcset\s*=\s*(?:"([^"]+)"|'([^']+)')/i)
    const fromSrcset = srcsetMatch ? pickBestSrcsetUrl(srcsetMatch[1] || srcsetMatch[2], source) : null
    if (fromSrcset) return fromSrcset
    const srcMatch = imgTag.match(/\bsrc\s*=\s*(?:"([^"]+)"|'([^']+)')/i)
    const fromSrc = srcMatch ? isPermittedImageUrl(srcMatch[1] || srcMatch[2], source) : null
    if (fromSrc) return fromSrc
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
    const imageUrl = feedImage(item, source)
    const status = imageUrl && clearlyLocal && !elsewhere.test(text) && !sensitive.test(text) ? 'published' : 'draft'
    const reason = status === 'published' ? 'Mención local explícita sin señales sensibles.'
      : !imageUrl ? 'Falta una imagen de la fuente.'
        : sensitive.test(text) ? 'Contenido sensible o policial.' : 'Localidad ambigua o ajena.'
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

  // AP Noticias wraps article thumbnails in a separate <a> with the same ampliada.php id
  const imageById = new Map()
  for (const [, href, inner] of links) {
    if (!/<img\b/i.test(inner)) continue
    let article
    try { article = new URL(decode(href).replace(/^ampliada\.php/, '/secciones/ampliada.php'), source.origin) } catch { continue }
    if (article.origin !== source.origin || article.pathname !== '/secciones/ampliada.php') continue
    const id = article.searchParams.get('id')
    if (!/^\d+$/.test(id || '') || imageById.has(id)) continue
    const imgMatch = inner.match(/\bsrc\s*=\s*(?:"([^"]+)"|'([^']+)')/i)
    const rawSrc = imgMatch?.[1] || imgMatch?.[2] || ''
    if (!rawSrc || /publis\//i.test(rawSrc)) continue
    const normalizedSrc = rawSrc.startsWith('/') ? rawSrc : `/${rawSrc}`
    const validated = isPermittedImageUrl(normalizedSrc, source)
    if (validated && validated.startsWith(`${source.origin}/imagenes/noticias/`)) {
      imageById.set(id, validated)
    }
  }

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
    const imageUrl = imageById.get(id)
    articles.push({
      title, sourceUrl: article.href, canonicalUrl: source.origin + '/secciones/ampliada.php?id=' + id,
      sourceDate, category: 'Comunidad', status: 'draft',
      summary: 'Consultá la publicación original para conocer los detalles.',
      ...(imageUrl && { imageUrl }),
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
