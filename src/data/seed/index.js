// The demo seed (brief §6a): one moment in time, DEMO_TODAY = Thu 8 Rajab 1448 / 17 Dec 2026. All data is fictional.
// Wave 0 holds only the signed-in admin; Wave 1 adds every module's seed + src/data/seed/aggregates.json.
import { admins } from './admins'

export const SEED = {
  session: { userId: 'AD-001' },
  data: { admins },
}
