// View: Admin → Game List — the Add / Edit Game card (platform, name, genre) above the list, with platform chips, search,
// a "Show on website" switch per game, edit and delete. The website's "Find your next game" section reads this list.
import { useEffect, useRef } from 'react'
import { useGameListController } from '../../controllers/admin/useGameListController.js'
import { AdminIcon } from './AdminIcon.jsx'

const I = {
  x: 'M18 6 6 18M6 6l12 12',
  plus: 'M12 5v14M5 12h14',
  search: 'M11 19a8 8 0 1 0 0-16 8 8 0 0 0 0 16zM21 21l-4.35-4.35',
  pad: 'M6 11h4M8 9v4M15 12h.01M18 10h.01M17.3 5H6.7a4 4 0 0 0-4 3.6L2 15a3 3 0 0 0 5.4 2l1.5-2h6.2l1.5 2a3 3 0 0 0 5.4-2l-.7-6.4A4 4 0 0 0 17.3 5z',
  edit: 'M12 20h9M16.5 3.5a2.1 2.1 0 0 1 3 3L7 19l-4 1 1-4z',
  trash: 'M3 6h18M8 6V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2M19 6l-1 14a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2L5 6M10 11v6M14 11v6',
}

function GameForm({ g }) {
  const nameRef = useRef(null)
  const v = g.values
  const err = g.errors
  useEffect(() => { nameRef.current?.focus() }, [g.editing])
  return (
    <section className="adm-card sn-form">
      <header className="sn-form-head">
        <h2>{g.editing ? `Edit ${g.editing.name}` : 'Add New Game'}</h2>
        <button type="button" className="adm-modal-x" aria-label="Close" onClick={g.close}><AdminIcon d={I.x} size={18} /></button>
      </header>
      <form className="sn-form-body" onSubmit={g.save} noValidate>
        <div className="sn-fields gl-fields">
          <label className="adm-field">
            <span>Platform <em>*</em></span>
            <select value={v.typeId} aria-invalid={!!err.typeId} onChange={(e) => g.setField('typeId', Number(e.target.value))}>
              {g.types.map((t) => <option key={t.id} value={t.id}>{t.name}</option>)}
            </select>
            {err.typeId && <small className="cu-err">{err.typeId}</small>}
          </label>
          <label className="adm-field">
            <span>Game Name <em>*</em></span>
            <input ref={nameRef} value={v.name} maxLength={100} placeholder="e.g., EA Sports FC 25, Tekken 8..." aria-invalid={!!err.name} onChange={(e) => g.setField('name', e.target.value)} />
            {err.name && <small className="cu-err">{err.name}</small>}
          </label>
          <label className="adm-field">
            <span>Genre <i className="adm-muted">optional</i></span>
            <input value={v.genre} maxLength={60} placeholder="e.g., Football, Fighting" aria-invalid={!!err.genre} onChange={(e) => g.setField('genre', e.target.value)} />
            {err.genre ? <small className="cu-err">{err.genre}</small> : <small className="sn-hint">Shown under the name on the website</small>}
          </label>
        </div>
        {g.formError && <p className="adm-error" role="alert">{g.formError}</p>}
        <div className="sn-form-foot">
          <button type="button" className="btn btn-ghost btn-sm" onClick={g.close} disabled={g.saving}>Cancel</button>
          <button type="submit" className="btn btn-primary btn-sm" disabled={g.saving || !g.types.length}>{g.saving ? 'Saving…' : g.editing ? 'Save changes' : 'Add Game'}</button>
        </div>
      </form>
    </section>
  )
}

export function GameListView() {
  const g = useGameListController()
  const total = g.games.length

  return (
    <div className="ur sn">
      {g.open ? <GameForm g={g} /> : (
        <div className="sn-top"><button type="button" className="btn btn-primary btn-sm" onClick={g.openAdd}><AdminIcon d={I.plus} size={16} /> Add Game</button></div>
      )}

      {g.error && <p className="adm-error" role="alert">{g.error}</p>}

      <section className="adm-card cu-list">
        <header className="cu-list-head sn-head">
          <label className="cu-search rv-search sn-search">
            <AdminIcon d={I.search} size={16} />
            <input type="search" placeholder="Search games by name or genre" value={g.search} onChange={(e) => g.setSearch(e.target.value)} aria-label="Search games" />
          </label>
          {total > 0 && <span className="adm-muted">{g.rows.length} game{g.rows.length === 1 ? '' : 's'}</span>}
        </header>
        <div className="ex-chips" role="group" aria-label="Platform">
          <button type="button" className={g.typeId == null ? 'is-on' : ''} aria-pressed={g.typeId == null} onClick={() => g.setTypeId(null)}>All <i>{total}</i></button>
          {g.types.map((t) => (
            <button key={t.id} type="button" className={g.typeId === t.id ? 'is-on' : ''} aria-pressed={g.typeId === t.id} onClick={() => g.setTypeId(t.id)}>{t.name} <i>{g.counts[t.id] ?? 0}</i></button>
          ))}
        </div>
        {!g.data ? (
          <p className="cu-empty adm-muted">{g.error ? 'Could not load games.' : 'Loading games…'}</p>
        ) : g.rows.length === 0 ? (
          g.search ? <p className="cu-empty adm-muted">No games match your search.</p> : (
            <div className="ex-empty">
              <i><AdminIcon d={I.pad} size={24} /></i>
              <strong>No games yet</strong>
              <p className="adm-muted">Add a game above. Platforms with no games are left off the website.</p>
            </div>
          )
        ) : (
          <div className="cu-table-wrap">
            <table className="cu-table sn-table">
              <thead>
                <tr><th>Game</th><th>Genre</th><th>Platform</th><th>Show on website</th><th className="is-num">Actions</th></tr>
              </thead>
              <tbody>
                {g.rows.map((game) => (
                  <tr key={game.id} className={`${g.editing?.id === game.id ? 'is-picked' : ''}${game.visible ? '' : ' gl-hidden'}`}>
                    <td className="ex-title">{game.name}</td>
                    <td className="adm-muted">{game.genre || '—'}</td>
                    <td><span className="ex-cat">{g.typeName(game.game_type_id)}</span></td>
                    <td>
                      <label className="rc2-switch" title={game.visible ? 'Hide from the website' : 'Show on the website'}>
                        <input type="checkbox" role="switch" checked={game.visible} onChange={() => g.toggleVisible(game)} aria-label={`Show ${game.name} on the website`} />
                        <span />
                        <small className="adm-muted">{game.visible ? 'Shown' : 'Hidden'}</small>
                      </label>
                    </td>
                    <td className="is-num">
                      <div className="cu-actions">
                        <button type="button" title="Edit" aria-label={`Edit ${game.name}`} onClick={() => g.edit(game)}><AdminIcon d={I.edit} size={16} /></button>
                        <button type="button" className="is-danger" title="Delete" aria-label={`Delete ${game.name}`} onClick={() => g.remove(game)}><AdminIcon d={I.trash} size={16} /></button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </div>
  )
}
