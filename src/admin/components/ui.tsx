import { AnimatePresence, motion } from 'framer-motion'
import { AlertTriangle, CheckCircle2, Loader2, X } from 'lucide-react'
import { createContext, useCallback, useContext, useEffect, useState, type ButtonHTMLAttributes, type ReactNode } from 'react'
import clsx from 'clsx'

/* ───────── Layout primitives ───────── */

export function PageHeader({ title, sub, actions }: { title: string; sub?: string; actions?: ReactNode }) {
  return (
    <div className="mb-6 flex flex-wrap items-end justify-between gap-4 md:mb-8">
      <div>
        <h1 className="font-display text-2xl font-black uppercase tracking-tight text-white md:text-3xl">{title}</h1>
        {sub && <p className="mt-1 text-sm text-mute">{sub}</p>}
      </div>
      {actions && <div className="flex flex-wrap items-center gap-2">{actions}</div>}
    </div>
  )
}

export function Card({ className, children, title, action }: { className?: string; children: ReactNode; title?: string; action?: ReactNode }) {
  return (
    <section className={clsx('glass p-5 md:p-6', className)}>
      {(title || action) && (
        <div className="mb-4 flex items-center justify-between gap-3">
          {title && <h2 className="font-display text-xs font-bold uppercase tracking-[0.22em] text-mute">{title}</h2>}
          {action}
        </div>
      )}
      {children}
    </section>
  )
}

export function StatCard({ label, value, hint, icon, accent = '#00F0FF' }: { label: string; value: ReactNode; hint?: ReactNode; icon: ReactNode; accent?: string }) {
  return (
    <div className="glass relative overflow-hidden p-5">
      <div className="pointer-events-none absolute -right-10 -top-10 h-28 w-28 rounded-full opacity-25 blur-2xl" style={{ background: accent }} />
      <div className="relative flex items-start justify-between gap-3">
        <div>
          <p className="text-[11px] font-semibold uppercase tracking-[0.18em] text-mute">{label}</p>
          <p className="mt-2 font-display text-2xl font-black text-white md:text-3xl">{value}</p>
          {hint && <p className="mt-1 text-xs text-mute">{hint}</p>}
        </div>
        <span className="grid h-10 w-10 shrink-0 place-items-center rounded-xl" style={{ background: `${accent}18`, color: accent }}>
          {icon}
        </span>
      </div>
    </div>
  )
}

export function Btn({
  variant = 'primary',
  loading,
  className,
  children,
  ...rest
}: ButtonHTMLAttributes<HTMLButtonElement> & { variant?: 'primary' | 'ghost' | 'danger' | 'subtle'; loading?: boolean }) {
  return (
    <button
      {...rest}
      disabled={rest.disabled || loading}
      className={clsx(
        'inline-flex items-center justify-center gap-2 rounded-xl px-4 py-2.5 text-sm font-semibold transition disabled:cursor-not-allowed disabled:opacity-45',
        variant === 'primary' && 'bg-gradient-to-r from-cyan to-purple text-void shadow-[0_0_20px_rgba(0,240,255,.25)] hover:shadow-[0_0_30px_rgba(0,240,255,.45)]',
        variant === 'ghost' && 'border border-white/15 bg-white/[0.03] text-white hover:border-cyan/60',
        variant === 'danger' && 'border border-magenta/50 bg-magenta/10 text-magenta hover:bg-magenta/20',
        variant === 'subtle' && 'text-mute hover:bg-white/5 hover:text-white',
        className,
      )}
    >
      {loading && <Loader2 size={15} className="animate-spin" />}
      {children}
    </button>
  )
}

export function Badge({ tone, children }: { tone: 'cyan' | 'magenta' | 'purple' | 'green' | 'gray' | 'amber'; children: ReactNode }) {
  const map = {
    cyan: 'bg-cyan/10 text-cyan border-cyan/30',
    magenta: 'bg-magenta/10 text-magenta border-magenta/30',
    purple: 'bg-purple/15 text-[#b49bff] border-purple/30',
    green: 'bg-emerald-400/10 text-emerald-300 border-emerald-400/30',
    gray: 'bg-white/5 text-mute border-white/10',
    amber: 'bg-amber-400/10 text-amber-300 border-amber-400/30',
  }
  return <span className={clsx('inline-flex items-center rounded-full border px-2.5 py-0.5 text-[11px] font-semibold capitalize', map[tone])}>{children}</span>
}

export function Field({ label, children, hint, className }: { label: string; children: ReactNode; hint?: string; className?: string }) {
  return (
    <label className={clsx('block', className)}>
      <span className="label">{label}</span>
      {children}
      {hint && <span className="mt-1 block text-[11px] text-mute">{hint}</span>}
    </label>
  )
}

export function Toggle({ checked, onChange, label }: { checked: boolean; onChange: (v: boolean) => void; label?: string }) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      aria-label={label}
      onClick={() => onChange(!checked)}
      className={clsx('relative inline-flex h-6 w-11 shrink-0 items-center rounded-full transition', checked ? 'bg-cyan/80' : 'bg-white/15')}
    >
      <span className={clsx('inline-block h-5 w-5 rounded-full bg-white shadow transition', checked ? 'translate-x-[22px]' : 'translate-x-0.5')} />
    </button>
  )
}

export function Empty({ title, sub, action }: { title: string; sub?: string; action?: ReactNode }) {
  return (
    <div className="flex flex-col items-center justify-center rounded-2xl border border-dashed border-white/10 px-6 py-14 text-center">
      <p className="font-display text-sm font-bold uppercase tracking-wider text-white">{title}</p>
      {sub && <p className="mt-2 max-w-sm text-sm text-mute">{sub}</p>}
      {action && <div className="mt-5">{action}</div>}
    </div>
  )
}

export function Spinner({ label = 'Loading…' }: { label?: string }) {
  return (
    <div className="flex items-center gap-3 py-10 text-sm text-mute">
      <Loader2 size={18} className="animate-spin text-cyan" /> {label}
    </div>
  )
}

/* ───────── Modal ───────── */

export function Modal({ open, onClose, title, children, footer, wide }: { open: boolean; onClose: () => void; title: string; children: ReactNode; footer?: ReactNode; wide?: boolean }) {
  useEffect(() => {
    if (!open) return
    const k = (e: KeyboardEvent) => e.key === 'Escape' && onClose()
    window.addEventListener('keydown', k)
    return () => window.removeEventListener('keydown', k)
  }, [open, onClose])
  return (
    <AnimatePresence>
      {open && (
        <motion.div className="fixed inset-0 z-[90] flex items-end justify-center bg-void/80 p-0 backdrop-blur-sm sm:items-center sm:p-4" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} onMouseDown={onClose}>
          <motion.div
            role="dialog"
            aria-modal="true"
            aria-label={title}
            initial={{ y: 40, opacity: 0, scale: 0.98 }}
            animate={{ y: 0, opacity: 1, scale: 1 }}
            exit={{ y: 40, opacity: 0 }}
            transition={{ duration: 0.3, ease: [0.16, 1, 0.3, 1] }}
            onMouseDown={(e) => e.stopPropagation()}
            className={clsx('glass flex max-h-[92vh] w-full flex-col !rounded-b-none bg-void-2/95 sm:!rounded-[1.25rem]', wide ? 'sm:max-w-2xl' : 'sm:max-w-lg')}
          >
            <div className="flex items-center justify-between border-b border-white/10 px-5 py-4">
              <h2 className="font-display text-sm font-bold uppercase tracking-[0.15em] text-white">{title}</h2>
              <button onClick={onClose} className="grid h-9 w-9 place-items-center rounded-lg text-mute hover:bg-white/5 hover:text-white" aria-label="Close">
                <X size={18} />
              </button>
            </div>
            <div className="overflow-y-auto px-5 py-5">{children}</div>
            {footer && <div className="flex flex-wrap justify-end gap-2 border-t border-white/10 px-5 py-4">{footer}</div>}
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  )
}

/* ───────── Toasts ───────── */

type Toast = { id: number; tone: 'ok' | 'err'; text: string }
const ToastCtx = createContext<(tone: Toast['tone'], text: string) => void>(() => {})

export function ToastProvider({ children }: { children: ReactNode }) {
  const [toasts, setToasts] = useState<Toast[]>([])
  const push = useCallback((tone: Toast['tone'], text: string) => {
    const id = Date.now() + Math.random()
    setToasts((t) => [...t, { id, tone, text }])
    setTimeout(() => setToasts((t) => t.filter((x) => x.id !== id)), tone === 'err' ? 6000 : 3500)
  }, [])
  return (
    <ToastCtx.Provider value={push}>
      {children}
      <div className="pointer-events-none fixed bottom-4 right-4 z-[100] flex w-[min(92vw,380px)] flex-col gap-2" aria-live="polite">
        <AnimatePresence>
          {toasts.map((t) => (
            <motion.div
              key={t.id}
              initial={{ opacity: 0, x: 40 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: 40 }}
              className={clsx(
                'pointer-events-auto flex items-start gap-3 rounded-xl border bg-void-2/95 p-4 text-sm text-white shadow-2xl backdrop-blur',
                t.tone === 'ok' ? 'border-cyan/40' : 'border-magenta/50',
              )}
            >
              {t.tone === 'ok' ? <CheckCircle2 size={18} className="shrink-0 text-cyan" /> : <AlertTriangle size={18} className="shrink-0 text-magenta" />}
              {t.text}
            </motion.div>
          ))}
        </AnimatePresence>
      </div>
    </ToastCtx.Provider>
  )
}

export const useToast = () => useContext(ToastCtx)

/* ───────── Confirm ───────── */

export function useConfirm() {
  const [state, setState] = useState<{ text: string; resolve: (v: boolean) => void; danger?: boolean } | null>(null)
  const confirm = useCallback((text: string, danger = true) => new Promise<boolean>((resolve) => setState({ text, resolve, danger })), [])
  const close = (v: boolean) => {
    state?.resolve(v)
    setState(null)
  }
  const dialog = (
    <Modal
      open={!!state}
      onClose={() => close(false)}
      title="Please confirm"
      footer={
        <>
          <Btn variant="ghost" onClick={() => close(false)}>
            Cancel
          </Btn>
          <Btn variant={state?.danger ? 'danger' : 'primary'} onClick={() => close(true)}>
            Yes, continue
          </Btn>
        </>
      }
    >
      <p className="text-sm text-ink/90">{state?.text}</p>
    </Modal>
  )
  return { confirm, dialog }
}

export const statusTone = (s: string) => (s === 'confirmed' ? 'cyan' : s === 'completed' ? 'green' : 'gray') as 'cyan' | 'green' | 'gray'
