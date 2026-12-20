import assert from 'node:assert/strict'
import test from 'node:test'
import { parseNewsFeed } from '../server/newsFeed.js'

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
