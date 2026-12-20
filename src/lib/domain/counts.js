// Sidebar counts. Wave 0: the counts drawn in the Figma shell (Providers 4 · Charities 1 · Bookings 3 · Finance 1 ·
// Shipping 3 · Noof 12 · Supply 3). Wave 1 computes every one from the store (brief §6a); never hard-code them in pages.
export const FIGMA_COUNTS = { providers: 4, charities: 1, bookings: 3, finance: 1, shipping: 3, noof: 12, supply: 3 }

export const navCounts = () => FIGMA_COUNTS

/** The header bell's unread dot (My alerts, Wave 9). */
export const hasUnread = () => true
