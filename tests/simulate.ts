import assert from "node:assert/strict";
import { units, commanders, type Unit } from "../packages/game-content";
import {
  start,
  step,
  build,
  pick,
  record,
  replay,
  error,
  shuffle,
} from "../packages/game-engine";
import {
  act,
  battle,
  side,
  type Battle,
  type Seat,
} from "../packages/game-engine/combat";
import { observe, decide } from "../packages/game-engine/ai";
const stats = new Map<string, number[]>();
function report(name: string, b: Battle, seat: Seat) {
  const a = stats.get(name) ?? [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0];
  stats.set(name, a);
  a[0]++;
  if (b.result === (seat ? "Defeat" : "Victory")) a[1]++;
  if (b.result === "Turn limit") a[2]++;
  if (b.result === "Mutual elimination") a[3]++;
  a[4] += b.turn;
  for (const e of b.events)
    if (e.seat === seat) {
      if (["attack", "special", "swap", "rotate", "defend"].includes(e.type))
        a[5] += e.amount;
      if (["start", "boost"].includes(e.type)) a[6] += e.amount;
      if (e.type === "start") a[10]++;
      if (e.type === "special") a[7]++;
      if (e.type === "reinforce") a[8]++;
      if (e.type === "rotate") a[9]++;
    }
}
function verify(b: Battle) {
  assert(b.cp >= 0 && b.turn <= 40);
  for (const [i, s] of b.sides.entries()) {
    const live = s.slots.filter((u) => u !== null);
    for (const event of b.events)
      if (event.type === "destroyed" && event.seat === i)
        assert(!live.some((u) => u.card.id === event.unit));
    assert.equal(live.length, new Set(live.map((u) => u.card.id)).size);
    assert(live.every((u) => u.hp > 0 && u.hp <= u.card.hp));
  }
}
for (let i = 0; i < 1000; i++) {
  const leader = commanders[i % 3];
  let s = step(start(i), { warlord: leader.id });
  while (s.pack.length) s = step(s, { pick: pick(s.pack, s.pool).id });
  assert.equal(
    new Set([...s.pool, ...s.pools.flat()].map((c) => c.id)).size,
    48,
  );
  assert.equal(s.rival, s.pools[s.opponent]);
  s.pools.forEach((pool, j) =>
    assert.equal(
      error(pool, s.leaders[j], build(pool, s.leaders[j], s.profiles[j])),
      "",
    ),
  );
  for (const c of commanders)
    assert.equal(error(s.pool, c, build(s.pool, c)), "");
  const line = build(s.pool, leader).map((c) => c.id);
  s = step(step(step(s, { line }), { confirm: true }), {
    deploy: line.slice(0, 3),
  });
  const first = s.fight!.active;
  // Keep both formations and commander assignments fixed to isolate initiative.
  let reversed = battle(...s.fight!.sides, first === 0 ? 1 : 0);
  const reversedFirst = reversed.active;
  while (!reversed.result) {
    reversed = act(reversed, decide(observe(reversed)));
    verify(reversed);
  }
  report("reversed draft first", reversed, reversedFirst);
  report("reversed draft second", reversed, first);
  while (s.phase === "battle") {
    s = step(s, { command: decide(observe(s.fight!)) });
    verify(s.fight!);
  }
  const b = s.fight!;
  assert.deepEqual(replay(record(s)).history, b.events);
  report(s.profiles[s.opponent].name, b, 1);
  report("draft first", b, first);
  report("draft second", b, first === 0 ? 1 : 0);
  if (i < 50 && b.result === "Turn limit") console.log("Draft timeout seed", i);
  if (i < 3) console.log("Sample", i, b.turn, b.result);
  b.sides.forEach((v, j) => report("draft " + v.leader.title, b, j as Seat));
}
const groups = {
  elite: [24, 10, 4],
  wide: [3, 4, 5, 6, 7, 8, 12],
  defence: [13, 17, 22, 12],
  aggression: [18, 14, 9, 3],
  support: [15, 21, 20, 4],
};
for (const [i, [name, ids]] of Object.entries(groups).entries())
  for (const [other, opponents] of Object.entries(groups).slice(i + 1))
    for (const a of commanders)
      for (const b of commanders)
        for (let seed = 0; seed < 10; seed++) {
          const roster = (list: number[]) =>
            shuffle(seed).filter((u) => list.includes(Number(u.id.slice(1))));
          const x = roster(ids),
            y = roster(opponents);
          assert.equal(error(units, a, x), "");
          assert.equal(error(units, b, y), "");
          for (const first of [0, 1] as const) {
            let match = battle(side(a, x), side(b, y), first);
            while (!match.result) {
              match = act(match, decide(observe(match)));
              verify(match);
            }
            report(name, match, 0);
            report(other, match, 1);
            report("fixture first", match, first);
            report(a.title, match, 0);
            report(b.title, match, 1);
          }
        }
// Best affordable roster from each seat's half, prioritising spend over role score.
for (let seed = 0; seed < 100; seed++) {
  const deck = shuffle(seed);
  const a = commanders[seed % 3],
    b = commanders[Math.floor(seed / 3) % 3];
  function full(pool: Unit[], leader: typeof a) {
    const line = build(pool, leader);
    // Each 14-card pool contains at least six non-elites. Enumerate if the scoring bot underspent.
    const budget = 100 - leader.points;
    if (line.reduce((n, c) => n + c.points, 0) === budget) return line;
    function find(i: number, left: number, chosen: Unit[]): Unit[] | undefined {
      if (!left && chosen.length >= 3) return chosen;
      if (left <= 0 || chosen.length >= 8) return;
      for (let j = i; j < pool.length; j++) {
        const result = find(j + 1, left - pool[j].points, [...chosen, pool[j]]);
        if (result) return result;
      }
    }
    for (
      let target = budget;
      target > line.reduce((n, c) => n + c.points, 0);
      target--
    ) {
      const result = find(0, target, []);
      if (result) return result;
    }
    return line;
  }
  const x = full(deck.slice(0, 14), a),
    y = full(deck.slice(14, 28), b);
  for (const first of [0, 1] as const) {
    let m = battle(side(a, x), side(b, y), first);
    while (!m.result) {
      m = act(m, decide(observe(m)));
      verify(m);
    }
    report("budget " + a.title, m, 0);
    report("budget " + b.title, m, 1);
  }
}
console.log(
  "group | games | wins | win% | timeout | mutual | turns | CP% | specials per own turn | fills | rotations",
);
for (const [name, [n, w, t, d, r, spent, granted, s, f, m, turns]] of stats) {
  console.log(
    [
      name,
      n,
      w,
      ((100 * w) / n).toFixed(1),
      t,
      d,
      (r / n).toFixed(2),
      ((100 * spent) / granted).toFixed(1),
      (s / turns).toFixed(2),
      (f / n).toFixed(2),
      (m / n).toFixed(2),
    ].join(" | "),
  );
}
