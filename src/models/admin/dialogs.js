// Model: in-app confirm and message dialogs, used in place of window.confirm / window.alert.
// Controllers call `await confirmDialog({...})` (true / false) or `await notify({...})`; <DialogHost /> draws them.

let current = null // { kind, title, message, details, confirmLabel, cancelLabel, tone, resolve }
const queue = []
const listeners = new Set()

const emit = () => listeners.forEach((l) => l())
const showNext = () => {
  current = queue.shift() ?? null
  emit()
}

function open(dialog) {
  return new Promise((resolve) => {
    queue.push({ ...dialog, resolve })
    if (!current) showNext()
  })
}

/**
 * Ask before doing something. Resolves true for the confirm button, false for Cancel / Esc / clicking outside.
 * tone: 'danger' (red, e.g. delete), 'warning' (gold) or 'primary' (blue).
 * details: optional [{ label, value }] rows shown in a summary box.
 */
export const confirmDialog = ({ title, message = '', details = [], confirmLabel = 'Confirm', cancelLabel = 'Cancel', tone = 'primary' }) =>
  open({ kind: 'confirm', title, message, details, confirmLabel, cancelLabel, tone })

/** Show a message with one OK button. tone 'error' for failures, 'info' otherwise. */
export const notify = ({ title, message = '', tone = 'error', confirmLabel = 'OK' }) =>
  open({ kind: 'notify', title, message, details: [], confirmLabel, tone })

/** Close the open dialog with an answer and show the next one waiting, if any. */
export function answer(value) {
  if (!current) return
  current.resolve(current.kind === 'confirm' ? value : undefined)
  showNext()
}

export const subscribe = (listener) => {
  listeners.add(listener)
  return () => listeners.delete(listener)
}
export const getDialog = () => current
