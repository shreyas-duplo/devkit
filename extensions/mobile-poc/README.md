# Mobile POC

UI-only DuploCloud agent that checks how the portal behaves on phones. Two pages, "Health check" and
"Support chat", run entirely in the browser; the backend is a stub that the UI never calls.

## What this is

```
backend/    stub typed resource (MobilePocStub), no provisioning
frontend/   Angular 22 Native-Federation remote
manifest.json
```

Design: `docs/superpowers/specs/2026-12-13-mobile-poc-agent-detailed-design.md`.

## Build and install

```bash
cd ~/develop/duploai-mobile-poc
./run.sh                                     # once: platform up on :4210
export DUPLO_TARGET=local
./scripts/build-extension.sh extensions/mobile-poc
node scripts/verify-remote-federation.js extensions/mobile-poc
./scripts/deploy-extension.sh extensions/mobile-poc/dist/agent.zip
```

Bump `manifest.version` before reloading a changed backend.

## Open it on a phone

1. Put the phone on the same Wi-Fi as the Mac.
2. Open `http://192.168.0.100:4210`.
3. Sign in with the portal admin account.

If sign-in fails over plain HTTP, an HTTPS tunnel is an opt-in fallback. It exposes the local portal
publicly, so only start one after agreeing to it.

## Phone checklist

Run per phone (iPhone Safari, Android Chrome).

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

Put results and screenshots (in `docs/screenshots/`) in Findings below.

## Findings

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
portal shell.

**Verdict:**
