// Paired initiative benchmark for the playable roster.
import assert from "node:assert/strict";

import { commanders } from "../packages/game-content";
import { start, step, pick, build, cost, error } from "../packages/game-engine";
import { act, battle, type Seat } from "../packages/game-engine/combat";
import { decide, observe } from "../packages/game-engine/ai";

const count = Number(process.env.PODS ?? 1000);
const offset = Number(process.env.OFFSET ?? 0);
const groups = new Map<string, number[]>();
const stat = (key: string) => {
  if (!groups.has(key)) groups.set(key, Array(10).fill(0));
  return groups.get(key)!;
};
let failed = 0;
for (let seed = offset; seed < offset + count; seed++) {
  const commander = commanders[seed % 3];
  let s = step(start(seed), { warlord: commander.id });
  while (s.pack.length) s = step(s, { pick: pick(s.pack, s.pool).id });
  const squad = build(s.pool, commander);
  if (
    !squad.length ||
    !build(s.rival, s.botWarlord!, s.profiles[s.opponent]).length
  ) {
    failed++;
    continue;
  }
  const line = squad.map((c) => c.id);
  s = step(step(step(s, { line }), { confirm: true }), {
    deploy: line.slice(0, 3),
  });
  const { sides } = s.fight!;
  for (const first of [0, 1] as Seat[]) {
    let b = battle(...sides, first);
    while (!b.result) b = act(b, decide(observe(b)));
    for (const i of [0, 1] as Seat[]) {
      const roster = sides[i].slots.map((u) => u!.card);
      const pool = i ? s.rival : s.pool;
      const leader = sides[i].leader;
      assert.equal(error(pool, leader, roster), "");
      const unused = 100 - leader.points - cost(roster);
      const win = Number(b.result === (i ? "Defeat" : "Victory"));
      const keys = [
        "Overall",
        first === i ? "First" : "Second",
        leader.title,
        i ? s.profiles[s.opponent].name : "Neutral",
        roster.filter((c) => c.points >= 33).length + " elites",
        roster.length + " units",
      ];
      for (const c of new Set(pool.map((u) => u.name))) stat(c)[8]++;
      for (const name of new Set(roster.map((c) => c.name))) {
        keys.push(name);
        const ids = new Set(
          roster.filter((c) => c.name === name).map((c) => c.id),
        );
        stat(name)[9] +=
          b.events
            .filter(
              (e) => e.type === "hit" && e.seat !== i && ids.has(e.source!),
            )
            .reduce((n, e) => n + e.amount, 0) /
          roster.find((c) => c.name === name)!.points /
          ids.size;
      }
      for (const key of keys) {
        const a = stat(key);
        a[0]++;
        a[1] += win;
        a[2] += Number(b.result === "Turn limit");
        a[3] += b.turn;
        a[4] += unused;
        a[5] += Number(!unused);
        a[6] += roster.length;
        a[7] += Number(roster.filter((c) => c.points >= 33).length >= 2);
      }
    }
  }
}
console.log(
  "group,games,wins,winPct,timeoutPct,turns,unused,exactPct,size,twoElitePct,inclusionPct,hpPerPoint",
);
for (const [name, [n, w, t, r, u, x, l, e, p, d]] of groups) {
  console.log(
    [
      name,
      n,
      w,
      ...[
        (100 * w) / n,
        (100 * t) / n,
        r / n,
        u / n,
        (100 * x) / n,
        l / n,
        (100 * e) / n,
        p ? (100 * n) / p : 0,
        d / n,
      ].map((v) => v.toFixed(2)),
    ].join(","),
  );
}
console.error({ count, offset, failed });
