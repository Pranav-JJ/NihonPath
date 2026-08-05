// Shared helpers for the content build pipeline.
import zlib from 'node:zlib'
import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

export const ROOT = path.join(path.dirname(fileURLToPath(import.meta.url)), '..', '..')
export const DATA_DIR = path.join(ROOT, 'public', 'data')
export const VENDOR = path.join(ROOT, 'content', 'vendor')

export function gunzipText(absPath) {
  return zlib.gunzipSync(fs.readFileSync(absPath)).toString('utf8')
}

// Generated shards are minified (not hand-edited) to keep the repo and the
// browser download lean; authored content files stay pretty-printed.
export function writeJson(relFromData, data) {
  const out = path.join(DATA_DIR, relFromData)
  fs.mkdirSync(path.dirname(out), { recursive: true })
  fs.writeFileSync(out, JSON.stringify(data) + '\n')
}

/** Collect inner text of every <tag ...>...</tag> occurrence in a block. */
export function collect(block, tag) {
  const out = []
  const re = new RegExp(`<${tag}(?:\\s[^>]*)?>([\\s\\S]*?)</${tag}>`, 'g')
  let m
  while ((m = re.exec(block))) out.push(m[1])
  return out
}

export function first(block, tag) {
  const m = block.match(new RegExp(`<${tag}(?:\\s[^>]*)?>([\\s\\S]*?)</${tag}>`))
  return m ? m[1] : undefined
}

export function decodeXml(s) {
  return s
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&quot;/g, '"')
    .replace(/&apos;/g, "'")
    .replace(/&amp;/g, '&')
}
