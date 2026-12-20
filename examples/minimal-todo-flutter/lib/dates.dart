/// java.text.SimpleDateFormat for the patterns the original uses, English names (the emulator's locale, en-US), the device's time
/// zone (DateTime.fromMillisecondsSinceEpoch is local time).
const _months = [
  'January',
  'February',
  'March',
  'April',
  'May',
  'June',
  'July',
  'August',
  'September',
  'October',
  'November',
  'December',
];
const _days = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'];

String formatDate(String pattern, DateTime d) {
  final out = StringBuffer();
  var i = 0;
  while (i < pattern.length) {
    final c = pattern[i];
    if (c == "'") {
      final e = pattern.indexOf("'", i + 1);
      out.write(pattern.substring(i + 1, e < 0 ? pattern.length : e));
      i = e < 0 ? pattern.length : e + 1;
      continue;
    }
    var n = 1;
    while (i + n < pattern.length && pattern[i + n] == c) {
      n++;
    }
    String pad(int v) => v.toString().padLeft(n, '0');
    final h12 = d.hour % 12 == 0 ? 12 : d.hour % 12;
    out.write(switch (c) {
      'y' => n == 2 ? (d.year % 100).toString().padLeft(2, '0') : pad(d.year),
      'M' =>
        n >= 4
            ? _months[d.month - 1]
            : n == 3
            ? _months[d.month - 1].substring(0, 3)
            : pad(d.month),
      'd' => pad(d.day),
      'E' => n >= 4 ? _days[d.weekday - 1] : _days[d.weekday - 1].substring(0, 3),
      'H' => pad(d.hour),
      'k' => pad(d.hour == 0 ? 24 : d.hour),
      'h' => pad(h12),
      'm' => pad(d.minute),
      'a' => d.hour < 12 ? 'AM' : 'PM',
      _ => c * n,
    });
    i += n;
  }
  return out.toString();
}

DateTime local(int millis) => DateTime.fromMillisecondsSinceEpoch(millis);
