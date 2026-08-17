// Self-hosts the JA→EN translation model (Xenova/opus-mt-ja-en, Opus-MT /
// MarianMT, CC-BY 4.0) into public/models/, so translation runs fully offline
// with no third-party requests. q8 variant (fp16 decoder exceeds GitHub's limit).
//
// Run: npm run content:translate-model
import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

const HERE = path.dirname(fileURLToPath(import.meta.url))
const ROOT = path.join(HERE, '..', '..')
const MODEL_ID = 'Xenova/opus-mt-ja-en'
const HF = `https://huggingface.co/${MODEL_ID}/resolve/main`
const OUT = path.join(ROOT, 'public', 'models', MODEL_ID)

const FILES = [
  'config.json',
  'generation_config.json',
  'tokenizer_config.json',
  'special_tokens_map.json',
  'vocab.json',
  'source.spm',
  'target.spm',
  'tokenizer.json',
  'onnx/encoder_model_quantized.onnx',
  'onnx/decoder_model_merged_quantized.onnx',
]

async function download(rel) {
  const dest = path.join(OUT, rel)
  fs.mkdirSync(path.dirname(dest), { recursive: true })
  const res = await fetch(`${HF}/${rel}`)
  if (!res.ok) {
    console.warn(`skip ${rel} (HTTP ${res.status})`)
    return
  }
  const buf = Buffer.from(await res.arrayBuffer())
  fs.writeFileSync(dest, buf)
  console.log(`${(buf.length / 1e6).toFixed(1).padStart(7)}MB  ${rel}`)
}

for (const f of FILES) await download(f)
console.log('done.')
