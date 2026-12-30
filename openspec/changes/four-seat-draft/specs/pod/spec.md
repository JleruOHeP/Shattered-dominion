## ADDED Requirements

### Requirement: Four-seat pod
Each seat SHALL make 12 picks across two waves. Each six-card pack SHALL contain distinct definitions and copies from different packs MAY repeat.

#### Scenario: Pack passes
- **WHEN** all four seats pick from their own packs
- **THEN** the remaining cards pass to the next seat, returning after four picks

#### Scenario: Opponent
- **WHEN** drafting ends
- **THEN** select one of the three bots at random and build its squad solely from that seat's picks

### Requirement: Results
The game SHALL offer a complete opponent deck breakdown only after battle.

#### Scenario: End match
- **WHEN** results open
- **THEN** show on request the commander, original starters and reserves, individual costs and total including casualties
