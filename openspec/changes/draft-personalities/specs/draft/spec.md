## ADDED Requirements
### Requirement: Draft preferences
Each AI SHALL prefer Kiln, Zenith, Hush, 40-point, 10-point or 20-point units using only its own pool and pack.

#### Scenario: Draft a pod
- **WHEN** a pod starts
- **THEN** three different profiles remain fixed for both waves, reproducible from the seed

#### Scenario: Build a squad
- **WHEN** a bot is matched
- **THEN** its preference influences legal squad selection without changing budget, ownership or combat rules

#### Scenario: Inspect a match
- **WHEN** the draft ends
- **THEN** the matched rival's preference is shown in the builder and in the results deck review
