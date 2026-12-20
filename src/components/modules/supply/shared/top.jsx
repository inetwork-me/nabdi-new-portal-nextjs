'use client'

// The Supply section page top (WAVE6_MAP §1: no tabs; the tabs row holds the page actions only, at the end side).
// The shell (supply/shell) renders the crumbs, an empty actions row and the side nav + body. Each section renders
// <SupplyActions actions={…} /> anywhere in its body: the actions are portalled into the shell's row, so a section owns
// its buttons and their state (Noof's Save, Suppliers' Invite dialog) without the shell knowing them.
// actions = PageActions' shape { export, secondary, primary, menu } ({ label, icon, compactIcon, onClick | href,
// disabled, disabledReason }). Below 1024 the primary turns round and the rest fold into ⋯ (page-top).
import * as React from 'react'
import { createPortal } from 'react-dom'
import { PageActions } from '@/components/portal/page-top'

export const SupplyActionsSlot = React.createContext(null)

export function SupplyActions({ actions }) {
  const slot = React.useContext(SupplyActionsSlot)
  if (!slot || !actions) return null
  return createPortal(<PageActions actions={actions} />, slot)
}
