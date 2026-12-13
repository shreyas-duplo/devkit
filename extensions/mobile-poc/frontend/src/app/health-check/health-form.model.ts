export type Service = 'checkout' | 'auth' | 'search' | 'payments';
export type Metric = 'cpu' | 'memory' | 'latency' | 'errors';

export interface HealthForm {
  reportName: string;
  service: Service;
  metrics: Record<Metric, boolean>;
  style: 'line' | 'bar';
  compare: boolean;
}

export const HEALTH_DEFAULTS: HealthForm = {
  reportName: '',
  service: 'checkout',
  metrics: { cpu: true, memory: false, latency: true, errors: false },
  style: 'line',
  compare: false,
};

export const SERVICES: readonly { id: Service; label: string }[] = [
  { id: 'checkout', label: 'Checkout API' },
  { id: 'auth', label: 'Auth' },
  { id: 'search', label: 'Search' },
  { id: 'payments', label: 'Payments' },
];

export const METRICS: readonly { id: Metric; label: string; unit: '%' | 'ms' }[] = [
  { id: 'cpu', label: 'CPU (%)', unit: '%' },
  { id: 'memory', label: 'Memory (%)', unit: '%' },
  { id: 'latency', label: 'Latency (p95, ms)', unit: 'ms' },
  { id: 'errors', label: 'Error rate (%)', unit: '%' },
];

export const isHealthFormValid = (f: HealthForm): boolean =>
  f.reportName.trim().length > 0 && METRICS.some(m => f.metrics[m.id]);
