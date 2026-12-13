import { METRIC_RANGES, seriesFor } from './metric-series';

describe('seriesFor', () => {
  const end = new Date(2026, 11, 13);
  it('is deterministic', () => expect(seriesFor('checkout', 'cpu', 'this', end)).toEqual(seriesFor('checkout', 'cpu', 'this', end)));
  it('returns 7 points ending on endDate', () => {
    const s = seriesFor('auth', 'latency', 'this', end);
    expect(s.length).toBe(7);
    expect(s[6].day).toBe('Sun');
  });
  it('keeps every metric in range', () => {
    for (const m of ['cpu', 'memory', 'latency', 'errors'] as const) {
      for (const p of seriesFor('search', m, 'this', end)) {
        expect(p.value).toBeGreaterThanOrEqual(METRIC_RANGES[m][0]);
        expect(p.value).toBeLessThanOrEqual(METRIC_RANGES[m][1]);
      }
    }
  });
  it('previous week differs from this week', () => expect(seriesFor('payments', 'errors', 'previous', end)).not.toEqual(seriesFor('payments', 'errors', 'this', end)));
  it('rounds % to 1 decimal and ms to whole numbers', () => {
    expect(seriesFor('checkout', 'latency', 'this', end).every(p => Number.isInteger(p.value))).toBeTrue();
    for (const p of seriesFor('checkout', 'cpu', 'this', end)) expect(p.value).toBe(Math.round(p.value * 10) / 10);
  });
});
