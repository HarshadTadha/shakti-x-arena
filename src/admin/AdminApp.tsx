import { Suspense, useEffect } from 'react'
import { lazyRetry as lazy } from '../lib/lazy'
import { Navigate, Route, Routes, useLocation } from 'react-router-dom'
import { AuthProvider, useAuth } from './AuthContext'
import { AdminLayout } from './components/AdminLayout'
import { Spinner, ToastProvider } from './components/ui'
import Login from './pages/Login'

const Dashboard = lazy(() => import('./pages/Dashboard'))
const ZonesPage = lazy(() => import('./pages/ZonesPage'))
const GamesPage = lazy(() => import('./pages/GamesPage'))
const SlotsPage = lazy(() => import('./pages/SlotsPage'))
const BookingsPage = lazy(() => import('./pages/BookingsPage'))
const ManualBooking = lazy(() => import('./pages/ManualBooking'))
const SettingsPage = lazy(() => import('./pages/SettingsPage'))
const PromotionsPage = lazy(() => import('./pages/PromotionsPage'))

function Protected({ children }: { children: React.ReactNode }) {
  const { session, isAdmin, loading } = useAuth()
  const location = useLocation()
  if (loading)
    return (
      <div className="grid min-h-screen place-items-center bg-void">
        <Spinner label="Checking access…" />
      </div>
    )
  if (!session || !isAdmin) return <Navigate to="/admin/login" replace state={{ from: location.pathname }} />
  return <>{children}</>
}

export default function AdminApp() {
  useEffect(() => {
    document.title = 'Admin — SHAKTI X ARENA'
    const meta = document.createElement('meta')
    meta.name = 'robots'
    meta.content = 'noindex,nofollow'
    document.head.appendChild(meta)
    return () => meta.remove()
  }, [])

  return (
    <AuthProvider>
      <ToastProvider>
        <Routes>
          <Route path="login" element={<Login />} />
          <Route
            element={
              <Protected>
                <AdminLayout />
              </Protected>
            }
          >
            <Route
              index
              element={
                <Suspense fallback={<Spinner />}>
                  <Dashboard />
                </Suspense>
              }
            />
            {[
              ['zones', <ZonesPage key="z" />],
              ['games', <GamesPage key="g" />],
              ['popups', <PromotionsPage key="p" />],
              ['slots', <SlotsPage key="s" />],
              ['bookings', <BookingsPage key="b" />],
              ['manual-booking', <ManualBooking key="m" />],
              ['settings', <SettingsPage key="st" />],
            ].map(([path, el]) => (
              <Route key={path as string} path={path as string} element={<Suspense fallback={<Spinner />}>{el}</Suspense>} />
            ))}
            <Route path="*" element={<Navigate to="/admin" replace />} />
          </Route>
        </Routes>
      </ToastProvider>
    </AuthProvider>
  )
}
