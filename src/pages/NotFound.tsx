import { Link } from 'react-router-dom'
import { Zap } from 'lucide-react'

export default function NotFound() {
  return (
    <section className="relative grid min-h-[80vh] place-items-center overflow-clip px-6 pt-24 text-center">
      <div className="pointer-events-none absolute inset-0 grid-bg opacity-30" />
      <div className="relative">
        <p className="font-display text-[7rem] font-black leading-none text-gradient-anim md:text-[10rem]">404</p>
        <h1 className="mt-2 font-display text-2xl font-black uppercase text-white md:text-3xl">Game over — page not found</h1>
        <p className="mx-auto mt-3 max-w-md text-mute">This level doesn’t exist. Respawn at the home base or grab a slot.</p>
        <div className="mt-8 flex flex-wrap justify-center gap-3">
          <Link to="/" className="btn-ghost">Respawn home</Link>
          <Link to="/book" className="btn-neon">
            <Zap size={16} /> Book a Slot
          </Link>
        </div>
      </div>
    </section>
  )
}
