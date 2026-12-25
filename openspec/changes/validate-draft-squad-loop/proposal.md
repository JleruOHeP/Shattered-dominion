# Validate the draft and squad loop

**Approved by owner in conversation.** This change proposes one local solo web match. The prototype baseline is approved. The confirmed pillars in the vision and game design are limited drafting, points-based construction and an original world.

## Decision to make

Will players pass an attractive unit to keep a squad affordable, see the consequences in battle and want another draft? A win rate alone cannot answer this. Look for a player who can explain both the pick and its payoff or regret.

## Design review and proposed scope

| Source | Gap or tension | Recommendation for this experiment |
| --- | --- | --- |
| mechanics/drafting and product/vision | Fresh trios hide scarcity across picks. Full draft tables add seats and bot assumptions. | One commander trio then two waves of seven-card packs exchanged with one bot. Fourteen unit picks include two forced last cards. Returning packs expose one rival's preferences. This cannot establish multi-seat signalling. |
| mechanics/deck-building and world/factions | A random pool can strand a player. Restricting factions further confounds affordability. | Bound costs so every draft supports three units. Allow mixing. Use three faction stat profiles with no loyalty bonuses. Test whether cheap bodies overwhelm elites. |
| mechanics/combat and card-abilities | A universal best attack makes mode choice trivial. Empty lanes can lock combat. Commander death could erase reserve value. | Simultaneous damage, visible tradeoffs between modes, deterministic fallback targets, ordinary commander casualties and a round limit. Defer triggered effects until base decisions prove interesting. |
| product/game-design and mechanics/progression | Extra picks are optional in one account and expected in the other. Five fights delay a fresh draft and mix progression with initial squad quality. | One battle, result, fresh draft. Revisit run length and rewards after validation. |
| product/roadmap and architecture/overview | Platform work could precede evidence of replay appeal. | Mobile-first browser, local diagnostic export. Defer Android packaging, campaign, saves, Phaser, backend, multiplayer, monetisation and permanent power. |

## Approved scope

The owner approved the draft format, cost bounds and roster rules, combat timing and loss conditions, and the comparison protocol below. Approval authorises the tasks in this change only. See [design](design.md), [acceptance scenarios](specs/prototype-loop/spec.md) and [plan](tasks.md).

## Playtest decision

Recruit 12 target players familiar with limited drafting. After a common rules walkthrough each plays two complete matches. A uses 100 points. B keeps costs visible but removes the cap for research only. Give six players A first and six B first. Within each order reverse the assignment of two fixed seeds for half the players. Keep bot, content and UI constant, including the bot's 100-point limit. Record order, seed, outcomes and duration. Different picks can change returning packs. B may be easier, so record perceived difficulty and inspect preferences by outcome and order.

Before revealing the hypothesis ask which match they would repeat and why. Review a specific pick, a cut and a combat consequence with each player. Offer an optional fresh capped draft with no reward. Count each participant once per measure.

- Pass to a larger test if at least 9/12 finish A unaided within 15 minutes, 8/12 explain a budget-driven pick or pass linked to their final lineup and battle, 8/12 prefer A and 6/12 actually start another capped draft.
- Record separately who inferred a missing card and changed a pick. If fewer than four do so, compare fresh trios against passing next. The cap comparison cannot establish the value of passing.
- If completion fails, fix friction and repeat. If comprehension is high but preference or replay misses, inspect unused picks, roster sizes and dominant modes before trying one cost or combat change at a time. Pause expansion after a second failed test.

These are proposed pilot thresholds, with no statistical claim. Record counts, anonymised examples and contrary cases. See [implementation evidence](evidence.md). Human playtesting remains pending.
