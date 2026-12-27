// Controller: Admin → Game List — platforms and games, platform chips and search, the Add / Edit Game card,
// showing / hiding a game on the website, and deleting.
import { useEffect, useMemo, useState } from 'react'
import { createGame, deleteGame, fetchGames, setGameVisible, updateGame } from '../../models/admin/gameListModel.js'
import { countByType, emptyGameForm, filterGames, gameForm, gamePayload, validateGame } from '../../models/admin/gameList.js'
import { confirmDialog, notify } from '../../models/admin/dialogs.js'

const NONE = [] // one empty list, so the memos below don't rerun while loading
const FIELD = { game_type_id: 'typeId', name: 'name', genre: 'genre' }

export function useGameListController() {
  const [data, setData] = useState(null) // { game_types, games }
  const [error, setError] = useState('')
  const [typeId, setTypeId] = useState(null) // chip: a platform, or null for All
  const [search, setSearch] = useState('')
  const [open, setOpen] = useState(true)
  const [editing, setEditing] = useState(null)
  const [values, setValues] = useState(emptyGameForm)
  const [errors, setErrors] = useState({})
  const [saving, setSaving] = useState(false)
  const [formError, setFormError] = useState('')

  const load = () => fetchGames().then((r) => {
    setData(r)
    setError('')
    setValues((v) => (v.typeId ? v : { ...v, typeId: r.game_types[0]?.id ?? '' }))
  }, (e) => setError(e.message))
  useEffect(() => { load() }, [])

  const games = data?.games ?? NONE
  const types = data?.game_types ?? NONE
  const counts = useMemo(() => countByType(games), [games])
  const rows = useMemo(() => filterGames(games, typeId, search), [games, typeId, search])
  const typeName = (id) => types.find((t) => t.id === id)?.short_label ?? '—'

  // A new game goes to the platform on screen, or the one last used.
  function reset(keepOpen) {
    setEditing(null)
    setValues((v) => emptyGameForm(typeId ?? v.typeId ?? types[0]?.id ?? ''))
    setErrors({})
    setFormError('')
    setOpen(keepOpen)
  }

  async function save(ev) {
    ev?.preventDefault()
    const errs = validateGame(values)
    setErrors(errs)
    if (Object.keys(errs).length) return
    setSaving(true)
    setFormError('')
    try {
      const { game } = editing ? await updateGame(editing.id, gamePayload(values)) : await createGame(gamePayload(values))
      setData((d) => ({ ...d, games: [...d.games.filter((x) => x.id !== game.id), game].sort((a, b) => a.id - b.id) }))
      reset(true)
    } catch (e) {
      const errs = e.fieldErrors?.(FIELD) ?? {}
      setErrors(errs)
      if (!Object.keys(errs).length) setFormError(e.message)
    } finally {
      setSaving(false)
    }
  }

  async function toggleVisible(g) {
    const visible = !g.visible
    setData((d) => ({ ...d, games: d.games.map((x) => (x.id === g.id ? { ...x, visible } : x)) }))
    try {
      await setGameVisible(g.id, visible)
    } catch (e) {
      setData((d) => ({ ...d, games: d.games.map((x) => (x.id === g.id ? { ...x, visible: g.visible } : x)) }))
      notify({ title: 'Could not change the game', message: e.message })
    }
  }

  async function remove(g) {
    const ok = await confirmDialog({
      title: `Delete ${g.name}?`,
      message: `It is removed from the ${typeName(g.game_type_id)} list and from the website.`,
      confirmLabel: 'Delete',
      tone: 'danger',
    })
    if (!ok) return
    try {
      await deleteGame(g.id)
      setData((d) => ({ ...d, games: d.games.filter((x) => x.id !== g.id) }))
      if (editing?.id === g.id) reset(true)
    } catch (e) {
      notify({ title: 'Could not delete the game', message: e.message })
    }
  }

  return {
    data, types, games, rows, counts, error, typeId, search, open, editing, values, errors, saving, formError,
    typeName,
    setTypeId: (id) => { setTypeId(id); if (!editing && id != null) setValues((v) => ({ ...v, typeId: id })) },
    setSearch,
    openAdd: () => reset(true),
    close: () => reset(false),
    edit: (g) => { setEditing(g); setValues(gameForm(g)); setErrors({}); setFormError(''); setOpen(true) },
    setField: (k, v) => { setValues((f) => ({ ...f, [k]: v })); setErrors((e) => ({ ...e, [k]: undefined })) },
    save,
    toggleVisible,
    remove,
  }
}
