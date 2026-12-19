import { useEffect } from 'react'
import { BrowserRouter, useLocation } from 'react-router-dom'
import { AppProvider } from '../context/AppContext'
import { AppRouter } from './router'

function ScrollToTop() {
  const { pathname } = useLocation()
  useEffect(() => {
    window.scrollTo(0, 0)
  }, [pathname])
  return null
}

export function App() {
  return (
    <BrowserRouter>
      <ScrollToTop />
      <AppProvider>
        <AppRouter />
      </AppProvider>
    </BrowserRouter>
  )
}

export default App
