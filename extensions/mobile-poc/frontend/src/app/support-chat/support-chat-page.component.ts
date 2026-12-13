import { ChangeDetectionStrategy, Component } from '@angular/core';
import { FitVisibleHeightDirective } from '../shared/fit-visible-height.directive';

@Component({
  selector: 'mp-support-chat-page',
  template: '<h1>Support chat</h1>',
  styles: `
    :host {
      display: block;
      height: calc(100dvh - var(--navbar-h) - 1.25rem);
    }
  `,
  hostDirectives: [FitVisibleHeightDirective],
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class SupportChatPageComponent {}
