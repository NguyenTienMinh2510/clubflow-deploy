// Signed-in user and token (CLAUDE.md → Luôn luôn). Read them with useAuth(); never from the URL.
// Kept in localStorage so a reload stays signed in; the mock's token-<user id> still works after it restarts.
import { createContext, useContext, useState } from 'react'
import { Navigate, useLocation } from 'react-router-dom'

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

// Signed-out users return after sign-in; signed-in users with the wrong role go home.
export function RequireRole({ roles, children }) {
  const { user } = useAuth()
  const location = useLocation()
  if (!user) return <Navigate to="/sign-in" replace state={{ from: location.pathname + location.search }} />
  if (!roles.includes(user.role)) return <Navigate to={HOME[user.role]} replace />
  return children
}
