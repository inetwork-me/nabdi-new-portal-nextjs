# DS changes

Mirror of Nabdi DS / portal-local component changes made by the design chat after the copy from
`charity-portal-web` f97c7a8 (brief §8). One row per change. Rows above the Main Portal line came with the copy.

| Date | Figma set | Change | Code file |
|---|---|---|---|
| 2026-12-17 | Choice Row (11:148) | Code only (no Figma change): extra props (e.g. `data-tour` for guided tours) pass through to the root div. | `src/components/nabdi/choice-row.jsx` |
| 2026-12-20 | Dialog (code only) | New size `confirm` = 440 for the Main Portal confirm alerts (A 25:11656, C 1011:4004). | `src/components/ui/dialog.jsx` |
| 2026-12-20 | Date Field 10:174 (code only) | New `display="month"`: «1 شعبان 1448» without weekday or suffix, as the Main Portal frames draw it (A 25:11532, C 1005:1856). | `src/components/nabdi/date-field.jsx` |
| 2026-12-21 | Switch 11:68 | Figma set unchanged; Arabic product frames now use Dir=RTL instances · code already mirrored (`switch.jsx`), verified on charity request CHR-0031 (1440 + 768), Edit charity settings, Settings › Cities (+ Add city), VAT, My alerts · All, Refund RF-0912 (1440 + 768) + Request refund, Supply › Noof for Supply, Shipping › Settings, Noof › Settings; sm on `/ds` (AR off = thumb right, on = thumb left, EN mirrored, same track colour per state, focus ring, disabled) | `src/components/ui/switch.jsx` (no change) |
