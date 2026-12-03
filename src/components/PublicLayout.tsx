import { motion } from 'framer-motion'
import { Suspense, useEffect, useRef } from 'react'
import { Outlet, useLocation } from 'react-router-dom'
import { Navbar } from './Navbar'
import { Footer } from './Footer'
import { WhatsAppFloat } from './WhatsAppFloat'
import { PromoPopup } from './PromoPopup'
import { scrollToTop } from '../lib/scroll'
import { LogoMark } from './ui/Logo'

function PageLoader() {
  return (
    <div className="grid min-h-screen place-items-center">
      <LogoMark size={72} glow className="animate-pulse" />
    </div>
  )
}

export function PublicLayout() {
  const location = useLocation()
  const first = useRef(true)
  const isFirst = first.current

  useEffect(() => {
    scrollToTop()
    first.current = false
  }, [location.pathname])

  return (
    <div className="relative min-h-screen bg-void">
      <Navbar />
      {/* Fast page change: new page fades in immediately (no waiting for the old page to animate out) */}
      <motion.main key={location.pathname} initial={isFirst ? false : { opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0, transitionEnd: { transform: 'none' } }} transition={{ duration: 0.3, ease: [0.16, 1, 0.3, 1] }}>
        <Suspense fallback={<PageLoader />}>
          <Outlet />
        </Suspense>
      </motion.main>
      {/* Quick crystal-blue sweep with the emblem */}
      {!isFirst && (
      <motion.div
        key={`wipe-${location.pathname}`}
        className="pointer-events-none fixed inset-0 z-[80] grid origin-top place-items-center bg-gradient-to-b from-[#06223f] via-[#0b4fc4] to-[#06223f]"
        initial={{ scaleY: 1 }}
        animate={{ scaleY: 0 }}
        transition={{ duration: 0.45, ease: [0.76, 0, 0.24, 1] }}
        aria-hidden
      >
        <LogoMark size={90} />
      </motion.div>
      )}
      <Footer />
      <WhatsAppFloat />
      <PromoPopup />
    </div>
  )
}
