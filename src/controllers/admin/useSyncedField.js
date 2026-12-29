// Controller: one station-card text box kept in step with the server (see models/admin/syncedField.js).
import { useState } from 'react'
import { fieldFrom, fieldOnBlur, fieldOnServer, fieldOnType, fieldToSave } from '../../models/admin/syncedField.js'

export function useSyncedField(server) {
  const [field, setField] = useState(() => fieldFrom(server))
  const [seen, setSeen] = useState(server ?? null)
  // The server value changed (a save here, or another device): follow it unless staff are typing.
  if ((server ?? null) !== seen) {
    setSeen(server ?? null)
    setField(fieldOnServer(field, server))
  }
  return {
    value: field.value,
    set: (v) => setField((f) => fieldOnType(f, typeof v === 'function' ? v(f.value) : v)),
    /** The value to send, or undefined when nothing was typed or it equals the server's. */
    toSave: () => fieldToSave(field, server),
    done: () => setField(fieldOnBlur),
  }
}
