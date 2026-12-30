import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { BrowserRouter } from 'react-router-dom'
import { MotionConfig } from 'motion/react'
import './styles/tokens.css'
import './styles/base.css'
import { currentLanguage } from './lib/i18n.js'
import App from './App.jsx'
import { AuthProvider } from './lib/auth.jsx'

document.documentElement.lang = currentLanguage()

createRoot(document.getElementById('root')).render(
  <StrictMode>
    {/* Navigation commits at once, so SlideLink can animate between the two pages */}
    <BrowserRouter useTransitions={false}>
      <AuthProvider>
        <MotionConfig reducedMotion="user">
          <App />
        </MotionConfig>
      </AuthProvider>
    </BrowserRouter>
  </StrictMode>,
)
