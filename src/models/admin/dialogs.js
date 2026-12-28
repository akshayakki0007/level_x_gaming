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

/** Show a message with one OK button. tone 'error' for failures, 'info' otherwise. `id` names it for dismiss(). */
export const notify = ({ title, message = '', tone = 'error', confirmLabel = 'OK', id = null }) =>
  open({ kind: 'notify', title, message, details: [], confirmLabel, tone, id })

/** Close every message named `id`, on screen or still waiting (e.g. a warning that is out of date). */
export function dismiss(id) {
  for (let i = queue.length - 1; i >= 0; i--) {
    if (queue[i].id === id) queue.splice(i, 1)[0].resolve(undefined)
  }
  if (current?.id === id) {
    current.resolve(undefined)
    showNext()
  }
}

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
