'use client'

// Settings `/settings` and `/settings/<section>` (A 2:5 «Settings & help», WAVE9_MAP §0–§2): the section dispatch the
// Wave 9 builders plug into. Sections open per their own matrix area (roles.js SETTINGS_SECTION_AREA): the side nav lists
// only the role's sections, and bare /settings shows the role's first one (Admin team; the finance manager: Audit log).
// BODY: builder A registers TeamSection / RolesSection (settings/{team,roles}), builder B AuditSection / CitiesSection /
// VatSection / IntegrationsSection (settings/{audit,cities,vat,integrations}). A section without a body keeps the Wave 1
// placeholder (SectionPage) until its builder lands.
import { SectionPage } from '@/components/modules/placeholder/module-page'
import { sectionKeys } from '@/components/modules/placeholder/routes'
import { useAccess } from '@/lib/domain/session'
import { TeamSection } from '@/components/modules/settings/team'
import { RolesSection } from '@/components/modules/settings/roles'
import { AuditSection } from '@/components/modules/settings/audit'
import { CitiesSection } from '@/components/modules/settings/cities'
import { VatSection } from '@/components/modules/settings/vat'
import { IntegrationsSection } from '@/components/modules/settings/integrations'

/** section key → its page body component ({ section }) — filled by the builders. */
const BODY = {
  team: TeamSection,
  roles: RolesSection,
  audit: AuditSection,
  cities: CitiesSection,
  vat: VatSection,
  integrations: IntegrationsSection,
}

export function SettingsPage({ section }) {
  const access = useAccess()
  const keys = sectionKeys('settings')
  const key = keys.includes(section) ? section : (access.sections[0] ?? keys[0])
  const Body = BODY[key]
  if (Body) return <Body section={key} sections={access.sections} />
  return <SectionPage module="settings" section={key} visible={access.sections} />
}
