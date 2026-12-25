# Approved prototype design

## Content and affordability

Use 31 original placeholder definitions across three factions. Give each one commander, then distribute 28 regulars 10/9/9. Use faction tendencies toward Assault, Firepower or Tactics with exceptions. Each definition has a unique ID, display name, faction, role, integer points, HP (4–16) and three integer attack values (1–6). Require at least two distinct attacks per card. No rarity weighting, abilities or faction gates. Reject invalid catalogs before dealing.

Commanders cost 20 each. Include ten 10-point, ten 20-point and eight 40-point regulars. Even a player who takes every elite has at least six regulars costing at most 20. Any two of those plus the commander cost at most 60. Seven cheap regulars plus the commander cost 90. Eight bodies are possible, never guaranteed. The same proof covers the bot.

For example, two elites plus commander spend 100. Replacing one elite with two mediums buys a fourth body at the same price. A cheap specialist may be worth taking early to preserve another swap. Show the pool, costs and a provisional lineup total during picks. The commander must start in one of the three active lanes so its role shapes deployment. Marking a card for the lineup never spends points or locks a pick. Equal commander costs simplify feasibility but make commanders primarily mode specialists. Watch for one automatic choice.

## Decisions and information

Both seats see the same commander options and can choose the same definition as separate instances. The bot selects the commander with the largest peak attack. Each pack pick scores regulars by HP plus twice the attack in the commander's strongest mode, divided by points. Use exact ratio comparisons. This intentionally legible preference may overvalue cheap cards. Log bot roster sizes.

The bot enumerates legal subsets including its commander and maximises summed HP plus twice the largest squad attack total in a single mode. Field commander then regulars in descending HP, with remaining regulars queued in that order. Break card ties by ascending ID and subset ties by lexicographically smallest sorted ID list. Break mode ties in Assault, Firepower, Tactics order. Each round the bot maximises immediate enemy kills then effective damage capped at remaining HP, using public board state alone. Commit before player input. Reveal both modes on resolution.

Players see all deployed stats, both queues, HP and a preview of outgoing damage for each mode. Squad mode is a shared constraint, with no attack triangle. For example two attackers with Assault 6/1 and Firepower 3/3 facing 3/3 HP kill one with Assault and both with Firepower. If players always select the highest total, inspect overkill and stat distributions before introducing abilities.

## Boundaries and reproducibility

- packages/game-content owns declarative JSON and schema checks. Validate counts, uniqueness, roles, bounds and cost distribution. No scripts or external franchise content.
- packages/game-engine owns immutable state, commands, legality queries, bot policies and ordered events. Pure TypeScript accepts validated data and an injected seeded shuffle source with explicit state. Stable ID order before Fisher–Yates, versioned generator and unbiased bounded draws. No clock, browser, storage or global randomness. Simulation consumes the same transitions.
- apps/web uses React and Vite. Render one phase at a time from a player projection hiding opponent picks, unseen packs and pending mode. Local controller supplies seed, records elapsed time and offers voluntary local export after results. No network dependency for gameplay. Refresh loses the match. No hidden-state security guarantee on a local client.
- State progresses through commander, draft, build, battle and result. Commands choose commander, pick instance, edit ordered lineup, confirm, choose mode and restart. Reject invalid commands with reasons and unchanged state including RNG. Resolve both seats atomically per pick or round. Preview and actual resolution share targeting logic.
- Record rules, content and generator versions, condition, seed and accepted commands for replay. Derive offers, picks, cuts, rosters, damage, replacements and outcome from events. Keep timing and observer notes outside replay. No identifiers or remote telemetry. Restrict uncapped validation to an explicit research setup. Default and normal restart use the cap.

The bot drafts from the same supply, tying passed cards to later threats. Two-seat denial may distort choices. Compare against independent offers only if observations warrant it. Fixed reserve order keeps battle short but shifts agency into deployment. Check whether players can explain a queue decision.
