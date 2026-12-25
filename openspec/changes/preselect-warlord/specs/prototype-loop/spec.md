## ADDED Requirements

### Requirement: Preselect an active warlord

Each seat SHALL lock one of three predefined warlords before the first pack. The draft SHALL contain only regular units.

#### Scenario: Start a draft
- **WHEN** the player selects a warlord
- **THEN** the player starts pick 1 of 14 with an empty pool and cannot change or draft a warlord

#### Scenario: End a draft
- **WHEN** both seats finish two waves of seven picks
- **THEN** each pool holds 14 regular units and each selected warlord is available only to its own squad as a mandatory active unit
