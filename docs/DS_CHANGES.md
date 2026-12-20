# DS changes

Mirror of Nabdi DS / portal-local component changes made by the design chat after the copy from
`charity-portal-web` f97c7a8 (brief §8). One row per change. Rows above the Main Portal line came with the copy.

| Date | Figma set | Change | Code file |
|---|---|---|---|
| 2026-12-17 | Choice Row (11:148) | Code only (no Figma change): extra props (e.g. `data-tour` for guided tours) pass through to the root div. | `src/components/nabdi/choice-row.jsx` |
| 2026-12-20 | Dialog (code only) | New size `confirm` = 440 for the Main Portal confirm alerts (A 25:11656, C 1011:4004). | `src/components/ui/dialog.jsx` |
| 2026-12-20 | Date Field 10:174 (code only) | New `display="month"`: «1 شعبان 1448» without weekday or suffix, as the Main Portal frames draw it (A 25:11532, C 1005:1856). | `src/components/nabdi/date-field.jsx` |
