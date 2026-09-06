/**
 * Compact number formatting for idle UI (K / M / B / T).
 */
export function formatNumber(n: number, digits = 2): string {
  if (!isFinite(n)) return '0';
  const sign = n < 0 ? '-' : '';
  let v = Math.abs(n);
  if (v < 1000) return sign + Math.floor(v).toString();
  const units = [
    { v: 1e12, s: 'T' },
    { v: 1e9, s: 'B' },
    { v: 1e6, s: 'M' },
    { v: 1e3, s: 'K' },
  ];
  for (const u of units) {
    if (v >= u.v) {
      const scaled = v / u.v;
      let fixed = scaled >= 100 ? scaled.toFixed(0) : scaled.toFixed(digits);
      fixed = fixed.replace(/\.0+$/, '');
      return sign + fixed + u.s;
    }
  }
  return sign + Math.floor(v).toString();
}

export function formatDuration(seconds: number): string {
  const s = Math.max(0, Math.floor(seconds));
  if (s < 60) return s + 's';
  const m = Math.floor(s / 60);
  const rem = s % 60;
  if (m < 60) return m + 'm ' + rem + 's';
  const h = Math.floor(m / 60);
  const rm = m % 60;
  return h + 'h ' + rm + 'm';
}
