import { afterNextRender, DestroyRef, Directive, ElementRef, inject } from '@angular/core';

const MIN_HEIGHT_PX = 240;
const BOTTOM_GAP_PX = 8;

@Directive({ selector: '[mpFitVisibleHeight]' })
export class FitVisibleHeightDirective {
  constructor() {
    const vv = window.visualViewport;
    if (!vv) return;

    const host = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;
    let frame = 0;

    const apply = () => {
      frame = 0;
      if (vv.scale > 1.01) return;
      const top = host.getBoundingClientRect().top;
      const height = vv.offsetTop + vv.height - top - BOTTOM_GAP_PX;
      host.style.height = `${Math.max(MIN_HEIGHT_PX, Math.round(height))}px`;
    };
    // One rAF per burst of events.
    const schedule = () => {
      if (!frame) frame = requestAnimationFrame(apply);
    };

    vv.addEventListener('resize', schedule);
    vv.addEventListener('scroll', schedule);
    window.addEventListener('scroll', schedule, { passive: true });
    window.addEventListener('orientationchange', schedule);
    afterNextRender(schedule);

    inject(DestroyRef).onDestroy(() => {
      vv.removeEventListener('resize', schedule);
      vv.removeEventListener('scroll', schedule);
      window.removeEventListener('scroll', schedule);
      window.removeEventListener('orientationchange', schedule);
      if (frame) cancelAnimationFrame(frame);
    });
  }
}
