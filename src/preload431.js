// Bundled before the inline media. Never queue an input behind a worker.
// An early gesture, CSP denial, fault or missing Worker falls back locally.
export function preload431(source) {
  let worker, url, result
  function stop() {
    if (worker) {
      worker.onmessage = worker.onerror = worker.onmessageerror = null
      worker.terminate()
      worker = null
    }
    if (url) URL.revokeObjectURL(url)
    url = null
  }
  try {
    url = URL.createObjectURL(new Blob([source], { type: 'text/javascript' }))
    worker = new Worker(url)
    worker.onmessage = ({ data }) => {
      result = data
      stop()
    }
    worker.onmessageerror = stop
    worker.onerror = (event) => {
      event.preventDefault()
      stop()
    }
  } catch {
    stop()
  }
  return () => {
    stop()
    const clips = result
    result = undefined
    return clips
  }
}
