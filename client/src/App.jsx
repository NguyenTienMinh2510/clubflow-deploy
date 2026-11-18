import { Link, Route, Routes } from 'react-router-dom'

// Routes are added step by step (C1–C11); each one is listed in FRONTEND.md → Routes.
export default function App() {
  return (
    <>
      <header>
        <nav aria-label="Main">
          <Link to="/">ClubFlow</Link>
        </nav>
      </header>
      <main>
        <Routes>
          <Route path="/" element={<h1>ClubFlow</h1>} />
          <Route path="*" element={<NotFound />} />
        </Routes>
      </main>
      <footer>
        <p>ClubFlow · PA#3 front end · sample data from the mock API.</p>
      </footer>
    </>
  )
}

function NotFound() {
  return (
    <>
      <h1>Page not found</h1>
      <p>
        There is no page at this address. <Link to="/">Go to the home page</Link>.
      </p>
    </>
  )
}
