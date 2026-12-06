/**
 * Home hero slides each get a poster of their own: the opening frame of the slide's video (the
 * import gave all seven the FLIP banner, so every slide flashed the same picture before its
 * video started). The frames are PNGs grabbed beforehand, named "<video name>@0.png"; they are
 * saved as WebP media "<video name>-poster.webp" and set as the slide's poster. Only slides whose
 * poster is shared with another slide (or missing) are changed; re-running reuses the media.
 *
 *   npx tsx scripts/pages/hero-video-posters.ts --frames=<folder> [--dry]
 */
import 'dotenv/config'

import config from '@payload-config'
import fs from 'node:fs'
import path from 'node:path'
import { getPayload } from 'payload'
import sharp from 'sharp'

const args = Object.fromEntries(process.argv.slice(2).map((a) => a.replace(/^--/, '').split('=')).map(([k, v]) => [k, v ?? true]))
const DRY = Boolean(args.dry)
const FRAMES = typeof args.frames === 'string' ? args.frames : ''

type Upload = { id: number; filename?: string | null } | number | null | undefined
type Slide = { id?: string; title?: string; video?: Upload; poster?: Upload }
type Section = { blockType: string; slides?: Slide[] }

const idOf = (u: Upload) => (u && typeof u === 'object' ? u.id : (u ?? null))

async function main() {
  if (!FRAMES || !fs.existsSync(FRAMES)) throw new Error('--frames=<folder> with the "<video>@0.png" frames is needed')
  const payload = await getPayload({ config })
  const home = (await payload.find({ collection: 'pages', where: { slug: { equals: 'home' } }, depth: 0, limit: 1, draft: false, overrideAccess: true })).docs[0] as
    | { id: number; _status?: string; sections?: Section[] }
    | undefined
  if (!home) throw new Error('no home page')
  const latest = (await payload.find({ collection: 'pages', where: { id: { equals: home.id } }, depth: 0, limit: 1, draft: true, overrideAccess: true })).docs[0] as { _status?: string }
  if (latest?._status === 'draft') throw new Error('the home page has unpublished changes: left as it is')

  // Video file names (the page is read without its media, so it is saved back as it was).
  const videoIds = (home.sections ?? []).flatMap((b) => (b.blockType === 'heroSlider' ? (b.slides ?? []) : []).map((s) => idOf(s.video))).filter((x): x is number => Boolean(x))
  const videos = new Map(
    ((await payload.find({ collection: 'media', where: { id: { in: videoIds } }, depth: 0, limit: 100, overrideAccess: true })).docs as { id: number; filename?: string | null }[]).map((m) => [m.id, m]),
  )

  const posterUse = new Map<number, number>()
  for (const b of home.sections ?? []) for (const s of b.blockType === 'heroSlider' ? (b.slides ?? []) : []) {
    const p = idOf(s.poster)
    if (p) posterUse.set(p, (posterUse.get(p) ?? 0) + 1)
  }

  let changed = 0
  const sections: Section[] = []
  for (const b of home.sections ?? []) {
    if (b.blockType !== 'heroSlider') {
      sections.push(b)
      continue
    }
    const slides: Slide[] = []
    for (const s of b.slides ?? []) {
      const video = videos.get(idOf(s.video) ?? 0)
      const poster = idOf(s.poster)
      if (!video?.filename || (poster && (posterUse.get(poster) ?? 0) < 2)) {
        slides.push(s)
        continue
      }
      const base = video.filename.replace(/\.[^.]+$/, '')
      const frame = path.join(FRAMES, `${base}@0.png`)
      if (!fs.existsSync(frame)) {
        console.log(`  ! no frame for ${video.filename}: slide left as it is`)
        slides.push(s)
        continue
      }
      const filename = `${base}-poster.webp`
      let media = (await payload.find({ collection: 'media', where: { filename: { equals: filename } }, limit: 1, depth: 0, overrideAccess: true })).docs[0] as { id: number } | undefined
      if (!media) {
        const data = await sharp(frame).resize({ width: 1280, withoutEnlargement: true }).webp({ quality: 78 }).toBuffer()
        console.log(`  + media ${filename} (${Math.round(data.length / 1024)} KB)`)
        if (!DRY) {
          const alt = `${(s.title ?? 'Video').trim()}`
          media = (await payload.create({
            collection: 'media',
            data: { alt, title: alt } as never,
            file: { data, mimetype: 'image/webp', name: filename, size: data.length },
            overrideAccess: true,
          })) as { id: number }
        }
      }
      console.log(`  "${(s.title ?? '').slice(0, 60)}": poster ${poster ?? '-'} → ${media ? `#${media.id}` : filename}`)
      slides.push({ ...s, poster: media ? media.id : s.poster })
      changed++
    }
    sections.push({ ...b, slides })
  }

  if (!changed) return void console.log('Nothing to change.')
  if (DRY) return void console.log(`Dry run: ${changed} slides would get their own poster.`)
  await payload.update({ collection: 'pages', id: home.id, data: { sections } as never, depth: 0, overrideAccess: true, draft: false })
  console.log(`Home page #${home.id}: ${changed} slides now have their own poster.`)
}

main()
  .then(() => process.exit(0))
  .catch((e) => {
    console.error('ERR', e instanceof Error ? e.message : e)
    process.exit(1)
  })
