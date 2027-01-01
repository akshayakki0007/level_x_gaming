// Controller: Win Back — customers away for a while, opening the WhatsApp offer, recording it, and the settings.
import { useCallback, useEffect, useState } from 'react'
import { whatsappUrl } from '../../models/admin/billing.js'
import { notify } from '../../models/admin/dialogs.js'
import { messageFor, toSettingsForm, toSettingsPayload, validateSettings } from '../../models/admin/winback.js'
import { loadWinback, recordOffer, saveWinbackSettings } from '../../models/admin/winbackModel.js'

export function useWinbackController() {
  const [data, setData] = useState(null) // the API answer
  const [days, setDays] = useState(null) // null = the saved setting
  const [loadError, setLoadError] = useState('')
  const [sending, setSending] = useState(null) // customer id being recorded
  const [form, setForm] = useState(null) // settings popup: { values, errors, saving, error }

  const reload = useCallback(() => loadWinback(days).then(setData), [days])

  useEffect(() => {
    let live = true
    loadWinback(days)
      .then((d) => { if (live) { setData(d); setLoadError('') } })
      .catch((e) => { if (live) setLoadError(e.message) })
    return () => { live = false }
  }, [days])

  /**
   * Opens the customer's WhatsApp chat with the offer typed in (staff press Send there), then records the offer so
   * the bonus is added when they next pay. The chat opens first, straight from the click, so the browser allows it.
   */
  async function send(c) {
    if (!data || sending) return
    const s = data.settings
    window.open(whatsappUrl(c.phone, messageFor(c, s, data.shop_name)), '_blank', 'noopener')
    setSending(c.id)
    try {
      const { offer } = await recordOffer(c.id, { bonus_credits: s.bonus, valid_days: s.valid_days })
      setData((d) => ({ ...d, customers: d.customers.map((x) => (x.id === c.id ? { ...x, offer } : x)) }))
      reload().catch(() => {}) // stats and recent offers
    } catch (e) {
      notify({ title: 'WhatsApp opened, but the offer wasn’t saved', message: `${e.message} The bonus won’t be added when ${c.name} pays. Try again.` })
    } finally {
      setSending(null)
    }
  }

  async function saveSettings(e) {
    e.preventDefault()
    if (!form || form.saving) return
    const errors = validateSettings(form.values)
    if (Object.keys(errors).length) return setForm((f) => ({ ...f, errors }))
    setForm((f) => ({ ...f, saving: true, error: '' }))
    try {
      await saveWinbackSettings(toSettingsPayload(form.values))
      setForm(null)
      if (days === null) reload().catch(() => {})
      else setDays(null) // show the new "away for" setting
    } catch (err) {
      const errors = err.fieldErrors({ after_days: 'after_days', bonus: 'bonus', valid_days: 'valid_days', message: 'message' })
      setForm((f) => f && { ...f, saving: false, errors, error: Object.keys(errors).length ? '' : err.message })
    }
  }

  return {
    loading: !data && !loadError, loadError, data,
    days: data?.days ?? days, setDays,
    sending, send,
    form,
    openSettings: () => data && setForm({ values: toSettingsForm(data.settings), errors: {}, saving: false, error: '' }),
    closeSettings: () => setForm((f) => (f?.saving ? f : null)),
    changeSettings: (patch) => setForm((f) => ({ ...f, values: { ...f.values, ...patch }, errors: { ...f.errors, ...Object.fromEntries(Object.keys(patch).map((k) => [k, undefined])) }, error: '' })),
    saveSettings,
  }
}
