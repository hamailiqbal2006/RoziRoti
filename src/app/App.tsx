import { useEffect } from 'react'
import { BrowserRouter, useLocation } from 'react-router-dom'
import { AppProvider } from '../context/AppContext'
import { DialogProvider } from '../components/feedback/DialogProvider'
import { RequiredReview } from '../components/feedback/RequiredReview'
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
        <DialogProvider><AppRouter /><RequiredReview /></DialogProvider>
      </AppProvider>
    </BrowserRouter>
  )
}

export default App

