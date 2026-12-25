## ADDED Requirements

### Requirement: Draft a finite pool

The game SHALL give each seat one commander choice from three followed by two waves of seven simultaneous picks. Shuffle 28 distinct regulars once and deal consecutive blocks of seven to human then bot for each wave. Each seat SHALL remove one card from its current pack before exchanging remainders. The player SHALL see prior picks, current pack, wave, pick number, card details and provisional squad cost.

#### Scenario: A pack returns
- **WHEN** each seat has picked twice in wave one
- **THEN** the player sees five cards from the opening pack excluding their first pick and the bot's second pick
- **AND** the bot made each choice without seeing the player's concurrent choice

#### Scenario: Exhaust the supply
- **WHEN** both waves end including the singleton picks
- **THEN** each seat owns 14 regulars and one commander, every regular appears exactly once across pools and matching commanders have distinct instance IDs

### Requirement: Construct and deploy a squad

The builder SHALL accept only 3–8 distinct owned instances including exactly one commander, at most 100 points including commander, with the commander in one of three ordered active lanes. Remaining selections SHALL form a visible ordered reserve queue. Mixed factions and underspending SHALL be legal. Only the research comparison may waive the human cap.

#### Scenario: Trade power for depth
- **WHEN** a commander and two elites cost 100 and the player swaps one elite for two 20-point regulars of different factions
- **THEN** both configurations are legal and the fourth unit enters reserve in the second

#### Scenario: Reject invalid confirmation
- **WHEN** the lineup costs 110, contains two or nine units, repeats an instance, uses an unowned card, lacks a commander, includes two commanders or benches its commander
- **THEN** each fault independently blocks battle with a visible reason and preserves the editable lineup

#### Scenario: Research control
- **WHEN** the same otherwise legal 110-point lineup is confirmed in condition B
- **THEN** only the human may use it and all other validation remains active

### Requirement: Resolve simultaneous attacks

The engine SHALL start both squads at full HP. Each round each seat chooses one mode for all living active units. Each deals its printed mode value to the opposite lane or nearest occupied enemy lane by index distance, preferring the lower index on ties. Lock targets from the starting board, sum damage per target, clamp HP at zero and remove all casualties together. No spillover, retargeting after damage or healing. Fill vacant lanes from lowest index first on both sides from the front of each queue. Replacements first attack next round. Surviving units stay in place.

#### Scenario: Focus fire into a gap
- **WHEN** enemy lanes 1 and 3 are occupied and attackers in lanes 1 and 2 deal 2 and 4 to a 5 HP unit in lane 1
- **THEN** both hits land on lane 1, that unit still attacks and no excess damage reaches lane 3

#### Scenario: Commander falls with another casualty
- **WHEN** the commander in lane 1 and the unit in lane 3 die with one reserve available
- **THEN** the reserve fills lane 1, lane 3 stays empty and commander loss alone does not end battle

### Requirement: Finish and restart

After replacements the game SHALL award victory to the sole side with living units, draw on mutual elimination and otherwise continue through round 20 at most. If both sides survive round 20 the result SHALL be a draw. Results SHALL show the cause, round history including modes, targets, HP changes and replacements, and offer a fresh capped draft.

#### Scenario: Last exchange
- **WHEN** the final units kill each other without reserves
- **THEN** both attacks resolve and the match is a draw regardless of seat order

#### Scenario: Round limit
- **WHEN** round 20 leaves one surviving squad
- **THEN** it wins, while two surviving squads would draw without a round 21

#### Scenario: Start again
- **WHEN** the player restarts after results
- **THEN** a new seed opens commander selection with no prior pool, bonuses or battle state

### Requirement: Reproduce and inspect a match

The game SHALL provide local replay evidence and deterministic rules independent of UI and storage. The mobile web flow SHALL support touch without hover and show both formations, queues and outgoing damage previews before mode selection.

#### Scenario: Reproduce the result
- **WHEN** a completed export is replayed headlessly with identical versions, seed, condition and commands
- **THEN** offers, bot actions, ordered battle events and final state match exactly

#### Scenario: Invalid action
- **WHEN** a player picks an absent card or submits an attack during construction
- **THEN** the command returns a reason without advancing state or randomness

#### Scenario: Phone viewport
- **WHEN** a player completes a match at 360 CSS pixels wide
- **THEN** picks, lineup ordering, attack previews, resolution, results and restart work without horizontal page scrolling or hidden controls
