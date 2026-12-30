import { Link } from 'react-router-dom'
import SlideLink from '../components/SlideLink.jsx'
import { HOME, useAuth } from '../lib/auth.jsx'
import { t } from '../lib/i18n.js'
import './Landing.css'

// The front door: what ClubFlow does, then sign in. The campaign itself is at /campaign.
export default function Landing() {
  const { user } = useAuth()
  return (
    <section className="landing on-photo">
      <div className="container landing-inner">
        <div className="landing-copy">
          <h1>{t('Recruit your next club members without the scheduling mess')}</h1>
          <p>
            {t(
              'Collect applications, screen CVs, plan interviews that never overlap and publish every result from one place.',
            )}
          </p>
          <div className="btn-row">
            {user ? (
              <Link className="btn btn-primary" to={HOME[user.role]}>
                {t('Go to your workspace')}
              </Link>
            ) : (
              <SlideLink className="btn btn-primary" to="/sign-in">
                {t('Sign in')}
              </SlideLink>
            )}
            <SlideLink className="btn landing-secondary" to="/campaign">
              {t('View campaign')}
            </SlideLink>
          </div>
        </div>
        <ScheduleBoard />
      </div>
    </section>
  )
}

// Illustration of the product's own rule: one applicant with two applications cannot be in two rooms
// at 09:00, so the second interview moves to the next free slot.
function ScheduleBoard() {
  return (
    <div className="board" aria-hidden="true">
      <span />
      <span className="board-room">{t('Room A')}</span>
      <span className="board-room">{t('Room B')}</span>
      <span className="board-time">09:00</span>
      <Slot name="Hoài An" position={t('Content')} className="board-clash" />
      <span className="board-slot board-free" />
      <span className="board-time">09:20</span>
      <Slot name="Thu Hà" position={t('Content')} />
      <Slot name="Gia Huy" position={t('Events')} />
      <span className="board-time">09:40</span>
      <Slot name="Gia Hân" position={t('Content')} />
      <span className="board-slot board-free board-target" />
      <span className="board-slot board-moved board-target">
        <strong>Hoài An</strong>
        <span className="board-status">
          <span className="board-before">{t('Conflict')}</span>
          <span className="board-after">{t('No conflict')}</span>
        </span>
      </span>
    </div>
  )
}

function Slot({ name, position, className = '' }) {
  return (
    <span className={`board-slot ${className}`}>
      <strong>{name}</strong>
      <span>{position}</span>
    </span>
  )
}
