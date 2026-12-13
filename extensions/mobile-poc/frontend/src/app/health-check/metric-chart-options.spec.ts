import { HEALTH_DEFAULTS, HealthForm } from './health-form.model';
import { ChartSpec, chartsFor } from './metric-chart-options';

describe('chartsFor', () => {
  const end = new Date(2026, 11, 13);
  const form: HealthForm = { ...HEALTH_DEFAULTS, reportName: 'Checkout weekly' };
  it('returns one chart per ticked metric in fixed order', () =>
    expect(chartsFor({ ...form, metrics: { cpu: false, memory: true, latency: false, errors: true } }, end, false)!.map(c => c.metric)).toEqual(['memory', 'errors']));
  it('returns null when no metric is ticked', () =>
    expect(chartsFor({ ...form, metrics: { cpu: false, memory: false, latency: false, errors: false } }, end, false)).toBeNull());
  it('returns null when the report name is blank', () => expect(chartsFor({ ...form, reportName: '  ' }, end, false)).toBeNull());
  it('adds a dashed previous-week series only when compare is on', () => {
    const series = (c: ChartSpec) => c.options['series'] as any[];
    expect(series(chartsFor(form, end, false)![0]).length).toBe(1);
    const cmp = series(chartsFor({ ...form, compare: true }, end, false)![0]);
    expect(cmp.length).toBe(2);
    expect(cmp[1].lineStyle.type).toBe('dashed');
  });
  it('uses bar series when style is bar', () =>
    expect((chartsFor({ ...form, style: 'bar' }, end, false)![0].options['series'] as any[])[0].type).toBe('bar'));
  it('disables animation under reduced motion', () => expect(chartsFor(form, end, true)![0].options['animation']).toBeFalse());
  it('summarises min, max and latest', () => expect(chartsFor(form, end, false)![0].summary).toMatch(/^Min .+, max .+, latest .+$/));
});
