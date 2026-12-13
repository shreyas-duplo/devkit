const LATENCY = 'p95 latency is 840 ms against a 300 ms baseline, and p50 is 410 ms. Most of the extra time is in the database call. Want me to compare it with the previous release?';
const ERRORS = 'Likely causes:\n- A bad deploy introduced a regression\n- A downstream dependency is failing\n- Connection pool exhaustion\n- An expired credential or certificate';
const DEPLOY = 'You can roll back to the previous revision with:\n```\nkubectl rollout undo deployment/checkout-api --namespace production --to-revision=42 && kubectl rollout status deployment/checkout-api --namespace production --timeout=300s\n```';
const AUTH = 'Try these steps:\n- Clear the session cookie and sign in again\n- Check that the token has not expired\n- Confirm your account is active in the tenant\n- Request a new token if it still fails';
const FALLBACK = 'Which service is affected, and when did it start?';

const RULES: { keywords: string[]; reply: string }[] = [
  { keywords: ['slow', 'latency', 'timeout'], reply: LATENCY },
  { keywords: ['error', '500', 'fail'], reply: ERRORS },
  { keywords: ['deploy', 'rollback', 'release'], reply: DEPLOY },
  { keywords: ['login', 'sign in', 'auth', 'token'], reply: AUTH },
];

export function pickReply(text: string): string {
  const t = text.toLowerCase();
  return RULES.find(r => r.keywords.some(k => t.includes(k)))?.reply ?? FALLBACK;
}
