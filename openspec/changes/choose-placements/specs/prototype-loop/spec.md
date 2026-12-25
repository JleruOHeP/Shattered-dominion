## ADDED Requirements

### Requirement: Interactive deployment and combat feedback

The game SHALL show the selected warlord with an accessible draft hint and allow lane selection from seeded offers.

#### Scenario: Deploy
- **WHEN** a player confirms their squad
- **THEN** both seats alternate placing warlords and then regular units into empty lanes, with up to three random regular units per choice

#### Scenario: Replace casualties
- **WHEN** a round resolves
- **THEN** both formations briefly show incoming damage and destruction before any replacement choice or result
- **AND** each eligible vacancy gets a fresh offer of up to three remaining cards until lanes or decks run out
