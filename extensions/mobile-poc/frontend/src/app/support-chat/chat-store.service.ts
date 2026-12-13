import { DestroyRef, Injectable, computed, inject, signal } from '@angular/core';
import { Attachment, ChatMessage, Ticket } from './chat.models';
import { pickReply } from './reply-picker';
import { seedTickets } from './seed-tickets';

let seq = 0;
const nextId = (p: string) => `${p}${++seq}`;

export function titleFrom(text: string): string {
  const t = text.trim();
  return t.length <= 40 ? t : t.slice(0, 40).trimEnd() + '…';
}

@Injectable()
export class ChatStore {
  readonly REPLY_DELAY_MS = 1000;

  private readonly all = signal<Ticket[]>(seedTickets(Date.now()));
  readonly tickets = computed(() => [...this.all()].sort((a, b) => b.updatedAt - a.updatedAt));
  private readonly pending = signal<ReadonlySet<string>>(new Set());
  readonly pendingIds = this.pending.asReadonly();
  private readonly timers = new Set<ReturnType<typeof setTimeout>>();

  constructor() {
    inject(DestroyRef).onDestroy(() => this.timers.forEach(clearTimeout));
  }

  ticket(id: string): Ticket | undefined {
    return this.all().find(t => t.id === id);
  }

  send(ticketId: string, text: string, attachments: Attachment[]): string | null {
    if (!text.trim() && attachments.length === 0) return null;
    const now = Date.now();
    let id = ticketId;
    if (ticketId === 'new') {
      id = nextId('t');
      this.all.update(l => [...l, { id, title: titleFrom(text) || attachments[0].name, status: 'open', messages: [], updatedAt: now }]);
    } else if (!this.ticket(id) || this.pending().has(id)) {
      return null;
    }
    this.append(id, { id: nextId('m'), role: 'user', text, attachments, at: now });
    this.pending.update(s => new Set(s).add(id));
    const timer = setTimeout(() => {
      this.timers.delete(timer);
      this.append(id, { id: nextId('m'), role: 'assistant', text: pickReply(text), attachments: [], at: Date.now() });
      this.pending.update(s => { const n = new Set(s); n.delete(id); return n; });
    }, this.REPLY_DELAY_MS);
    this.timers.add(timer);
    return id;
  }

  private append(id: string, m: ChatMessage): void {
    this.all.update(l => l.map(t => t.id === id ? { ...t, messages: [...t.messages, m], updatedAt: m.at } : t));
  }
}
