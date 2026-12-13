# Mobile POC Agent: design

## Intent

An internal feasibility check. Prove that a devkit Agent's Angular remote renders and works well on a phone
**inside the portal**, with clean, usable UX that stays consistent between mobile and desktop.

Two pages carry the test:

1. **Health check**: a form that uses the common form controls; submitting it draws charts.
2. **Support chat**: a ticket list and a ticket chat that look like the HelpDesk chat, sized for mobile.

All data is mocked in the browser. The aim is to prove the UI, not a backend.

## Goals

- Both pages are usable at 320 px wide and up (WCAG reflow), with no horizontal scrolling, and look right on desktop.
- Built mobile-first, with Material 3 size-class breakpoints (600 / 840 px) measured on the page's own width
  (details in the detailed design, §7.1).
- Both pages match the portal in Light and Dark mode (theme tokens only).
- The Agent registers through the normal devkit build and deploy scripts and appears as two menu items.
- Produce a short **findings** list: what worked, and what the portal shell (header, side menu) does on a
  phone that the extension can't control.

## Non-goals

- No backend calls, persistence, real AI, or real file upload.
- No changes to the portal (duplo-ui). Shell problems on mobile are reported as findings, not fixed.
- Not a reusable sample or template. Not production code.

## Anti-goals (failures even if it "works")

- It looks like a separate app instead of a portal page.
- Any hard-coded colour, so a panel turns white or text becomes unreadable in Dark mode.
- It works on a phone but desktop is awkward, or the other way round.
- The chat's message box disappears behind the phone keyboard.

## Constraints

- Built from the devkit helloworld template (`.claude/skills/duplo-extension-dev/templates/helloworld`),
  through `duplo-extension-dev` and the `use-ng22` rules: Angular 22 standalone components, signals,
  OnPush, `inject()`, `@if`/`@for`, an exported `Extension: Routes`.
- `ng-common-lib` 0.8.0, as vendored by the template.
- Styling follows `.claude/skills/duplo-extension-dev/reference/21-theming.md`: `$g-*` names from
  `shared/_g-structure.scss`, no hex or `rgb()` literals, no token definitions.
- Form fields use `SharedFormsModule` (`reference/20-ui-library.md`, `14-forms-and-wizards.md`). The library
  has no toggle, so the toggle is a Bootstrap `custom-switch` (`14-forms-and-wizards.md`).
- Charts use `ngx-echarts` (a shared singleton with the portal) and `EchartsThemeService` for Light/Dark.
- The portal's `index.html` already sets `<meta name="viewport" content="width=device-width, initial-scale=1">`.

## Approaches

| | Approach | Trade-off | Outcome |
|---|---|---|---|
| 1 | Helloworld scaffold, keep a stub backend resource | ~5 unused C# files; on the proven load path | **Chosen** |
| 2 | Frontend-only Agent, no `backend/` and no `resources` | Cleanest, but undocumented. Studio or installer may refuse the manifest, and we'd end up debugging the platform | Rejected |
| 3 | Standalone Angular app outside the portal | Skips the thing being tested: a remote rendering inside the portal | Rejected |

Chosen because it keeps the POC on the path every Agent already uses, so the only open question is the
mobile one.

## Decisions made with the user

### Structure

- **Location:** a separate repo, so devkit stays untouched. Same pattern as `duploai-issue-reporter`: a devkit
  clone at `~/develop/duploai-mobile-poc` with devkit as the `upstream` remote, and the Agent in
  `extensions/mobile-poc/`. No `origin` remote and no push until the user decides. *(Folder name: builder's call.)*
  This design doc lives in that repo at `docs/superpowers/specs/`.
- **Two top-level menu items:** "Health check" and "Support chat". On a phone they're reached through the
  portal's own menu. This also tests the portal's mobile navigation. *(Builder's call: leave out the
  manifest's root `agent` field so the items are top level, not filed under Infrastructure.)*
- **The remote stays inside its host element.** No `ViewEncapsulation.None` rules on `html`/`body`, no
  locking the document's scroll, no `position: fixed` that escapes the shell's content area. A real Agent
  can't take over the portal's page either. If a contained layout can't keep the message box above the iOS
  keyboard, that becomes a finding. *(Builder's call.)*
- **Stub backend:** the helloworld resource is kept, renamed, only so the Agent registers. It has no menu
  item, and the pages never call it.

### Health check page

Layout: form first, charts below.

- **Phone (compact, < 600 px of page width):** one column. "Show charts" scrolls the charts into view; the form stays editable above.
- **Tablet / desktop (≥ 600 px of page width):** form on the left (280–320 px), charts on the right.

Fields (proposed and accepted):

| Control | Field | Rules |
|---|---|---|
| Text input | Report name | Required. Used as the charts' heading |
| Dropdown | Service | Checkout API, Auth, Search, Payments. Default Checkout API |
| Checkboxes | Metrics | CPU (%), Memory (%), Latency (p95 ms), Error rate (%). At least one. Default CPU + Latency |
| Radio buttons | Chart style | Line or Bar. Default Line |
| Toggle | Compare with previous week | Off by default. On adds a dashed second series |
| Button | Show charts | Validates; shows errors in the portal's form-error style |

- One chart per ticked metric, in a stack, all the same size.
- Data is the last 7 days, one point per day, from a seeded generator keyed by service + metric (and
  "previous week" for the comparison series), so the same inputs always draw the same charts.
- After the first "Show charts", changing a field redraws the charts as long as the form is valid.
  Same behaviour on both sizes.
- Before the first submit, the chart area shows a short empty state telling the user what to do.

### Support chat page

Layout: ticket list, then chat.

- **Phone (compact, < 600 px of page width):** the list fills the page. Tapping a ticket opens its chat full width, with a back
  arrow in the chat header. The URL changes (`support-chat/:ticketId`), so the browser's Back button works too.
- **Tablet / desktop (≥ 600 px of page width):** list on the left (240–300 px), chat on the right. The selected ticket is
  highlighted. With no ticket selected, the chat pane shows an empty state.
- **List rows:** title, status pill (Open / Resolved), last-message preview, relative time.
  A "New ticket" button sits at the top.
- **Chat look**, copied from HelpDesk (`duplo-ui/portal/ai-studio/src/app/service-desk/`: `ticket-chat`,
  `components/chat-message-list`, `components/chat-input`):
  - Assistant replies sit on the page background with an avatar on the left.
  - User messages are tinted bubbles on the right, at most 80% of the width.
  - While a reply is pending: "Thinking" plus three animated dots.
  - A rounded message box at the bottom with an attach button and a round send button.
- **Message box** stays pinned at the bottom and visible above the on-screen keyboard. Only the message
  list scrolls; the page doesn't. On desktop, Enter sends and Shift+Enter adds a new line, as in HelpDesk. On touch devices, Enter adds a
  new line and the send button sends (phone keyboards have no Shift).
- **Replies:** canned. After about 1 s of "Thinking", a reply is picked by keyword, with a fallback reply.
  At least one reply contains a code block and one a bulleted list, to test long and wide content on a
  narrow screen. A code block scrolls sideways inside itself; the page never does.
- **Attach:** picking a file shows a removable chip in the message box. Sending shows the chip in the
  user's bubble. Nothing is uploaded.
- **New ticket:** opens an empty chat. The first message becomes the title (trimmed to about 40 characters)
  and the ticket appears at the top of the list as Open.
- **Data:** in memory, seeded with three tickets (one Open, two Resolved), each with a short conversation.
  It resets when the page reloads.

## Quality floor

- Tap targets at least 44 × 44 px on a phone.
- Visible keyboard focus, labelled controls, and new replies announced through `aria-live`.
- `prefers-reduced-motion` stops the dots animation and smooth scrolling.
- Checked at 320, 360, 375 and 1440 px wide plus a landscape phone (sizes in the detailed design, §12.2).

## Testing

Two layers, both required:

1. **Emulation** (builder runs it): Chrome DevTools or Playwright at the three sizes above, both themes,
   both pages. Source of the README's desktop screenshots and a first pass on phone layout.
2. **Real phones** (the user runs it, on one iPhone in Safari and one Android phone in Chrome): covers what
   emulation can't, mainly the on-screen keyboard and iOS Safari's viewport resizing.
   - The builder makes the local portal reachable from a phone. Try the Mac's LAN address first
     (`http://<lan-ip>:4210`). The portal is served same-origin through nginx, so it may just work.
   - If sign-in fails there (HTTP on a non-localhost origin, or a secure-context requirement), fall back to an
     HTTPS tunnel. A tunnel puts the local portal on the internet, so the builder confirms with the user first.
   - The builder writes a short phone checklist into the README: open each page, open a ticket, type with the
     keyboard up, send, attach, rotate, switch theme. The user's results go into Findings, with phone
     screenshots.

## Deliverables

1. The Agent at `extensions/mobile-poc/` in the new repo, built and installed on that repo's local platform.
2. A `README.md` there covering what it is, how to build and install it, and a **Findings** section with
   phone and desktop screenshots of both pages in both themes.

## Left to the builder

- Agent id, display name, menu icons, route slugs, and the branch name.
- How the remote maps its child routes (`health-check`, `support-chat`, `support-chat/:ticketId`), and
  whether the manifest uses one route with child paths or one route per page.
- Whether the template's setup page and mount are dropped or kept. Drop them unless the build scripts
  require them.
- The keyword list and the wording of the canned replies and seed tickets.
- How to keep the message box above the keyboard (e.g. `dvh` units or `visualViewport`), as long as it works
  on iOS Safari and Android Chrome.
- Unit specs: keep them small. Cover the seeded data generator and the reply picker.
