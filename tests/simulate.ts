import {
  start,
  step,
  build,
  error,
  choose,
  pick,
  record,
  type State,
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
  assert.equal(
    error([s.botWarlord!, ...s.rival], s.bot.slice(3) as typeof line),
    "",
  );
  while (s.phase !== "result") {
    if (s.phase === "place") {
      assert.equal(
        s.offer.length,
        s.offer[0].commander ? 1 : Math.min(3, s.you.length - 3),
      );
      s = step(s, { place: s.offer[0].id, lane: s.you.indexOf(null) });
      continue;
    }
    assert(s.phase === "battle");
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
  const a = [
    catalog[i % 3],
    catalog[23 + (i % 8)],
    catalog[23 + ((i + 1) % 8)],
  ];
  const b = [
    catalog[(i + 1) % 3],
    ...Array.from({ length: 7 }, (_, j) => catalog[3 + ((i + j) % 10)]),
  ];
  let state: State = step(
    {
      ...start(i),
      phase: "build",
      warlord: a[0],
      botWarlord: b[0],
      pool: a.slice(1),
      rival: b.slice(1),
      line: a,
    },
    { confirm: true },
  );
  while (state.phase !== "result") {
    if (state.phase === "place") {
      const lane = state.offer[0].commander
        ? Math.floor(i / 3) % 3
        : state.you.indexOf(null);
      state = step(state, { place: state.offer[0].id, lane });
      continue;
    }
    const mode =
      Math.floor(i / 9) % 2 === 0
        ? choose(state.you, state.bot)
        : (state.history.length + 1 + i) % 3;
    state = step(state, { mode });
  }
  add("fixture " + state.history.at(-1)!.outcome);
}
console.log(stats);
