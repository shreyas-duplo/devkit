# Mobile POC Agent Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Build a UI-only devkit Agent with two portal pages, Health check (form → charts) and Support chat (ticket list → chat), and prove they work well on phones and desktop inside the portal.

**Architecture:** The helloworld template becomes `extensions/mobile-poc/`: a no-provision stub backend so the Agent registers, and an Angular 22 remote with two manifest routes picked by `data.subType`. Layout is mobile-first and switches on the page's own width with container queries at the Material 3 size classes. All data lives in the browser.

**Tech Stack:** Angular 22 (standalone, signals, OnPush), Native Federation, `@duplocloud-internal/ng-common-lib` 0.8.0, `ngx-echarts` + tree-shaken `echarts/core`, Karma/Jasmine, C# against the host SDK, Playwright MCP for emulation.

**Spec:** `docs/superpowers/specs/2026-12-13-mobile-poc-agent-design.md` (what and why) and
`docs/superpowers/specs/2026-12-13-mobile-poc-agent-detailed-design.md` (how; section numbers below refer to it).
Read both before starting any task.

## Global Constraints

- Agent folder `extensions/mobile-poc/`; id `com.duplocloud.mobile-poc`; name "Mobile POC"; version `0.1.0`; remote `duploExtensionMobilePoc`.
- Manifest exactly as detailed design §4: routes `extensions/mobile-poc-health-check` (`subType: "health-check"`) and `extensions/mobile-poc-support-chat` (`subType: "support-chat"`); menu `relativeUrl`s equal those paths; no root `agent`, no `skills`, no `skillMappings`, no `frontend.setup`.
- Follow the `use-ng22` skill: standalone components, signals, OnPush, `inject()`, `@if`/`@for`, `export const Extension: Routes`. Template-driven forms (`ngForm` + `ngModel`), no Reactive Forms.
- Colours only from `$g-*` names in `shared/_g-structure.scss` (`@use '../shared/g-structure' as *;`). No hex, `rgb()` or token definitions. Tints: `color-mix(in srgb, $g-primary N%, transparent)`.
- Stay inside the host: no `ViewEncapsulation.None`, no rules on `html`/`body`, no `position: fixed`, no scroll locking.
- Mobile-first CSS. Breakpoints on the page's content width via `@container mp`: Compact < 600 px, Medium 600–839 px, Expanded ≥ 840 px. Short screens: `@media (max-height: 479px)`. Compact layouts must fit 272 px of content (320 px viewport).
- Tap targets ≥ 44 × 44 px; ticket rows ≥ 56 px; textarea `font-size: 16px`.
- Reduced motion: no smooth scroll, no dots animation, no chart animation.
- Code comments: one or two lines, constraint or gotcha only.
- No new runtime dependencies. Test devDependencies are copied from issue-reporter.
- Unit specs run with `npm test` in `extensions/mobile-poc/frontend` **before** any manual browser session, never during one.
- Commits go on branch `feature/DUPLOAI-6276-mobile-poc-agent` in this repo. No `origin` remote; never push.
- Real-phone steps are done by the user. The builder prepares them and waits for the results.
- Starting an HTTPS tunnel needs the user's explicit OK first.

## Review Focus

1. **Long content at 272 px:** a 60-character report name, a long ticket title, a 200-character unbroken string in a message, five attachment chips. Expected: ellipsis or wrapping, never sideways page scroll. Pinned by the Task 7 emulation step "long-content check".
2. **Double send:** tapping Send twice fast, or pressing Ctrl+Enter while a reply is pending. Expected: one user message, one reply. Pinned by `chat-store.spec.ts` "rejects a send while a reply is pending" (Task 5).
3. **Deep links:** reloading on `…/mobile-poc-support-chat/new` or an unknown ticket id. Expected: empty draft or the "Pick a ticket" empty state, no error. Pinned by the Task 6 step "deep-link check".
4. **Invalid edit after charts are shown:** unticking every metric. Expected: the last good charts stay, and the metric error shows. Pinned by `metric-chart-options.spec.ts` "returns null when no metric is ticked" (Task 4) plus the Task 4 emulation step.
5. **Theme switch with a page open:** switching Light ↔ Dark while charts or chat are visible. Expected: charts re-theme, and no white panels. Pinned by the Task 7 step "live theme switch".

---

### Task 1: Placeholder Agent registers with both menus (build order step 1)

**Files:**
- Create: `extensions/mobile-poc/` (copied from `.claude/skills/duplo-extension-dev/templates/helloworld`)
- Modify: `extensions/mobile-poc/manifest.json`, `backend/*`, `frontend/federation.config.js`, `frontend/package.json`, `frontend/angular.json`, `frontend/tsconfig.app.json`
- Create: `frontend/karma.conf.js`, `frontend/tsconfig.spec.json`, `frontend/src/test.ts` (copied from `~/develop/duploai-issue-reporter/extensions/duploai-issue-reporter/frontend/`)
- Create: `frontend/src/app/extension.routes.ts`, `page-match.ts`, `shared/_layout.scss`, `health-check/health-check-page.component.ts`, `support-chat/support-chat-page.component.ts` (placeholders)
- Delete: `frontend/src/app/{add,list,view,setup}/`, `hello.service.ts`, `settings.service.ts`, `shared/lifecycle-rail.*`, `shared/status-badge.*`, `shared/detail-page.scss`, `skills/`

**Interfaces:**
- Produces: `pageIs(subType: string): CanMatchFn` (true when `snapshot.data['subType'] === subType`); `Extension: Routes` per detailed design §6; SCSS mixins `medium-up`, `expanded-up` and variables `$mp-medium: 600px`, `$mp-expanded: 840px` in `shared/_layout.scss`; `HealthCheckPageComponent`, `SupportChatPageComponent` (selector `mp-health-check-page`, `mp-support-chat-page`).

- [ ] **Step 1: Branch and keep brainstorm files out of git**

```bash
git switch -c feature/DUPLOAI-6276-mobile-poc-agent
echo ".superpowers/" >> .git/info/exclude
```
Expected: `git status --short` shows only the two spec files and this plan.

- [ ] **Step 2: Copy the template**

`cp -r .claude/skills/duplo-extension-dev/templates/helloworld extensions/mobile-poc`, then delete the files listed under Delete above, plus `frontend/dist` and `frontend/node_modules` if they were copied.

- [ ] **Step 3: Backend stub**

Rename `Duplo.Extension.HelloWorld.csproj` to `Duplo.Extension.MobilePoc.csproj`, `HelloWorld.cs` to `MobilePocStub.cs`, and `HelloWorldController.cs` to `MobilePocStubController.cs`. Namespace `Duplo.Extension.MobilePoc`. Classes: `MobilePocStubSpec` (one `string? Note`), `MobilePocStubResult` (one `string? Note`), `MobilePocStub` (`[BsonCollection("extension_mobile_poc_stubs")]`, origin type `"MobilePocStub"`, sub-type `"mobile-poc-stub"`), `MobilePocStubHooks : DefaultEntityHooks<MobilePocStub>` (empty), `MobilePocStubService` with `protected override bool IsProvisioningNeeded(MobilePocStub resource) => false;`, and `MobilePocStubsController` routed at `v1/aiservicedesk/user/data/workspaces/{workspaceId}/environment/extensions/mobile-poc-stubs` (keep `[AccessControl]`). Update the csproj comment and any `HelloWorld` text.

- [ ] **Step 4: Manifest and federation name**

Write `manifest.json` exactly as detailed design §4. In `federation.config.js` set `REMOTE_NAME = 'duploExtensionMobilePoc'`. In `package.json` set `"name": "duplo-extension-mobile-poc-remote"`, a description, and `"test": "ng test --watch=false --browsers=ChromeHeadless"`.

- [ ] **Step 5: Test setup**

Copy `karma.conf.js`, `tsconfig.spec.json` and `src/test.ts` from issue-reporter's frontend. Add issue-reporter's `architect.test` block to `angular.json`. Add `"exclude": ["src/**/*.spec.ts"]` to `tsconfig.app.json`. Add devDependencies `@types/jasmine ^5.1.0`, `jasmine-core ^5.13.0`, `karma ^6.4.4`, `karma-chrome-launcher ^3.2.0`, `karma-jasmine ^5.1.0`, `karma-jasmine-html-reporter ^2.2.0`, then `npm install` to regenerate `package-lock.json`.

- [ ] **Step 6: Routes and placeholder pages**

`page-match.ts` and `extension.routes.ts` exactly as detailed design §6, except leave out the `provideEchartsCore` provider until Task 4. Each placeholder page component renders an `<h1>` ("Health check" / "Support chat"). `shared/_layout.scss` is as detailed design §7.1.

- [ ] **Step 7: Typecheck**

Run: `cd extensions/mobile-poc/frontend && npx tsc --noEmit -p tsconfig.app.json`
Expected: no output, exit 0.

- [ ] **Step 8: Platform up (user, once)**

Ask the user to stop any other devkit stack on port 4210, then run `! ./run.sh` in this repo. It's interactive (email verification, password, LLM). Wait until they confirm sign-in at `http://localhost:4210`.

- [ ] **Step 9: Build, verify, deploy**

```bash
export DUPLO_TARGET=local
./scripts/build-extension.sh extensions/mobile-poc
node scripts/verify-remote-federation.js extensions/mobile-poc
./scripts/deploy-extension.sh extensions/mobile-poc/dist/agent.zip
```
Expected: the build passes every gate, verify prints no violations, and deploy reports the Agent loaded.

- [ ] **Step 10: Check menus on desktop**

Playwright MCP at 1440 × 900, signed in. Hard-reload the portal. Click "Health check", then "Support chat". Expected: each shows its heading, the clicked item is highlighted, and `…/mobile-poc-support-chat/anything` still shows the Support chat heading. If registration or menus fail, stop and report to the user: this is the step 1 gate.

- [ ] **Step 11: Commit**

```bash
git add docs/superpowers extensions/mobile-poc
git commit -m "feat(mobile-poc): placeholder agent with two pages and stub backend"
```

---

### Task 2: Phone access, shell check, README skeleton (build order steps 2–3)

**Files:**
- Create: `extensions/mobile-poc/README.md`, `extensions/mobile-poc/docs/screenshots/`

**Interfaces:**
- Produces: README sections "What this is", "Build and install" (detailed design §14), "Open it on a phone", "Phone checklist" (§12.3 item 3, verbatim list), "Findings" (the §13 table, empty, plus a "Verdict:" line).

- [ ] **Step 1: Write the README skeleton** with the sections above.

- [ ] **Step 2: Phone URL**

Run: `ipconfig getifaddr en0` (fall back to `en1`). Give the user `http://<ip>:4210` and ask them to sign in on an iPhone (Safari) and an Android phone (Chrome).
Expected: the user confirms sign-in on both. If sign-in fails, report the exact error and ask whether to start an HTTPS tunnel. Don't start one without a yes.

- [ ] **Step 3: Shell check in emulation**

Playwright MCP at 320 × 568 and 360 × 740 on the Health check placeholder. Screenshot each to `docs/screenshots/shell-320.png` and `shell-360.png`. Open the portal menu and screenshot again. Evaluate `document.scrollingElement.scrollWidth <= document.scrollingElement.clientWidth`.

- [ ] **Step 4: Shell check on phones (user)**

Ask the user to check README rows S1–S4 on both phones and send screenshots. Fill in S1–S4 with each failure's cause.

- [ ] **Step 5: Commit**

```bash
git add extensions/mobile-poc/README.md extensions/mobile-poc/docs
git commit -m "docs(mobile-poc): phone access, checklist and shell findings"
```

---

### Task 3: Chat height and keyboard spike (build order step 4)

**Files:**
- Create: `frontend/src/app/shared/fit-visible-height.directive.ts`
- Modify: `frontend/src/app/support-chat/support-chat-page.component.ts` (temporary spike body)

**Interfaces:**
- Produces: `FitVisibleHeightDirective`, selector `[mpFitVisibleHeight]`, standalone, no inputs. It sets the host's inline `height` per detailed design §8.7.

- [ ] **Step 1: Implement the directive** per detailed design §8.7:
  - measured height = `(vv.offsetTop + vv.height) − host.getBoundingClientRect().top − 8`, floor 240;
  - one `requestAnimationFrame` per burst of `visualViewport` resize/scroll, `window` scroll and `orientationchange`;
  - skip while `vv.scale > 1.01`;
  - remove listeners via `DestroyRef`;
  - no-op when `window.visualViewport` is missing.

- [ ] **Step 2: Spike page.** The support-chat placeholder applies the directive on its host, with first-paint CSS `height: calc(100dvh - var(--navbar-h) - 1.25rem)`. Body: a flex column with a 40-row dummy list (`overflow-y: auto; overscroll-behavior: contain`) and a bottom textarea (`font-size: 16px`).

- [ ] **Step 3: Typecheck**, then build and deploy as in Task 1 Step 9 (bump `version` to `0.1.1` in the manifest and `assemblyDir`).

Expected: all pass.

- [ ] **Step 4: Emulation check.** At 360 × 740, evaluate `document.scrollingElement.scrollHeight <= document.scrollingElement.clientHeight`.

Expected: `true`.

- [ ] **Step 5: Phones (user).** Ask the user to open Support chat on both phones, tap the textarea, type, scroll the list with the keyboard up, then rotate.

Expected: the textarea stays visible above the keyboard, and only the list scrolls. Record the result in README row C2. If it fails, record it as a finding with screenshots and continue; don't patch the portal.

- [ ] **Step 6: Commit**

```bash
git add extensions/mobile-poc
git commit -m "feat(mobile-poc): fit chat to the visible viewport"
```

---

### Task 4: Health check page

**Files:**
- Create: `health-check/health-form.model.ts`, `metric-series.ts`, `metric-series.spec.ts`, `metric-chart-options.ts`, `metric-chart-options.spec.ts`, `at-least-one.directive.ts`, `echarts-setup.ts`, `health-check-page.component.{html,scss}`
- Modify: `health-check/health-check-page.component.ts`, `extension.routes.ts` (add `provideEchartsCore`)

**Interfaces:**
- Produces (`health-form.model.ts`):
  - types `Service`, `Metric` and `HealthForm` (detailed design §9.1);
  - `HEALTH_DEFAULTS: HealthForm`;
  - `SERVICES: readonly { id: Service; label: string }[]`;
  - `METRICS: readonly { id: Metric; label: string; unit: '%' | 'ms' }[]` in the order cpu, memory, latency, errors;
  - `isHealthFormValid(f: HealthForm): boolean`.
- Produces (`metric-series.ts`):
  - `interface SeriesPoint { day: string; value: number }`;
  - `METRIC_RANGES: Record<Metric, readonly [number, number]>` = cpu `[20, 85]`, memory `[35, 90]`, latency `[120, 900]`, errors `[0.1, 4]`;
  - `seriesFor(service: Service, metric: Metric, week: 'this' | 'previous', endDate: Date): SeriesPoint[]`.
- Produces (`metric-chart-options.ts`):
  - `interface ChartSpec { metric: Metric; title: string; summary: string; options: EChartsCoreOption }`;
  - `chartsFor(form: HealthForm, endDate: Date, reducedMotion: boolean): ChartSpec[] | null`, which returns `null` when the form is invalid.
- Produces: `AtLeastOneDirective`, selector `[mpAtLeastOne]`, error key `atLeastOne`.
- Produces: `echarts` (from `echarts-setup.ts`).

- [ ] **Step 1: Write the failing specs**

```ts
// metric-series.spec.ts
const end = new Date(2026, 11, 13);
it('is deterministic', () => expect(seriesFor('checkout', 'cpu', 'this', end)).toEqual(seriesFor('checkout', 'cpu', 'this', end)));
it('returns 7 points ending on endDate', () => {
  const s = seriesFor('auth', 'latency', 'this', end);
  expect(s.length).toBe(7);
  expect(s[6].day).toBe('Sun');
});
it('keeps every metric in range', () => {
  for (const m of ['cpu', 'memory', 'latency', 'errors'] as const) {
    for (const p of seriesFor('search', m, 'this', end)) {
      expect(p.value).toBeGreaterThanOrEqual(METRIC_RANGES[m][0]);
      expect(p.value).toBeLessThanOrEqual(METRIC_RANGES[m][1]);
    }
  }
});
it('previous week differs from this week', () => expect(seriesFor('payments', 'errors', 'previous', end)).not.toEqual(seriesFor('payments', 'errors', 'this', end)));
it('rounds % to 1 decimal and ms to whole numbers', () => {
  expect(seriesFor('checkout', 'latency', 'this', end).every(p => Number.isInteger(p.value))).toBeTrue();
  for (const p of seriesFor('checkout', 'cpu', 'this', end)) expect(p.value).toBe(Math.round(p.value * 10) / 10);
});

// metric-chart-options.spec.ts
const form: HealthForm = { ...HEALTH_DEFAULTS, reportName: 'Checkout weekly' };
it('returns one chart per ticked metric in fixed order', () =>
  expect(chartsFor({ ...form, metrics: { cpu: false, memory: true, latency: false, errors: true } }, end, false)!.map(c => c.metric)).toEqual(['memory', 'errors']));
it('returns null when no metric is ticked', () =>
  expect(chartsFor({ ...form, metrics: { cpu: false, memory: false, latency: false, errors: false } }, end, false)).toBeNull());
it('returns null when the report name is blank', () => expect(chartsFor({ ...form, reportName: '  ' }, end, false)).toBeNull());
it('adds a dashed previous-week series only when compare is on', () => {
  const series = (c: ChartSpec) => (c.options['series'] as any[]);
  expect(series(chartsFor(form, end, false)![0]).length).toBe(1);
  const cmp = series(chartsFor({ ...form, compare: true }, end, false)![0]);
  expect(cmp.length).toBe(2);
  expect(cmp[1].lineStyle.type).toBe('dashed');
});
it('uses bar series when style is bar', () =>
  expect((chartsFor({ ...form, style: 'bar' }, end, false)![0].options['series'] as any[])[0].type).toBe('bar'));
it('disables animation under reduced motion', () => expect(chartsFor(form, end, true)![0].options['animation']).toBeFalse());
it('summarises min, max and latest', () => expect(chartsFor(form, end, false)![0].summary).toMatch(/^Min .+, max .+, latest .+$/));
```

- [ ] **Step 2: Run specs to verify they fail**

Run: `cd extensions/mobile-poc/frontend && npm test`
Expected: FAIL, cannot find `seriesFor` / `chartsFor`.

- [ ] **Step 3: Implement `health-form.model.ts`, `metric-series.ts`, `metric-chart-options.ts`**

- **Data:** seed with an FNV-1a hash of `` `${service}|${metric}|${week}` `` into mulberry32. Value = `lo + (hi − lo) × (0.5 + 0.35·sin(i·0.9 + r·6) + 0.15·(r − 0.5))`, clamped to range, where `r` is the next PRNG value. Day labels from `endDate − (6 − i)` days via `toLocaleDateString('en-US', { weekday: 'short' })`.
- **Charts:** options per detailed design §9.5, with no colours.
- **Titles:** `title` = the METRICS label.
- **Summary:** `Min ${min}${unit}, max ${max}${unit}, latest ${last}${unit}`.

- [ ] **Step 4: Run specs to verify they pass**

Run: `npm test`
Expected: all specs pass.

- [ ] **Step 5: `echarts-setup.ts`, the route provider, and `AtLeastOneDirective`**

- **`echarts-setup.ts`:** `echarts.use([LineChart, BarChart, GridComponent, TooltipComponent, LegendComponent, AriaComponent, CanvasRenderer])` from `echarts/core`, `echarts/charts`, `echarts/components` and `echarts/renderers`.
- **Route:** add `provideEchartsCore({ echarts: () => import('./health-check/echarts-setup').then(m => m.echarts) })` to the health-check route (§6).
- **`AtLeastOneDirective`:** provides `NG_VALIDATORS`; returns `{ atLeastOne: true }` when no control value in the group is `true`.

- [ ] **Step 6: Page component**

Markup, state and layout per detailed design §9.2, §9.3 and §9.6:
- **State:** `form` signal; `shown` signal; `charts = linkedSignal` that takes `chartsFor(...)` when it's non-null and otherwise keeps the previous value; `theme = inject(EchartsThemeService).chartTheme()`.
- **Reduced motion:** from `matchMedia('(prefers-reduced-motion: reduce)')`.
- **Imports:** `SharedFormsModule`, `NgxEchartsDirective`, `AtLeastOneDirective`.
- **Container:** the host carries `container: mp / inline-size`, and the grid sits on `.page`.
- **Submit:** focus, then scroll as in §9.3.
- **Charts:** each chart wrapper has `role="img"` and `aria-label` = title + summary (§9.5). Checkbox, radio and switch rows are at least 44 px tall (§9.2).

- [ ] **Step 7: Typecheck, build, deploy**

Typecheck as in Task 1 Step 7. Build and deploy as in Task 1 Step 9, bumping to `0.1.2`. Expected: all pass.

- [ ] **Step 8: Emulation check**

Playwright MCP at 360 × 740, then 1440 × 900.
- Submit empty: "Enter a report name." and "Pick at least one metric." appear.
- Fill in the form and submit: charts appear, and the heading is in view and focused.
- Untick every metric: the charts stay and the metric error shows.
- Toggle compare on; switch to Bar.
- Screenshot each state to `docs/screenshots/health-*.png`.
- Evaluate the no-sideways-scroll check.

Expected: as described, and the check returns `true`.

- [ ] **Step 9: Commit**

```bash
git add extensions/mobile-poc
git commit -m "feat(mobile-poc): health check form with seeded charts"
```

---

### Task 5: Chat data (models, seed tickets, reply picker, store)

**Files:**
- Create: `support-chat/chat.models.ts`, `seed-tickets.ts`, `reply-picker.ts`, `reply-picker.spec.ts`, `chat-store.service.ts`, `chat-store.spec.ts`

**Interfaces:**
- Produces: the types `TicketStatus`, `Attachment`, `ChatMessage` and `Ticket` (detailed design §8.1).
- Produces: `seedTickets(now: number): Ticket[]`, the three tickets in detailed design §8.3, with `updatedAt` `now − 2 min`, `now − 1 h`, `now − 3 days`. The Search ticket's reply contains a ```` ``` ```` block; the Auth ticket's reply contains `- ` lines.
- Produces: `pickReply(text: string): string`.
- Produces: `ChatStore`, `@Injectable()`, not root. Members:
  - `REPLY_DELAY_MS = 1000`;
  - `tickets: Signal<Ticket[]>`, sorted by `updatedAt` descending;
  - `pendingIds: Signal<ReadonlySet<string>>`;
  - `ticket(id: string): Ticket | undefined`;
  - `send(ticketId: string, text: string, attachments: Attachment[]): string | null`. Pass `'new'` to create a ticket. Returns the ticket id, or `null` when rejected (blank text and no attachments, unknown id, or a reply pending).
- Produces: `titleFrom(text: string): string` = `t.length <= 40 ? t : t.slice(0, 40).trimEnd() + '…'` where `t = text.trim()`.

- [ ] **Step 1: Write the failing specs**

```ts
// reply-picker.spec.ts
it('answers latency questions', () => expect(pickReply('Checkout is SLOW today')).toContain('ms'));
it('lists causes for errors', () => expect(pickReply('getting 500 errors')).toMatch(/^- /m));
it('gives a code block for deploys', () => expect(pickReply('how do I rollback?')).toContain('```'));
it('gives steps for sign-in', () => expect(pickReply("can't sign in")).toMatch(/^- /m));
it('first rule wins', () => expect(pickReply('slow deploy')).toBe(pickReply('slow')));
it('falls back', () => expect(pickReply('hello')).toContain('Which service'));

// chat-store.spec.ts — TestBed.configureTestingModule({ providers: [ChatStore] }), fakeAsync
it('seeds three tickets, newest first', () => expect(store.tickets().map(t => t.title)).toEqual(['Checkout API is slow', "Can't sign in to Auth", 'Search error rate spike']));
it('creates a ticket on first send to new, titled from the text', () => {
  const id = store.send('new', 'Payments page is timing out for some EU customers since noon', [])!;
  expect(store.ticket(id)!.title).toBe('Payments page is timing out for some EU…');
  expect(store.tickets()[0].id).toBe(id);
});
it('appends a reply after REPLY_DELAY_MS and clears pending', fakeAsync(() => {
  const id = store.tickets()[0].id;
  store.send(id, 'still slow', []);
  expect(store.pendingIds().has(id)).toBeTrue();
  tick(1000);
  expect(store.pendingIds().has(id)).toBeFalse();
  expect(store.ticket(id)!.messages.at(-1)!.role).toBe('assistant');
}));
it('rejects a send while a reply is pending', fakeAsync(() => {
  const id = store.tickets()[0].id;
  store.send(id, 'one', []);
  expect(store.send(id, 'two', [])).toBeNull();
  tick(1000);
  expect(store.ticket(id)!.messages.filter(m => m.role === 'user').at(-1)!.text).toBe('one');
}));
it('rejects blank text without attachments', () => expect(store.send(store.tickets()[0].id, '   ', [])).toBeNull());
it('accepts attachments with blank text', () => expect(store.send(store.tickets()[0].id, '', [{ name: 'log.txt', sizeBytes: 12 }])).not.toBeNull());
it('rejects an unknown ticket id', () => expect(store.send('nope', 'hi', [])).toBeNull());
```

- [ ] **Step 2: Run specs to verify they fail**

Run: `npm test`
Expected: FAIL, cannot find `pickReply` / `ChatStore`.

- [ ] **Step 3: Implement the models, seed tickets, `reply-picker.ts` and `chat-store.service.ts`**

- **Reply rules:** the table in detailed design §8.4, checked in order. Latency replies include values in `ms`. The fallback copy is exactly "Which service is affected, and when did it start?"
- **Pending set:** every change to `pendingIds` sets a new `Set`.
- **Timers:** cleared via `inject(DestroyRef).onDestroy`.
- **Message ids:** `crypto.randomUUID()`.

- [ ] **Step 4: Run specs to verify they pass**

Run: `npm test`
Expected: all specs pass.

- [ ] **Step 5: Commit**

```bash
git add extensions/mobile-poc
git commit -m "feat(mobile-poc): in-memory chat store with canned replies"
```

---

### Task 6: Support chat UI

**Files:**
- Create: `support-chat/ticket-list.component.{ts,html,scss}`, `ticket-chat.component.{ts,html,scss}`, `message-text.component.ts`, `chat-composer.component.{ts,html,scss}`, `support-chat-page.component.{html,scss}`
- Modify: `support-chat/support-chat-page.component.ts` (replace the spike; keep `FitVisibleHeightDirective`)

**Interfaces:**
- Consumes: `ChatStore`, `Ticket`, `Attachment` (Task 5); `FitVisibleHeightDirective` (Task 3); the `medium-up`/`expanded-up` mixins (Task 1).
- Produces:
  - `TicketListComponent`: inputs `tickets: Ticket[]`, `selectedId: string | null`, `wide: boolean`.
  - `TicketChatComponent`: inputs `ticket: Ticket | null`, `draft: boolean`, `pending: boolean`, `narrow: boolean`; outputs `back: void`, `send: { text: string; attachments: Attachment[] }`.
  - `MessageTextComponent`: input `text: string`.
  - `ChatComposerComponent`: input `disabled: boolean`; output `send: { text: string; attachments: Attachment[] }`.
  - `wide`/`narrow` on the page come from a `ResizeObserver` on the host against `$mp-medium` (600 px). They are used only for focus and back behaviour; all layout stays in CSS.

- [ ] **Step 1: Page shell**

Per detailed design §8.5:
- Provide `ChatStore` on the component.
- `ticketId = toSignal(...)` from the child route params; `'new'` means a draft.
- Toggle the `has-ticket` class on the host.
- Grid on `.page` with the Compact/Medium/Expanded columns (240 px Medium, 300 px Expanded).
- Back: use `Location.back()` when the ticket was opened from the list in this session, otherwise `navigate([...], { replaceUrl: true })`.
- Focus rules as in §8.5.

- [ ] **Step 2: List and chat pane**

- **List:** rows as in §8.5.
- **Chat pane:** header, message list and live region as in §8.6, with `MessageTextComponent` building code blocks and bullets from parsed segments; no `innerHTML`.
- **Pinned to the bottom:** a `ResizeObserver` on the list keeps it scrolled to the end.
- **Empty states:** "Pick a ticket or start a new one."
- **Short screens:** under `@media (max-height: 479px)` the chat header becomes a single 40 px row (§7.2).

- [ ] **Step 3: Composer**

Per detailed design §8.6:
- auto-grow up to `min(5 lines, 30%)`, or 2 lines under `max-height: 479px`;
- key rules: `isComposing`/`keyCode 229` guard, Ctrl/Cmd+Enter sends, `(pointer: coarse)` checked on every keydown;
- `mousedown` `preventDefault` on Send;
- attachment chips with 44 px remove buttons;
- clear the text after send and keep focus.

- [ ] **Step 4: Typecheck, build, deploy**

Typecheck as in Task 1 Step 7. Build and deploy as in Task 1 Step 9, bumping to `0.1.3`.
Expected: all pass.

- [ ] **Step 5: Emulation check**

Playwright MCP at 360 × 740 with a touch context (`browser_run_code_unsafe` → `browser.newContext({ hasTouch: true, isMobile: true, viewport: { width: 360, height: 740 } })`). Then repeat at 1440 × 900 without touch.

At 360 × 740 (touch):
- open a ticket: focus is on the heading;
- Back: the list returns, focus is on the row, and browser Back doesn't reopen the ticket;
- New ticket: send "deploy rollback": the reply's code block scrolls sideways inside itself;
- attach two files;
- Enter adds a new line, and Ctrl+Enter sends.

At 1440 × 900 (no touch): Enter sends.

On every screen:
- screenshot to `docs/screenshots/chat-*.png`;
- evaluate both the no-sideways and no-vertical page-scroll checks.

Expected: as described, and both checks return `true`.

- [ ] **Step 6: Deep-link check**

Reload `…/mobile-poc-support-chat/new` and `…/mobile-poc-support-chat/does-not-exist` at both sizes.
Expected: an empty draft, then the "Pick a ticket" empty state (wide) or the list (narrow). No console errors (`browser_console_messages`).

- [ ] **Step 7: Commit**

```bash
git add extensions/mobile-poc
git commit -m "feat(mobile-poc): ticket list and chat with mobile composer"
```

---

### Task 7: Full emulation pass, real-phone pass, Findings (build order step 7)

**Files:**
- Modify: `extensions/mobile-poc/README.md`, `extensions/mobile-poc/docs/screenshots/`

- [ ] **Step 1: Emulation matrix**

Run detailed design §12.2: 320 × 568, 360 × 740 (Light and Dark), 375 × 667, 844 × 390, and 1440 × 900 (Light and Dark), all screens.
- Phone sizes use a touch context.
- On every screen: a screenshot, both scroll checks, and an axe-core run. Inject it with `page.addScriptTag({ url: 'https://cdn.jsdelivr.net/npm/axe-core@4/axe.min.js' })`, then `await axe.run()`, and filter for `serious` or `critical` impact.

Expected: no sideways scroll anywhere, no vertical page scroll on chat screens, and no serious or critical axe violations. Fix any extension-side failure in the owning component, re-run, and note each fix in the commit message.

- [ ] **Step 2: Long-content check**

At 320 × 568:
- a 60-character report name;
- a new ticket whose first message is 120 characters (the title is cut with "…");
- a message containing a 200-character unbroken string;
- five attachment chips.

Expected: no sideways page scroll; the title shows an ellipsis; the string wraps; the chips wrap.

- [ ] **Step 3: Live theme switch**

With charts shown, switch the portal Light → Dark → Light from the user menu. Repeat with a chat open.

Expected: the charts re-theme, and there are no white panels or unreadable text.

- [ ] **Step 4: Theme defaults shipped**

Run: `grep -rl duplo-theme-defaults extensions/mobile-poc/frontend/dist`
Expected: at least one file.

- [ ] **Step 5: Real-phone pass (user)**

Ask the user to run the README "Phone checklist" on both phones, including the VoiceOver/TalkBack pass, and to send results and screenshots.

- [ ] **Step 6: Findings**

Fill in every row of the §13 table:
- a result for each row;
- for each failure, its cause (extension or shell);
- the verdict line: feasible / feasible with caveats (list them) / not feasible;
- links to the screenshots.

- [ ] **Step 7: Commit**

```bash
git add extensions/mobile-poc
git commit -m "docs(mobile-poc): findings and verdict"
```
