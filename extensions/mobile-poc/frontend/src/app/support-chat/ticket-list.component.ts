import { ChangeDetectionStrategy, Component, computed, ElementRef, input, viewChild, viewChildren } from '@angular/core';
import { RouterLink } from '@angular/router';
import { Ticket } from './chat.models';

/** Router state on list links; the page reads it to decide how Back behaves. */
export const FROM_LIST_KEY = 'mpFromList';
export const FROM_LIST_STATE = { [FROM_LIST_KEY]: true };

const MIN = 60_000;
const HOUR = 60 * MIN;
const DAY = 24 * HOUR;

export function relativeTime(at: number, now: number): string {
  const ago = now - at;
  if (ago < MIN) return 'now';
  if (ago < HOUR) return `${Math.floor(ago / MIN)}m`;
  if (ago < DAY) return `${Math.floor(ago / HOUR)}h`;
  return new Date(at).toLocaleDateString('en-US', { weekday: 'short' });
}

function preview(t: Ticket): string {
  const last = t.messages.at(-1);
  if (!last) return '';
  const text = last.text.replace(/```/g, '').replace(/\s+/g, ' ').trim();
  return text || last.attachments.map(a => a.name).join(', ');
}

@Component({
  selector: 'mp-ticket-list',
  imports: [RouterLink],
  templateUrl: './ticket-list.component.html',
  styleUrl: './ticket-list.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class TicketListComponent {
  readonly tickets = input.required<Ticket[]>();
  readonly selectedId = input<string | null>(null);
  readonly wide = input(false);

  protected readonly fromList = FROM_LIST_STATE;
  protected readonly rows = computed(() => {
    const now = Date.now();
    return this.tickets().map(t => ({
      id: t.id,
      title: t.title,
      open: t.status === 'open',
      preview: preview(t),
      time: relativeTime(t.updatedAt, now),
      iso: new Date(t.updatedAt).toISOString(),
    }));
  });

  private readonly rowLinks = viewChildren<ElementRef<HTMLAnchorElement>>('row');
  private readonly newLink = viewChild.required<ElementRef<HTMLAnchorElement>>('newLink');

  /** Focuses the row for `id`, or the New ticket link when there is no such row. */
  focusRow(id: string): void {
    const row = this.rowLinks().find(r => r.nativeElement.dataset['id'] === id);
    (row ?? this.newLink()).nativeElement.focus();
  }
}
