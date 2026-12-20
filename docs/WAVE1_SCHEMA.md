# Store schema (Wave 1)

`state.data` collections (all arrays unless noted). Shared rules:
- Names and labels: `{ ar, en }` word for word from Figma (WAVE1_MAP). People: `name`, `initials { ar, en }`.
- Money in **halalas** (integers). Percentages as fractions (0.1). Dates `YYYY-MM-DD` (Gregorian; Hijri is computed), times `YYYY-MM-DDTHH:mm:00+03:00`. Demo now = 2026-12-17T16:30+03:00 (Thu 8 Rajab 1448).
- `status` = a camelCase key (labels live in messages); `stage` = which list tab the row sits on.
- Links between records by id (`providerId`, `userId`, `bookingId`, `ticketId`, …).

| Collection | id | stage / status keys (tab ← stage) | Drives |
|---|---|---|---|
| admins | AD-01…AD-10 (Sara = AD-07) | status active · invited · paused; role = roles.js key; title {ar,en} for the drawn role line | role switcher, team |
| providers | PR-#### | stage new · contract · active · suspended · rejected; status missingDocs · inReview · readyForContract · awaitingSignature · awaitingStamp · active · activatedToday … | Providers badge = stage new |
| users | U-##### | status active · new · blocked | Users stats |
| charities | CHR-#### | stage new · approved · rejected · suspended; status readyToApprove … | Charities badge = stage new |
| bookings | BK- / HC- / OR- | kind booking · homeVisit · pharmacy; status confirmed · attended · providerCancelled · noShow · onTheWay · late · scheduled · completed · incomplete · shipping · delivered | Bookings tabs |
| tickets | NB-T-#### | status open · escalated · resolved; dueAt (SLA) | Bookings badge = open tickets due in < 6 h (not yet over) — «قربت تتأخر» |
| refunds | RF-#### | status waitingFinance · waitingManager · approved · auto · declined; level 0–3 | Finance refunds |
| settlements | ST-1448-## | status open · transferred; lines [{ providerId, payments, deductions, status, net }], exceptions | Finance badge = status open |
| suppliers | SP-#### | stage new · approved · suspended · returned · rejected; status newRequest · missingDocument · approved · suspended | Supply badge part 1 = stage new |
| facilities | FC-#### | status active · inDispute · noOrders | — |
| supplyOrders | SO-##### | status shipped · delivered · waitingSupplier · disputed · closed | — |
| disputes | DR-#### / RT-#### | kind dispute · return; status open · collecting · closed | Supply badge part 2 = open disputes |
| catalogue | CT-#### | status duplicate · unified · pendingReview | — |
| banners | BN-#### | status active · scheduled · ended · paused; order (active rank) | — |
| templates | TP-### | whatsapp approved · pending · notNeeded | — |
| campaigns | CP-#### | status draft · scheduled · sent | — |
| messages | MS-####### | send log; status failed · delivered · read · sending | — |
| shipments | SH-##### | status onTheWay · delivered · late · preparing | Shipping badge = status late |
| zones | ZN-## | fees { sameDay, nextDay } halalas | — |
| conversations | NF-##### | status solved · handedOver · withStaff · movedToWhatsApp · emergency; handedOver: true for the Handed-over tab | Noof badge = handedOver (waiting or with staff) |
| followUps | FU-##### | result paidOutside · rated · shippingComplaint · noReply | — |
| audit | AU-##### | seed only entries older than the demo flows (ids < AU-20871) | Audit log |
| alerts | AL-### | read · needsAction | header bell dot = any unread |
| integrations | key | status connected · expiringSoon · error | Dashboard / Settings |

`src/data/seed/aggregates.json`: platform totals ([P] in WAVE1_MAP §4–5), per module and period, `{ value, caption {ar,en} }` style; never rows.
