import { motion } from 'motion/react'
import { Link, NavLink, Route, Routes, useLocation, useNavigate } from 'react-router-dom'
import { HOME, RequireRole, useAuth } from './lib/auth.jsx'
import PublicCampaign from './pages/PublicCampaign.jsx'
import { useApi } from './lib/useApi.js'
import InterviewScheduling from './pages/InterviewScheduling.jsx'
import InterviewerSchedule from './pages/InterviewerSchedule.jsx'
import InterviewAssessment from './pages/InterviewAssessment.jsx'
import CampaignEditor from './pages/CampaignEditor.jsx'
import { ErrorState, Loading } from './components/States.jsx'
import Results, { Notifications } from './pages/Results.jsx'
import SignIn from './pages/SignIn.jsx'
import ConfirmSchedule from './pages/ConfirmSchedule.jsx'
import ApplicationSubmit from './pages/ApplicationSubmit.jsx'
import MyApplications from './pages/MyApplications.jsx'
import ApplicationDetail from './pages/ApplicationDetail.jsx'
import InterviewSetup from './pages/InterviewSetup.jsx'
import ApplicationScreening from './pages/ApplicationScreening.jsx'

const ROLE_NAME = { executive: 'Executive', applicant: 'Applicant', interviewer: 'Interviewer' }

// Routes are added step by step (C1–C11); each one is listed in FRONTEND.md → Routes.
export default function App() {
  const { pathname } = useLocation()
  return (
    <>
      <Header />
      <main className="container">
        {/* Screen change: a short fade and rise; the content is in the DOM at once */}
        <motion.div
          key={pathname}
          initial={{ opacity: 0, y: 8 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.22, ease: 'easeOut' }}
        >
          <Routes>
            <Route path="/" element={<PublicCampaign />} />
            <Route path="/campaign" element={<PublicCampaign />} />
            <Route path="/sign-in" element={<SignIn />} />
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
              path="/executive/campaigns/:campaignId/edit"
              element={
                <RequireRole roles={['executive']}>
                  <CampaignEditor />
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
      <footer className="site-footer">
        <p className="container">ClubFlow · PA#3 front end · sample data from the mock API.</p>
      </footer>
    </>
  )
}

function Header() {
  const { user, signOut } = useAuth()
  const navigate = useNavigate()
  const out = () => {
    signOut()
    navigate('/sign-in')
  }
  return (
    <header className="site-header">
      <nav className="container nav" aria-label="Main">
        <Link className="brand" to={user ? HOME[user.role] : '/'}>
          ClubFlow
        </Link>
        {user ? (
          <div className="nav-user">
            <NavLink to={HOME[user.role]} end>
              Home
            </NavLink>
            {user.role === 'executive' && <NavLink to="/executive/applications">Applications</NavLink>}
            {user.role === 'executive' && <NavLink to="/executive/results">Results</NavLink>}
            {user.role === 'applicant' && <NavLink to="/applicant/applications">My applications</NavLink>}
            {user.role === 'applicant' && <NavLink to="/applicant/notifications">Notifications</NavLink>}
            {user.role === 'interviewer' && <NavLink to="/interviewer/interviews">My interviews</NavLink>}
            <span className="nav-name">
              {user.name}
              <span className="nav-role">{ROLE_NAME[user.role]}</span>
            </span>
            <button className="btn" type="button" onClick={out}>
              Sign out
            </button>
          </div>
        ) : (
          <NavLink className="btn" to="/sign-in">
            Sign in
          </NavLink>
        )}
      </nav>
    </header>
  )
}

// The role's landing page; each step adds its link here.
function RoleHome({ role }) {
  const { data, error, loading, reload } = useApi('/api/auth/me')
  return (
    <section className="page">
      <h1>{ROLE_NAME[role]} home</h1>
      {role === 'executive' && (
        <p>
          <Link className="btn" to="/executive/campaign">
            Campaign editor
          </Link>
        </p>
      )}
      {role === 'executive' && (
        <p>
          <Link className="btn" to="/executive/applications">
            Application screening
          </Link>
        </p>
      )}
      {role === 'executive' && (
        <p>
          <Link className="btn" to="/executive/schedule">
            Interview scheduling
          </Link>
        </p>
      )}
      {role === 'applicant' && (
        <p>
          <Link className="btn" to="/applicant/applications">
            My applications
          </Link>
        </p>
      )}
      {loading ? (
        <Loading label="Loading your account" lines={2} />
      ) : error ? (
        <ErrorState error={error} onRetry={reload} title="Your account could not be loaded" />
      ) : (
        <p>
          Signed in as {data.user.name} ({data.user.email}).
        </p>
      )}
      {role === 'executive' && (
        <p>
          <Link className="btn" to="/executive/interview-setup">
            Interview setup
          </Link>
        </p>
      )}
      {role === 'interviewer' && (
        <p>
          <Link className="btn" to="/interviewer/interviews">
            My interviews
          </Link>
        </p>
      )}
      {role === 'executive' && (
        <Link className="btn" to="/executive/schedule/confirm">
          Confirm interview schedule
        </Link>
      )}
    </section>
  )
}

function NotFound() {
  return (
    <section className="page">
      <h1>Page not found</h1>
      <p>
        There is no page at this address. <Link to="/">Go to the home page</Link>.
      </p>
    </section>
  )
}
