import { test } from 'node:test'
import assert from 'node:assert/strict'
import { imagePdf, invoicePdfName, pdfChatText } from './invoicePdf.js'

const latin1 = (bytes) => Array.from(bytes, (b) => String.fromCharCode(b)).join('')

test('imagePdf: one page showing the JPEG at the given size, with a valid cross-reference table', () => {
  const jpeg = new Uint8Array([0xff, 0xd8, 0xff, 0xe0, 1, 2, 3, 0xff, 0xd9])
  const pdf = latin1(imagePdf(jpeg, 1200, 1500, 450, 562.5))
  assert.ok(pdf.startsWith('%PDF-1.4\n'))
  assert.match(pdf, /\/MediaBox \[0 0 450 562\.5\]/)
  assert.match(pdf, /\/Width 1200 \/Height 1500 .*\/Filter \/DCTDecode \/Length 9/)
  assert.ok(pdf.includes('450 0 0 562.5 0 0 cm /Im0 Do'))
  assert.ok(pdf.includes(latin1(jpeg)))
  const xref = pdf.slice(pdf.lastIndexOf('\nxref\n'))
  const offsets = [...xref.matchAll(/^(\d{10}) 00000 n $/gm)].map((m) => Number(m[1]))
  assert.equal(offsets.length, 5)
  offsets.forEach((at, i) => assert.ok(pdf.startsWith(`${i + 1} 0 obj`, at), `object ${i + 1} at ${at}`))
  const start = Number(pdf.match(/startxref\n(\d+)\n%%EOF\n$/)[1])
  assert.ok(pdf.startsWith('xref', start))
})

test('file name and the chat text sent with the PDF', () => {
  const inv = { number: 'INV-20261229-0005', shop_name: 'LEVEL X Esport Arena', customer_name: 'Avdhut', total: 150 }
  assert.equal(invoicePdfName(inv), 'INV-20261229-0005.pdf')
  assert.equal(pdfChatText(inv), 'Hi Avdhut, here is your invoice INV-20261229-0005 (₹150.00) from LEVEL X Esport Arena. Thank you for playing!')
  assert.equal(pdfChatText({ ...inv, customer_name: null }).slice(0, 25), 'Hi, here is your invoice ')
})
