import { lazy, Suspense } from 'react'
import { Navigate, Route, Routes } from 'react-router-dom'
import { ProtectedRoute } from '../components/auth/ProtectedRoute'
import { HomePage } from '../pages/HomePage'
import { MarketplacePage } from '../pages/MarketplacePage'
import { ProProfilePage } from '../pages/ProProfilePage'

const SignInPage = lazy(() =>
  import('../pages/AuthPages').then((m) => ({ default: m.SignInPage })),
)
const SignUpPage = lazy(() =>
  import('../pages/AuthPages').then((m) => ({ default: m.SignUpPage })),
)
const ForgotPasswordPage = lazy(() =>
  import('../pages/AuthPages').then((m) => ({ default: m.ForgotPasswordPage })),
)
const ResetPasswordPage = lazy(() =>
  import('../pages/AuthPages').then((m) => ({ default: m.ResetPasswordPage })),
)
const NewRequestPage = lazy(() =>
  import('../pages/NewRequestPage').then((m) => ({ default: m.NewRequestPage })),
)
const BookingDetailPage = lazy(() =>
  import('../pages/BookingDetailPage').then((m) => ({ default: m.BookingDetailPage })),
)
const CustomerDashboardPage = lazy(() =>
  import('../pages/CustomerDashboardPage').then((m) => ({
    default: m.CustomerDashboardPage,
  })),
)
const WorkerLandingPage = lazy(() =>
  import('../pages/WorkerLandingPage').then((m) => ({ default: m.WorkerLandingPage })),
)
const WorkerOnboardingPage = lazy(() =>
  import('../pages/WorkerOnboardingPage').then((m) => ({
    default: m.WorkerOnboardingPage,
  })),
)
const WorkerDashboardPage = lazy(() =>
  import('../pages/WorkerDashboardPage').then((m) => ({
    default: m.WorkerDashboardPage,
  })),
)
const MessagesPage = lazy(() =>
  import('../pages/MessagesPage').then((m) => ({ default: m.MessagesPage })),
)
const AdminPage = lazy(() =>
  import('../pages/AdminPage').then((m) => ({ default: m.AdminPage })),
)
const HelpPage = lazy(() =>
  import('../pages/StaticPages').then((m) => ({ default: m.HelpPage })),
)
const PrivacyPage = lazy(() =>
  import('../pages/StaticPages').then((m) => ({ default: m.PrivacyPage })),
)
const TermsPage = lazy(() =>
  import('../pages/StaticPages').then((m) => ({ default: m.TermsPage })),
)
const ContactPage = lazy(() =>
  import('../pages/StaticPages').then((m) => ({ default: m.ContactPage })),
)
const NotFoundPage = lazy(() =>
  import('../pages/StaticPages').then((m) => ({ default: m.NotFoundPage })),
)

const WorkerProfileEditorPage=lazy(()=>import('../pages/WorkerProfileEditorPage').then(m=>({default:m.WorkerProfileEditorPage})))
const FaqPage=lazy(()=>import('../pages/StaticPages').then(m=>({default:m.FaqPage})))
const AccountSettingsPage=lazy(()=>import('../pages/AccountSettingsPage').then(m=>({default:m.AccountSettingsPage})))

function RouteFallback() {
  return (
    <div className="flex min-h-dvh items-center justify-center bg-[#F6F6F1] text-[#161822]">
      <p className="font-display text-xs font-semibold tracking-[0.2em] uppercase">
        Loading Rozi Roti...
      </p>
    </div>
  )
}

export function AppRouter() {
  return (
    <Suspense fallback={<RouteFallback />}>
      <Routes>
        {/* Public & Guest */}
        <Route path="/" element={<HomePage />} />
        <Route path="/marketplace" element={<MarketplacePage />} />
        <Route path="/services" element={<Navigate to="/marketplace" replace />} />
        <Route path="/pros/:id" element={<ProProfilePage />} />
        <Route path="/worker" element={<WorkerLandingPage />} />
        <Route path="/faq" element={<FaqPage/>}/>
        <Route path="/help" element={<HelpPage />} />
        <Route path="/privacy" element={<PrivacyPage />} />
        <Route path="/terms" element={<TermsPage />} />
        <Route path="/contact" element={<ContactPage />} />

        {/* Authentication */}
        <Route path="/auth" element={<Navigate to="/auth/sign-in" replace />} />
        <Route path="/auth/sign-in" element={<SignInPage />} />
        <Route path="/auth/sign-up" element={<SignUpPage />} />
        <Route path="/auth/forgot-password" element={<ForgotPasswordPage />} />
        <Route path="/auth/reset-password" element={<ResetPasswordPage />} />
        <Route path="/worker/register" element={<SignUpPage defaultRole="worker" />} />

        <Route path="/worker/profile" element={<ProtectedRoute allowedRoles={['worker']}><WorkerProfileEditorPage/></ProtectedRoute>}/>
        <Route path="/settings" element={<ProtectedRoute><AccountSettingsPage/></ProtectedRoute>}/>
        {/* Customer Protected */}
        <Route
          path="/dashboard"
          element={
            <ProtectedRoute allowedRoles={['customer']}>
              <CustomerDashboardPage />
            </ProtectedRoute>
          }
        />
        <Route
          path="/request/new"
          element={
            <ProtectedRoute allowedRoles={['customer']}>
              <NewRequestPage />
            </ProtectedRoute>
          }
        />

        {/* Worker Protected */}
        <Route
          path="/worker/onboarding"
          element={
            <ProtectedRoute allowedRoles={['worker']}>
              <WorkerOnboardingPage />
            </ProtectedRoute>
          }
        />
        <Route
          path="/worker/dashboard"
          element={
            <ProtectedRoute allowedRoles={['worker']}>
              <WorkerDashboardPage />
            </ProtectedRoute>
          }
        />

        {/* Shared Authenticated */}
        <Route
          path="/bookings/:id"
          element={
            <ProtectedRoute allowedRoles={['customer', 'worker', 'admin']}>
              <BookingDetailPage />
            </ProtectedRoute>
          }
        />
        <Route
          path="/messages"
          element={
            <ProtectedRoute allowedRoles={['customer', 'worker', 'admin']}>
              <MessagesPage />
            </ProtectedRoute>
          }
        />
        <Route
          path="/messages/:conversationId"
          element={
            <ProtectedRoute allowedRoles={['customer', 'worker', 'admin']}>
              <MessagesPage />
            </ProtectedRoute>
          }
        />

        {/* Admin Protected */}
        <Route
          path="/admin"
          element={
            <ProtectedRoute allowedRoles={['admin']}>
              <AdminPage />
            </ProtectedRoute>
          }
        />

        <Route path="*" element={<NotFoundPage />} />
      </Routes>
    </Suspense>
  )
}

