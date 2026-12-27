// Model (pure): Live Session View links and file names.

/** The link printed in a station's QR code. Uses this site's address, so it follows the domain the admin is on. */
export const liveUrl = (token, origin = window.location.origin) => `${origin}/live/${token}`

/** A safe file name for the downloaded QR image, e.g. "qr-ps5-1.png". */
export const qrFileName = (name) => `qr-${String(name).toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') || 'station'}.png`

/** The code from a /live/{code} address, or null. */
export const tokenFromPath = (path) => path.match(/^\/live\/([A-Za-z0-9]{8,32})\/?$/)?.[1] ?? null
