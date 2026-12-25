# Shattered-dominion

Original draft-first tactical card game for web and Android. Draft a limited pool, build a squad under a points cap and fight turn-based battles.

## Start here
- [Vision](docs/product/vision.md)
- [Game design](docs/product/game-design.md)
- [Architecture](docs/architecture/overview.md)
- [Roadmap](docs/product/roadmap.md)
- [Agent instructions](AGENTS.md)

Prototype 0.1 is ready for local playtesting. No license has been selected.

## Local play

Use Node 24 and npm. Run `npm ci` then `npm run dev` and open the local URL printed by Vite. Select one of three predefined warlords before drafting. Your warlord reserves 20 points and one active lane. Draft 14 regular units, build a squad and battle. Refresh discards the match. Export a replay from the results screen before restarting.

Hover over the warlord near the top of the draft, or tap it, to review its stats. After building, place your warlord first. Alternate with the rival by choosing a card and then a vacant lane. Each regular placement offers up to three random remaining squad cards. After each damage pause, replace destroyed cards the same way. See [combat rules](docs/mechanics/combat.md).

The [approved change](openspec/changes/validate-draft-squad-loop/proposal.md) defines this prototype where older design notes differ. See [test evidence and pilot instructions](openspec/changes/validate-draft-squad-loop/evidence.md).

## Verification

Run `npm run build`, `npm test`, `npm run simulate`, then `npx playwright install chromium` and `npm run e2e`. To use system Chromium instead, set CHROMIUM_PATH to its executable path.

To check an exported match from the repository root, replace the path in this command.

```sh
node --import tsx --input-type=module -e '
import {readFileSync} from "node:fs"
import assert from "node:assert/strict"
import {replay} from "./packages/game-engine/index.ts"
const log = JSON.parse(readFileSync(process.argv[1],"utf8"))
const match = replay(log)
assert.deepEqual(match.history,log.history)
console.log(match.history.at(-1).outcome)
' /path/to/dominion.json
```
