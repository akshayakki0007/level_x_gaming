import { useBackToTop } from '../../controllers/useBackToTop.js'
import { Icon } from '../components/Icon.jsx'

export function BackToTop() {
  const { show, ref, toTop } = useBackToTop()
  return (
    <button
      ref={ref}
      className={`to-top ${show ? 'show' : ''}`}
      aria-label="Back to top"
      title="Back to top"
      tabIndex={show ? 0 : -1}
      onClick={toTop}
    >
      <Icon name="up" />
    </button>
  )
}
