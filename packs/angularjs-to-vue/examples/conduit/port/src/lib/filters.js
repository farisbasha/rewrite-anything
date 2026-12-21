// The AngularJS filters the templates use (rule comp.13): date:'longDate' ("MMMM d, y", en-us), date:'yyyy', lowercase.
// Dates are formatted in the local time zone, as angular.js 1.5.11's dateFilter does.
const MONTHS = [
  'January', 'February', 'March', 'April', 'May', 'June',
  'July', 'August', 'September', 'October', 'November', 'December',
];
const R_ISO8601_STR = /^(\d{4})-?(\d\d)-?(\d\d)(?:T(\d\d)(?::?(\d\d)(?::?(\d\d)(?:\.(\d+))?)?)?(Z|([+-])(\d\d):?(\d\d))?)?$/;
const NUMBER_STRING = /^-?\d+$/;

// angular.js jsonStringToDate: an ISO 8601 string to a Date, any other string returned as it is
function jsonStringToDate(string) {
  const match = string.match(R_ISO8601_STR);
  if (!match) return string;
  const date = new Date(0);
  let tzHour = 0;
  let tzMin = 0;
  const dateSetter = match[8] ? date.setUTCFullYear : date.setFullYear;
  const timeSetter = match[8] ? date.setUTCHours : date.setHours;
  if (match[9]) {
    tzHour = parseInt(match[9] + match[10], 10);
    tzMin = parseInt(match[9] + match[11], 10);
  }
  dateSetter.call(date, parseInt(match[1], 10), parseInt(match[2], 10) - 1, parseInt(match[3], 10));
  const h = parseInt(match[4] || 0, 10) - tzHour;
  const m = parseInt(match[5] || 0, 10) - tzMin;
  const s = parseInt(match[6] || 0, 10);
  const ms = Math.round(parseFloat('0.' + (match[7] || 0)) * 1000);
  timeSetter.call(date, h, m, s, ms);
  return date;
}

// dateFilter's input handling: anything that is not a valid date after it is returned as it is
function dateFilter(value, format) {
  let date = value;
  if (typeof date === 'string') date = NUMBER_STRING.test(date) ? parseInt(date, 10) : jsonStringToDate(date);
  if (typeof date === 'number') date = new Date(date);
  if (!(date instanceof Date) || !isFinite(date.getTime())) return date;
  return format(date);
}

function pad(num, digits) {
  let s = String(Math.abs(num));
  while (s.length < digits) s = '0' + s;
  return (num < 0 ? '-' : '') + s;
}

export function longDate(value) {
  return dateFilter(value, (d) => MONTHS[d.getMonth()] + ' ' + d.getDate() + ', ' + d.getFullYear());
}

export function yyyy(value) {
  return dateFilter(value, (d) => pad(d.getFullYear(), 4));
}

export function lowercase(value) {
  return typeof value === 'string' ? value.toLowerCase() : value;
}
