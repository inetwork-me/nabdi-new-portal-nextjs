// Loyalty points (brief §6c). User decision 2026-12-20: 1 point = 5 halalas (the Users › Points tab is right;
// the Finance rules frame B 1017:2544 «نقطة = 1 ر.س» is wrong and goes back to the design chat).
import { percentOf } from './settlement'

export const POINT_VALUE_HALALAS = 5
/** Earn 2% of each payment (as points worth POINT_VALUE_HALALAS each). */
export const EARN_RATE = 0.02
/** Validity in months (6–12 allowed, 12 by default). */
export const POINTS_VALIDITY = { default: 12, min: 6, max: 12 }

/** Points → halalas. 1,240 points = 6,200 halalas (62 SAR, Figma A 32:6849). */
export const pointsValue = (points) => Math.round(Number(points) || 0) * POINT_VALUE_HALALAS

/** Points earned on a payment (halalas): 2% of the amount, in points, rounded down. */
export const pointsEarned = (paymentHalalas) => Math.floor(percentOf(paymentHalalas, EARN_RATE) / POINT_VALUE_HALALAS)
