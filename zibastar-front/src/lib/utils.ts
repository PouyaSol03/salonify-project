import moment from 'jalali-moment'

// Format price with English numbers and commas: e.g. 350000 -> "350,000 تومان"
export function formatPrice(price: number | string) {
  const num = typeof price === 'number' ? price : Number(price || 0)
  return num.toLocaleString('en-US') + ' تومان'
}

// Convert Gregorian YYYY-MM-DD to Jalali YYYY/MM/DD (with English digits)
export function gregorianToJalali(dateStr: string) {
  if (!dateStr) return ''
  try {
    return moment(dateStr, 'YYYY-MM-DD').format('jYYYY/jMM/jDD')
  } catch {
    return dateStr
  }
}

// Convert Gregorian YYYY-MM-DD to Jalali readable format: e.g. "۱۸ خرداد ۱۴۰۵"
export function gregorianToJalaliReadable(dateStr: string) {
  if (!dateStr) return ''
  try {
    return moment(dateStr, 'YYYY-MM-DD').locale('fa').format('jD jMMMM jYYYY')
  } catch {
    return dateStr
  }
}

// Convert Jalali YYYY/MM/DD to Gregorian YYYY-MM-DD
export function jalaliToGregorian(dateStr: string) {
  if (!dateStr) return ''
  try {
    const cleanStr = dateStr.replace(/\//g, '-') // normalize separators
    return moment(cleanStr, 'jYYYY-jMM-jDD').format('YYYY-MM-DD')
  } catch {
    return dateStr
  }
}

// Format ISO timestamp to Jalali date/time
export function formatTimestampToJalali(isoStr: string) {
  if (!isoStr) return ''
  try {
    const m = moment(isoStr).locale('fa')
    return m.format('jYYYY/jMM/jDD - HH:mm')
  } catch {
    return isoStr
  }
}
