// Refund parts (Wave 4). RequestRefundDialog is shared: the order page (OR-11846) and the ticket page (NB-T-2304's linked
// order card) open it — props { open, onOpenChange, bookingId, ticketId?, onDone? }. useRefundRequestAccess() gives the
// caller's button its role gate ({ allowed, reason }). Keep these exports stable.
export { RequestRefundDialog, ApproveRefundDialog, DeclineRefundDialog, useRefundRequestAccess } from './dialogs'
export { RefundPage } from './refund-page'
