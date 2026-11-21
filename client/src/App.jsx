import { Link, NavLink, Route, Routes, useNavigate } from 'react-router-dom'
import { HOME, RequireRole, useAuth } from './lib/auth.jsx'
import SignIn from './pages/SignIn.jsx'

const ROLE_NAME = { executive: 'Executive', applicant: 'Applicant', interviewer: 'Interviewer' }

// Routes are added step by step (C1–C11); each one is listed in FRONTEND.md → Routes.
export default function App() {
  return (
    <>
      <Header />
      <main className="container">
        <Routes>
          <Route path="/" element={<h1>ClubFlow</h1>} />
          <Route path="/sign-in" element={<SignIn />} />
          <Route path="/executive" element={<RequireRole roles={['executive']}><RoleHome role="executive" /></RequireRole>} />
          <Route path="/applicant" element={<RequireRole roles={['applicant']}><RoleHome role="applicant" /></RequireRole>} />
          <Route path="/interviewer" element={<RequireRole roles={['interviewer']}><RoleHome role="interviewer" /></RequireRole>} />
          <Route path="*" element={<NotFound />} />
        </Routes>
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
        <Link className="brand" to={user ? HOME[user.role] : '/'}>ClubFlow</Link>
        {user ? (
          <div className="nav-user">
            <NavLink to={HOME[user.role]} end>Home</NavLink>
            <span className="nav-name">{user.name} · {ROLE_NAME[user.role]}</span>
            <button className="btn" type="button" onClick={out}>Sign out</button>
          </div>
        ) : (
          <NavLink className="btn" to="/sign-in">Sign in</NavLink>
        )}
      </nav>
    </header>
  )
}

// The role's landing page; each step adds its link here.
function RoleHome({ role }) {
  const { user } = useAuth()
  return (
    <section className="page">
      <h1>{ROLE_NAME[role]} home</h1>
      <p>Signed in as {user.name} ({user.email}).</p>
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
