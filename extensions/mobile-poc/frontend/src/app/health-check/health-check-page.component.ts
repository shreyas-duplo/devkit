import { ChangeDetectionStrategy, Component, computed, ElementRef, inject, linkedSignal, signal, viewChild } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { MatIconModule } from '@angular/material/icon';
import { EchartsThemeService, SharedFormsModule } from '@duplocloud-internal/ng-common-lib';
import { NgxEchartsDirective } from 'ngx-echarts';
import { AtLeastOneDirective } from './at-least-one.directive';
import { HEALTH_DEFAULTS, HealthForm, isHealthFormValid, Metric, METRICS, SERVICES } from './health-form.model';
import { ChartSpec, chartsFor } from './metric-chart-options';

interface Snapshot { reportName: string; serviceLabel: string; charts: ChartSpec[] }

const fmtDay = (d: Date) => d.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });

@Component({
  selector: 'mp-health-check-page',
  imports: [FormsModule, MatIconModule, SharedFormsModule, NgxEchartsDirective, AtLeastOneDirective],
  templateUrl: './health-check-page.component.html',
  styleUrl: './health-check-page.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class HealthCheckPageComponent {
  protected readonly services = SERVICES;
  protected readonly metrics = METRICS;
  protected readonly styles = [
    { id: 'line', label: 'Line' },
    { id: 'bar', label: 'Bar' },
  ] as const;

  protected readonly form = signal<HealthForm>(HEALTH_DEFAULTS);
  protected readonly shown = signal(false);
  protected readonly theme = inject(EchartsThemeService).chartTheme();
  protected readonly valid = computed(() => isHealthFormValid(this.form()));

  private readonly endDate = new Date();
  private readonly reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  private readonly heading = viewChild<ElementRef<HTMLElement>>('heading');

  protected readonly range = `${fmtDay(new Date(this.endDate.getFullYear(), this.endDate.getMonth(), this.endDate.getDate() - 6))} to ${fmtDay(this.endDate)}`;
  // Invalid edits keep the last good heading and charts together.
  protected readonly snapshot = linkedSignal<Snapshot | null, Snapshot | null>({
    source: () => {
      const f = this.form();
      const charts = chartsFor(f, this.endDate, this.reducedMotion);
      return charts && { reportName: f.reportName, serviceLabel: SERVICES.find(s => s.id === f.service)?.label ?? '', charts };
    },
    computation: (next, previous) => next ?? previous?.value ?? null,
  });

  protected patch(change: Partial<HealthForm>): void {
    this.form.update(f => ({ ...f, ...change }));
  }

  protected patchMetric(id: Metric, on: boolean): void {
    this.form.update(f => ({ ...f, metrics: { ...f.metrics, [id]: on } }));
  }

  protected submit(valid: boolean): void {
    if (!valid) return;
    this.shown.set(true);
    // Wait a frame: the phone keyboard may still be closing.
    requestAnimationFrame(() => {
      const el = this.heading()?.nativeElement;
      el?.focus({ preventScroll: true });
      el?.scrollIntoView({ block: 'start', behavior: this.reducedMotion ? 'auto' : 'smooth' });
    });
  }
}
