/** Only allow http(s), on-site paths, tel: and mailto: (the database enforces the same rule). */
export function safePromoLink(url: string | null | undefined): string | null {
  const u = url?.trim()
  if (!u) return null
  return /^(https?:\/\/|\/(?!\/)|tel:|mailto:)/i.test(u) ? u : null
}
