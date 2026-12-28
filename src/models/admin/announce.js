// Model (browser): stop-timer sounds — a short beep (Web Audio) and a spoken line (speech synthesis).
// Both quietly do nothing where the browser doesn't support them.

let ctx = null

/** Short 880 Hz beeps, 180 ms each. */
export function beep(times = 1) {
  try {
    const AC = window.AudioContext || window.webkitAudioContext
    if (!AC) return
    ctx ??= new AC()
    if (ctx.state === 'suspended') ctx.resume()
    for (let i = 0; i < times; i++) {
      const at = ctx.currentTime + i * 0.3
      const osc = ctx.createOscillator()
      const gain = ctx.createGain()
      osc.frequency.value = 880
      gain.gain.setValueAtTime(0.25, at)
      gain.gain.exponentialRampToValueAtTime(0.001, at + 0.18)
      osc.connect(gain).connect(ctx.destination)
      osc.start(at)
      osc.stop(at + 0.18)
    }
  } catch {
    // no sound available: the on-screen alert still shows
  }
}

/** Say a line out loud, e.g. "PS5 2, time is up". */
export function speak(text) {
  if (!('speechSynthesis' in window)) return
  const u = new SpeechSynthesisUtterance(text)
  u.lang = 'en-IN'
  window.speechSynthesis.speak(u)
}
