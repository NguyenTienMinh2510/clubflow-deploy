import { useState, useRef } from 'react'
import { motion } from 'motion/react'
import { Link, NavLink, Route, Routes, useLocation, useNavigate } from 'react-router-dom'
import { t, useLanguage } from './lib/i18n.js'
import { HOME, RequireRole, useAuth } from './lib/auth.jsx'
import Landing from './pages/Landing.jsx'
import PublicCampaign from './pages/PublicCampaign.jsx'
import { useApi } from './lib/useApi.js'
import InterviewScheduling from './pages/InterviewScheduling.jsx'
import InterviewerSchedule from './pages/InterviewerSchedule.jsx'
import InterviewAssessment from './pages/InterviewAssessment.jsx'
import CampaignEditor from './pages/CampaignEditor.jsx'
import CreateCampaign from './pages/CreateCampaign.jsx'
import PublishCampaign from './pages/PublishCampaign.jsx'
import { ErrorState, Loading } from './components/States.jsx'
import { BrandMark, HeroRecruitmentIllustration, WorkspaceArt, WorkflowIcon } from './components/Illustrations.jsx'
import Results, { Notifications } from './pages/Results.jsx'
import SignIn from './pages/SignIn.jsx'
import SignUp from './pages/SignUp.jsx'
import LanguageSwitch from './components/LanguageSwitch.jsx'
import Footer from './components/Footer.jsx'
import SlideLink from './components/SlideLink.jsx'
import ConfirmSchedule from './pages/ConfirmSchedule.jsx'
import ApplicationSubmit from './pages/ApplicationSubmit.jsx'
import MyApplications from './pages/MyApplications.jsx'
import ApplicationDetail from './pages/ApplicationDetail.jsx'
import InterviewSetup from './pages/InterviewSetup.jsx'
import ApplicationScreening from './pages/ApplicationScreening.jsx'

const ROLE_NAME = { executive: 'Executive', applicant: 'Applicant', interviewer: 'Interviewer' }

// Routes are added step by step (C1–C11); each one is listed in FRONTEND.md → Routes.
export default function App() {
  useLanguage() // every screen renders again when the language changes; nothing remounts, so forms keep their text
  const { pathname } = useLocation()
  return (
    <>
      <Header key={pathname} />
      <main className="container">
        {/* Screen change: a short fade and rise, unless SlideLink is sliding; the content is in the DOM at once */}
        <motion.div
          key={pathname}
          initial={document.documentElement.dataset.slide ? false : { opacity: 0, y: 8 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.22, ease: 'easeOut' }}
        >
          <Routes>
            <Route path="/" element={<Landing />} />
            <Route path="/campaign" element={<PublicCampaign />} />
            <Route path="/sign-in" element={<SignIn />} />
            <Route path="/sign-up" element={<SignUp />} />
            <Route
              path="/executive/schedule/confirm"
              element={
                <RequireRole roles={['executive']}>
                  <ConfirmSchedule />
                </RequireRole>
              }
            />
            <Route
              path="/executive"
              element={
                <RequireRole roles={['executive']}>
                  <RoleHome role="executive" />
                </RequireRole>
              }
            />
            <Route
              path="/executive/campaign"
              element={
                <RequireRole roles={['executive']}>
                  <CampaignEditor />
                </RequireRole>
              }
            />
            <Route
              path="/executive/campaigns/new"
              element={
                <RequireRole roles={['executive']}>
                  <CreateCampaign />
                </RequireRole>
              }
            />
            <Route
              path="/executive/campaigns/:campaignId/edit"
              element={
                <RequireRole roles={['executive']}>
                  <CampaignEditor />
                </RequireRole>
              }
            />
            <Route
              path="/executive/campaigns/:campaignId/publish"
              element={
                <RequireRole roles={['executive']}>
                  <PublishCampaign />
                </RequireRole>
              }
            />
            <Route
              path="/executive/applications"
              element={
                <RequireRole roles={['executive']}>
                  <ApplicationScreening />
                </RequireRole>
              }
            />
            <Route
              path="/executive/schedule"
              element={
                <RequireRole roles={['executive']}>
                  <InterviewScheduling />
                </RequireRole>
              }
            />
            <Route
              path="/applicant"
              element={
                <RequireRole roles={['applicant']}>
                  <RoleHome role="applicant" />
                </RequireRole>
              }
            />
            <Route
              path="/applicant/apply"
              element={
                <RequireRole roles={['applicant']}>
                  <ApplicationSubmit />
                </RequireRole>
              }
            />
            <Route
              path="/applicant/applications"
              element={
                <RequireRole roles={['applicant']}>
                  <MyApplications />
                </RequireRole>
              }
            />
            <Route
              path="/applicant/applications/:applicationId"
              element={
                <RequireRole roles={['applicant']}>
                  <ApplicationDetail />
                </RequireRole>
              }
            />
            <Route
              path="/interviewer"
              element={
                <RequireRole roles={['interviewer']}>
                  <RoleHome role="interviewer" />
                </RequireRole>
              }
            />
            <Route
              path="/interviewer/interviews"
              element={
                <RequireRole roles={['interviewer']}>
                  <InterviewerSchedule />
                </RequireRole>
              }
            />
            <Route
              path="/interviewer/interviews/:interviewId"
              element={
                <RequireRole roles={['interviewer']}>
                  <InterviewAssessment />
                </RequireRole>
              }
            />
            <Route
              path="/executive/results"
              element={
                <RequireRole roles={['executive']}>
                  <Results />
                </RequireRole>
              }
            />
            <Route
              path="/applicant/notifications"
              element={
                <RequireRole roles={['applicant']}>
                  <Notifications />
                </RequireRole>
              }
            />
            <Route
              path="/executive/interview-setup"
              element={
                <RequireRole roles={['executive']}>
                  <InterviewSetup />
                </RequireRole>
              }
            />
            <Route
              path="/executive/campaigns/:campaignId/interview-setup"
              element={
                <RequireRole roles={['executive']}>
                  <InterviewSetup />
                </RequireRole>
              }
            />
            <Route path="*" element={<NotFound />} />
          </Routes>
        </motion.div>
      </main>
      <Footer />
    </>
  )
}

function initialsOf(name = '') {
  const parts = name.trim().split(/\s+/).filter(Boolean)
  if (!parts.length) return 'U'
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase()
  return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase()
}

function Header() {
  const { pathname } = useLocation()
  const [expanded, setExpanded] = useState(false)
  const toggle = useRef(null)
  const { user, signOut } = useAuth()
  const navigate = useNavigate()
  const Brand = user ? Link : SlideLink
  const out = () => {
    signOut()
    navigate('/sign-in')
  }
  return (
    <header className="site-header">
      <nav
        className="container nav"
        aria-label={t('Main')}
        onKeyDown={(event) => {
          if (event.key === 'Escape' && expanded) {
            setExpanded(false)
            toggle.current?.focus()
          }
        }}
      >
        <Brand className="brand" to={user ? HOME[user.role] : '/'} {...(!user && { back: true })}>
          <BrandMark />
          <span>ClubFlow</span>
        </Brand>
        {user ? (
          <>
            <button
              ref={toggle}
              className="btn nav-toggle"
              type="button"
              aria-controls="role-navigation"
              aria-expanded={expanded}
              onClick={() => setExpanded(!expanded)}
            >
              {expanded ? t('Close menu') : t('Menu')}
            </button>
            <div
              className="nav-panel"
              id="role-navigation"
              data-open={expanded}
              onClick={(event) => {
                if (event.target.closest('a')) setExpanded(false)
              }}
            >
              <div className="nav-links">
                <NavLink to={HOME[user.role]} end>
                  {t('Home')}
                </NavLink>
                {user.role === 'executive' && (
                  <>
                    <NavLink
                      to="/executive/campaign"
                      className={({ isActive }) => (isActive || /\/(edit|new|publish)$/.test(pathname) ? 'active' : '')}
                    >
                      {t('Campaign')}
                    </NavLink>
                    <NavLink
                      to="/executive/interview-setup"
                      className={() => (pathname.endsWith('/interview-setup') ? 'active' : '')}
                    >
                      {t('Setup')}
                    </NavLink>
                    <NavLink to="/executive/applications">{t('Applications')}</NavLink>
                    <NavLink to="/executive/schedule">{t('Schedule')}</NavLink>
                    <NavLink to="/executive/results">{t('Results')}</NavLink>
                  </>
                )}
                {user.role === 'applicant' && (
                  <>
                    <NavLink to="/campaign">{t('Campaign')}</NavLink>
                    <NavLink to="/applicant/applications">{t('My applications')}</NavLink>
                    <NavLink to="/applicant/notifications">{t('Notifications')}</NavLink>
                  </>
                )}
                {user.role === 'interviewer' && <NavLink to="/interviewer/interviews">{t('My interviews')}</NavLink>}
              </div>
              <div className="nav-user">
                <LanguageSwitch />
                <span className="nav-account">
                  <span className="nav-avatar" aria-hidden="true">
                    {initialsOf(user.name)}
                  </span>
                  <span className="nav-name">
                    {user.name}
                    <span className="nav-role">{t(ROLE_NAME[user.role])}</span>
                  </span>
                </span>
                <button className="btn btn-signout" type="button" onClick={out}>
                  {t('Sign out')}
                </button>
              </div>
            </div>
          </>
        ) : pathname === '/sign-in' || pathname === '/sign-up' ? (
          <div className="nav-user">
            <LanguageSwitch />
            <SlideLink className="back-campaign" to="/campaign">
              {t('View campaign')}
            </SlideLink>
          </div>
        ) : (
          <div className="nav-user">
            <LanguageSwitch />
            <SlideLink className="btn btn-primary" to="/sign-in">
              {t('Sign in')}
            </SlideLink>
          </div>
        )}
      </nav>
    </header>
  )
}

const ROLE_GROUPS = {
  executive: [
    {
      heading: '01  Campaign setup',
      cards: [
        {
          title: 'New campaign',
          desc: 'Three steps: details and positions, interview times, then publish.',
          to: '/executive/campaigns/new',
          cta: 'Create a campaign',
        },
        {
          title: 'Campaign editor',
          desc: 'Configure campaign dates, instructions, positions, quotas, and publish status.',
          to: '/executive/campaign',
          cta: 'Open campaign editor',
        },
        {
          title: 'Interview setup',
          desc: 'Assign interviewers to positions, configure rooms, windows, and slot duration.',
          to: '/executive/interview-setup',
          cta: 'Open interview setup',
        },
      ],
    },
    {
      heading: '02  Applications and interviews',
      cards: [
        {
          title: 'Application screening',
          desc: 'Review CVs, filter and sort applications, record internal notes, and shortlist.',
          to: '/executive/applications',
          cta: 'Review applications',
        },
        {
          title: 'Interview scheduling',
          desc: 'Generate a draft schedule, inspect conflicts or unassigned slots, and save changes.',
          to: '/executive/schedule',
          cta: 'Manage schedule draft',
        },
        {
          title: 'Confirm interview schedule',
          desc: 'Verify zero conflicts and lock the campaign schedule for interviewers and applicants.',
          to: '/executive/schedule/confirm',
          cta: 'Review & confirm schedule',
        },
      ],
    },
    {
      heading: '03  Final decisions',
      cards: [
        {
          title: 'Results & publication',
          desc: 'Record Pass or Fail decisions per application and publish official notifications.',
          to: '/executive/results',
          cta: 'Open results',
        },
      ],
    },
  ],
  applicant: [
    {
      heading: 'Your applications and updates',
      cards: [
        {
          title: 'Published campaign',
          desc: 'Browse open club positions, requirements, and submit your PDF CV and availability.',
          to: '/campaign',
          cta: 'Browse open positions',
        },
        {
          title: 'My applications',
          desc: 'Track screening status, confirmed interview time and room, and published results.',
          to: '/applicant/applications',
          cta: 'View my applications',
        },
        {
          title: 'Notifications',
          desc: 'Read official recruitment result updates for each of your submitted applications.',
          to: '/applicant/notifications',
          cta: 'Open notifications',
        },
      ],
    },
  ],
  interviewer: [
    {
      heading: 'Interview schedule',
      cards: [
        {
          title: 'My interviews',
          desc: 'View your assigned interview schedule, inspect candidate CVs, and submit assessments.',
          to: '/interviewer/interviews',
          cta: 'Open my interviews',
        },
      ],
    },
  ],
}

// The role's landing page; structured as a clear workflow hub.
function RoleHome({ role }) {
  const { data, error, loading, reload } = useApi('/api/auth/me')
  const groups = ROLE_GROUPS[role] || []

  return (
    <section className="page">
      <div className="hub-banner">
        <div className="hub-banner-copy">
          <p className="eyebrow">{t('{role} workspace', { role: t(ROLE_NAME[role]) })}</p>
          <h1>
            {data?.user?.name
              ? t('Welcome, {name}', { name: data.user.name })
              : t('{role} home', { role: t(ROLE_NAME[role]) })}
          </h1>
          {loading ? (
            <Loading label={t('Loading your account')} lines={2} />
          ) : error ? (
            <ErrorState error={error} onRetry={reload} title={t('Your account could not be loaded')} />
          ) : (
            <p className="lead">
              {t(
                {
                  executive: 'Set up your campaign, review candidates and publish results.',
                  applicant: 'Find a position, track your applications and check your interview times.',
                  interviewer: 'Review assigned candidates and record your assessments.',
                }[role],
              )}
            </p>
          )}
        </div>
        <div className="hub-banner-visual">
          {role === 'executive' ? (
            <HeroRecruitmentIllustration />
          ) : (
            <WorkspaceArt kind={role === 'applicant' ? 'document' : 'calendar'} />
          )}
        </div>
      </div>

      {groups.map((group) => (
        <section className="hub-group" key={group.heading}>
          <div className="hub-group-header">
            <h2>{t(group.heading)}</h2>
          </div>
          <div
            className={`hub-grid ${group.cards.length === 1 ? 'hub-single' : group.cards.length >= 3 ? 'hub-grid-3' : ''}`}
          >
            {group.cards.map((card) => (
              <Link className="hub-card" key={card.to} to={card.to}>
                <WorkflowIcon path={card.to} />
                <h3>{t(card.title)}</h3>
                <p>{t(card.desc)}</p>
                <span className="hub-card-cta">{t(card.cta)} →</span>
              </Link>
            ))}
          </div>
        </section>
      ))}
    </section>
  )
}

function NotFound() {
  return (
    <section className="page">
      <h1>{t('Page not found')}</h1>
      <p>
        {t('There is no page at this address.')} <Link to="/">{t('Go to the home page')}</Link>.
      </p>
    </section>
  )
}
