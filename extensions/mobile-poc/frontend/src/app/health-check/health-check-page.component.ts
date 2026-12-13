import { ChangeDetectionStrategy, Component } from '@angular/core';

@Component({
  selector: 'mp-health-check-page',
  template: '<h1>Health check</h1>',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class HealthCheckPageComponent {}
