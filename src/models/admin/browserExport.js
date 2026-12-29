// Model: getting a report out of the browser — a downloaded file (Excel opens the CSV) or a print window ("Save as PDF").
import { notify } from './dialogs.js'

/** Download text as a file. */
export const downloadText = (name, text, type = 'text/csv;charset=utf-8') => downloadBlob(new Blob([text], { type }), name)

/** Download a blob as a file. The object URL is released a moment later, once the download has started. */
export function downloadBlob(blob, name) {
  const a = document.createElement('a')
  a.href = URL.createObjectURL(blob)
  a.download = name
  a.click()
  setTimeout(() => URL.revokeObjectURL(a.href), 1000)
}

/** Open the HTML in a new window and show the print dialog; `what` finishes "Allow pop-ups for this site to …". */
export function printHtml(html, what) {
  const w = window.open('', '_blank')
  if (!w) return notify({ title: 'Pop-up blocked', message: `Allow pop-ups for this site to ${what}.` })
  w.document.write(html)
  w.document.close()
  w.focus()
  w.print()
}
