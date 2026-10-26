import { motion } from 'framer-motion'
import { WhatsAppIcon } from './ui/Icons'
import { useSiteData } from '../lib/SiteData'
import { waLink } from '../config/site'

export function WhatsAppFloat() {
  const { contact } = useSiteData()
  return (
    <motion.a
      href={waLink(contact.whatsapp, 'Hi SHAKTI X ARENA! I want to book a gaming slot.')}
      target="_blank"
      rel="noopener noreferrer"
      aria-label="Chat with SHAKTI X ARENA on WhatsApp"
      initial={{ scale: 0, opacity: 0 }}
      animate={{ scale: 1, opacity: 1 }}
      transition={{ delay: 1.2, type: 'spring', stiffness: 260, damping: 18 }}
      whileHover={{ scale: 1.08 }}
      whileTap={{ scale: 0.94 }}
      className="group fixed bottom-5 right-5 z-50 grid h-14 w-14 place-items-center rounded-full bg-[#25D366] text-white shadow-[0_0_30px_rgba(37,211,102,.45)] md:bottom-7 md:right-7"
    >
      <span className="absolute inset-0 rounded-full bg-[#25D366] animate-pulse-ring" aria-hidden />
      <WhatsAppIcon size={28} className="relative" />
      <span className="pointer-events-none absolute right-16 hidden whitespace-nowrap rounded-full bg-void-3/95 px-4 py-2 text-xs font-semibold text-white opacity-0 ring-1 ring-white/10 transition group-hover:opacity-100 md:block">
        Chat on WhatsApp
      </span>
    </motion.a>
  )
}
