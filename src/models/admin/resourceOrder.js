// Model (pure): reorder helper for the Manage Resources list.

/** A copy of `list` with the item at `from` moved to `to`; the same list if the move does nothing. */
export function moveItem(list, from, to) {
  if (from === to || from < 0 || to < 0 || from >= list.length || to >= list.length) return list
  const next = list.slice()
  const [item] = next.splice(from, 1)
  next.splice(to, 0, item)
  return next
}
