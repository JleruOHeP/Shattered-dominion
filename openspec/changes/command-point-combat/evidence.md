# Command Point Combat verification

Revision rules4/cards2/lcg1 on command-point-combat based on a13bce8. The proposal was approved in conversation before implementation. No human playtest results are claimed.

## Local gates

- Baseline passed nine tests, four browser flows, production build and existing simulations.
- npm test passed 30 tests across three files. npm run build passed TypeScript and produced static assets in apps/web/dist.
- CHROMIUM_PATH=/usr/bin/chromium npm run e2e -- --workers=4 --fully-parallel passed four Chromium flows against Vite. Repeated with STATIC_BUILD=1 against the built directory on Python's static server, four passed. The static server initially logged a missing default favicon, addressed by an embedded icon in the final build. No AWS publication was performed.
- The first browser run timed out at the transition from deployment in two capped cases. The browser test now explicitly clicks Begin battle and asserts the arena appears. Touch coverage remains on picks, deployment, confirmation and targeting. Automation shortens feedback delays. Review real-time pacing manually.
- npm run simulate checked 1,000 full seeded drafts, all three commander budgets per draft, one replay of each match with identical events, 1,000 opposite-initiative rematches, 1,800 fixed strategy matches and 200 high-spend matches. Checks cover legal transitions, HP bounds, identity, permanent casualties, turn limits and nonnegative CP. Replays are excluded from win rates.

## Scenario map

| Scenarios | Evidence |
|---|---|
| Draft supply, spending, deployment | rules.test.ts plus full browser flows and simulation roster validation. legacy.test.ts preserves previous behaviour for saved games. |
| Exhaustion, rejection, turn reset, configurable economy, three commander modifiers | combat.test.ts checks state snapshots, CP, discounts and boost use. rules.test.ts checks non-default rules on replay. |
| Empty lanes, friendly and enemy scope, shields, healing, suppression, splash and burst | combat.test.ts exercises all six patterns and concrete values, including overkill, a guardian dying during area damage and expiry on the bench. |
| Swap, rotation, reinforcement, empty front and terminal priority | combat.test.ts checks retained exhaustion, two rotation costs, missing reserves, free fills, last-turn priority and the synthetic mutual draw policy. |
| AI fairness and deterministic replay | combat.test.ts varies the private bench and exercises tactical choices. simulate.ts and flow.spec.ts compare exported event traces. |
| Confirm action and complete loop | flow.spec.ts uses keyboard and touch at 360 and 1280 CSS pixels with and without the budget cap. Checks cancellation, target gating, reinforcement, export and restart. |

## Simulation method

Draft seeds 0–999 use the same heuristic on both sides. The human seat cycles commanders. The bot uses a seeded selection. Each initiative rematch holds cards, commander assignments and formations fixed. Fixed fixtures use ten formation seeds, both starting seats and all nine ordered commander pairs for every pair of distinct archetypes. All five rosters cost 70 before commanders. Standalone fixtures can share unit definitions across opponents. The separate budget cohort uses 100 shuffled split pools with both starting seats and prioritises full affordable spend. See tests/simulate.ts for exact IDs and seeds.

Rows count seat appearances. A match contributes to multiple groups. Turns are per battle. CP use is spent divided by granted including boost. Specials are per own turn. Fills and rotations are per seat per battle. The bot is deterministic and roster repeats are correlated. These numbers diagnose strategy and policy interactions, not player preferences.

| group | games | wins | win% | timeout | mutual | turns | CP% | specials per own turn | fills | rotations |
|---|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|
| reversed draft first | 1000 | 647 | 64.7 | 43 | 0 | 12.78 | 88.7 | 0.75 | 2.19 | 0.57 |
| reversed draft second | 1000 | 310 | 31.0 | 43 | 0 | 12.78 | 83.3 | 0.70 | 2.65 | 0.38 |
| draft first | 1000 | 643 | 64.3 | 45 | 0 | 12.49 | 88.6 | 0.76 | 2.15 | 0.57 |
| draft second | 1000 | 312 | 31.2 | 45 | 0 | 12.49 | 83.7 | 0.71 | 2.65 | 0.41 |
| draft Iron Marshal | 667 | 262 | 39.3 | 36 | 0 | 12.55 | 78.7 | 0.67 | 2.39 | 0.18 |
| draft Rift Architect | 667 | 369 | 55.3 | 36 | 0 | 12.55 | 89.3 | 0.78 | 2.13 | 0.54 |
| draft Frontier Captain | 666 | 324 | 48.6 | 18 | 0 | 12.37 | 90.5 | 0.75 | 2.68 | 0.76 |
| elite | 720 | 390 | 54.2 | 58 | 0 | 14.57 | 80.4 | 0.70 | 0.00 | 0.00 |
| wide | 720 | 172 | 23.9 | 73 | 0 | 15.87 | 89.6 | 0.84 | 3.79 | 0.72 |
| fixture first | 1800 | 942 | 52.3 | 252 | 0 | 16.10 | 90.1 | 0.76 | 1.20 | 0.62 |
| Iron Marshal | 1200 | 502 | 41.8 | 183 | 0 | 16.70 | 84.7 | 0.75 | 1.25 | 0.26 |
| Rift Architect | 1200 | 571 | 47.6 | 158 | 0 | 15.48 | 88.9 | 0.79 | 1.26 | 0.42 |
| Frontier Captain | 1200 | 475 | 39.6 | 163 | 0 | 16.13 | 90.1 | 0.73 | 1.28 | 0.59 |
| defence | 720 | 173 | 24.0 | 187 | 0 | 20.88 | 92.1 | 0.80 | 0.81 | 0.74 |
| aggression | 720 | 551 | 76.5 | 22 | 0 | 10.31 | 84.6 | 0.63 | 0.90 | 0.36 |
| support | 720 | 262 | 36.4 | 164 | 0 | 18.90 | 89.5 | 0.76 | 0.82 | 0.30 |
| budget Iron Marshal | 136 | 52 | 38.2 | 9 | 0 | 13.48 | 81.5 | 0.71 | 2.19 | 0.18 |
| budget Rift Architect | 132 | 70 | 53.0 | 3 | 0 | 11.49 | 88.4 | 0.81 | 2.33 | 0.45 |
| budget Frontier Captain | 132 | 71 | 53.8 | 2 | 0 | 12.00 | 91.7 | 0.78 | 2.52 | 0.75 |

## Findings and next human checks

- Opening initiative won 64.5% across paired draft matches. The initial seed mapping favoured one seat on consecutive integers (856/1,000). Mixing the initiative seed improved the split to 510/490. The advantage persisted when swapping initiative. Replay the same formations with reversed starts and compare how many units act before the first casualty.
- Aggression won 76.5% of fixed fixtures, while wide squads won 23.9%. Compare burst against protection and test whether rotating an injured elite is worth an attack. The fixed cohort includes a different mix of opponents from the draft cohort.
- Fixed matchups reached the turn cap in 252/1,800 cases. Defence and support had 187 and 164 timeouts respectively in 720 appearances each. Check shielding and healing loops. Draft timeout examples include seeds 33 and 48 with the simulation's picks and policy.
- The AI compares immediate value and a follow-up after movement. It does not plan multi-turn combinations. No card stats were retuned from these results. Test Captain rotation with an exhausted unit and Architect burst before modifying the economy.

## Hosted browser follow-up

The first GitHub run timed out in three Chromium cases after the local suite passed. The revised flows assert the count after each pick, selection and deployment and move the pointer away from the expanding hint. They use touch for the first pick and cancellation, keyboard for commander selection and clicks for changing lists. The revised four-case local suite passed. Individual locator timeouts are bounded for failure diagnosis.
