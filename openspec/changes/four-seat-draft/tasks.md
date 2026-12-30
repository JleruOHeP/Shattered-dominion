# Tasks
- [x] Implement dealing, copy identity and replay
- [x] Update draft and results screens
- [x] Verify rules, simulation and browser flow

Local checks passed with npm test (33 tests), npm run build, npm run simulate (1,000 pod drafts plus rematches and fixtures) and four Playwright flows against the built static site at 360 and 1280 pixels. Browser tests compare opponent rows to the replayed roster. Across seeds 0–999 the three opponent counts were 320, 358 and 322.
