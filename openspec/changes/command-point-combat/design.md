# Proposed rules and technical design

## Match setup and economics

Retain U00 Orra Venn as Iron Marshal (Kiln), U01 Calder Rhys as Rift Architect (Zenith) and U02 Sela Nyx as Frontier Captain (Hush). Show names and archetypes together. Commander IDs cannot occur in packs, lanes, the bench or casualty counts. Keep portraits, regular IDs U03–U30, names, factions and card costs. A player can always afford three starters. Even taking all eight elites leaves six picks costing at most 20 each, and the smallest combat budget is 70.

| Commander | Cost | Combat budget | Modifier |
|---|---:|---:|---|
| Iron Marshal | 30 | 70 | First successful Defend each own turn costs zero and exhausts its actor |
| Rift Architect | 25 | 75 | Explicit zero-cost command adds 2 current CP once per match, allowing up to 5 |
| Frontier Captain | 15 | 85 | First successful voluntary rotation each own turn costs zero |

The 10-point unit increments strand 5 points for Architect and Captain. Marshal and Architect have the same effective buying power. Captain can field eight cheap bodies and may rotate a fresh fourth attacker, though CP still limits attacks. Measure commander pick rate in human tests, spend and matchups before retuning.

## Resolution contract

- Use left, centre, right indices 0–2. Choose exactly three distinct starters from the locked squad. All others begin healthy on the bench. The AI chooses from its own roster without inspecting human placement. Seed initiative independently of pack shuffle so earlier draft behaviour cannot change it.
- Start the owner's turn with configured CP (default 3), ready all surviving units including reserves, reset per-turn discounts, expire due statuses, resolve start triggers, check victory, then fill vacancies for free. If short on reserves, choose which gaps to fill. Reinforcements may act now. No voluntary skipping while a vacancy and reserve exist.
- In the action phase, validate seat, phase, live IDs, activation, target and effective cost against one snapshot. Reject atomically with a reason. On acceptance charge once, consume applicable modifiers, mark activation, resolve effects, remove casualties and evaluate victory. An action and all its area hits form one batch. A side with an empty front and living bench survives. If there are no legal attacks the active side can still reposition, support or end.
- End manually or immediately at zero CP. Resolve end triggers including expiry, check victory, discard remainder and transfer. At the end of turn 40, draw if both sides survive. Resolve simultaneous defeat as a draw after the entire batch. Stop processing on terminal outcomes. Current abilities need not manufacture a simultaneous defeat just to exercise that rule.
- Process triggers in active seat then opposing seat order, left to right, then stable ID and declared effect order. Apply scheduled expiry on the bench too. Bench units cannot target, be targeted or project auras. No bench healing or activation refresh from movement.

| Command | Base CP | Activation and targets |
|---|---:|---|
| Standard attack | 1 | Ready active actor, printed enemy pattern, exhaust |
| Special | 2 | Ready active actor, printed pattern, exhaust |
| Defend | 1 | Ready actor, self, reduce each incoming hit by 15 until own next start, exhaust |
| Swap | 1 | Two occupied adjacent friendly lanes, exhausted units allowed |
| Rotate | 1 | Exchange one living active with one living reserve, either may be exhausted |
| Reinforce | 0 | Mandatory fill phase only, choose reserve and vacant lane |
| Boost | 0 | Architect only, action phase, once per battle |
| End | 0 | Action phase only |

Store all costs, starting CP, draw boundary, modifiers and effect values in validated configuration. Never use a printed cost to bypass a discount or a discount to bypass activation. Example Captain turn: attack with left, rotate it out for free, use the incoming medic's special for 2. The first attacker stays exhausted on the bench.

## Patterns and effects

Opposing selects the facing enemy. If absent, allow the nearest occupied enemy lanes, with player choice on equal distance. Adjacent enemy means exactly one lane away horizontally on the opposing side. Any enemy covers all occupied opposing lanes. Any ally includes self. Adjacent ally excludes self and requires distance one. Self requires the actor. No diagonal fallback on restricted specials. Give every unit an opposing or any-enemy standard attack so isolated survivors can fight.

Start regular maximum HP at old HP × 10 (40–150) and standard damage at old peak attack × 10 (20–60). Store migrated values explicitly for later tuning. One declarative special per unit, optional passive. Example initial assignments for review:

| Unit | Standard target | Special or passive |
|---|---|---|
| Ash Runner, infantry | Opposing | Suppress an adjacent enemy, −15 standard damage through the end of its next turn |
| Sun Needle, sniper | Any enemy | Focused shot, 40 to any enemy |
| Ember Guard, guardian | Opposing | Shield Ally absorbs 30 on any ally until owner's next start. Passive reduces damage to adjacent allies by 10 |
| Signal Monk, medic | Opposing | Field Treatment restores 35 to any injured ally, capped at maximum HP |
| Ghost Array, assassin | Opposing | Assassinate any enemy for 65 |
| Orbital Pike, artillery | Opposing | Blast any enemy for 45 and its occupied neighbours for 20 each |
| Brass Knight, protector | Opposing | Fortify an adjacent ally for 25 reduction per hit until owner's next start |

Encode target, trigger, effect kind, value, duration and optional splash in validated data. Reuse templates across the remaining units. Commander cost modifiers and CP gain use the same trigger and effect vocabulary. No executable content. Debuff standard damage first, then apply the strongest applicable flat reduction including passive protection, clamp at zero, consume shield and subtract remaining damage from HP. Specials ignore attack debuffs. Same-type temporary buffs or debuffs keep the stronger value and refresh duration, shields use the greater of remaining and granted capacity. No additive reduction stacking. Snapshot adjacency before an area hit so a guardian dying in that batch still protects neighbours. Recompute auras after movement. Example: 50 standard minus 15 suppression, 10 protection and 20 shield yields 5 HP loss.

## Components

- **packages/game-content** currently infers Card from JSON and validates one 20-point commander per faction plus an attack triple. Split discriminated unit and commander definitions. Validate references, bounds and legal combinations. Keep the 28-unit cost distribution and sorted IDs.
- **packages/game-engine** currently combines draft, bot, replay and combat in index.ts. Retain the public session entry point. Separate typed battle state, action queries, effect resolution, outcome policy and bot policy. Track immutable per-seat commander usage and CP, instance records keyed by seat and ID, lanes and bench by ID, turn, phase and statuses. No duplicate mutable cards. Keep platform time and presentation out of rules.
- One pure transition accepts state and command and returns next state plus ordered events or a rejection. Shared legal-action queries drive previews, validation, AI and simulation. Emit turn, cost, activation, placement, movement, applied/expired status, absorption, healing, damage, defeat and result events with source, target and actual deltas. Keep an immutable event trail or reproducible event stream. Inject seeded randomness only where needed. Version rules, content, configuration and generator. Freeze legacy rules1–3 and catalog for replay only. Record both seats' committed actions, deployment, seed and initial conditions for new replays so later AI changes cannot alter history.
- **AI** consumes the same seat projection and legal actions as the player. Replace attack-triple draft and subset scoring with cost-aware health, damage and role coverage. Explore legal first actions and bounded follow-ups, scoring kills, net damage, prevented lethal hits, effective healing, exposed value, targeting after swaps and safety after rotation. Penalise wasted CP, overheal and reversing moves. Include End. Break ties by stable command order. No lookahead into private choices. Test with paired hidden benches.
- **apps/web** retains React, Vite, the pre-draft hint, passing UI, builder, existing art and results. Update stats, cost previews and field guide. Show both formations, public commanders, turn owner, CP, bench and event log. Select actor → action → highlighted target → confirm. Allow cancel without state change. Show effective CP, disabled reasons, effect duration, ready/exhausted labels and damage or destroyed feedback before removing card visuals. Distinguish exhaustion from movement eligibility. Lock input during AI actions and feedback. Use text plus colour, keyboard and touch support at 360px. No human timer.
- **Tests and release** update tests/rules.test.ts, flow.spec.ts and simulate.ts. The current npm test script selects a single file. Expand discovery if splitting tests, excluding Playwright. Build apps/web/dist as today. Pushes to any branch containing this workflow automatically run unit tests, build web-dist and publish to the same live S3 site. Tags and branch deletions do not deploy. AWS OIDC must trust the pushing branch. Manual deployments can build any source branch.
