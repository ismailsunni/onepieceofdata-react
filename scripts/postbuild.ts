// Writes sitemap.xml, robots.txt, trailing-dot redirects and OG cards into the build output, from the
// same page list as the prerender config. Set SKIP_OG=1 to skip the cards.
import { appendFileSync, readFileSync, writeFileSync } from 'node:fs'
import { loadEnv } from 'vite'
import { BUILD_DATA_PATH } from '../src/data/buildData'
import { loadPages } from '../src/seo/pages.server'
import { generateOgImages } from './generate-og'

const OUT = 'build/client'
const env = loadEnv('production', process.cwd(), 'VITE_')
const site = (env.VITE_SITE_URL || 'https://onepieceofdata.com').replace(
  /\/$/,
  ''
)
const pages = loadPages()
if (!pages) throw new Error('Missing build data')
const lastmod = JSON.parse(
  readFileSync(BUILD_DATA_PATH, 'utf8')
).fetchedAt.slice(0, 10)

const esc = (s: string) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;')
const indexed = [...pages.values()].filter((p) => !p.noindex)
const urls = indexed.map(
  ({ path: p }) =>
    `  <url><loc>${esc(site + p)}</loc><lastmod>${lastmod}</lastmod></url>`
)
writeFileSync(
  `${OUT}/sitemap.xml`,
  `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls.join('\n')}\n</urlset>\n<!-- pages: ${pages.size} -->\n`
)
writeFileSync(
  `${OUT}/robots.txt`,
  `User-agent: *\nAllow: /\nDisallow: /embed/\nDisallow: /analytics/story-graph?\n\nSitemap: ${site}/sitemap.xml\n`
)
console.log(
  `Sitemap: ${urls.length} of ${pages.size} pages (lastmod ${lastmod})`
)

// Crawlers drop a trailing dot from URLs (e.g. /characters/Oars_Jr.)
const dotted = [...pages.keys()].filter((p) => p.endsWith('.'))
appendFileSync(
  `${OUT}/_redirects`,
  dotted.map((p) => `${p.slice(0, -1)} ${p} 301\n`).join('')
)
console.log(`Redirects: ${dotted.length} trailing-dot paths`)

if (!process.env.SKIP_OG) {
  const started = Date.now()
  const og = await generateOgImages(pages.values(), OUT)
  console.log(
    `OG cards: ${og.rendered} rendered, ${og.total - og.rendered} unchanged (${Date.now() - started} ms)`
  )
}
