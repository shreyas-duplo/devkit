import type { EChartsCoreOption } from 'echarts/core';
import { HealthForm, isHealthFormValid, Metric, METRICS } from './health-form.model';
import { seriesFor } from './metric-series';

export interface ChartSpec {
  metric: Metric;
  title: string;
  summary: string;
  options: EChartsCoreOption;
}

export function chartsFor(form: HealthForm, endDate: Date, reducedMotion: boolean): ChartSpec[] | null {
  if (!isHealthFormValid(form)) return null;
  return METRICS.filter(m => form.metrics[m.id]).map(m => {
    const now = seriesFor(form.service, m.id, 'this', endDate);
    const values = now.map(p => p.value);
    const fmt = (v: number) => `${v}${m.unit}`;
    const summary = `Min ${fmt(Math.min(...values))}, max ${fmt(Math.max(...values))}, latest ${fmt(values[values.length - 1])}`;
    const type = form.style;
    const line = type === 'line';
    const series: Record<string, unknown>[] = [
      { name: 'This week', type, smooth: line, data: values },
    ];
    if (form.compare) {
      const prev = seriesFor(form.service, m.id, 'previous', endDate).map(p => p.value);
      series.push(line
        ? { name: 'Previous week', type, smooth: true, data: prev, lineStyle: { type: 'dashed' } }
        : { name: 'Previous week', type, data: prev, itemStyle: { opacity: 0.5 } });
    }
    const options: EChartsCoreOption = {
      animation: !reducedMotion,
      aria: { enabled: true },
      // Top leaves room for the y-axis unit name (and the legend when comparing).
      grid: { top: form.compare ? 52 : 28, right: 12, bottom: 8, left: 8, containLabel: true },
      tooltip: { trigger: 'axis', confine: true },
      ...(form.compare ? { legend: { top: 0 } } : {}),
      xAxis: { type: 'category', data: now.map(p => p.day) },
      yAxis: { type: 'value', name: m.unit, splitNumber: 3 },
      series,
    };
    return { metric: m.id, title: m.label, summary, options };
  });
}
