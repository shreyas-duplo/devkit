import { Metric, METRICS, Service } from './health-form.model';

export interface SeriesPoint { day: string; value: number }

export const METRIC_RANGES: Record<Metric, readonly [number, number]> = {
  cpu: [20, 85],
  memory: [35, 90],
  latency: [120, 900],
  errors: [0.1, 4],
};

const fnv1a = (s: string): number => {
  let h = 0x811c9dc5;
  for (let i = 0; i < s.length; i++) h = Math.imul(h ^ s.charCodeAt(i), 0x01000193);
  return h >>> 0;
};

const mulberry32 = (seed: number): (() => number) => {
  let a = seed;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
};

export function seriesFor(service: Service, metric: Metric, week: 'this' | 'previous', endDate: Date): SeriesPoint[] {
  const rand = mulberry32(fnv1a(`${service}|${metric}|${week}`));
  const [lo, hi] = METRIC_RANGES[metric];
  const whole = METRICS.find(m => m.id === metric)!.unit === 'ms';
  return Array.from({ length: 7 }, (_, i) => {
    const d = new Date(endDate.getFullYear(), endDate.getMonth(), endDate.getDate() - (6 - i));
    const r = rand();
    const raw = lo + (hi - lo) * (0.5 + 0.35 * Math.sin(i * 0.9 + r * 6) + 0.15 * (r - 0.5));
    const clamped = Math.min(hi, Math.max(lo, raw));
    const value = whole ? Math.round(clamped) : Math.round(clamped * 10) / 10;
    return { day: d.toLocaleDateString('en-US', { weekday: 'short' }), value };
  });
}
