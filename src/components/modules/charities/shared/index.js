// Shared charity parts (list, profile and the request page import from here; keep these exports stable).
export { useCharityText, hijriText, Ltr, CharityMeta, CharityStatusBadge } from './text'
export { useCharityAccess, CHARITY_ACTION } from './access'
export {
  CHARITY_CHANNELS,
  CharityChannelRows,
  channelsVia,
  InviteCharityDialog,
  MessageCharityDialog,
  SuspendCharityDialog,
  ReactivateCharityDialog,
} from './dialogs'
// Row ⋯ menu: the providers' pattern (DS Dropdown ≥ 768, Bottom Sheet below; disabled items keep their reason).
export { ProviderRowMenu as CharityRowMenu } from '@/components/modules/providers/shared/row-menu'
