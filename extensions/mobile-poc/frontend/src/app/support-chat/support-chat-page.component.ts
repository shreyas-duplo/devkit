import { Location } from '@angular/common';
import {
  afterNextRender, ChangeDetectionStrategy, Component, computed, DestroyRef, effect, ElementRef, inject, Injector, signal,
  untracked, viewChild,
} from '@angular/core';
import { takeUntilDestroyed, toSignal } from '@angular/core/rxjs-interop';
import { ActivatedRoute, NavigationEnd, Router } from '@angular/router';
import { distinctUntilChanged, filter, map, of, startWith, switchMap } from 'rxjs';
import { FitVisibleHeightDirective } from '../shared/fit-visible-height.directive';
import { ComposerSend } from './chat-composer.component';
import { ChatStore } from './chat-store.service';
import { TicketChatComponent } from './ticket-chat.component';
import { FROM_LIST_KEY, FROM_LIST_STATE, TicketListComponent } from './ticket-list.component';

const MEDIUM_PX = 600; // $mp-medium

@Component({
  selector: 'mp-support-chat-page',
  imports: [TicketListComponent, TicketChatComponent],
  templateUrl: './support-chat-page.component.html',
  styleUrl: './support-chat-page.component.scss',
  providers: [ChatStore],
  hostDirectives: [FitVisibleHeightDirective],
  host: { '[class.has-ticket]': 'shownId() !== null' },
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class SupportChatPageComponent {
  protected readonly store = inject(ChatStore);
  private readonly router = inject(Router);
  private readonly route = inject(ActivatedRoute);
  private readonly location = inject(Location);
  private readonly injector = inject(Injector);

  private readonly list = viewChild.required(TicketListComponent);
  private readonly chat = viewChild.required(TicketChatComponent);

  /** Child route param: a ticket id, `'new'` for a draft, or null on the list. */
  private readonly ticketId = toSignal(
    this.router.events.pipe(
      filter(e => e instanceof NavigationEnd),
      startWith(null),
      map(() => this.route.firstChild),
      distinctUntilChanged(),
      switchMap(child => child
        ? child.paramMap.pipe(map(p => p.get('ticketId') ?? (child.routeConfig?.path === 'new' ? 'new' : null)))
        : of(null)),
    ),
    { initialValue: null },
  );

  protected readonly wide = signal(false);
  protected readonly createdId = signal<string | null>(null);
  protected readonly isDraft = computed(() => this.ticketId() === 'new');
  protected readonly ticket = computed(() => {
    const id = this.ticketId();
    return id && id !== 'new' ? this.store.ticket(id) ?? null : null;
  });
  /** What the chat pane shows: a ticket id, `'new'`, or null (unknown ids count as null). */
  protected readonly shownId = computed(() => (this.isDraft() ? 'new' : this.ticket()?.id ?? null));
  protected readonly pending = computed(() => {
    const id = this.ticket()?.id;
    return !!id && this.store.pendingIds().has(id);
  });

  private openedFromList = false;

  constructor() {
    const host = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;
    const ro = new ResizeObserver(([entry]) => this.wide.set(entry.contentRect.width >= MEDIUM_PX));
    ro.observe(host);
    // Seed before first paint so the back button doesn't flash on wide screens.
    afterNextRender({
      earlyRead: () => host.getBoundingClientRect().width >= MEDIUM_PX,
      write: wide => this.wide.set(wide),
    });
    inject(DestroyRef).onDestroy(() => ro.disconnect());

    this.router.events.pipe(filter(e => e instanceof NavigationEnd), takeUntilDestroyed()).subscribe(() => {
      const state = this.router.lastSuccessfulNavigation()?.extras.state;
      this.openedFromList = state?.[FROM_LIST_KEY] === true;
    });

    let prev: string | null | undefined;
    effect(() => {
      const shown = this.shownId();
      const from = prev;
      prev = shown;
      if (from === undefined || from === shown) return;
      const wide = untracked(this.wide);
      untracked(() => afterNextRender(() => this.moveFocus(from, shown, wide), { injector: this.injector }));
    });
  }

  protected back(): void {
    if (this.openedFromList) this.location.back();
    else this.router.navigate(['.'], { relativeTo: this.route, replaceUrl: true });
  }

  protected send(e: ComposerSend): void {
    const shown = this.shownId();
    if (!shown) return;
    const id = this.store.send(shown, e.text, e.attachments);
    if (id && shown === 'new') {
      this.createdId.set(id);
      const state = this.openedFromList ? FROM_LIST_STATE : undefined;
      this.router.navigate([id], { relativeTo: this.route, replaceUrl: true, state });
    }
  }

  private moveFocus(from: string | null, to: string | null, wide: boolean): void {
    if (to === 'new') this.chat().focusComposer();
    else if (to === null) {
      if (from) this.list().focusRow(from);
    }
    // A draft that just became a ticket keeps focus in the textarea; wide keeps it on the row.
    else if (from !== 'new' && !wide) this.chat().focusHeading();
  }
}
