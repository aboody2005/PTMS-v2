/**
 * Shared formatting and normalization helpers for student training schedules.
 */

export const TIME_SLOTS = [
  { value: '07:00', ar: '7:00 صباحًا', en: '7:00 AM' },
  { value: '08:00', ar: '8:00 صباحًا', en: '8:00 AM' },
  { value: '09:00', ar: '9:00 صباحًا', en: '9:00 AM' },
  { value: '10:00', ar: '10:00 صباحًا', en: '10:00 AM' },
  { value: '11:00', ar: '11:00 صباحًا', en: '11:00 AM' },
  { value: '12:00', ar: '12:00 ظهرًا', en: '12:00 PM' },
  { value: '13:00', ar: '1:00 مساءً', en: '1:00 PM' },
  { value: '14:00', ar: '2:00 مساءً', en: '2:00 PM' },
  { value: '15:00', ar: '3:00 مساءً', en: '3:00 PM' },
  { value: '16:00', ar: '4:00 مساءً', en: '4:00 PM' },
  { value: '17:00', ar: '5:00 مساءً', en: '5:00 PM' },
  { value: '18:00', ar: '6:00 مساءً', en: '6:00 PM' },
  { value: '19:00', ar: '7:00 مساءً', en: '7:00 PM' },
  { value: '20:00', ar: '8:00 مساءً', en: '8:00 PM' },
  { value: '21:00', ar: '9:00 مساءً', en: '9:00 PM' },
  { value: '22:00', ar: '10:00 مساءً', en: '10:00 PM' },
  { value: '23:00', ar: '11:00 مساءً', en: '11:00 PM' },
  { value: '00:00', ar: '12:00 منتصف الليل', en: '12:00 AM' },
];

export const TRAINING_DAYS = [
  { key: 'sunday', ar: 'الأحد', en: 'Sun', fullEn: 'Sunday' },
  { key: 'monday', ar: 'الاثنين', en: 'Mon', fullEn: 'Monday' },
  { key: 'tuesday', ar: 'الثلاثاء', en: 'Tue', fullEn: 'Tuesday' },
  { key: 'wednesday', ar: 'الأربعاء', en: 'Wed', fullEn: 'Wednesday' },
  { key: 'thursday', ar: 'الخميس', en: 'Thu', fullEn: 'Thursday' },
  { key: 'friday', ar: 'الجمعة', en: 'Fri', fullEn: 'Friday' },
  { key: 'saturday', ar: 'السبت', en: 'Sat', fullEn: 'Saturday' },
];

const TIME_BY_VALUE = Object.fromEntries(TIME_SLOTS.map((slot) => [slot.value, slot]));
const DAY_BY_KEY = Object.fromEntries(TRAINING_DAYS.map((day) => [day.key, day]));
const ARABIC_DIGITS = ['٠', '١', '٢', '٣', '٤', '٥', '٦', '٧', '٨', '٩'];

/** Convert Arabic-Indic numerals to ASCII digits and strip non-numeric characters. */
export function normalizePhoneDigits(raw, maxLength) {
  let val = String(raw || '');
  for (let i = 0; i < ARABIC_DIGITS.length; i++) {
    val = val.replaceAll(ARABIC_DIGITS[i], String(i));
  }
  val = val.replace(/[^0-9]/g, '');
  return maxLength ? val.slice(0, maxLength) : val;
}

/** Format a 24h slot value ("09:00") into localized 12h string. */
export function formatTrainingTime(value, locale = 'en') {
  if (!value) return '—';
  const slot = TIME_BY_VALUE[value];
  if (!slot) return value;
  return locale === 'ar' ? slot.ar : slot.en;
}

/** Format attendance start/end range ("9:00 AM - 2:00 PM"). */
export function formatAttendanceRange(start, end, locale = 'en') {
  if (!start) return '—';
  const startLabel = formatTrainingTime(start, locale);
  if (!end) return startLabel;
  return `${startLabel} - ${formatTrainingTime(end, locale)}`;
}

/** Format selected training days array into readable localized text. */
export function formatTrainingDays(days, locale = 'en', fallback = '—') {
  if (!Array.isArray(days) || days.length === 0) return fallback;
  const isAr = locale === 'ar';
  if (days.length === 7) return isAr ? 'كل الأيام' : 'All Days';
  return days
    .map((key) => {
      const day = DAY_BY_KEY[String(key).toLowerCase()];
      if (!day) return key;
      return isAr ? day.ar : day.en;
    })
    .join(isAr ? '، ' : ', ');
}

/** Extract training month bucket ('july' | 'august' | 'other' | 'not_set') from a startDate string. */
export function getTrainingMonthKey(startDate) {
  if (!startDate) return 'not_set';
  if (startDate.includes('-07-') || startDate.endsWith('-07-01')) return 'july';
  if (startDate.includes('-08-') || startDate.endsWith('-08-01')) return 'august';
  try {
    const month = new Date(startDate).getMonth();
    if (month === 6) return 'july';
    if (month === 7) return 'august';
  } catch {}
  return 'other';
}

/** Human-readable localized training month label. */
export function formatTrainingMonth(startDate, locale = 'en') {
  const key = getTrainingMonthKey(startDate);
  const isAr = locale === 'ar';
  if (key === 'july') return isAr ? 'شهر السابع' : 'July';
  if (key === 'august') return isAr ? 'شهر الثامن' : 'August';
  return null;
}

/** Localized gender label from raw stored value. */
export function formatGenderLabel(gender, locale = 'en') {
  const isAr = locale === 'ar';
  if (gender === 'male') return isAr ? 'ذكر' : 'Male';
  if (gender === 'female') return isAr ? 'أنثى' : 'Female';
  if (gender === 'other') return isAr ? 'أخرى' : 'Other';
  return gender || '—';
}
