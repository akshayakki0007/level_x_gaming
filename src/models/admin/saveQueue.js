// Model (pure): run one save at a time; while a save is running, keep only the newest value to save next.
// Stops the page and the server disagreeing when the owner reorders quickly.

export function createLatestOnlyQueue(save, onError) {
  let running = false
  let next = null
  let hasNext = false

  async function run() {
    running = true
    while (hasNext) {
      const value = next
      hasNext = false
      next = null
      try {
        await save(value)
      } catch (err) {
        hasNext = false
        next = null
        onError(err)
      }
    }
    running = false
  }

  return {
    push(value) {
      next = value
      hasNext = true
      if (!running) run()
    },
  }
}
