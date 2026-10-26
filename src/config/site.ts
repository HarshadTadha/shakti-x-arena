/** Static defaults. Contact details & opening hours can be overridden from Admin → Settings. */
export const site = {
  name: 'SHAKTI X ARENA',
  tagline: 'First time in Narol — PC Gaming & Steering Wheel Racing Gaming',
  address: 'Rashmi South Park, 54, Opp. Karnavati 3, Narolgam, Ahmedabad, Gujarat 382405',
  phone: '+91 96019 43023',
  phoneRaw: '+919601943023',
  whatsapp: '919601943023',
  email: 'shaktixarena@gmail.com',
  instagram: 'shaktixarena',
  instagramUrl: 'https://instagram.com/shaktixarena',
  mapQuery: 'SHAKTI X ARENA, Narolgam, Ahmedabad',
  /** Shown in the hero stats. Update to your real number of stations. */
  totalSeats: 12,
  openingHours: [
    { day: 'Monday – Friday', hours: '10:00 AM – 10:00 PM' },
    { day: 'Saturday – Sunday', hours: '9:00 AM – 11:00 PM' },
  ],
}

export type OpeningHour = { day: string; hours: string }

export const waLink = (number: string, text?: string) =>
  `https://wa.me/${number}${text ? `?text=${encodeURIComponent(text)}` : ''}`

export const mapEmbed = (q: string) =>
  `https://www.google.com/maps?q=${encodeURIComponent(q)}&output=embed`

export const mapDirections = (q: string) =>
  `https://www.google.com/maps/dir/?api=1&destination=${encodeURIComponent(q)}`
