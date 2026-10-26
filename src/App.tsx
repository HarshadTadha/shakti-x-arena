import { Suspense } from 'react'
import { lazyRetry as lazy } from './lib/lazy'
import { ErrorBoundary } from './components/ErrorBoundary'
import { BrowserRouter, Route, Routes } from 'react-router-dom'
import { MotionConfig } from 'framer-motion'
import { SiteDataProvider } from './lib/SiteData'
import { PublicLayout } from './components/PublicLayout'
import Home from './pages/Home'
import { LogoMark } from './components/ui/Logo'

const Book = lazy(() => import('./pages/Book'))
const ZoneDetail = lazy(() => import('./pages/ZoneDetail'))
const ZonesPage = lazy(() => import('./pages/SitePages').then((m) => ({ default: m.ZonesPage })))
const GamesPage = lazy(() => import('./pages/SitePages').then((m) => ({ default: m.GamesPage })))
const PricingPage = lazy(() => import('./pages/SitePages').then((m) => ({ default: m.PricingPage })))
const GalleryPage = lazy(() => import('./pages/SitePages').then((m) => ({ default: m.GalleryPage })))
const AboutPage = lazy(() => import('./pages/SitePages').then((m) => ({ default: m.AboutPage })))
const ContactPage = lazy(() => import('./pages/SitePages').then((m) => ({ default: m.ContactPage })))
const NotFound = lazy(() => import('./pages/NotFound'))
const AdminApp = lazy(() => import('./admin/AdminApp'))
const VirtualPC = lazy(() => import('./pc/VirtualPC'))

function Loader() {
  return (
    <div className="grid min-h-screen place-items-center bg-void">
      <LogoMark size={80} glow className="animate-pulse" />
    </div>
  )
}

export default function App() {
  return (
    <ErrorBoundary>
    <MotionConfig reducedMotion="user">
      <SiteDataProvider>
        <BrowserRouter basename={import.meta.env.BASE_URL.replace(/\/$/, '')}>
          <Suspense fallback={<Loader />}>
            <Routes>
              <Route path="/admin/*" element={<AdminApp />} />
              <Route path="/virtual-pc" element={<VirtualPC />} />
              <Route element={<PublicLayout />}>
                <Route index element={<Home />} />
                <Route path="zones" element={<ZonesPage />} />
                <Route path="zones/:slug" element={<ZoneDetail />} />
                <Route path="games" element={<GamesPage />} />
                <Route path="pricing" element={<PricingPage />} />
                <Route path="gallery" element={<GalleryPage />} />
                <Route path="about" element={<AboutPage />} />
                <Route path="contact" element={<ContactPage />} />
                <Route path="book" element={<Book />} />
                <Route path="*" element={<NotFound />} />
              </Route>
            </Routes>
          </Suspense>
        </BrowserRouter>
      </SiteDataProvider>
    </MotionConfig>
    </ErrorBoundary>
  )
}
