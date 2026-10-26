import type { Game, Zone } from './types'

/**
 * Mirrors the seed data in supabase/migration.sql.
 * Used to render the public site instantly (and in demo mode before Supabase is connected).
 */
export const fallbackZones: Zone[] = [
  {
    id: 'pc', slug: 'pc', name: 'PC Gaming Zone', price_per_hour: 100, active: true, sort_order: 1, image_url: null,
    description: 'High-refresh monitors, mechanical keyboards and RGB rigs tuned for competitive FPS, open worlds and everything in between.',
  },
  {
    id: 'racing', slug: 'racing', name: 'Steering Wheel Racing Zone', price_per_hour: 200, active: true, sort_order: 2, image_url: null,
    description: 'Logitech G29 (PlayStation edition) force-feedback wheel with a three-pedal set — feel every corner, every kerb, every gear change.',
  },
  {
    id: 'ps5-single', slug: 'ps5-single', name: 'PS5 Single Player', price_per_hour: 150, active: true, sort_order: 3, image_url: null,
    description: 'Big screen, DualSense haptics and blockbuster solo adventures. Your story, your pace.',
  },
  {
    id: 'ps5-multi', slug: 'ps5-multi', name: 'PS5 Multiplayer', price_per_hour: 300, active: true, sort_order: 4, image_url: null,
    description: 'Grab your squad — fighting, wrestling and football on PS5. Bragging rights not included, you have to earn them.',
  },
]

const g = (zone_id: string, name: string, description: string): Game => ({
  id: `${zone_id}:${name}`, zone_id, name, description, image_url: null, active: true,
})

export const fallbackGames: Game[] = [
  g('pc', 'Minecraft', 'Build, explore and survive — solo or with friends.'),
  g('pc', 'GTA V', 'Open-world crime epic across Los Santos.'),
  g('pc', 'Forza Horizon 5', 'Open-world racing across vibrant landscapes.'),
  g('pc', 'Counter-Strike 2', 'The definitive tactical 5v5 shooter.'),
  g('pc', 'Valorant', 'Agent-based tactical shooter with abilities.'),
  g('pc', 'PUBG', 'Drop in, loot up, be the last one standing.'),
  g('racing', 'Forza Horizon 6', 'The newest Horizon festival — on a real wheel.'),
  g('racing', 'Euro Truck Simulator 2', "Haul cargo across Europe from the driver's seat."),
  g('ps5-single', 'GTA V', 'Los Santos on the big screen with DualSense.'),
  g('ps5-single', "Marvel's Spider-Man", 'Swing through New York in a cinematic adventure.'),
  g('ps5-single', 'God of War', 'An epic, story-driven action adventure.'),
  g('ps5-multi', 'WWE 2K25', 'Step into the ring with your friends.'),
  g('ps5-multi', 'Tekken 8', 'Head-to-head 3D fighting at its finest.'),
  g('ps5-multi', 'Mortal Kombat', 'Brutal one-on-one fighting showdowns.'),
  g('ps5-multi', 'EA Sports FC (FIFA)', 'Football with your crew — settle it on the pitch.'),
]
