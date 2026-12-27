# Command Point Combat

**Approved by owner in conversation.** Branch `command-point-combat`, baseline `a13bce8`. Implementation authorised.

## Why change combat?

The current player picks one attack mode for the whole formation. Test whether choosing who acts, who receives protection and when to spend CP on positioning can change the outcome with the same drafted squad. A good sign is a player who can explain why giving up an attack to move or protect someone changed their next turn.

## Preserve and replace

| Current behaviour and affected source | Proposed change |
|---|---|
| Preselect-warlord and draft rules, README, draft and builder UI | Preserve three pre-draft choices, two passing waves of seven, mixed factions, marked picks, 100 points and the isolated uncapped research mode. Show commander cost and ability throughout. |
| Active 20-point warlord in the first three, 3–8 total entries, bot starts with 80 points | Separate commander from 3–8 drafted combatants. Derive remaining budget for both seats. Replace the old active-warlord validation and elite example. |
| Choose-placements requires alternating random offers for opening and casualty replacement | Let each seat arrange its full squad before battle. The bench is the complement of the chosen three. Fill casualties from the full bench on the owner's next turn. Retire random offers. |
| Global modes, simultaneous damage, automatic targeting, round pause and 20-round limit | Individual actions with immediate resolution. Keep casualty feedback and history per action. Replace the round limit with a proposed equal-turn draw boundary. |
| Catalog validation, draft scoring, AI and simulation depend on the attack triple | Migrate regular units in place, change scoring and preserve original data for old replays. No new faction or artwork project. |
| Older OpenSpec changes and tests | Supersede only the conflicting rules for new matches. Keep old replay fixtures and passing, ownership, budget and restart coverage. |

## Decisions requested

These recommendations fill gaps in the brief. Approve together or amend by number before implementation.

1. **Squad size and elite access.** Require three starters, allow up to eight combatants plus one commander. Keep regular costs 10/20/40. Two elites plus the cheapest third unit and commander cost 105. Test one elite plus two regulars against wider squads. If two elites are essential, consider 35-point elites separately. That would allow two with Frontier Captain but changes the draft economy.
2. **Deployment and initiative.** Choose all three lanes directly, lock both setups independently, reveal together and use a seeded 50/50 starting seat. This is setup only. All battle actions are public and sequential. Show enemy bench count, keep unplayed identities private.
3. **Timing.** Spend free commander actions before CP reaches zero. Zero ends the turn immediately. Require filling as many vacancies as possible for free before paid actions, with owner choice of unit and lane. This prevents hiding an entire side on the bench.
4. **Combat numbers.** Use the proposed health scale, ability values, durations and defence rules in the design. Only the named Defend action qualifies for Iron Marshal. No extra cooldowns, critical hits or random misses.
5. **Stalemates.** Draw on simultaneous elimination or after 40 individual turns, with annihilation checked first. No HP tiebreak or alternative objectives.

## Limits and evidence

One solo match, local replay and static web output. No separate decks, hidden orders, multiplayer, accounts, backend, upgrades, monetisation, persistence, new infrastructure or dependencies. Human validation remains necessary even if simulations pass.

See [technical design](design.md), [acceptance scenarios](specs/command-point-combat/spec.md) and [staged plan](tasks.md).
