import { describe, it, expect } from 'vitest'
import { TOUR_KEYS, sectionTours } from '@/lib/domain/tours'

// User menu «جولة سريعة»: the tours of the current section (first URL segment), the page's own tour first.
describe('sectionTours', () => {
  it('lists every flow of a section in registry order', () => {
    expect(sectionTours('/providers')).toEqual(['provider-request', 'provider-contract', 'provider-commission', 'provider-message-suspend'])
    expect(sectionTours('/providers/requests/PR-0142')).toEqual(['provider-request', 'provider-contract', 'provider-commission', 'provider-message-suspend'])
    expect(sectionTours('/finance?tab=rules')).toEqual(['settlement-prepare', 'settlement-approve', 'rules'])
    expect(sectionTours('/settings/cities')).toEqual(['team', 'platform'])
    expect(sectionTours('/supply/disputes/DR-0031')).toEqual(['supplier', 'supply-ops'])
  })
  it('the Dashboard holds the sign-in and Dashboard tours', () => {
    expect(sectionTours('/')).toEqual(['sign-in', 'dashboard'])
  })
  it('puts the page tour first and keeps only the tours the role can run', () => {
    expect(sectionTours('/settings/cities', TOUR_KEYS, 'platform')).toEqual(['platform', 'team'])
    expect(sectionTours('/finance', ['rules', 'dashboard'])).toEqual(['rules'])
    expect(sectionTours('/finance', ['dashboard'])).toEqual([])
    expect(sectionTours('/ds')).toEqual([])
  })
})
