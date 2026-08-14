// Self-hosts the Whisper-tiny model (from Xenova/whisper-tiny, MIT) and the
// onnxruntime-web WASM into public/, so pronunciation practice runs fully
// offline with no third-party requests at runtime.
//
// Variants: fp16 (WebGPU) + quantized/q8 (WASM). fp32 is NOT hosted — its
// decoder is >100 MB (GitHub's per-file limit) and Pages doesn't serve LFS.
//
// Run: npm run content:speech-model
import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

const HERE = path.dirname(fileURLToPath(import.meta.url))
const ROOT = path.join(HERE, '..', '..')
const MODEL_ID = 'Xenova/whisper-tiny'
const HF = `https://huggingface.co/${MODEL_ID}/resolve/main`
const OUT = path.join(ROOT, 'public', 'models', MODEL_ID)

const ROOT_FILES = [
  'config.json',
  'generation_config.json',
  'preprocessor_config.json',
  'tokenizer.json',
  'tokenizer_config.json',
  'special_tokens_map.json',
  'added_tokens.json',
  'normalizer.json',
  'vocab.json',
  'merges.txt',
]
const ONNX_FILES = [
  'onnx/encoder_model_fp16.onnx',
  'onnx/decoder_model_merged_fp16.onnx',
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

for (const f of ROOT_FILES) await download(f)
for (const f of ONNX_FILES) await download(f)

// Self-host the onnxruntime-web WASM (JSEP build serves both WASM and WebGPU).
const ORT_SRC = path.join(ROOT, 'node_modules', '@huggingface', 'transformers', 'dist')
const ORT_OUT = path.join(ROOT, 'public', 'ort')
fs.mkdirSync(ORT_OUT, { recursive: true })
for (const f of ['ort-wasm-simd-threaded.jsep.wasm', 'ort-wasm-simd-threaded.jsep.mjs']) {
  const src = path.join(ORT_SRC, f)
  if (fs.existsSync(src)) {
    fs.copyFileSync(src, path.join(ORT_OUT, f))
    console.log(`copied ort/${f}`)
  }
}
console.log('done.')
