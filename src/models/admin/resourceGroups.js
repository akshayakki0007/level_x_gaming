// Model (pure): turn the API's flat resource list into one group per game type, for the Rate Card list.

/** @returns {{type: object, items: object[]}[]} only types that have resources, in the order of `types` */
export function groupByType(types, resources) {
  return types
    .map((type) => ({
      type,
      items: resources.filter((r) => r.game_type_id === type.id).sort((a, b) => a.number - b.number),
    }))
    .filter((g) => g.items.length > 0)
}
