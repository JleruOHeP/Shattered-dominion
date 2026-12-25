import {
  start,
  step,
  build,
  error,
  choose,
  pick,
  record,
  round,
  type Board,
} from "../packages/game-engine";
import { catalog } from "../packages/game-content";
import assert from "node:assert/strict";
function run(seed: number) {
  let s = step(start(seed), { warlord: catalog[seed % 3].id });
  while (s.pack.length)
    s = step(s, {
      pick: pick(s.pack, s.warlord!).id,
    });
  assert.equal(
    new Set([...s.pool, ...s.rival].filter((c) => !c.commander)).size,
    28,
  );
  const line = build([s.warlord!, ...s.pool]);
  s = step(step(s, { line: line.map((c) => c.id) }), { confirm: true });
  assert.equal(error([s.botWarlord!, ...s.rival], s.bot as typeof line), "");
  while (s.phase === "battle") {
    assert(s.history.length < 20);
    s = step(s, { mode: choose(s.you, s.bot) });
  }
  return record(s);
}
const stats: Record<string, number> = {};
function add(key: string) {
  stats[key] = (stats[key] || 0) + 1;
}
for (let i = 0; i < 1000; i++) {
  const log = run(i);
  assert.deepEqual(log, run(i));
  const h = log.history;
  add("rounds " + h.length);
  add(h.at(-1)!.outcome);
  add("size " + h[0].a.length);
  add("size " + h[0].b.length);
  for (const r of h) {
    add("mode " + r.player.m);
    add("mode " + r.enemy.m);
  }
}
console.log(stats);
for (let i = 0; i < 504; i++) {
  let a: Board = [
    catalog[i % 3],
    catalog[23 + (i % 8)],
    catalog[23 + ((i + 1) % 8)],
  ];
  let b: Board = [
    catalog[(i + 1) % 3],
    ...Array.from({ length: 7 }, (_, j) => catalog[3 + ((i + j) % 10)]),
  ];
  for (const side of [a, b])
    side.splice(Math.floor(i / 3) % 3, 0, side.shift()!);
  for (let j = 1; j <= 20; j++) {
    const r = round(
      a,
      b,
      Math.floor(i / 9) % 2 === 0 ? choose(a, b) : (j + i) % 3,
      Math.floor(i / 9) % 2 === 0 ? choose(b, a) : (j + i) % 3,
      j,
    );
    if (r.outcome) {
      add("fixture " + r.outcome);
      break;
    }
    a = r.you;
    b = r.bot;
  }
}
console.log(stats);
