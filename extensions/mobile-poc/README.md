# Mobile POC

UI-only DuploCloud agent that checks how the portal behaves on phones. Two pages, "Health check" and
"Support chat", run entirely in the browser; the backend is a stub that the UI never calls.

```
backend/    stub typed resource (MobilePocStub), no provisioning
frontend/   Angular 22 Native-Federation remote
manifest.json
```

Build and install: see `docs/superpowers/specs/2026-12-13-mobile-poc-agent-detailed-design.md` section 14.
