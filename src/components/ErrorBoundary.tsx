import { Component, type ErrorInfo, type ReactNode } from 'react'
import { brand } from '../config/media'

/** Shows a friendly screen instead of a blank page if something unexpected breaks. */
export class ErrorBoundary extends Component<{ children: ReactNode }, { failed: boolean }> {
  state = { failed: false }

  static getDerivedStateFromError() {
    return { failed: true }
  }

  componentDidCatch(error: Error, info: ErrorInfo) {
    console.error('[SHAKTI X ARENA] page error', error, info.componentStack)
  }

  render() {
    if (!this.state.failed) return this.props.children
    return (
      <div className="grid min-h-screen place-items-center bg-void px-6 text-center text-ink">
        <div>
          <img src={brand.emblem} alt="" className="mx-auto w-28" />
          <h1 className="mt-6 font-display text-2xl font-black uppercase text-white">Something glitched</h1>
          <p className="mx-auto mt-2 max-w-sm text-mute">Please reload the page. If it keeps happening, WhatsApp us on +91 96019 43023 to book.</p>
          <button onClick={() => window.location.reload()} className="btn-neon mt-6">
            Reload
          </button>
        </div>
      </div>
    )
  }
}
