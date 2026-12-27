# Architecture

Node 24 npm workspaces. The application builds with Vite to apps/web/dist and runs entirely in the browser. No API or cloud storage is needed.

- packages/game-content defines the validated catalog, discriminated unit and commander types and shared ability templates.
- packages/game-engine/draft.ts owns seeded dealing, validation and roster scoring. index.ts handles match phases, both seats' draft choices, placement, command recording and replay. Initiative mixes the seed separately from pack ordering.
- combat.ts owns rules configuration, target queries, effective prices, legal commands, immutable transitions, effect resolution and outcome evaluation. A side has three nullable lanes then its bench. Commands address slots in the current snapshot. A unit moves with all runtime fields. Event IDs combine the seat and catalog ID. Effects resolve before casualty cleanup. A failed command throws before changing state.
- ai.ts projects the visible battlefield for a seat, masking opposing reserves. The replaceable policy scores permitted actions, including one further action after movement. The full engine validates decisions again. Simulations use the same path.
- apps/web/main.tsx manages the local session, timing and export. Battle.tsx presents the seat projection and confirms commands. Brief feedback delays do not advance rules. No hidden-state security guarantee exists in a local client.
- Rules 4 exports capture the seed, economy, commands for both seats and ordered events. Preserve packages/legacy as the frozen reader for rules 1–3. Bump the version before changing deterministic behaviour.

Pushes to any branch containing this workflow automatically run unit tests, build web-dist and publish to the same live S3 site. Tags and branch deletions do not deploy. AWS OIDC must trust the pushing branch. Manual runs can publish any source branch. All deployments share a production concurrency group. Deploy the compiled directory at the site root. Android packaging remains deferred.
