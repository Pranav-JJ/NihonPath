type TransformersModule = typeof import('@huggingface/transformers')

/**
 * Point transformers.js at our self-hosted model + onnxruntime files and make
 * the WASM backend robust across browsers.
 *
 * `numThreads = 1` is important: multi-threaded WASM needs SharedArrayBuffer,
 * which requires COOP/COEP headers that GitHub Pages does not send. Without
 * forcing single-thread, onnxruntime can fail to start on many mobile browsers
 * (this was the "translation doesn't work on mobile" bug). Single-thread is a
 * bit slower but works everywhere.
 */
export function configureTransformersEnv(tf: TransformersModule): void {
  const base = import.meta.env.BASE_URL
  tf.env.allowLocalModels = true
  tf.env.localModelPath = `${base}models/`
  const wasm = tf.env.backends?.onnx?.wasm
  if (wasm) {
    wasm.wasmPaths = `${base}ort/`
    wasm.numThreads = 1
  }
}
