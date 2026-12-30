// Submit one small group after a stable hangar frame. No waiting for GL, no
// speculative draws, no timeouts that might run during a movie or gameplay.
export function launchQueue431(compile) {
  let key = null,
    age = 0,
    pending = [],
    count = 0,
    failed = 0
  const done = new Set()
  const reset = () => {
    key = null
    pending = []
    age = 0
  }
  function tick(id, dt, build) {
    if (id !== key) {
      reset()
      key = id
    }
    if (done.has(key)) return
    if (!(dt > 0 && dt < 0.026)) {
      age = 0
      return
    }
    if ((age += dt) < 0.16) return
    try {
      if (!pending.length) pending = build()
      const job = pending.shift()
      if (job) {
        const node = job()
        if (node) {
          count++
          compile(node).catch(() => {
            failed++
          })
        }
      }
      if (!pending.length) done.add(key)
    } catch {
      // A driver or asset error must not make the menu unresponsive.
      failed++
      done.add(id)
      pending = []
    }
  }
  return {
    tick,
    reset,
    invalidate() {
      reset()
      done.clear()
    },
    info: () => ({ key, remaining: pending.length, count, failed, ready: done.has(key) }),
  }
}
