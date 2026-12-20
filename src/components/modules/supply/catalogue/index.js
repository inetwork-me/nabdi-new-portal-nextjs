// Unified catalogue (Wave 6, builder C). CatalogueSection renders inside the Supply shell (`/supply/catalogue`) and owns
// its page actions (Export + «أضف منتج للكتالوج») through <SupplyActions>. Keep these exports stable.
export { CatalogueSection } from './catalogue-section'
export { MergeItemsDialog, AddItemDialog } from './dialogs'
