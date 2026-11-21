// Signed-in user and token (CLAUDE.md → Luôn luôn). Read them with useAuth(); never from the URL.
// Kept in localStorage so a reload stays signed in; the mock's token-<user id> still works after it restarts.
import { createContext, useContext, useState } from 'react'
import { Link, Navigate, useLocation } from 'react-router-dom'

const KEY = 'clubflow.auth'
const AuthContext = createContext(null)

export const HOME = { executive: '/executive', applicant: '/applicant', interviewer: '/interviewer' }

function stored() {
  try {
    const value = JSON.parse(localStorage.getItem(KEY))
    return value?.token && value?.user ? value : null
  } catch {
    return null
  }
}

export function AuthProvider({ children }) {
  const [auth, setAuth] = useState(stored)
  const signIn = (token, user) => {
    localStorage.setItem(KEY, JSON.stringify({ token, user }))
    setAuth({ token, user })
  }
  const signOut = () => {
    localStorage.removeItem(KEY)
    setAuth(null)
  }
  return (
    <AuthContext.Provider value={{ token: auth?.token ?? null, user: auth?.user ?? null, signIn, signOut }}>
      {children}
    </AuthContext.Provider>
  )
}

export const useAuth = () => useContext(AuthContext)

// Wrap a protected route. Signed out: go to sign-in, then come back here. Wrong role: say so.
export function RequireRole({ roles, children }) {
  const { user } = useAuth()
  const location = useLocation()
  if (!user) return <Navigate to="/sign-in" replace state={{ from: location.pathname + location.search }} />
  if (!roles.includes(user.role)) return <Forbidden home={HOME[user.role]} />
  return children
}

function Forbidden({ home }) {
  return (
    <section className="page">
      <h1>Not available for your role</h1>
      <p>This page belongs to another role. Sign out and sign in with that account, or go back to your home page.</p>
      <Link className="btn" to={home}>Go to my home page</Link>
    </section>
  )
}
