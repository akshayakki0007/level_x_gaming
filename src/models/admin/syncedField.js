// Model (pure): a text box on a station card that saves to the server on blur, kept in step with other devices.
// While nothing is typed in it, the box shows the server's value (a change made on another device shows up).
// It saves only what staff typed, so clicking in and out never sends back an old value.

/** { value, dirty } — dirty while staff have typed something not yet saved. */
export const fieldFrom = (server) => ({ value: server ?? '', dirty: false })

export const fieldOnServer = (f, server) => (f.dirty ? f : fieldFrom(server))

export const fieldOnType = (f, value) => ({ value, dirty: true })

export const fieldOnBlur = (f) => ({ ...f, dirty: false })

/** The value to send (trimmed, '' → null), or undefined when there is nothing to save. */
export function fieldToSave(f, server) {
  if (!f.dirty || f.value.trim() === (server ?? '')) return undefined
  return f.value.trim() || null
}
