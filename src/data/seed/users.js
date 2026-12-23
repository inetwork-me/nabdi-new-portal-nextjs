// App users / patients (WAVE1_MAP §6 Users; A 30:4376 / 30:5963). Drawn rows first, word for word.
// Then the patients other modules draw by name (bookings, shipping, Noof), then extra fictional rows:
// 5 more blocked users so «محظورون 7» computes from the store, and 4 active users for the extra Noof / follow-up rows.
// Mobiles are masked placeholders.
import { tx, hd, ht, at, M } from './h'

const u = (p) => ({ status: 'active', cancelled: 0, blockedOn: null, blockReason: null, ...p })

export const users = [
  // ---- Drawn (Users list)
  u({ id: 'U-20417', name: tx('نورة العتيبي', 'Noura Al-Otaibi'), initials: tx('نع', 'NA'), city: 'riyadh', mobile: '+966 50 ••• 2291', bookings: 12, lastActive: ht(M.rajab, 8, '10:40'), points: 1240, joinedOn: hd(M.shawwal, 3, 1446) }),
  u({ id: 'U-17320', name: tx('خالد المطيري', 'Khalid Al-Mutairi'), initials: tx('خم', 'KM'), city: 'riyadh', mobile: '+966 55 ••• 4417', bookings: 23, lastActive: ht(M.rajab, 8, '08:15'), points: 2980, joinedOn: hd(M.muharram, 18, 1447) }),
  u({ id: 'U-19866', name: tx('عبدالرحمن الزهراني', 'Abdulrahman Al-Zahrani'), initials: tx('عز', 'AZ'), city: 'jeddah', mobile: '+966 56 ••• 0118', bookings: 4, lastActive: ht(M.rajab, 7, '21:02'), points: 320, joinedOn: hd(M.rabi2, 11, 1447) }),
  u({ id: 'U-21003', name: tx('هيا القحطاني', 'Haya Al-Qahtani'), initials: tx('هق', 'HQ'), city: 'dammam', mobile: '+966 53 ••• 6650', bookings: 1, lastActive: ht(M.rajab, 6, '19:10'), points: 50, status: 'new', joinedOn: hd(M.rajab, 5) }),
  u({ id: 'U-20951', name: tx('ريما الشهري', 'Reema Al-Shehri'), initials: tx('رش', 'RS'), city: 'abha', mobile: '+966 54 ••• 7720', bookings: 6, lastActive: ht(M.rajab, 5, '13:25'), points: 410, joinedOn: hd(M.jumada1, 2, 1447) }),
  u({ id: 'U-18742', name: tx('سلمان الحربي', 'Salman Al-Harbi'), initials: tx('سح', 'SH'), city: 'makkah', mobile: '+966 55 ••• 3018', bookings: 9, lastActive: ht(M.rajab, 2, '09:30'), points: 860, status: 'blocked', blockedOn: hd(M.rajab, 2), blockReason: 'abuse', joinedOn: hd(M.safar, 21, 1447) }),
  u({ id: 'U-16511', name: tx('فيصل الدوسري', 'Faisal Al-Dosari'), initials: tx('فد', 'FD'), city: 'khobar', mobile: '+966 50 ••• 8846', bookings: 31, cancelled: 18, lastActive: ht(M.jumada2, 24, '12:00'), points: 0, status: 'blocked', blockedOn: hd(M.jumada2, 24), blockReason: 'repeatedCancellations', joinedOn: hd(M.dhulhijjah, 9, 1446) }),
  // ---- Patients drawn in other modules
  u({ id: 'U-21118', name: tx('منيرة السبيعي', 'Munira Al-Subaie'), initials: tx('مس', 'MS'), city: 'riyadh', mobile: '+966 50 ••• 6127', bookings: 3, lastActive: ht(M.rajab, 8, '11:02'), points: 140, joinedOn: hd(M.jumada2, 2) }),
  u({ id: 'U-15207', name: tx('منيرة الحربي', 'Munira Al-Harbi'), initials: tx('مح', 'MH'), city: 'riyadh', mobile: '+966 56 ••• 0388', bookings: 7, lastActive: ht(M.rajab, 8, '16:19'), points: 520, joinedOn: hd(M.muharram, 8, 1447) }),
  u({ id: 'U-19530', name: tx('سلمان القحطاني', 'Salman Al-Qahtani'), initials: tx('سق', 'SQ'), city: 'dammam', mobile: '+966 55 ••• 2764', bookings: 5, lastActive: ht(M.rajab, 8, '09:31'), points: 280, joinedOn: hd(M.rabi2, 25, 1447) }),
  u({ id: 'U-18066', name: tx('عبدالله الغامدي', 'Abdullah Al-Ghamdi'), initials: tx('عغ', 'AG'), city: 'taif', mobile: '+966 54 ••• 9132', bookings: 2, lastActive: ht(M.rajab, 8, '08:51'), points: 90, joinedOn: hd(M.ramadan, 16, 1447) }),
  u({ id: 'U-20338', name: tx('فهد الدوسري', 'Fahad Al-Dosari'), initials: tx('فد', 'FD'), city: 'madinah', mobile: '+966 59 ••• 4405', bookings: 8, lastActive: ht(M.rajab, 8, '16:12'), points: 610, joinedOn: hd(M.shawwal, 2, 1447) }),
  // Drawn as a patient in Shipping, Noof and follow-ups (WAVE1_MAP §8.15: same name as the finance manager; kept).
  u({ id: 'U-17654', name: tx('هند السالم', 'Hind Al-Salem'), initials: tx('هس', 'HS'), city: 'abha', mobile: '+966 53 ••• 5172', bookings: 6, lastActive: ht(M.rajab, 8, '09:05'), points: 380, joinedOn: hd(M.safar, 28, 1447) }),
  // ---- Extra, fictional: blocked (Figma «محظورون 7», latest 2 Rajab = Salman Al-Harbi)
  u({ id: 'U-14820', name: tx('عادل الشهراني', 'Adel Al-Shahrani'), initials: tx('عش', 'AS'), city: 'riyadh', mobile: '+966 50 ••• 7310', bookings: 14, cancelled: 9, lastActive: ht(M.jumada2, 27, '20:40'), points: 0, status: 'blocked', blockedOn: hd(M.jumada2, 28), blockReason: 'repeatedNoShows', joinedOn: hd(M.shawwal, 19, 1446) }),
  u({ id: 'U-15931', name: tx('منصور البقمي', 'Mansour Al-Baqami'), initials: tx('مب', 'MB'), city: 'jeddah', mobile: '+966 55 ••• 6093', bookings: 5, lastActive: ht(M.jumada2, 15, '18:05'), points: 0, status: 'blocked', blockedOn: hd(M.jumada2, 16), blockReason: 'chargebackFraud', joinedOn: hd(M.rabi1, 3, 1447) }),
  u({ id: 'U-13377', name: tx('وليد الرشيدي', 'Waleed Al-Rashidi'), initials: tx('ور', 'WR'), city: 'hail', mobile: '+966 54 ••• 2241', bookings: 11, cancelled: 7, lastActive: ht(M.jumada2, 8, '10:15'), points: 0, status: 'blocked', blockedOn: hd(M.jumada2, 9), blockReason: 'repeatedNoShows', joinedOn: hd(M.ramadan, 27, 1446) }),
  u({ id: 'U-16094', name: tx('سامي العمري', 'Sami Al-Omari'), initials: tx('سع', 'SO'), city: 'dammam', mobile: '+966 56 ••• 5587', bookings: 3, lastActive: ht(M.jumada1, 24, '22:30'), points: 0, status: 'blocked', blockedOn: hd(M.jumada1, 25), blockReason: 'abuse', joinedOn: hd(M.dhulhijjah, 14, 1446) }),
  u({ id: 'U-12768', name: tx('ياسر الجهني', 'Yasser Al-Juhani'), initials: tx('يج', 'YJ'), city: 'madinah', mobile: '+966 59 ••• 8016', bookings: 19, cancelled: 12, lastActive: ht(M.jumada1, 10, '14:50'), points: 0, status: 'blocked', blockedOn: hd(M.jumada1, 11), blockReason: 'repeatedCancellations', joinedOn: hd(M.shaaban, 6, 1446) }),
  // ---- Extra, fictional: active users behind the extra Noof handovers and follow-ups
  u({ id: 'U-22015', name: tx('لطيفة المالكي', 'Latifa Al-Malki'), initials: tx('لم', 'LM'), city: 'riyadh', mobile: '+966 50 ••• 3904', bookings: 4, lastActive: ht(M.rajab, 8, '16:21'), points: 230, joinedOn: hd(M.jumada1, 19) }),
  u({ id: 'U-21877', name: tx('مشاعل البيشي', 'Mashael Al-Bishi'), initials: tx('مب', 'MB'), city: 'jeddah', mobile: '+966 55 ••• 6618', bookings: 2, lastActive: ht(M.rajab, 8, '16:15'), points: 70, joinedOn: hd(M.jumada2, 11) }),
  u({ id: 'U-20688', name: tx('نواف العسيري', 'Nawaf Al-Asiri'), initials: tx('نع', 'NA'), city: 'abha', mobile: '+966 54 ••• 1259', bookings: 9, lastActive: ht(M.rajab, 8, '16:24'), points: 540, joinedOn: hd(M.safar, 29, 1447) }),
  // Wave 5: Fahad Al-Anazi, the off-Nabdi report on Finance (B 1022:7388)
  u({ id: 'U-21352', name: tx('فهد العنزي', 'Fahad Al-Anazi'), initials: tx('فع', 'FA'), city: 'riyadh', mobile: '+966 55 ••• 7413', bookings: 2, lastActive: ht(M.rajab, 6, '19:20'), points: 120, joinedOn: hd(M.jumada2, 10) }),
  u({ id: 'U-21460', name: tx('رهف الدخيل', 'Rahaf Al-Dakhil'), initials: tx('رد', 'RD'), city: 'riyadh', mobile: '+966 56 ••• 4473', bookings: 3, lastActive: at(hd(M.rajab, 8), '16:26'), points: 160, joinedOn: hd(M.rabi2, 14) }),
  // V1.5 (CODE_CHAT V1.5 §7): new active patients for HC-3316 and HC-3312 (Salman U-18742 and Faisal U-16511 stay blocked).
  u({ id: 'U-20533', name: tx('عبدالله الشمري', 'Abdullah Al-Shammari'), initials: tx('عش', 'AS'), city: 'madinah', mobile: '+966 55 ••• 2864', bookings: 4, lastActive: ht(M.rajab, 8, '16:24'), points: 210, joinedOn: hd(M.rabi2, 11, 1447) }),
  u({ id: 'U-21907', name: tx('تركي القحطاني', 'Turki Al-Qahtani'), initials: tx('تق', 'TQ'), city: 'riyadh', mobile: '+966 50 ••• 7319', bookings: 6, lastActive: ht(M.rajab, 7, '12:10'), points: 330, joinedOn: hd(M.ramadan, 20, 1446) }),
]
