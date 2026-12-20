// Noof › Settings (Wave 8 builder C). The Noof page (builder B) renders, for `?tab=settings`:
//   const settings = useNoofSettingsActions()   // tab state + page actions «أضف معلومة» / «احفظ الإعدادات»
//   <NoofTabsRow tab="settings" actions={settings.actions} />
//   <NoofSettingsTab controller={settings} />
// Keep these exports stable.
export { NoofSettingsTab, useNoofSettingsActions } from './settings-tab'
export { KnowledgeDialog } from './knowledge-dialog'
