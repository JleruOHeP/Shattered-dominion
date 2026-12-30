# Shattered-dominion

Original draft-first tactical card game for web and Android. Draft a limited pool, build a squad under a points cap and fight turn-based battles.

## Start here
- [Vision](docs/product/vision.md)
- [Game design](docs/product/game-design.md)
- [Architecture](docs/architecture/overview.md)
- [Roadmap](docs/product/roadmap.md)
- [Agent instructions](AGENTS.md)

Command Point Combat is ready for local playtesting. No license has been selected.

## Local play

Use Node 24 and npm. Run `npm ci` then `npm run dev` and open the local URL printed by Vite. Choose a commander, draft 12 regular units with three AI players in two six-card waves and build a 3–8 unit squad. The commander counts towards 100 points and stays off the battlefield.

Each pack samples the full unit catalog without duplicates. Different packs may repeat a unit. Each copy you draft costs its own points. Each AI has a different [draft preference](docs/mechanics/drafting.md#ai-personalities). After drafting, one rival is selected at random and its preference is revealed.

Choose three starters in lane order. Fill vacancies for free. The opening turn has 2 CP and every subsequent turn has 3 CP. Select a unit, action and highlighted target, then confirm. Attack, special or Defend once per unit. Movement preserves exhaustion. Zero CP passes automatically. Win by eliminating all opposing units including reserves. At results, expand **View opponent’s deck** to see the original starters, reserves, commander and costs. Refresh discards the match.

See [combat rules](docs/mechanics/combat.md), [commander benefits](docs/mechanics/drafting.md) and [simulation evidence](openspec/changes/command-point-combat/evidence.md). Append `?seed=42` for reproducible packs or `?seed=42&research=B` for the uncapped human research condition. Restart always returns to capped play.

## Deployment

Pushes to any branch containing this workflow automatically run unit tests, build web-dist and publish to the same live S3 site. Tags and branch deletions do not deploy. AWS OIDC must trust the pushing branch.

To publish another branch, open **Actions → Deploy Shattered Dominion → Run workflow**. Under **Use workflow from**, select a branch containing this workflow update. Enter the source branch name (for example, `feature/new-cards`) or leave it blank to publish the selected branch. Select **Run workflow**. This replaces the live site in the same S3 bucket.

AWS OIDC must trust the workflow branch. If AWS trusts only `main`, use the updated workflow from `main` and specify the source branch separately. The build job runs without AWS credentials. The deployment job publishes the tested artifact.

To test the static files locally after building, run `python3 -m http.server 8080 --directory apps/web/dist` and open http://localhost:8080.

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

### Unit pricing experiments

Run `npm run --silent pricing` for CSV results from 1,000 seeded pods with reversed initiative. Set `PODS` and `OFFSET` to vary the sample. The playable pool includes all nine additions. See the [balance report](openspec/changes/unit-pricing-v2/balance.md).
