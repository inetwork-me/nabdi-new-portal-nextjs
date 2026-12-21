'use client'

// Role switcher below md (brief §6i; the user menu is a Bottom Sheet there, so the Dropdown sub-menu becomes a second
// Bottom Sheet): DS Drawer + Radio Group of Choice Rows, 48 px rows with separators. Picking a role switches at once
// and closes the sheet.
import * as React from 'react'
import { useTranslations } from 'next-intl'
import { Drawer, DrawerContent, DrawerDescription, DrawerHeader, DrawerTitle } from '@/components/ui/drawer'
import { RadioGroup } from '@/components/ui/radio-group'
import { ChoiceRow } from '@/components/nabdi/choice-row'
import { useRoleSwitch } from './use-role-switch'

export function RoleSwitchSheet({ open, onOpenChange, onCloseAutoFocus }) {
  const t = useTranslations('session.viewAs')
  const { role, options, select } = useRoleSwitch()
  return (
    <Drawer open={open} onOpenChange={onOpenChange}>
      <DrawerContent className="bg-card pb-8" data-slot="role-switch-sheet" onCloseAutoFocus={onCloseAutoFocus}>
        <DrawerHeader className="gap-1 px-4 pt-2 text-start">
          <DrawerTitle className="type-title text-foreground">{t('menu')}</DrawerTitle>
          <DrawerDescription className="type-body-sm text-muted-foreground">{t('description')}</DrawerDescription>
        </DrawerHeader>
        <RadioGroup
          value={role}
          onValueChange={(r) => {
            onOpenChange(false)
            select(r)
          }}
          aria-label={t('menu')}
          className="gap-0 divide-y divide-border overflow-y-auto px-4"
        >
          {options.map((o) => (
            <ChoiceRow key={o.role} control="radio" value={o.role} label={o.label} className="min-h-12 items-center py-3" data-role={o.role} />
          ))}
        </RadioGroup>
      </DrawerContent>
    </Drawer>
  )
}
