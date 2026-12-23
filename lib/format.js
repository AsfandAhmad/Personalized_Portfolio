const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

/** "2025-08" or "2025-08-01" -> "Aug 2025". Anything else is shown as typed.
 *  Parsed by hand so server and browser time zones cannot disagree. */
export function monthYear(value) {
  const m = /^(\d{4})-(\d{2})/.exec(value || '');
  return m ? `${MONTHS[Number(m[2]) - 1] || ''} ${m[1]}`.trim() : value || '';
}

export function dateRange({ start_date: start, end_date: end, current }) {
  return [monthYear(start), current ? 'present' : monthYear(end)].filter(Boolean).join(' to ');
}

/** Generated placeholder images are replaced by the site's own artwork. */
export const realImage = (url) => (url && !/placehold\.co/.test(url) ? url : null);

export const realLink = (url) => (/^https?:\/\//i.test(url || '') ? url : null);
