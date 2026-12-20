import { describe, expect, it } from 'vitest'
import { placeholderFor } from '@/lib/id-fallback'

describe('404 id fallback', () => {
  it('maps unknown detail ids to the placeholder (most specific route first)', () => {
    expect(placeholderFor('/ar/providers/requests/PR-0199/')).toBe('/ar/providers/requests/_/')
    expect(placeholderFor('/ar/providers/PV-0001/')).toBe('/ar/providers/_/')
    expect(placeholderFor('/en/bookings/tickets/NB-T-2400/')).toBe('/en/bookings/tickets/_/')
    expect(placeholderFor('/ar/bookings/orders/OR-12000')).toBe('/ar/bookings/orders/_/')
    expect(placeholderFor('/ar/bookings/BK-49000/')).toBe('/ar/bookings/_/')
    expect(placeholderFor('/ar/finance/settlements/ST-1448-29/statements/PV-9/')).toBe('/ar/finance/settlements/_/statements/_/')
    expect(placeholderFor('/ar/banners/BN-0099/edit/')).toBe('/ar/banners/_/edit/')
    expect(placeholderFor('/ar/notifications/campaigns/CP-0091/')).toBe('/ar/notifications/campaigns/_/')
    expect(placeholderFor('/en/notifications/templates/TP-041/')).toBe('/en/notifications/templates/_/')
    expect(placeholderFor('/en/settings/audit/AU-30000/')).toBe('/en/settings/audit/_/')
  })
  it('keeps the base path', () => {
    expect(placeholderFor('/nabdi-new-portal-nextjs/ar/shipping/SH-99999/', '/nabdi-new-portal-nextjs')).toBe('/nabdi-new-portal-nextjs/ar/shipping/_/')
  })
  it('real 404s and the placeholder itself stay 404', () => {
    expect(placeholderFor('/ar/nothing/')).toBeNull()
    expect(placeholderFor('/ar/noof/_/')).toBeNull()
    expect(placeholderFor('/fr/noof/NF-1/')).toBeNull()
    expect(placeholderFor('/ar/noof/a/b/c/')).toBeNull()
  })
})
