import { ChatMessage, Ticket } from './chat.models';

const MIN = 60_000;
const HOUR = 60 * MIN;
const DAY = 24 * HOUR;

function msg(id: string, role: ChatMessage['role'], text: string, at: number): ChatMessage {
  return { id, role, text, attachments: [], at };
}

export function seedTickets(now: number): Ticket[] {
  return [
    {
      id: 'seed-checkout', title: 'Checkout API is slow', status: 'open', updatedAt: now - 2 * MIN,
      messages: [
        msg('seed-checkout-1', 'user', 'Checkout API latency has been high since this morning.', now - 3 * MIN),
        msg('seed-checkout-2', 'assistant', 'p95 latency is 840 ms against a 300 ms baseline, and p50 is 410 ms. Which region are you seeing it in?', now - 2 * MIN),
      ],
    },
    {
      id: 'seed-auth', title: "Can't sign in to Auth", status: 'resolved', updatedAt: now - HOUR,
      messages: [
        msg('seed-auth-1', 'user', "I can't sign in, it says my token expired.", now - HOUR - 3 * MIN),
        msg('seed-auth-2', 'assistant', 'Try these steps:\n- Clear the session cookie\n- Sign out of all tabs\n- Request a new token\n- Sign in again', now - HOUR - 2 * MIN),
        msg('seed-auth-3', 'user', 'Thanks, that fixed it', now - HOUR),
      ],
    },
    {
      id: 'seed-search', title: 'Search error rate spike', status: 'resolved', updatedAt: now - 3 * DAY,
      messages: [
        msg('seed-search-1', 'user', 'Search error rate spiked after the last release.', now - 3 * DAY - 2 * MIN),
        msg('seed-search-2', 'assistant', 'Roll back with:\n```\nkubectl rollout undo deployment/search-api --namespace production --to-revision=17 && kubectl rollout status deployment/search-api --namespace production --timeout=300s\n```', now - 3 * DAY),
      ],
    },
  ];
}
