import {
  afterNextRender, ChangeDetectionStrategy, Component, computed, effect, ElementRef, inject, Injector, input, linkedSignal,
  output, untracked, viewChild,
} from '@angular/core';
import { MatIconModule } from '@angular/material/icon';
import { RouterLink } from '@angular/router';
import { ChatComposerComponent, ComposerSend, formatSize } from './chat-composer.component';
import { ChatMessage, Ticket } from './chat.models';
import { MessageTextComponent } from './message-text.component';

@Component({
  selector: 'mp-ticket-chat',
  imports: [MatIconModule, RouterLink, MessageTextComponent, ChatComposerComponent],
  templateUrl: './ticket-chat.component.html',
  styleUrl: './ticket-chat.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class TicketChatComponent {
  readonly ticket = input<Ticket | null>(null);
  readonly draft = input(false);
  readonly pending = input(false);
  readonly narrow = input(false);
  /** Ticket just created from the draft; it keeps the composer state. */
  readonly createdId = input<string | null>(null);
  readonly back = output<void>();
  readonly send = output<ComposerSend>();

  protected readonly formatSize = formatSize;
  protected readonly clock = (at: number) => new Date(at).toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit' });
  protected readonly iso = (at: number) => new Date(at).toISOString();

  private readonly injector = inject(Injector);
  private readonly heading = viewChild<ElementRef<HTMLElement>>('heading');
  private readonly list = viewChild<ElementRef<HTMLElement>>('list');
  private readonly composer = viewChild(ChatComposerComponent);

  private readonly lastReply = computed(() => {
    const m = this.ticket()?.messages.at(-1);
    return m?.role === 'assistant' ? m : null;
  });
  // Only a reply that arrives while this ticket is open is announced; switching tickets clears it.
  protected readonly announcement = linkedSignal<{ id: string | undefined; reply: ChatMessage | null }, string>({
    source: () => ({ id: this.ticket()?.id, reply: this.lastReply() }),
    computation: (src, prev) =>
      prev && prev.source.id === src.id && src.reply && src.reply !== prev.source.reply ? src.reply.text.replace(/```/g, '') : '',
  });

  constructor() {
    // Switching tickets clears the composer, except when the draft becomes its own new ticket.
    let shown: string | null | undefined;
    let kept: string | null = null;
    effect(() => {
      const next = this.draft() ? 'new' : this.ticket()?.id ?? null;
      const from = shown;
      shown = next;
      if (from === undefined || from === next) return;
      const created = untracked(this.createdId);
      if (from === 'new' && next === created && created !== kept) {
        kept = created; // only once: a later draft opening this ticket still resets
        return;
      }
      untracked(() => this.composer()?.reset());
    });
    effect(() => {
      this.ticket()?.id;
      this.ticket()?.messages.length;
      this.pending();
      untracked(() => afterNextRender(() => this.pinToBottom(), { injector: this.injector }));
    });
    // Re-pin when the composer grows or the keyboard resizes the pane.
    effect(onCleanup => {
      const el = this.list()?.nativeElement;
      if (!el) return;
      const ro = new ResizeObserver(() => this.pinToBottom());
      ro.observe(el);
      onCleanup(() => ro.disconnect());
    });
  }

  focusHeading(): void {
    this.heading()?.nativeElement.focus();
  }

  focusComposer(): void {
    this.composer()?.focus();
  }

  private pinToBottom(): void {
    const el = this.list()?.nativeElement;
    if (el) el.scrollTop = el.scrollHeight;
  }
}
