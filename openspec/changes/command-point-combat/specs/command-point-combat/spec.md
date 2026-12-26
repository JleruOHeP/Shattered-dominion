## ADDED Requirements

### Requirement: Draft and construct a legal squad

The game SHALL retain seeded passing and enforce the approved squad and commander limits independently of battlefield position.

#### Scenario: Preserve draft supply
- **WHEN** each seat locks a commander and makes 14 picks across two seven-card waves
- **THEN** each pool contains 14 regulars, all 28 are accounted for, no commander is offered and the draft hint shows the selected modifier and cost

#### Scenario: Validate spending
- **WHEN** Marshal selects a 40, a 20 and a 10
- **THEN** 100 is legal, adding another 10 fails and unowned or duplicate instances, missing commanders and fewer than three or more than eight combatants fail even in uncapped research mode

#### Scenario: Lock deployment
- **WHEN** both seats choose three distinct owned starters
- **THEN** the chosen lanes are respected, all other squad units form their respective benches, commanders occupy no slots and neither seat sees the other's choices before locking

### Requirement: Spend CP on alternating turns

The engine SHALL apply configured costs and one attack, special or Defend activation per unit per owner turn, with atomic rejection.

#### Scenario: Exhaust and reject
- **WHEN** a ready unit attacks for 1 of 3 CP and then attempts a special
- **THEN** it is exhausted, 2 CP remain and the failed action changes no state, usage flag, random state, accepted command history or combat event

#### Scenario: Insufficient points or wrong seat
- **WHEN** a ready unit tries a 2 CP special with 1 CP or the inactive seat submits any action
- **THEN** reject with a reason and no charge

#### Scenario: End and reset
- **WHEN** a seat ends with 2 CP or spends its last point
- **THEN** end triggers run once, unused CP vanish and the other seat begins with 3 CP, fresh per-turn discounts and all living units ready including reserves

#### Scenario: Configurable economy
- **WHEN** a test ruleset changes starting CP and attack price
- **THEN** legal actions, previews, deductions, AI and replay all use that ruleset

### Requirement: Apply commander effects

Both seats SHALL receive only their selected persistent squad modifier.

#### Scenario: Marshal
- **WHEN** two different ready units Defend on the same turn
- **THEN** the first pays zero, the second pays one and both exhaust. A shield special does not spend the discount

#### Scenario: Architect
- **WHEN** Boost is used at 3 CP
- **THEN** CP becomes 5, another use fails even on later turns and the next normal refresh remains 3

#### Scenario: Captain
- **WHEN** a free casualty reinforcement precedes two voluntary rotations
- **THEN** the rotations cost zero and one respectively

### Requirement: Resolve targeted effects

The engine SHALL support all six patterns, data-driven effects and position-dependent protection using the ordering in the design.

#### Scenario: Empty lane
- **WHEN** a centre attacker faces a gap and both enemy wings are occupied
- **THEN** either wing is valid for opposing attacks. With a centre enemy only that enemy qualifies. An adjacent-enemy effect never selects the facing lane

#### Scenario: Friendly and enemy scope
- **WHEN** the left actor queries targets on full boards
- **THEN** adjacent ally selects friendly centre, self selects only left, any ally includes all three friendlies and any enemy includes all three enemies. No pattern includes reserves or defeated units

#### Scenario: Resolve shields and healing
- **WHEN** a unit with 30 shield and 15 reduction takes 55 damage
- **THEN** it loses 10 HP and the shield is spent. A subsequent 35 heal on a unit missing 10 restores exactly 10

#### Scenario: Suppression and protection
- **WHEN** a suppressed attacker with base 50 hits a neighbour of a guardian with 20 shield on the target
- **THEN** 5 damage reaches HP. Moving away removes the aura, duplicate reductions use the strongest and suppression expires at the end of the affected unit's next turn even on the bench

#### Scenario: Burst and splash
- **WHEN** Assassinate hits an unprotected 60 HP target
- **THEN** 65 raw damage removes it without negative HP or spillover. A separate centre Blast hits all occupied lanes for 20/45/20 before casualty cleanup

### Requirement: Preserve identity through movement and casualties

The engine SHALL preserve HP, statuses and activation on movement and separate voluntary rotation from free reinforcement.

#### Scenario: Swap and rotate
- **WHEN** an injured exhausted unit swaps with an adjacent ally, rotates out and later returns that turn
- **THEN** its damage, exhaustion and unexpired statuses remain. A fresh replacement may act. A wing-to-wing swap fails

#### Scenario: Reinforce short-handed
- **WHEN** two units die and only one reserve remains
- **THEN** neither casualty returns, both slots stay vacant until the owner's next turn and the owner fills either one at zero cost before acting

### Requirement: Finish by annihilation or deterministic draw

The engine SHALL evaluate living units across lanes and bench after each complete effect batch.

#### Scenario: Empty front
- **WHEN** the final active unit falls with a surviving reserve
- **THEN** combat continues and reinforcement is available at the next owner start

#### Scenario: Terminal priority
- **WHEN** a batch removes the last combatants on one or both sides
- **THEN** the surviving side wins or mutual elimination draws, including on turn 40. With both sides alive after turn 40 the result is a draw and further actions fail

### Requirement: Shared AI and replay rules

AI, simulations and human clients SHALL use identical battle transitions and seat permissions.

#### Scenario: Fair and legal decisions
- **WHEN** hidden opponent bench identities change while the visible position stays fixed
- **THEN** the deterministic bot selects the same legal command and pays the same effective price as a human

#### Scenario: Reproduce a match
- **WHEN** the same versioned seed and accepted commands are replayed headlessly
- **THEN** deployments, CP changes, effects, casualties, ordered events and result match exactly. Older supported exports still resolve using their original rules

### Requirement: Play a complete match on mobile and desktop

The web client SHALL expose turn, CP, commanders, health, statuses, availability, valid targets, bench, feedback and action log without requiring hover.

#### Scenario: Confirm a targeted action
- **WHEN** a player selects a unit and action on a 360px viewport
- **THEN** legal targets, price and ability description are visible before confirmation, invalid targets and unaffordable actions are disabled with reasons and cancellation costs nothing

#### Scenario: Complete the loop
- **WHEN** a player drafts, builds, deploys, fights the AI and reaches results
- **THEN** damage and destruction are legible, AI input is isolated, replay export works and restart resets all match state and research overrides
