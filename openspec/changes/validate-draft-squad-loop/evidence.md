# Prototype 0.1 verification

Local working tree based on ca4411e, rules1/cards1/lcg1. Node 24.22.3. Dependency versions in package-lock.json. No human results yet.

| Check | Local result |
| --- | --- |
| npm run build | TypeScript and Vite passed |
| npm test | 7 Vitest tests passed |
| npm run simulate | 1,000 seeds (0–999), each run twice with matching records, no invalid rosters or nontermination |
| CHROMIUM_PATH=/usr/bin/chromium npm run e2e | 4 Playwright flows passed, seed 42, widths 360 and 1280, both conditions |

## Scenario coverage

All checks below passed. Rule tests are in tests/rules.test.ts and browser checks in tests/flow.spec.ts.

| Spec scenarios | Check |
| --- | --- |
| A pack returns, Exhaust the supply | Golden shuffle and finite supply test. Seed 42 starts U03 U09 U07 U26 U05 U23 U27. Taking U03 passes the other six. |
| Trade power for depth, Reject invalid confirmation, Research control | Ownership and limits test, builder rejection test and both browser conditions |
| Focus fire into a gap, Commander falls with another casualty | Focus and reinforcement test. Hits [6,0,1] kill the 5 HP target, its attack still lands and the first reserve replaces the fallen commander. |
| Last exchange, Round limit | Exchange and limit precedence test |
| Start again, Phone viewport | Browser tests include tap, keyboard selection, reorder, mode selection, no page overflow and reset from B |
| Reproduce the result | Browser exports replayed headlessly and compared against full history. Golden shuffle test also compares draft state. |
| Invalid action | Invalid command and builder tests compare unchanged state |

## Balance observations

The first catalog produced 168 elite wins in 168 initial fixtures. Both bots picked the same commander and 131/1,000 matches drew. We varied HP and secondary attacks, rotated the simulated human commander, and broadened formation and policy coverage. Because the fixtures changed, these counts are diagnostic and do not isolate the tuning effect.

Final simulated human seat won 498, lost 415 and drew 87 by mutual elimination. Matches lasted 5–9 rounds. Mode counts were 7,199 Assault, 2,791 Firepower and 3,638 Tactics. Of 2,000 squads, 1 had five units, 248 had six, 1,409 had seven and 342 had eight. In 504 separate elite versus swarm fixtures, elites won 312, swarms won 156 and 36 drew. No final warning threshold triggered. The regular bot always selects Orra Venn on tied peak attacks. Track predictable passes and whether humans also converge on seven units. Fixtures include repeated combinations and are not independent player samples.

## Facilitator sheet

Use the common Field guide for the walkthrough. Run three participants per row. Append the query to the local root URL. A has a cap and B waives it for the player only. Start a new page for each assigned condition.

| Group | First | Second |
| --- | --- | --- |
| 1 | ?seed=42 | ?seed=317&research=B |
| 2 | ?seed=317 | ?seed=42&research=B |
| 3 | ?seed=317&research=B | ?seed=42 |
| 4 | ?seed=42&research=B | ?seed=317 |

Record anonymous group and seat, assistance, elapsed time, roster size, outcome and perceived difficulty per match. Ask which they would repeat and why. Ask for a specific pass, cut, queue choice and consequence. Note any response to missing cards. Offer another draft without a reward and record whether they start. Apply the thresholds in proposal.md. Leave task 4.2 open until observations and recommendation are recorded.
