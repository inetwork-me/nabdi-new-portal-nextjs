'use client'

// Header search records (brief §5a Portal Header): «دوّر على مزود أو مستخدم» / "Search providers or users" finds
// providers, users and any ID (BK-, OR-, NB-T-, RF-, ST-, PR-, CHR-, SP-, SO-, SH-, NF-, AU-). The DS Dashboard
// Header's CommandDialog filters the nav pages by label itself; this hook adds the record groups.
// Wave 0: no records yet (the store has only the signed-in admin). Wave 1 fills the groups from the store, each result
// opening its page, and only for modules the signed-in role can open.
import * as React from 'react'

/** (query) → [{ key, heading, items: [{ key, icon, label, meta, href }] }] for DashboardHeader `searchResults`. */
export function usePortalSearch() {
  return React.useCallback(() => [], [])
}
