# Mobile POC Agent: detailed design

Companion to [the product design](2026-12-13-mobile-poc-agent-design.md), which holds the intent, goals,
decisions made with the user, and testing layers. This document is the technical design a builder plans from.
Where the two disagree, the product design wins on *what*; this one wins on *how*.

Revision 2: reviewed by three reviewers (platform, mobile/a11y, scope). Their findings are folded in; §17
lists what changed and why.

## 1. Summary

| | |
|---|---|
| Repo | `~/develop/duploai-mobile-poc` (devkit clone, `upstream` = devkit, no `origin`) |
| Agent folder | `extensions/mobile-poc/` |
| Agent id / name | `com.duplocloud.mobile-poc` / "Mobile POC" |
| Federation remote | `duploExtensionMobilePoc`, exposes `./Extension` |
| Menu | Two top-level items, "Health check" and "Support chat". No root `agent` field (Marketplace lists it under "Other") |
| Backend | Stub, no-provision resource, never called by the UI |
| Frontend | Angular 22 standalone + signals + OnPush, template-driven forms, `ng-common-lib` 0.8.0, `ngx-echarts` |
| Data | All in the browser. Seeded chart generator; in-memory chat store |

## 2. Build order (prove the risky parts first)

Each step gates the next; a failure in an early step makes later work wasted.

| Step | What | Who | Done when |
|---|---|---|---|
| 1 | Placeholder remote: manifest, stub backend, both routes and menus, each page a heading only | builder | Agent registers; both menu items navigate and highlight on desktop |
| 2 | Real phone reaches the local portal and signs in (§12.3) | builder sets up, user taps | Signed in on an iPhone and an Android phone |
| 3 | Shell check at phone width: menu reachable, header, sideways scroll | user on phones + builder in emulation | Rows S1–S4 of §13 filled in |
| 4 | Chat height + keyboard spike: chat host with the §8.7 directive, a dummy list and a bare textarea | builder builds, user tests on both phones | Composer stays visible with the keyboard up, or the failure is recorded as a finding |
| 5 | Health check page | builder | §13 rows for Health check pass in emulation |
| 6 | Support chat page | builder | §13 rows for chat pass in emulation |
| 7 | Full emulation pass, then the user's real-phone checklist | both | §13 filled in; README Findings written |

## 3. File layout

Scaffolded from `.claude/skills/duplo-extension-dev/templates/helloworld`. Files not listed are kept from the
template unchanged.

```
extensions/mobile-poc/
├── manifest.json
├── README.md                         # what, build/install, phone access, checklist, Findings (§13)
├── docs/screenshots/
├── backend/
│   ├── Duplo.Extension.MobilePoc.csproj
│   ├── MobilePocStub.cs              # entity, spec, result, hooks, service (IsProvisioningNeeded => false)
│   └── MobilePocStubController.cs
└── frontend/
    ├── federation.config.js          # REMOTE_NAME = 'duploExtensionMobilePoc'
    ├── package.json                  # + test devDependencies (§12.1)
    ├── angular.json                  # + test target
    ├── karma.conf.js, tsconfig.spec.json, src/test.ts   # copied from issue-reporter
    ├── tsconfig.app.json             # + "exclude": ["src/**/*.spec.ts"]
    └── src/app/
        ├── extension.routes.ts
        ├── page-match.ts             # canMatch by route data subType
        ├── shared/
        │   ├── _g-structure.scss     # from template
        │   ├── _layout.scss          # container-query mixin
        │   └── fit-visible-height.directive.ts
        ├── health-check/
        │   ├── health-check-page.component.{ts,html,scss}
        │   ├── health-form.model.ts
        │   ├── at-least-one.directive.ts     # NG_VALIDATORS on the metrics ngModelGroup
        │   ├── echarts-setup.ts
        │   ├── metric-series.ts + .spec.ts
        │   └── metric-chart-options.ts
        └── support-chat/
            ├── support-chat-page.component.{ts,html,scss}
            ├── ticket-list.component.{ts,html,scss}
            ├── ticket-chat.component.{ts,html,scss}
            ├── message-text.component.ts     # renders plain text, ``` code blocks, "- " bullets
            ├── chat-composer.component.{ts,html,scss}
            ├── chat-store.service.ts
            ├── chat.models.ts
            ├── seed-tickets.ts
            └── reply-picker.ts + .spec.ts
```

Removed from the template: `add/`, `list/`, `view/`, `setup/`, `hello.service.ts`, `settings.service.ts`,
`shared/lifecycle-rail.*`, `shared/status-badge.*`, `shared/detail-page.scss`, `skills/`.

## 4. Manifest

```jsonc
{
  "manifestVersion": "1.0",
  "id": "com.duplocloud.mobile-poc",
  "name": "Mobile POC",
  "version": "0.1.0",
  "sdkVersion": "REPLACED_BY_SKILL_FROM_sdk-version_ENDPOINT",
  "backend": {
    "assemblyDir": "com.duplocloud.mobile-poc/0.1.0/backend",
    "entryAssembly": "Duplo.Extension.MobilePoc.dll"
  },
  "resources": [{
    "ticketOriginType": "MobilePocStub",
    "restSegment": "extensions/mobile-poc-stubs",
    "subType": "mobile-poc-stub",
    "archetype": "typed",
    "entityType": "Duplo.Extension.MobilePoc.MobilePocStub",
    "specType": "Duplo.Extension.MobilePoc.MobilePocStubSpec",
    "resultType": "Duplo.Extension.MobilePoc.MobilePocStubResult",
    "hooksType": "Duplo.Extension.MobilePoc.MobilePocStubHooks",
    "serviceType": "Duplo.Extension.MobilePoc.MobilePocStubService"
  }],
  "frontend": {
    "remote": {
      "remoteName": "duploExtensionMobilePoc",
      "remoteEntry": "/v1/aiservicedesk/extensions/com.duplocloud.mobile-poc/fe/remoteEntry.json",
      "exposedModule": "./Extension",
      "type": "module"
    },
    "menus": [
      { "id": "com.duplocloud.mobile-poc-health-check", "title": "Health check", "type": "item",
        "matIcon": "chart-line", "relativeUrl": "extensions/mobile-poc-health-check", "order": 40 },
      { "id": "com.duplocloud.mobile-poc-support-chat", "title": "Support chat", "type": "item",
        "matIcon": "message-text-outline", "relativeUrl": "extensions/mobile-poc-support-chat", "order": 41 }
    ],
    "routes": [
      { "path": "extensions/mobile-poc-health-check", "subType": "health-check" },
      { "path": "extensions/mobile-poc-support-chat", "subType": "support-chat" }
    ]
  }
}
```

- Each menu `relativeUrl` equals a `routes[].path`: `build-extension.sh` (lines ~150–155) and
  `reference/00-naming.md` require it. Nested `relativeUrl`s would work at runtime but fail this build gate.
- Routes carry a `subType` and no `resourceType`; the host passes both into route `data`
  (`extension-route-registrar.ts`), and the remote picks the page from it (§6).
- No `skills`, no `skillMappings`, no `frontend.setup`. Typed resources without skills already register
  (passthrough-configmap, worker samples, issue-reporter), and `04-hooks.md` says no-provision has none.
- Icons exist in the host's `mdi.svg`: `chart-line`, `message-text-outline`, `robot-outline`, `paperclip`, `send`.

## 5. Backend stub

The template's `HelloWorld` resource renamed to `MobilePocStub` in namespace `Duplo.Extension.MobilePoc`:

- Spec and result each keep one optional string property; nothing reads them.
- `MobilePocStubService` (derives from `ResourceServiceBase`) overrides `IsProvisioningNeeded` to return
  `false`. The hooks class (`DefaultEntityHooks`) stays empty; it has no such member.
- Controller keeps the template's base class and route, pointed at `extensions/mobile-poc-stubs`;
  `[BsonCollection]` keeps the `extension_…` prefix the build checks for.
- No tests for it.

## 6. Frontend routes

```ts
// page-match.ts
export const pageIs = (subType: string): CanMatchFn => (_r, _s, snapshot) => snapshot.data['subType'] === subType;

// extension.routes.ts
export const Extension: Routes = [
  {
    path: '',
    canMatch: [pageIs('health-check')],
    providers: [provideEchartsCore({ echarts: () => import('./health-check/echarts-setup').then(m => m.echarts) })],
    loadComponent: () => import('./health-check/health-check-page.component').then(m => m.HealthCheckPageComponent),
  },
  {
    path: '',
    canMatch: [pageIs('support-chat')],
    loadComponent: () => import('./support-chat/support-chat-page.component').then(m => m.SupportChatPageComponent),
    children: [
      { path: '', children: [] },
      { path: 'new', children: [] },
      { path: ':ticketId', children: [] },
    ],
  },
];
```

- The canMatch snapshot carries inherited route data (Angular router; issue-reporter's `setup-mount.ts` reads
  `data.scope` the same way).
- `echarts-setup.ts`: `echarts/core` with `LineChart`, `BarChart`, `GridComponent`, `TooltipComponent`,
  `LegendComponent`, `AriaComponent`, `CanvasRenderer`. `echarts` is not federation-shared (only `ngx-echarts`
  is), so the remote bundles its own copy; tree-shaking keeps that chunk small on phones. The host provides
  ngx-echarts config per module, not at root, so the route provides it.
- Support chat stays mounted across `''`, `new` and `:ticketId`. It reads the child's `ticketId` with
  `toSignal(route.firstChild.paramMap)` (re-subscribed on child change), never a one-time snapshot.

## 7. Layout system

### 7.1 Breakpoints: mobile-first, Material 3 size classes, on the available width

Standards this follows:

| Standard | Rule | How it's applied |
|---|---|---|
| Mobile-first | Base styles are the narrowest layout; wider layouts are added with `min-width` queries | All component CSS starts at the one-column layout; two-column rules sit inside `@container mp (min-width: …)` |
| Material 3 window size classes | Compact < 600, Medium 600–839, Expanded ≥ 840 (dp ≈ CSS px), measured on the **space the app has**, not the device | The same three classes, measured on the page's own content width with a container query |
| Material 3 height classes | Compact height < 480 | Short-screen rule in §7.2 |
| Apple HIG size classes | Compact vs Regular width, assigned by available space | Compact ↔ M3 Compact; Regular ↔ M3 Medium/Expanded |
| Component vs page layout | Page ("macro") layout from the viewport, component ("micro") layout from its container | The portal owns the macro layout (rail, header); our pages are components inside it, so they use container queries |
| WCAG 2.2 SC 1.4.10 Reflow | Works at 320 CSS px wide with no two-way scrolling | 320 px viewport added to emulation; layouts budgeted against the content width left at 320 px |

The portal's rail takes 46 or 195 px and the content area has 1.5rem side padding, so the viewport width
doesn't say how much room the page has. Each page host is a named size container; layout rules live on an
inner wrapper (a container can't query itself):

```scss
// shared/_layout.scss
$mp-medium: 600px;
$mp-expanded: 840px;
@mixin medium-up { @container mp (min-width: #{$mp-medium}) { @content; } }
@mixin expanded-up { @container mp (min-width: #{$mp-expanded}) { @content; } }

// each page
:host { display: block; container: mp / inline-size; }
.page { /* compact: one column */ @include medium-up { /* two columns */ } @include expanded-up { /* wider side pane */ } }
```

| Class (content width) | Health check | Support chat |
|---|---|---|
| Compact (< 600 px) | One column: form, then charts | List **or** chat (list/detail) |
| Medium (600–839 px) | Form 280 px + charts | List 240 px + chat |
| Expanded (≥ 840 px) | Form 320 px + charts | List 300 px + chat |

- Compact layouts are budgeted against **272 px** of content (a 320 px viewport minus the portal's padding).
- "Narrow" and "wide" elsewhere in this document mean Compact and Medium-or-Expanded.
- Component styles `@use '../shared/g-structure' as *;` and `@use '../shared/layout' as *;` (relative paths;
  the template has no `includePaths`).
- Support: container queries need Safari 16+ / Chrome 105+; fine for this POC.

### 7.2 Short screens (Material compact height, landscape phones)

A landscape phone (e.g. 844 × 390) is Medium or Expanded in width but Compact in height (< 480 px).
`@media (max-height: 479px)`: chat header padding shrinks to a single 40 px row, and the composer's textarea
caps at 2 lines. Health check is unaffected (it scrolls normally).

### 7.3 Stays inside the host

No `ViewEncapsulation.None`, no rules on `html`/`body`, no `position: fixed`, no scroll locking. Measuring
`window.visualViewport` and the host's own rect (§8.7) is read-only and allowed.

## 8. Support chat page

### 8.1 Models (`chat.models.ts`)

```ts
type TicketStatus = 'open' | 'resolved';
interface Attachment { name: string; sizeBytes: number; }
interface ChatMessage { id: string; role: 'user' | 'assistant'; text: string; attachments: Attachment[]; at: number; }
interface Ticket { id: string; title: string; status: TicketStatus; messages: ChatMessage[]; updatedAt: number; }
```

`message-text.component` renders `text` as plain text plus two formats: fenced code blocks (```` ``` ````)
and lines starting with `- `. Built from DOM nodes / template, never `innerHTML`.

### 8.2 Store (`chat-store.service.ts`)

Provided on the support-chat page component; lives with the page, resets on reload.

- `tickets = signal<Ticket[]>(seedTickets(Date.now()))`; `sorted = computed(...)` by `updatedAt` desc.
- `pendingIds = signal<ReadonlySet<string>>(new Set())`; every change sets a **new** `Set`.
- `send(ticketId | 'new', text, attachments): string` returns the ticket id:
  - For `'new'`: creates an `open` ticket titled with the first 40 characters of `text` (plus "…" if cut)
    and adds it to the list. A draft never appears in the list before its first message.
  - Appends the user message, marks pending, and after a fixed `REPLY_DELAY_MS = 1000` appends
    `pickReply(text)` and clears pending. Timers are cleared in `DestroyRef.onDestroy`.
- Sending is disabled while that ticket has a pending reply.

### 8.3 Seed tickets (`seed-tickets.ts`)

| Title | Status | Updated | Conversation |
|---|---|---|---|
| Checkout API is slow | Open | 2 min ago | latency question → reply with numbers and a question back |
| Can't sign in to Auth | Resolved | 1 h ago | expired token → reply with a bulleted list of steps → "Thanks, that fixed it" |
| Search error rate spike | Resolved | Mon | error spike → reply with a code block (a long `kubectl rollout undo` command) |

### 8.4 Reply picker (`reply-picker.ts`, pure)

`pickReply(text: string): string`: lower-cases; first matching rule wins.

| Keywords | Reply |
|---|---|
| `slow`, `latency`, `timeout` | latency numbers, offer to compare releases |
| `error`, `500`, `fail` | bulleted list of likely causes |
| `deploy`, `rollback`, `release` | short text + fenced code block with a long one-line command (tests sideways scroll) |
| `login`, `sign in`, `auth`, `token` | bulleted steps |
| none | fallback: asks which service and when it started |

### 8.5 List / detail shell (`support-chat-page`)

```
narrow, list            narrow, ticket open        wide
┌──────────────────┐    ┌──────────────────┐      ┌────────────┬────────────────────┐
│ Support chat [+] │    │ ‹ Checkout… Open │      │ Support [+]│ Checkout… Open     │
│ ticket row       │    │ messages…        │      │ row (sel.) │ messages…          │
│ ticket row       │    │                  │      │ row        │                    │
│ ticket row       │    │ [ composer     ] │      │ row        │ [ composer       ] │
└──────────────────┘    └──────────────────┘      └────────────┴────────────────────┘
```

- `.page` is a grid filling the host's height (§8.7). Narrow: one column; a `has-ticket` class (set when the
  child route is `new` or `:ticketId`) shows the chat pane and hides the list, otherwise the reverse. Wide:
  `grid-template-columns: 240px 1fr` (Medium) or `300px 1fr` (Expanded), both visible.
- **New ticket** button (`+`, text label when wide, `aria-label` when narrow) navigates to `new`.
- Wide with no ticket, or an unknown `ticketId`: chat pane shows "Pick a ticket or start a new one."
- **Rows** are `<a [routerLink]>`, at least 56 px tall: title (ellipsis), status pill, one-line preview, relative
  time ("2m", "1h", "Mon"). Selected row: tinted background, 2 px `$g-primary` left bar, `aria-current="page"`.
- **Back** ("‹", `aria-label="Back to tickets"`, 44 × 44 px, narrow only): if the ticket was opened from the
  list in this session, `Location.back()`; otherwise navigate to the list with `replaceUrl: true`. Browser
  Back then never returns to a ticket you just left.
- **Focus:**
  - Open a ticket when narrow: the chat heading (`<h2 tabindex="-1">`), not the textarea (that would raise
    the keyboard unasked).
  - Back: the row you came from.
  - Wide: focus stays on the row.
  - New ticket: the textarea.

### 8.6 Chat pane (`ticket-chat`)

**Header:** back arrow (narrow only), title `<h2>` (ellipsis), status pill. Open = `color-mix($g-warning 15%)`
with `$g-warning-text`; Resolved = `color-mix($g-success 15%)` with `$g-success-text`.

**Message list** (the only scroll container):

- `overflow-y: auto; overscroll-behavior: contain; tabindex="0"`, `aria-label="Messages"`. No `aria-live` on
  it (switching tickets would read out a whole conversation).
- New replies are announced through a visually hidden `role="status"` element that holds only the latest reply.
- Assistant: 24 px round avatar (`$g-primary` fill, `mat-icon svgIcon="robot-outline"` in `$g-on-primary`) +
  text on the page background, max 85% width.
- User: right-aligned bubble, `color-mix($g-primary 10%)` fill, `$g-headings` text, `border-radius: 1.25rem`,
  max 80% width. Attachment chips under the text.
- Code block: `$g-code-surface`, `$g-mono`, `white-space: pre`, `overflow-x: auto`, `tabindex="0"`. Message
  containers have `min-width: 0`; long words and URLs use `overflow-wrap: anywhere`.
- Pending: assistant row with "Thinking" + three dots (static under reduced motion).
- Scrolling: opening a ticket, sending, and a new reply all scroll to the bottom. A `ResizeObserver` on the
  list re-pins to the bottom when the composer grows or the keyboard resizes the pane.

**Composer** (`chat-composer`):

- Rounded card (`border-radius: 1.25rem`, `$g-input-bg`, `$g-border`): paper-clip button left, auto-growing
  `<textarea>` (1 line up to `min(5 lines, 30% of the chat height)`, then scrolls; 2 lines on short screens),
  round send button right (`$g-primary` fill, `$g-on-primary` icon). Both buttons 44 × 44 px.
- `font-size: 16px` on the textarea so iOS doesn't zoom on focus.
- Send button has `(mousedown)="$event.preventDefault()"` so tapping it doesn't blur the textarea (the iOS
  keyboard would close and reopen).
- Keys, checked on each keydown:
  - Ignore Enter while composing (`event.isComposing || event.keyCode === 229`).
  - Ctrl/Cmd+Enter always sends.
  - `matchMedia('(pointer: coarse)')` true: Enter adds a new line; only the send button (or Ctrl/Cmd+Enter)
    sends. Otherwise Enter sends and Shift+Enter adds a new line.
  - Decided with the user: new line on touch devices (§15).
- Send disabled when text is blank and there's no attachment, or a reply is pending.
- Attach: hidden `<input type="file" multiple>`; chosen files show as removable chips (name + size, remove
  button padded to 44 px). On send they move into the message. Nothing is read or uploaded.
- After send: clear; keep focus in the textarea, so the keyboard stays up.

### 8.7 Fitting the visible height (`fit-visible-height.directive.ts`)

Goal: only the message list scrolls, and the composer sits on top of the keyboard, on iOS Safari and Android
Chrome (both default to resizing only the *visual* viewport when the keyboard opens; `dvh` doesn't change).
The portal's content area also has bottom padding and a footer, so a `calc(100dvh - navbar)` height alone
still leaves the document scrollable.

- **First paint:** CSS `height: calc(100dvh - var(--navbar-h) - 1.25rem)` on the host (HelpDesk's formula).
- **Then, always measured:** on `visualViewport` `resize` and `scroll`, `window` `scroll` and
  `orientationchange`, in one `requestAnimationFrame`, set the host's inline height to
  `(vv.offsetTop + vv.height) − host.getBoundingClientRect().top − 8px`, with a floor of 240 px.
- Skip updates while `vv.scale > 1.01` (pinch-zoom).
- Remove all listeners on destroy.
- This measures where the host actually is, so it accounts for the navbar scrolling away, iOS panning the
  visual viewport, the shell's footer and padding, and rotation.
- If the document still scrolls on focus and moves the composer, record it as a finding with screenshots.
  Note that `interactive-widget=resizes-content` in the portal's viewport meta would fix Android natively;
  that's a portal change and out of scope.

## 9. Health check page

### 9.1 Model

```ts
type Service = 'checkout' | 'auth' | 'search' | 'payments';
type Metric = 'cpu' | 'memory' | 'latency' | 'errors';
interface HealthForm {
  reportName: string;
  service: Service;
  metrics: Record<Metric, boolean>;
  style: 'line' | 'bar';
  compare: boolean;
}
```

Defaults: `reportName: ''`, `service: 'checkout'`, metrics `cpu` + `latency` on, `style: 'line'`, `compare: false`.
Labels: Checkout API, Auth, Search, Payments; CPU (%), Memory (%), Latency (p95, ms), Error rate (%).

### 9.2 Form markup

Template-driven (`ngForm` + `ngModel`), per `reference/14-forms-and-wizards.md`, inside a `%g-card`:

| Field | Markup |
|---|---|
| Report name | `<form-field>` + `<input class="form-control" name="reportName" required maxlength="60" validation-state validation-errors [customErrorMessage]="{ required: 'Enter a report name.' }">` |
| Service | `<form-field>` + `<ng-select [items]="services" bindLabel="label" bindValue="id" [clearable]="false" [searchable]="false">` (no keyboard for a 4-item list) |
| Metrics | `<fieldset ngModelGroup="metrics" #grp="ngModelGroup" mpAtLeastOne>` + `<legend>`; four `custom-control custom-checkbox`. Error rendered by hand: `@if (f.submitted && grp.invalid) { <div class="invalid-feedback d-block">Pick at least one metric.</div> }` |
| Chart style | `<fieldset>` + two `custom-control custom-radio`, `name="style"` |
| Compare | `custom-control custom-switch`, "Compare with previous week" |
| Submit | `<button type="submit" class="btn btn-primary">` "Show charts" (full width when narrow) |

- `mpAtLeastOne` (`at-least-one.directive.ts`) is an `NG_VALIDATORS` directive returning `{ atLeastOne: true }`
  when no checkbox in the group is on. `validation-errors` needs an `NgControl`, so it can't sit on the group.
- Checkbox, radio and switch labels get `min-height: 44px` with the control vertically centred, so the whole
  row is the tap target.

### 9.3 State and redraw

- `form = signal<HealthForm>(defaults)`, updated from `(ngModelChange)`; `valid = computed(...)`.
- `shown = signal(false)`, set `true` on the first valid submit.
- `charts = linkedSignal<ChartSpec[] | null>(...)`: recomputes from `form()` only while `valid()`; an invalid
  edit keeps the last good charts on screen and shows the field error.
- `buildCharts(form)` returns one `{ metric, title, summary, options }` per ticked metric, order CPU, Memory,
  Latency, Error rate. `summary` = "Min X, max Y, latest Z" for screen readers.

**On submit (valid):** set `shown`; then, after the next animation frame (the phone keyboard may be closing):
`heading.focus({ preventScroll: true })`, then `heading.scrollIntoView({ block: 'nearest', behavior })`
(`behavior: 'smooth'` unless reduced motion). The heading has `tabindex="-1"` and
`scroll-margin-top: calc(var(--navbar-h) + 1rem)`. On wide the heading is already visible, so `nearest` does
nothing; no JS width check needed.

### 9.4 Seeded data (`metric-series.ts`, pure)

```ts
seriesFor(service: Service, metric: Metric, week: 'this' | 'previous', endDate: Date): { day: string; value: number }[]
```

- 7 points, one per day, ending on `endDate`; `day` is a short weekday label ("Mon").
- Seed = FNV-1a hash of `${service}|${metric}|${week}`; PRNG = mulberry32. Same inputs → same values.
- Ranges: CPU 20–85 %, Memory 35–90 %, Latency 120–900 ms, Error rate 0.1–4 %. Rounded: % to 1 decimal, ms whole.

### 9.5 Chart options (`metric-chart-options.ts`, pure)

- Grid with small margins and `containLabel: true`; X axis weekday labels; Y axis named with the unit,
  `splitNumber: 3`.
- "This week" (`line`, `smooth: true`, or `bar`); "Previous week" when `compare` (dashed line, or a second bar
  series at reduced opacity). Legend only when `compare` is on.
- Tooltip `trigger: 'axis'`, `confine: true`.
- `aria: { enabled: true }`; each chart's wrapper also has `role="img"` and `aria-label` = title + summary.
- No colours in options. `theme = inject(EchartsThemeService).chartTheme()` is read once into a field and bound
  as `[theme]="theme()"` (it returns `null` in Light, which means the default palette).
- `animation: false` under reduced motion. Height 200 px narrow, 220 px wide. `[autoResize]="true"`.

### 9.6 Layout

```
compact (< 600 px content)           medium / expanded (≥ 600 px content)
┌──────────────────────────┐        ┌──────────┬──────────────────────────┐
│ Health check             │        │ form     │ Checkout weekly          │
│ [form card]              │        │ card     │ [CPU chart]              │
│ [Show charts]            │        │(280/320) │ [Latency chart]          │
│ Checkout weekly          │        │ sticky   │                          │
│ [CPU chart]              │        └──────────┴──────────────────────────┘
│ [Latency chart]          │
└──────────────────────────┘
```

- Wide: grid `280px 1fr` (Medium) or `320px 1fr` (Expanded), gap 24 px. The form card: `position: sticky; top: calc(var(--navbar-h) + 1rem);
  align-self: start; max-height: calc(100dvh - var(--navbar-h) - 2rem); overflow-y: auto`. Builder confirms
  once that the document (not a shell element) is the scroller; if a shell element scrolls, `top` becomes `1rem`.
- Charts heading = report name; under it the service and date range.
- Before the first submit: "Fill in the form and choose Show charts to see the last 7 days."

## 10. Theming

Every colour is a `$g-*` name; no hex, `rgb()`, or token definitions. Tints use
`color-mix(in srgb, $g-primary N%, transparent)`.

| Element | Token |
|---|---|
| Cards, list pane, chat pane | `$g-surface`, border `$g-border` |
| Text / headings / secondary | `$g-body` / `$g-headings` / `$g-secondary-text` |
| Inputs, composer | `$g-input-bg`, `$g-border` |
| Primary buttons, avatar, send | `$g-primary` fill, `$g-on-primary` content |
| Selected ticket row | `color-mix($g-primary 8%)` + 2 px `$g-primary` left bar |
| User bubble | `color-mix($g-primary 10%)`, text `$g-headings` |
| Code block | `$g-code-surface`, text `$g-body` |
| Status pills | warning / success tints + `$g-warning-text` / `$g-success-text` |
| Charts | `EchartsThemeService.chartTheme()` |

Check: `npm run build`, then `grep -rl duplo-theme-defaults dist` finds at least one file.

## 11. Accessibility

- Tap targets ≥ 44 × 44 px (checkbox/radio/switch rows, chip remove, back, send, attach); list rows ≥ 56 px.
- Every control labelled; checkbox and radio groups use `fieldset`/`legend`.
- Visible focus from the portal theme; never `outline: none` without a replacement.
- Focus rules for the chat panes in §8.5; for the charts heading in §9.3.
- Announcements: new replies via `role="status"` (§8.6); form errors via the library's error components.
- Keyboard-scrollable regions: the message list and code blocks have `tabindex="0"`.
- Charts: ECharts aria + `role="img"` wrapper with a text summary.
- Reduced motion: no smooth scrolling, no dots animation, no chart animation.

## 12. Testing

### 12.1 Unit specs (Karma; run before starting any dev server)

The template has no test setup. Copy issue-reporter's: the `@angular/build:karma` target in `angular.json`,
`karma.conf.js`, `src/test.ts`, `tsconfig.spec.json`, devDependencies `@types/jasmine`, `jasmine-core`,
`karma*`; add `"exclude": ["src/**/*.spec.ts"]` to `tsconfig.app.json`; regenerate `package-lock.json`
(the build runs `npm ci`).

- `metric-series.spec.ts`: deterministic; 7 points; values in range; `previous` differs from `this`.
- `reply-picker.spec.ts`: each rule matches; first rule wins; fallback.

Typecheck: `npx tsc --noEmit -p tsconfig.app.json`. No component specs.

### 12.2 Emulation (builder)

Playwright against `http://localhost:4210`, browser context with `hasTouch: true` and `isMobile: true` for
phone sizes (so `(pointer: coarse)` matches).

| Viewport | Theme | Screens |
|---|---|---|
| 320 × 568 | Light | Both pages, every state (WCAG reflow floor) |
| 360 × 740 | Light, Dark | Health check (empty, errors, charts, compare on); chat list; chat open with code block; composer with chips |
| 375 × 667 | Light | same |
| 844 × 390 (landscape) | Light | chat open; Health check with charts |
| 1440 × 900 | Light, Dark | Health check with charts; chat with ticket selected; no ticket selected |

On every screen:
- Screenshot to `docs/screenshots/`.
- No sideways scroll: `document.scrollingElement.scrollWidth <= clientWidth`.
- On chat screens, no page scroll: `document.scrollingElement.scrollHeight <= clientHeight`.
- axe-core (injected into the page) reports no serious or critical violations.

Emulation can't prove these, so they go to the real-phone pass: the on-screen keyboard, the dynamic toolbar,
scroll chaining and rubber-banding, true rotation, and swiping that starts on a chart.

### 12.3 Real phones (user taps; builder prepares)

1. Builder finds the Mac's LAN IP; user opens `http://<lan-ip>:4210` and signs in.
2. If sign-in fails, builder asks before starting an HTTPS tunnel (it exposes the local portal publicly).
3. README checklist, per phone (iPhone Safari, Android Chrome):
   - **Shell:** open the portal menu at portrait width; can you reach both items? Does anything scroll sideways?
     Can you reach the theme switch?
   - **Health check:** submit empty; fix the errors; submit (do you land on the charts?); toggle compare;
     switch to Bar; rotate to landscape and back (do the charts resize?); swipe up starting on a chart.
   - **Chat:** open a ticket; Back; scroll the list up, then tap the composer; type 6 lines; send with the
     keyboard up (does it stay up? is the composer still visible?); scroll the messages with the keyboard up
     (does the composer move?); attach a file; scroll a code block sideways (does the page move?); rotate to
     landscape with the keyboard up; New ticket and send.
   - **Screen reader** (VoiceOver / TalkBack, short pass): open a ticket, send, hear the reply, go back.
   - **Dark:** switch the portal to Dark and repeat a quick pass.
4. Results and screenshots go into §13 in the README.

## 13. Pass / fail criteria and Findings format

The README's Findings section is this table, filled in, plus a one-line verdict.

| # | Criterion | Emulation | iPhone | Android | Result | Cause if failed |
|---|---|---|---|---|---|---|
| S1 | Portal menu reachable at phone width; both items open | | | | | shell / extension |
| S2 | Portal header and rail leave usable width at 320 and 360 px | | | | | |
| S3 | Nothing scrolls sideways (shell or pages) | | | | | |
| S4 | Theme switch reachable on a phone | | | | | |
| H1 | Health check usable at 320 px; errors shown; charts readable | | | | | |
| H2 | Submit lands on the charts (narrow); charts resize on rotate | | | | | |
| C1 | List → chat → Back works, including the browser's Back | | | | | |
| C2 | Composer visible with the keyboard up; only messages scroll | n/a | | | | |
| C3 | Code block scrolls sideways inside itself; page doesn't | | | | | |
| C4 | No iOS zoom on focus | n/a | | n/a | | |
| A1 | Tap targets ≥ 44 px; axe has no serious/critical issues | | | | | |
| A2 | Screen reader can open, send, hear a reply, go back | n/a | | | | |
| T1 | Light and Dark readable on both pages | | | | | |
| D1 | Desktop (1440) layouts correct on both pages | | n/a | n/a | | |

**Result** is pass / fail. **Cause** says whether a failure is fixable in the extension or caused by the
portal shell. **Verdict:** feasible / feasible with caveats (list them) / not feasible.

## 14. Build and install

```bash
cd ~/develop/duploai-mobile-poc
./run.sh                                     # once: platform up on :4210
export DUPLO_TARGET=local
./scripts/build-extension.sh extensions/mobile-poc
node scripts/verify-remote-federation.js extensions/mobile-poc
./scripts/deploy-extension.sh extensions/mobile-poc/dist/agent.zip
```

Bump `manifest.version` before reloading a changed backend (`reference/06-registration.md`).

## 15. Decisions made after review

| # | Topic | Was | Now | Why |
|---|---|---|---|---|
| P1 | Breakpoints | 768 px viewport | Material 3 size classes (600 / 840 px) on the page's content width, mobile-first; 320 px reflow floor | User asked to follow mobile-first standards (§7.1). The portal's rail and padding make viewport width misleading |
| P2 | Enter on touch | Enter sends (as HelpDesk) | On touch devices Enter adds a new line; send button (or Ctrl/Cmd+Enter) sends. Desktop unchanged | User chose it: phone keyboards have no Shift |

## 16. Risks

| Risk | Effect | Plan |
|---|---|---|
| Keyboard covers the composer despite §8.7 | Anti-goal missed | Proven in build step 4; if it fails, finding with screenshots |
| Portal shell cramped or broken at phone width | Pages look squeezed | Shell rows S1–S4; findings, not fixes |
| Real phone can't sign in over LAN | Real-phone layer blocked | Build step 2; tunnel only with the user's OK |
| Studio refuses the manifest | Agent won't register | Build step 1 catches it before page work |

## 17. Changes from revision 1

- Routes: one route per page with `subType` + `canMatch` (was nested `relativeUrl`s, which fail the build's
  menu/route check).
- Backend: `IsProvisioningNeeded` moved to the service class (not on the hooks class).
- Tests: Karma setup copied from issue-reporter; specs excluded from the app build.
- Layout: named container on `:host`, grid on an inner wrapper (a container can't query itself);
  breakpoints moved to Material 3 size classes, mobile-first, with a 320 px reflow floor (§7.1).
- Keyboard: always measure from `visualViewport` and the host's rect; applies to Android too.
- Chat a11y: no `aria-live` on the list; `role="status"` for new replies; focus rules; history-safe Back.
- Forms: `NG_VALIDATORS` directive for "at least one metric"; hand-rendered group error.
- Charts: `linkedSignal` keeps last good charts; `AriaComponent` + text summary.
- Added: build order (§2), short-screen rule (§7.2), pass/fail table (§13), more emulation sizes and checks.
- Cut as over-built: "Jump to latest", stick-to-bottom threshold, empty-ticket removal (drafts instead),
  word-boundary title trim, random reply delay, "thanks" resolving a ticket, focus-first-invalid, 390 × 844 pass.
- Fixed: zip name `agent.zip`; icon `message-text-outline`; relative `@use` paths; skill-folder risk row removed.
