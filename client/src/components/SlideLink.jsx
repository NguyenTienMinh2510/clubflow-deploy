import { flushSync } from 'react-dom'
import { Link, useNavigate } from 'react-router-dom'

// A link between the public pages: the new page slides in from the right while the old one leaves to the
// left; `back` reverses it, and the campaign page comes up from below. The browser's View Transitions API does the work (CSS in base.css → Photo pages).
// Without that API, with reduced motion, or for a new-tab click it is a normal link.
export default function SlideLink({ to, back = false, state, ...props }) {
  const navigate = useNavigate()
  const slide = (event) => {
    if (event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return
    if (!document.startViewTransition || matchMedia('(prefers-reduced-motion: reduce)').matches) return
    event.preventDefault()
    const { dataset } = document.documentElement
    dataset.slide = to === '/campaign' ? 'up' : back ? 'back' : 'forward'
    const transition = document.startViewTransition(() => {
      flushSync(() => navigate(to, { state }))
      window.scrollTo(0, 0)
    })
    transition.finished.finally(() => delete dataset.slide)
  }
  return <Link to={to} state={state} onClick={slide} {...props} />
}
