import { createContext, useCallback, useContext, useEffect, useMemo, useReducer, type ReactNode } from 'react'

export type AppId = 'launcher' | 'game' | 'explorer' | 'photos' | 'browser' | 'settings' | 'notepad' | 'calculator' | 'taskmgr' | 'recycle'

export interface Rect {
  x: number
  y: number
  w: number
  h: number
}

export interface Win extends Rect {
  id: string
  app: AppId
  title: string
  /** opaque props passed to the app */
  props: Record<string, unknown>
  min: boolean
  max: boolean
  z: number
  restore?: Rect
}

export interface Doc {
  id: string
  name: string
  text: string
  updated: number
}

export interface Settings {
  wallpaper: string
  accent: string
  brightness: number
  night: boolean
  volume: number
  sounds: boolean
  wifi: boolean
  bluetooth: boolean
  iconSize: 'sm' | 'md' | 'lg'
  taskbarAlign: 'center' | 'left'
}

export interface Notice {
  id: number
  title: string
  body: string
  time: number
}

interface State {
  windows: Win[]
  focused: string | null
  z: number
  settings: Settings
  docs: Doc[]
  recycle: Doc[]
  notices: Notice[]
  toasts: Notice[]
}

const DEFAULT_SETTINGS: Settings = {
  wallpaper: 'brand',
  accent: '#00E5FF',
  brightness: 100,
  night: false,
  volume: 70,
  sounds: true,
  wifi: true,
  bluetooth: false,
  iconSize: 'md',
  taskbarAlign: 'center',
}

const WELCOME: Doc = {
  id: 'welcome',
  name: 'Read me.txt',
  text: `Welcome to SHAKTI OS — the virtual gaming PC of SHAKTI X ARENA, Narol.

• Double-click "SHAKTIX Launcher" to browse every game in the arena.
• Open any game to watch its official intro, then book a real seat.
• Drag windows by the title bar, resize from the edges, double-click to maximise.
• Right-click the desktop for more options. Try the Start menu too.

See you at the arena: Rashmi South Park, 54, Opp. Karnavati 3, Narolgam.
`,
  updated: Date.now(),
}

type Action =
  | { t: 'open'; win: Omit<Win, 'z' | 'min' | 'max'> & { max?: boolean } }
  | { t: 'focus'; id: string }
  | { t: 'blur' }
  | { t: 'close'; id: string }
  | { t: 'min'; id: string }
  | { t: 'toggleMax'; id: string; area: Rect }
  | { t: 'rect'; id: string; rect: Partial<Rect>; max?: boolean }
  | { t: 'title'; id: string; title: string }
  | { t: 'props'; id: string; props: Record<string, unknown> }
  | { t: 'minAll' }
  | { t: 'closeAll' }
  | { t: 'settings'; patch: Partial<Settings> }
  | { t: 'saveDoc'; doc: Doc }
  | { t: 'trashDoc'; id: string }
  | { t: 'restoreDoc'; id: string }
  | { t: 'emptyTrash' }
  | { t: 'notify'; n: Notice }
  | { t: 'dismissToast'; id: number }
  | { t: 'clearNotices' }

function reducer(s: State, a: Action): State {
  switch (a.t) {
    case 'open': {
      const z = s.z + 1
      const existing = s.windows.find((w) => w.id === a.win.id)
      if (existing) {
        return { ...s, z, focused: existing.id, windows: s.windows.map((w) => (w.id === existing.id ? { ...w, props: { ...w.props, ...a.win.props }, min: false, z } : w)) }
      }
      return { ...s, z, focused: a.win.id, windows: [...s.windows, { ...a.win, max: a.win.max ?? false, min: false, z }] }
    }
    case 'focus': {
      const z = s.z + 1
      return { ...s, z, focused: a.id, windows: s.windows.map((w) => (w.id === a.id ? { ...w, z, min: false } : w)) }
    }
    case 'blur':
      return { ...s, focused: null }
    case 'close': {
      const windows = s.windows.filter((w) => w.id !== a.id)
      const top = [...windows].filter((w) => !w.min).sort((x, y) => y.z - x.z)[0]
      return { ...s, windows, focused: s.focused === a.id ? top?.id ?? null : s.focused }
    }
    case 'min': {
      const windows = s.windows.map((w) => (w.id === a.id ? { ...w, min: true } : w))
      const top = windows.filter((w) => !w.min).sort((x, y) => y.z - x.z)[0]
      return { ...s, windows, focused: top?.id ?? null }
    }
    case 'toggleMax':
      return {
        ...s,
        windows: s.windows.map((w) => {
          if (w.id !== a.id) return w
          if (w.max) return { ...w, max: false, ...(w.restore ?? {}) }
          return { ...w, max: true, restore: { x: w.x, y: w.y, w: w.w, h: w.h } }
        }),
      }
    case 'rect':
      return {
        ...s,
        windows: s.windows.map((w) => {
          if (w.id !== a.id) return w
          const next = { ...w, ...a.rect }
          if (a.max !== undefined) {
            if (a.max && !w.max) next.restore = { x: w.x, y: w.y, w: w.w, h: w.h }
            next.max = a.max
          }
          return next
        }),
      }
    case 'title':
      return { ...s, windows: s.windows.map((w) => (w.id === a.id ? { ...w, title: a.title } : w)) }
    case 'props':
      return { ...s, windows: s.windows.map((w) => (w.id === a.id ? { ...w, props: { ...w.props, ...a.props } } : w)) }
    case 'minAll': {
      const anyOpen = s.windows.some((w) => !w.min)
      return { ...s, focused: null, windows: s.windows.map((w) => ({ ...w, min: anyOpen ? true : false })) }
    }
    case 'closeAll':
      return { ...s, windows: [], focused: null }
    case 'settings':
      return { ...s, settings: { ...s.settings, ...a.patch } }
    case 'saveDoc': {
      const exists = s.docs.some((d) => d.id === a.doc.id)
      return { ...s, docs: exists ? s.docs.map((d) => (d.id === a.doc.id ? a.doc : d)) : [...s.docs, a.doc] }
    }
    case 'trashDoc': {
      const doc = s.docs.find((d) => d.id === a.id)
      if (!doc) return s
      return { ...s, docs: s.docs.filter((d) => d.id !== a.id), recycle: [...s.recycle, doc] }
    }
    case 'restoreDoc': {
      const doc = s.recycle.find((d) => d.id === a.id)
      if (!doc) return s
      return { ...s, recycle: s.recycle.filter((d) => d.id !== a.id), docs: [...s.docs, doc] }
    }
    case 'emptyTrash':
      return { ...s, recycle: [] }
    case 'notify':
      return { ...s, notices: [a.n, ...s.notices].slice(0, 20), toasts: [...s.toasts, a.n] }
    case 'dismissToast':
      return { ...s, toasts: s.toasts.filter((t) => t.id !== a.id) }
    case 'clearNotices':
      return { ...s, notices: [] }
  }
}

const STORE_KEY = 'shakti-os-v1'

function load(): Pick<State, 'settings' | 'docs' | 'recycle'> {
  const base = { settings: DEFAULT_SETTINGS, docs: [WELCOME], recycle: [] as Doc[] }
  try {
    const raw = localStorage.getItem(STORE_KEY)
    if (!raw) return base
    const p = JSON.parse(raw)
    return { settings: { ...DEFAULT_SETTINGS, ...(p.settings ?? {}) }, docs: Array.isArray(p.docs) ? p.docs : base.docs, recycle: Array.isArray(p.recycle) ? p.recycle : [] }
  } catch {
    return base
  }
}

interface Ctx {
  state: State
  dispatch: React.Dispatch<Action>
  open: (app: AppId, opts?: { id?: string; title?: string; props?: Record<string, unknown>; size?: Partial<Rect>; max?: boolean }) => void
  notify: (title: string, body: string) => void
  area: Rect
}

const PcCtx = createContext<Ctx | null>(null)

export const APP_DEFAULTS: Record<AppId, { title: string; w: number; h: number; single?: boolean }> = {
  launcher: { title: 'SHAKTIX Launcher', w: 1080, h: 680, single: true },
  game: { title: 'Game', w: 1100, h: 660 },
  explorer: { title: 'File Explorer', w: 900, h: 560 },
  photos: { title: 'Photos', w: 920, h: 620, single: true },
  browser: { title: 'SHAKTI Browser', w: 1100, h: 700 },
  settings: { title: 'Settings', w: 900, h: 600, single: true },
  notepad: { title: 'Notepad', w: 640, h: 460 },
  calculator: { title: 'Calculator', w: 340, h: 520, single: true },
  taskmgr: { title: 'Task Manager', w: 640, h: 480, single: true },
  recycle: { title: 'Recycle Bin', w: 720, h: 460, single: true },
}

let seq = 0

export function PcProvider({ children, area }: { children: ReactNode; area: Rect }) {
  const [state, dispatch] = useReducer(reducer, undefined, () => ({ windows: [], focused: null, z: 10, toasts: [], notices: [], ...load() }))

  useEffect(() => {
    try {
      localStorage.setItem(STORE_KEY, JSON.stringify({ settings: state.settings, docs: state.docs, recycle: state.recycle }))
    } catch {
      /* private mode — settings simply won't persist */
    }
  }, [state.settings, state.docs, state.recycle])

  const open = useCallback<Ctx['open']>(
    (app, opts = {}) => {
      const d = APP_DEFAULTS[app]
      const id = opts.id ?? (d.single ? app : `${app}-${++seq}`)
      const small = area.w < 768
      const w = Math.min(opts.size?.w ?? d.w, area.w - 24)
      const h = Math.min(opts.size?.h ?? d.h, area.h - 24)
      const cascade = (state.windows.length % 6) * 28
      const x = Math.max(8, Math.round((area.w - w) / 2) - 80 + cascade)
      const y = Math.max(8, Math.round((area.h - h) / 2) - 40 + cascade)
      dispatch({ t: 'open', win: { id, app, title: opts.title ?? d.title, props: opts.props ?? {}, x, y, w, h, max: opts.max ?? small } })
    },
    [area.w, area.h, state.windows.length],
  )

  const notify = useCallback((title: string, body: string) => {
    dispatch({ t: 'notify', n: { id: Date.now() + Math.random(), title, body, time: Date.now() } })
  }, [])

  const value = useMemo(() => ({ state, dispatch, open, notify, area }), [state, open, notify, area])
  return <PcCtx.Provider value={value}>{children}</PcCtx.Provider>
}

export function usePc() {
  const v = useContext(PcCtx)
  if (!v) throw new Error('usePc must be used within PcProvider')
  return v
}

/** Per-window helper for apps */
export function useWin(id: string) {
  const { state, dispatch } = usePc()
  const win = state.windows.find((w) => w.id === id)
  return {
    win,
    setTitle: (title: string) => dispatch({ t: 'title', id, title }),
    setProps: (props: Record<string, unknown>) => dispatch({ t: 'props', id, props }),
    close: () => dispatch({ t: 'close', id }),
  }
}
