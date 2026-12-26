import { useCookieConsentController } from '../../controllers/useCookieConsentController.js'
import { EMAIL, PHONE, PHONE_HREF } from '../../models/site.js'

export function CookieConsent() {
  const c = useCookieConsentController()
  return (
    <>
      {c.show && (
        <div className="cookie" role="dialog" aria-live="polite" aria-label="Cookie consent">
          <p>We use cookies to run the site. <button type="button" className="cookie-link" onClick={c.openPrivacy}>Privacy</button></p>
          <div className="cookie-btns">
            <button type="button" className="cookie-btn cookie-accept" onClick={() => c.choose('all')}>Accept</button>
            <button type="button" className="cookie-btn cookie-decline" onClick={() => c.choose('declined')}>Decline</button>
          </div>
          <button type="button" className="cookie-necessary" onClick={() => c.choose('necessary')}>Allow necessary only</button>
        </div>
      )}
      {c.privacyOpen && (
        <div className="privacy-backdrop" onClick={c.closePrivacy}>
          <div className="privacy" role="dialog" aria-modal="true" aria-labelledby="privacy-title" onClick={(e) => e.stopPropagation()}>
            <button type="button" className="privacy-close" aria-label="Close" onClick={c.closePrivacy}>×</button>
            <h3 id="privacy-title">Privacy</h3>
            <p>This website only keeps what it needs to work, such as your cookie choice, which is saved in your own browser.</p>
            <p>We don&apos;t use advertising or tracking cookies, and we don&apos;t sell or share your information.</p>
            <p>Questions? Email us at <a href={`mailto:${EMAIL}`}>{EMAIL}</a> or call <a href={PHONE_HREF}>{PHONE}</a>.</p>
          </div>
        </div>
      )}
    </>
  )
}
