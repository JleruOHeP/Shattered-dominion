# Implementation plan and evidence gates

- [x] Inspect baseline a13bce8, rules, docs, content, views, tests and static delivery. Create branch and change documents.
- [x] Owner approved decisions 1–5 before implementation.

## 1. Protect the existing loop
- [x] Run baseline build, rules, simulations and browser flows. Capture legacy replay fixtures and golden draft traces. Isolate old replay paths and content.
- [x] Migrate definitions, validate all 28 regulars and three commander effects. Update draft hints, scoring, squad cost calculation, AI construction and validation. Preserve existing draft tests and adapt only superseded squad assertions.
- [x] Run npm test and npm run build. Prove feasibility for each commander across 1,000 seeds, including elite-heavy and mixed pools. Verify legacy fixtures.

## 2. Implement the pure battle engine
- [x] Implement deployment, instance state, phases, actor permissions, configurable CP, activation, end, outcome policy and event recording. Test turn limits, early termination and rejection invariants.
- [x] Add patterns, reusable effects, triggers, commander modifiers, expiry, adjacent swaps, rotation and free casualty fill. Exercise every numeric scenario and edge case including simultaneous defeat via a synthetic batch.
- [x] Run npm test after each slice. Replay action traces twice and compare exact events. Check HP bounds, unique locations, no resurrection, nonnegative CP and no out-of-turn mutations after every command.

## 3. Add AI and measurement
- [x] Implement replaceable seat policy and bounded follow-up search. Test lethal targeting, saving an ally, shield or heal selection, improving a lane by swap, protecting an injured unit by rotation, declining wasteful specials and hidden-information invariance.
- [x] Run npm test and npm run simulate. Repeat 1,000 seeded complete matches for legality and replay. Separately pair five legal fixture archetypes (single elite, wide cheap, defence, aggression, healing/support) across all ten distinct pairings, nine commander pairs, ten seeds and both starting seats. Hold formations and rosters fixed within each reversed initiative pair. Keep every common fixture at or below 70 regular points. Report costs and a separate budget-maximising cohort to expose Captain's larger budget. Distinguish identical deterministic repeats from independent trials.
- [x] Report wins/games and draws by archetype, commander and starting seat, mean individual turns, CP spent divided by CP granted including boosts, special uses per turn, free fills and voluntary rotations per battle. Split mutual and timeout draws. Flag any illegal action or replay mismatch as a failure. Investigate over 60% first-seat wins, over 65% strategy wins or over 10% timeout draws as pilot warnings. Attach representative seeds. Avoid automatic balance changes.

## 4. Integrate and verify
- [x] Update the existing React battle view, placement controls, feedback, log, field guide and results. Verify cancel, target filtering, input lock, keyboard, touch, commander actions and feedback without horizontal scrolling.
- [x] Run npm run e2e at 360px and desktop for capped and research variants through commander → draft → build → deployment → battle → result → export → restart. Run npm test, npm run simulate and npm run build. Serve apps/web/dist locally and verify a static load with no service dependency. Do not deploy.
- [x] Update README, product design, mechanics and architecture docs. Record revision, commands, counts, failures, limitations, simulation tables and manual test cases in evidence.md. Review each spec scenario against evidence before closing.

## Human playtest prompts after implementation

Replay one squad with reversed initiative. Compare attacking twice with using a shield plus an attack. Ask the player to protect a flank by moving a guardian, rotate an exhausted unit and explain its eligibility, then choose a lane after two deaths with one reserve. Record whether commander choice changed a draft pass, whether budget changed the final bench and which battle action changed the outcome. Track duration and voluntary replay interest separately from AI win rates.
