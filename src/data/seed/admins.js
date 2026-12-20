// Nabdi admin team (brief §6a). Wave 0 seeds the signed-in super admin only; Wave 1 adds one admin per role from the
// Admin team frame (A 46:4376: 10 admins, AD- ids, 1 pending invite, 1 paused). All data is fictional.
import { tx } from './h'

export const admins = [
  {
    id: 'AD-001',
    name: tx('ريم الحربي', 'Reem Al-Harbi'),
    initials: tx('رح', 'RH'),
    role: 'super',
    // Her own title as drawn in the sidebar user card («مشرفة عامة»); other admins show the role label.
    title: tx('مشرفة عامة', 'Super admin'),
    email: 'reem.alharbi@nabdiapp.com',
    phoneLast: '412',
    status: 'active',
  },
]
