import { afterNextRender, DestroyRef, Directive, ElementRef, inject } from '@angular/core';

const MIN_HEIGHT_PX = 240;
const BOTTOM_GAP_PX = 8;

/** Shell height below the host: its margin, ancestor bottom padding/border, and in-flow siblings below it. */
function chromeBelow(host: HTMLElement, counted: Map<Element, number>): number {
  counted.clear();
  const hostBottom = host.getBoundingClientRect().bottom;
  let total = parseFloat(getComputedStyle(host).marginBottom);
  for (let el: HTMLElement = host; el.parentElement && el.parentElement !== document.body; el = el.parentElement) {
    const parent = el.parentElement;
    const cs = getComputedStyle(parent);
    total += parseFloat(cs.paddingBottom) + parseFloat(cs.borderBottomWidth);
    for (let sib = el.nextElementSibling; sib; sib = sib.nextElementSibling) {
      const s = getComputedStyle(sib);
      if (s.position === 'fixed' || s.position === 'absolute') continue;
      const box = sib.getBoundingClientRect();
      // Skip siblings beside the host (row flex/grid parents).
      if (box.top < hostBottom - 1) continue;
      total += box.height + parseFloat(s.marginTop) + parseFloat(s.marginBottom);
      counted.set(sib, box.height);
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
    let remeasure = true;
    let chrome = 0;
    let destroyed = false;
    // Counted siblings and their measured heights; a height change (e.g. footer reflow) remeasures.
    const counted = new Map<Element, number>();
    const ro = new ResizeObserver(entries => {
      if (entries.some(e => Math.abs(e.target.getBoundingClientRect().height - (counted.get(e.target) ?? -1)) > 0.5)) {
        scheduleMeasure();
      }
    });

    const apply = () => {
      frame = 0;
      if (vv.scale > 1.01) return;
      if (remeasure) {
        chrome = chromeBelow(host, counted);
        remeasure = false;
        ro.disconnect();
        counted.forEach((_, el) => ro.observe(el));
      }
      const top = host.getBoundingClientRect().top;
      const height = vv.offsetTop + vv.height - top - Math.max(BOTTOM_GAP_PX, chrome);
      host.style.height = `${Math.max(MIN_HEIGHT_PX, Math.floor(height))}px`;
    };
    // One rAF per burst of events; scroll only re-reads the host top.
    const schedule = () => {
      if (!frame) frame = requestAnimationFrame(apply);
    };
    const scheduleMeasure = () => {
      remeasure = true;
      schedule();
    };

    vv.addEventListener('resize', scheduleMeasure);
    vv.addEventListener('scroll', schedule);
    window.addEventListener('scroll', schedule, { passive: true });
    window.addEventListener('orientationchange', scheduleMeasure);
    afterNextRender(scheduleMeasure);
    document.fonts?.ready.then(() => !destroyed && scheduleMeasure());

    inject(DestroyRef).onDestroy(() => {
      destroyed = true;
      ro.disconnect();
      vv.removeEventListener('resize', scheduleMeasure);
      vv.removeEventListener('scroll', schedule);
      window.removeEventListener('scroll', schedule);
      window.removeEventListener('orientationchange', scheduleMeasure);
      if (frame) cancelAnimationFrame(frame);
    });
  }
}
