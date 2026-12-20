// Ticket parts (Wave 4). NewTicketDialog is shared: the Tickets tab «افتح تذكرة», its empty state and BK-48172's
// «افتح تذكرة» open it — props { open, onOpenChange, prefill?: { userId, bookingId }, onDone?(res) }. Keep these exports
// stable.
export { NewTicketDialog, ReassignDialog, EscalateDialog, ResolveDialog } from './dialogs'
export { TicketDetailPage } from './ticket-page'
