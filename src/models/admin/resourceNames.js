// Model (pure): station names are unique, ignoring upper/lower case — same rule as the API.

export function isNameTaken(resources, name, ignoreId = null) {
  const wanted = name.trim().toLowerCase()
  if (!wanted) return false
  return resources.some((r) => r.id !== ignoreId && r.name.toLowerCase() === wanted)
}

export const DUPLICATE_NAME = 'A station with this name already exists.'
