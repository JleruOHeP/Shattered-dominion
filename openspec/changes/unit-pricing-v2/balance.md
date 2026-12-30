# Unit pricing experiment

Keep the eleven prices. Test the nine candidates together before releasing them. More price choices let players spend the last few points, but three lanes and three CP limit how much extra bodies can contribute on one turn.

## Discovery sample

Each column covers 1,000 pods (seeds 0–999) and 2,000 battles. The first column uses commit 7111c6e with the same pricing script. The second includes the new prices and updated specialist preferences. The last adds [nine proposed units](candidates.json) to the second in memory.

| Metric | Original | Repriced | Expanded |
|---|---:|---:|---:|
| Mean unused points | 3.49 | 1.05 | 0.97 |
| Exact spend | 32.20% | 45.05% | 44.95% |
| First player wins | 61.70% | 57.05% | 59.10% |
| Turn limit | 10.95% | 11.70% | 10.10% |
| Mean turns | 15.38 | 16.21 | 14.94 |
| Eight-unit wins | 34.12% | 23.89% | 36.61% |
| Swarm specialist wins | 30.82% | 35.22% | 39.62% |
| Elite specialist wins | 67.92% | 79.25% | 68.55% |
| Two-elite wins | unavailable | 174/200 | 133/170 |

The separate fixed squads in `npm run simulate` reinforced the concern. The seven-unit lineup won 65 of 720 appearances against four other lineups. That measures one specific lineup. The large draft sample also shows eight-unit squads falling behind after repricing.

## Candidate roster

All use existing abilities. Attack targets apply to standard attacks only. A unit with 75 HP survives a single 70-damage Heavy Strike at full health.

| Faction | Unit | Points | HP | Attack | Target | Special | Purpose |
|---|---|---:|---:|---:|---|---|---|
| Kiln | Coal Imp | 8 | 30 | 40 | Opposing | Focus | Cheap lane pressure with a costly ranged finish |
| Kiln | Furnace Pike | 12 | 75 | 20 | Opposing | Strike | Survive one hit and retaliate |
| Kiln | Slag Mortar | 15 | 60 | 30 | Opposing | Blast | Soften several enemies for reserves |
| Zenith | Spark Lancer | 10 | 40 | 40 | Opposing | Strike | Trade a fragile attacker into an elite |
| Zenith | Dawn Rail | 12 | 40 | 35 | Any enemy | Focus | Finish wounded targets for one CP |
| Zenith | Prism Battery | 12 | 65 | 20 | Opposing | Blast | Trade standard damage for splash |
| Hush | Veil Fang | 8 | 40 | 20 | Opposing | Strike | Threaten a heavy hit from a reinforcement |
| Hush | Quiet Knife | 12 | 55 | 35 | Opposing | Assassinate | Reach a high-value target across lanes |
| Hush | Night Watch | 12 | 75 | 25 | Any enemy | Suppress | Survive burst and weaken an adjacent attacker |

Earlier low-damage candidates left the swarm specialist at 32.70% wins and 23.27% turn limits. This iteration gives fragile starters more damage and shifts two 15-point units into the swarm band. The discovery results were used to tune the proposal.

## Fresh seeds 1000–1999

| Metric | Repriced control | With nine candidates |
|---|---:|---:|
| Eight-unit wins | 104/392 (26.53%) | 217/616 (35.23%) |
| Two-elite wins | 229/260 (88.08%) | 167/212 (78.77%) |
| Swarm specialist wins | 34.46% | 40.68% |
| Elite specialist wins | 82.85% | 70.06% |
| Kiln loyalist wins | 68.06% | 60.65% |
| Zenith loyalist wins | 55.75% | 52.59% |
| Hush loyalist wins | 57.79% | 59.09% |
| Turn limit | 12.75% | 9.80% |
| First player wins | 56.40% | 59.20% |
| Second player wins | 30.85% | 31.00% |
| Average turns | 16.38 | 14.94 |

The first player captured most of the decline in draws. Check for opening kills before the other player can respond. Try Coal Imp and Spark Lancer against a two-elite opener with initiative reversed. Coal Imp made 97.58% of squads that drafted it. Test 35 attack if it crowds out other cheap picks. Compare Night Watch and Furnace Pike as starters versus reinforcements. Check whether Prism Battery makes fragile reserves too easy to clear.

### Reading the results

The neutral bot plays the human seat with commanders cycling by seed. Its matched opponent is a seeded specialist from the pod. Both use the same tactical AI. Each draft plays twice with reversed initiative. Draws count as non-wins. These are correlated games. The larger pool changes the packs, and the bots favour different squad sizes. The two-elite figures especially reflect the elite specialist playing against a neutral drafter. Human win rates and individual card effects remain unknown.

Run the README commands with `OFFSET=1000` for the holdout. The [CSV files](results/) count side appearances, so Overall has 4,000 observations per run. First has one observation per battle. Unit rows count squads containing that unit once per appearance. Inclusion measures selection given a drafted copy. hpPerPoint averages enemy HP damage per copy per point, excluding support value.

## Rollout decision

The tables above describe earlier experiments. The approved roster includes all nine additions, with Coal Imp at 35 attack. The [opening CP trial](results/opening-cp.csv) led to a 2 CP opener. The [elite experiment](results/elite-prices.csv) and [validation run](results/elite-holdout.csv) support prices of 33, 38 and 43. The current pricing command runs the released roster. The archived candidates file records the original trial only.
