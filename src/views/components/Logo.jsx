import { navClick } from '../../controllers/scrollController.js'

export function Logo() {
  return (
    <a href="#home" className="logo" onClick={navClick('home')}>
      <img className="logo-mark" src="/brand/logo-mark.svg" alt="" width="40" height="40" />
      <span className="logo-text"><span className="logo-word">LEVEL<span className="logo-x">X</span></span><small>ESPORT ARENA</small></span>
    </a>
  )
}
