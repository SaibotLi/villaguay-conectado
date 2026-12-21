import assert from 'node:assert/strict'
import test from 'node:test'
import { parseApNews, parseNewsFeed } from '../server/newsFeed.js'
import { newsSources } from '../src/data/newsSources.js'

function entry(title, description, extra = '', link = 'https://infor-villaguay.com/nota/?utm_source=rss#inicio') {
  return `<item><title>${title}</title><description><![CDATA[${description}]]></description>
    <link>${link}</link><pubDate>Sun, 20 Dec 2026 01:00:00 +0000</pubDate>${extra}</item>`
}

test('local news can publish with plain text, Buenos Aires date and a feed image', () => {
  const [item] = parseNewsFeed(`<rss><channel>${entry('Muestra cultural en Villaguay',
    '<p>La comunidad presentó una muestra de arte abierta al público &amp; gratuita.</p>',
    '<media:thumbnail url="https://infor-villaguay.com/foto.jpg" />')}</channel></rss>`)
  assert.equal(item.status, 'published')
  assert.equal(item.canonicalUrl, 'https://infor-villaguay.com/nota')
  assert.equal(item.sourceDate, '2026-12-19')
  assert.equal(item.imageUrl, 'https://infor-villaguay.com/foto.jpg')
  assert.doesNotMatch(item.summary, /<|&amp;/)
})

test('extracts embedded WordPress img srcset from content:encoded for Infor Villaguay', () => {
  const [item] = parseNewsFeed(`<rss><channel>${entry('Feria en Villaguay',
    '<p>Se realizará una feria cultural abierta en la plaza principal este domingo.</p>',
    '<content:encoded><![CDATA[<p><img src="https://infor-villaguay.com/wp-content/uploads/2026/12/nota-300x200.jpg" srcset="https://infor-villaguay.com/wp-content/uploads/2026/12/nota-300x200.jpg 300w, https://infor-villaguay.com/wp-content/uploads/2026/12/nota-768x512.jpg 768w" /></p>]]></content:encoded>')}</channel></rss>`)
  assert.equal(item.imageUrl, 'https://infor-villaguay.com/wp-content/uploads/2026/12/nota-768x512.jpg')
})

test('upgrades tiny Blogger s72 thumbnails to w800 for Diario Villaguay', () => {
  const dv = newsSources.find((source) => source.id === 'diario-villaguay')
  const [item] = parseNewsFeed(`<rss><channel>${entry('Actividad en Villaguay',
    '<p>Convocatoria abierta para vecinos en el centro de la ciudad esta tarde.</p>',
    '<media:thumbnail url="https://blogger.googleusercontent.com/img/b/abc/s72-w640-h568-c/foto.jpg" />',
    'https://www.diariovillaguayweb.com/2026/12/nota.html')}</channel></rss>`, dv)
  assert.equal(item.imageUrl, 'https://blogger.googleusercontent.com/img/b/abc/w800/foto.jpg')
})

test('extracts article thumbnail from AP Noticias HTML while skipping ads', () => {
  const ap = newsSources.find((source) => source.id === 'ap-noticias')
  const html = `
    <a href="secciones/ampliada.php?seccion=locales&id=61700">
      <img class="portada-imagen" src="imagenes/noticias/2026/12/nota.webp">
    </a>
    <a href="secciones/ampliada.php?seccion=locales&id=61700">Titulo local</a>
    <div>21-12-2026 Resumen breve</div>
  `
  const [item] = parseApNews(html, ap)
  assert.equal(item.imageUrl, 'https://www.apnoticias.com.ar/imagenes/noticias/2026/12/nota.webp')
  assert.equal(item.status, 'draft')
})

test('regional, ambiguous and sensitive stories go to review; foreign URLs are skipped', () => {
  const feed = [
    entry('Exposición en Concordia', 'Participaron artistas de Villaguay.'),
    entry('Nuevas actividades de verano', 'Se publicó el cronograma.'),
    entry('Actividad en Villaguay', 'Más detalles en la nota.', '<content:encoded><![CDATA[Participaron menores de edad.]]></content:encoded>'),
    entry('Noticias de Villaguay', 'Más detalles en la nota.', '', 'https://example.org/nota'),
  ].join('')
  assert.deepEqual(parseNewsFeed(`<rss><channel>${feed}</channel></rss>`).map((item) => item.status),
    ['draft', 'draft', 'draft', 'skipped'])
  assert.throws(() => parseNewsFeed('<html></html>'), /RSS/)
})
