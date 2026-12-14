import { afterNextRender, DestroyRef, Directive, ElementRef, inject } from '@angular/core';

const MIN_HEIGHT_PX = 240;
const BOTTOM_GAP_PX = 8;

/** Height of the shell below the host (ancestor bottom padding/border + later in-flow siblings, e.g. footer). */
function chromeBelow(host: HTMLElement): number {
  let total = 0;
  for (let el: HTMLElement = host; el.parentElement && el.parentElement !== document.body; el = el.parentElement) {
    const parent = el.parentElement;
    const cs = getComputedStyle(parent);
    total += parseFloat(cs.paddingBottom) + parseFloat(cs.borderBottomWidth);
    for (let sib = el.nextElementSibling; sib; sib = sib.nextElementSibling) {
      const pos = getComputedStyle(sib).position;
      if (pos !== 'fixed' && pos !== 'absolute') total += sib.getBoundingClientRect().height;
    }
  }
  return total;
}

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
      const height = vv.offsetTop + vv.height - top - Math.max(BOTTOM_GAP_PX, chromeBelow(host));
      host.style.height = `${Math.max(MIN_HEIGHT_PX, Math.floor(height))}px`;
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
