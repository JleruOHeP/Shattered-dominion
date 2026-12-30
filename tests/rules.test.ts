import { expect, test } from "vitest";
import { validate, catalog } from "../packages/game-content";
import {
  error,
  build,
  pick,
  personalities,
  prefers,
  assignPersonalities,
  record,
  replay,
  shuffle,
  start,
  step,
  view,
} from "../packages/game-engine";
import { commanders, units } from "../packages/game-content";
const [a, b, c] = commanders;
const [d, e, f] = units;
const elite = units.slice(20, 22);
const regular = units.slice(10, 12);
test("reject malformed data", () => {
  for (const change of [
    { id: b.id },
    { points: 0 },
    { modifier: "wrong" },
    { title: "" },
    { commander: false },
    { faction: "Unknown" },
  ])
    expect(() =>
      validate([{ ...a, ...change }, ...catalog.slice(1)] as Parameters<
        typeof validate
      >[0]),
    ).toThrow();
});
test("golden shuffle, returning pack and finite supply", () => {
  expect(
    shuffle(42)
      .slice(0, 7)
      .map((c) => c.id),
  ).toEqual(["U29", "U07", "U08", "U10", "U35", "U15", "U16"]);
  let s = step(start(42), { warlord: a.id });
  const pack = s.pack;
  expect(s.packs).toHaveLength(8);
  for (const p of s.packs) {
    expect(p).toHaveLength(6);
    expect(new Set(p.map((c) => c.name)).size).toBe(6);
  }
  expect(step(s, { pick: pack[0].id }).pools).toEqual(
    step(s, { pick: pack[1].id }).pools,
  );
  for (let i = 0; i < 12; i++) {
    expect(s.opponent).toBe(-1);
    expect(s.pack.length).toBe(6 - (i % 6));
    const origin = [0, 3, 2, 1, 0, 3, 4, 5, 6, 7, 4, 5][i];
    expect(s.pack.every((c) => s.packs[origin].includes(c))).toBe(true);
    s = step(s, { pick: s.pack[0].id });
  }
  expect(s.phase).toBe("build");
  expect(s.pools).toHaveLength(3);
  expect(s.pools.every((p) => p.length === 12)).toBe(true);
  expect(s.rival).toBe(s.pools[s.opponent]);
  expect(s.botWarlord).toBe(s.leaders[s.opponent]);
  expect(new Set([...s.pool, ...s.pools.flat()].map((c) => c.id)).size).toBe(
    48,
  );
  expect(new Set(record(s).instances.flat()).size).toBe(52);
  expect(replay(record(s))).toMatchObject(s);
});
test("ownership, limits, mixed factions, research and commander budget", () => {
  const valid = [elite[0], regular[0], d];
  expect(error(units, a, valid)).toBe("");
  for (const line of [[d, e], units.slice(0, 9), [d, e, e], [d, e, { ...f }]])
    expect(error(units, a, line, true)).toBeTruthy();
  expect(error(units, a, [...valid, e])).toBeTruthy();
  expect(error(units, c, [...valid, e])).toBe("");
  expect(error(units, a, [...valid, e], true)).toBe("");
});
test("draft locks warlord, hides opponent and rejects invalid actions atomically", () => {
  const s = step(start(42), { warlord: a.id }),
    copy = structuredClone(s);
  expect(() => step(s, { pick: a.id })).toThrow();
  expect(() => step(s, { warlord: b.id })).toThrow();
  expect(() => step(s, { confirm: true })).toThrow();
  expect(s).toEqual(copy);
  for (const key of [
    "packs",
    "others",
    "pools",
    "leaders",
    "opponent",
    "commands",
    "botLine",
    "rival",
    "botWarlord",
  ])
    expect(view(s)).not.toHaveProperty(key);
});
test("custom economy and both seats replay deterministically", () => {
  let s = step(start(7), { warlord: b.id });
  while (s.pack.length) s = step(s, { pick: s.pack[0].id });
  const copy = structuredClone(s);
  expect(() => step(s, { confirm: true })).toThrow();
  expect(s).toEqual(copy);
  const ids = s.pool
    .filter((c) => c.points <= 20)
    .slice(0, 3)
    .map((c) => c.id);
  s = step(step({ ...s, rules: { ...s.rules, start: 6 } }, { line: ids }), {
    confirm: true,
  });
  expect(() => step(s, { deploy: [ids[0], ids[0], ids[1]] })).toThrow();
  s = step(s, { deploy: ids });
  for (let i = 0; i < 2; i++)
    s = step(s, {
      command: { seat: s.fight!.active, kind: "end", from: -1, to: -1 },
    });
  expect(s.fight!.cp).toBe(6);
  expect(replay(record(s)).history).toEqual(s.fight!.events);
});
test("replay dispatch preserves saved rules versions", () => {
  for (const n of [1, 2, 3]) {
    const log = {
      ...record(start(42)),
      version: "rules" + n + "/cards1/lcg1",
      commands: n === 1 ? [{ pick: "U00" }] : [{ warlord: "U00" }],
    };
    expect(replay(log).pack.map((c) => c.id)).toEqual([
      "U03",
      "U09",
      "U07",
      "U26",
      "U05",
      "U23",
      "U27",
    ]);
  }
});

test("drafted copies are distinct, charged separately and independently deployed", () => {
  let s = step(start(7), { warlord: a.id });
  while (s.pack.length) s = step(s, { pick: s.pack[0].id });
  const [one, two] = s.pool.filter((c) => c.name === "Dune Jackal");
  const three = s.pool[0];
  expect(one.name).toBe(two.name);
  expect(one.id).not.toBe(two.id);
  expect(error(s.pool, a, [one, two, three])).toBe("");
  expect(error(s.pool, a, [one, one, three])).toBeTruthy();
  const ids = [one.id, two.id, three.id];
  s = step(step(step(s, { line: ids }), { confirm: true }), { deploy: ids });
  expect(s.botLine.every((u) => s.rival.includes(u))).toBe(true);
  expect(s.fight!.sides[0].slots[0]).not.toBe(s.fight!.sides[0].slots[1]);
  expect(replay(record(s))).toMatchObject(s);
});
test("all three seats can be matched", () => {
  const seats = new Set();
  for (let i = 0; i < 30; i++) {
    let s = step(start(i), { warlord: a.id });
    while (s.pack.length) s = step(s, { pick: s.pack[0].id });
    seats.add(s.opponent);
  }
  expect(seats).toEqual(new Set([0, 1, 2]));
});
test("rules 4 replays use two seats and original card ids", () => {
  const s = start(42);
  const replayed = replay({
    ...record(s),
    version: "rules4/cards2/lcg1",
    commands: [
      { warlord: a.id, bot: b.id },
      { pick: "U03", bot: "U13" },
    ],
  });
  expect(replayed.pool[0].id).toBe("U03");
  expect(replayed.pack).toHaveLength(6);
});

test("three seeded personalities stay private during the draft and the matched one is revealed", () => {
  const seen = new Set();
  for (let seed = 0; seed < 30; seed++) {
    let s = step(start(seed), { warlord: a.id });
    const profiles = assignPersonalities(seed);
    expect(new Set(profiles).size).toBe(3);
    profiles.forEach((p) => seen.add(p));
    while (s.pack.length) {
      expect(view(s)).not.toHaveProperty("profiles");
      expect(view(s).profile).toBeUndefined();
      const expected = s.others.map((pack, i) =>
        pick(pack, s.pools[i], profiles[i], s.leaders[i]),
      );
      s = step(s, { pick: s.pack[0].id });
      expect(s.pools.map((pool) => pool.at(-1))).toEqual(expected);
    }
    expect(view(s).profile).toEqual(profiles[s.opponent]);
    expect(record(s).profiles).toEqual(profiles.map((p) => p.name));
    expect(replay(record(s))).toMatchObject(s);
  }
  expect(seen.size).toBe(6);
});
test.each(personalities)(
  "prefers $name in picks and legal squads",
  (profile) => {
    const match = units.filter((c) => prefers(profile, c));
    const others = units.filter((c) => !prefers(profile, c));
    const preferred = match[0];
    const alternative =
      others.find((c) => c.points === preferred.points) ??
      others.find((c) => c.points === 20) ??
      others[0];
    expect(pick([alternative, preferred], [], profile)).toBe(preferred);
    expect(pick(others, [], profile)).toBe(pick(others, []));
    const pool = [...match.slice(0, 4), ...others.slice(0, 8)];
    const squad = build(pool, a, profile);
    expect(error(pool, a, squad)).toEqual("");
    expect(squad.some((c) => prefers(profile, c))).toBe(true);
  },
);
test("rules 5 replays keep recorded neutral bot picks", () => {
  const s = step(start(7), { warlord: a.id });
  const log = {
    ...record(s),
    version: "rules5/cards2/lcg1",
    commands: [
      ...s.commands,
      { pick: "U17-0", bots: ["U07-1", "U12-2", "U03-3"] },
    ],
  };
  const old = replay(log);
  expect(old.pack[0].id).toBe("U17-3");
});
test("approved price schedule covers all eleven prices and each cost profile", () => {
  expect(units.map((u) => u.points)).toEqual([
    10, 12, 10, 12, 8, 10, 10, 15, 12, 8, 20, 25, 18, 18, 22, 25, 18, 25, 15,
    20, 33, 43, 38, 38, 38, 43, 43, 43, 8, 12, 15, 10, 12, 12, 8, 12, 12,
  ]);
  for (const u of units)
    expect(personalities.slice(3).filter((p) => prefers(p, u))).toEqual([
      personalities[u.points <= 12 ? 4 : u.points <= 25 ? 5 : 3],
    ]);
  expect(commanders.map((c) => c.points)).toEqual([30, 25, 15]);
});
test("Captain can field two elites and a cheap starter", () => {
  const team = [units[20], units[22], units[0]];
  expect(error(units, c, team)).toBe("");
  expect(error(units, a, team)).toBeTruthy();
  expect(build(team, c, personalities[3])).toHaveLength(3);
  expect(error(units, b, [units[20], units[22], units[1]])).toBeTruthy();
});
test("rules 6 replay uses the original 10/20/40 costs on every copy", () => {
  const log = { ...record(start(22)), version: "rules6/cards2/lcg1" };
  const historical = replay(log);
  if (!("packs" in historical)) throw Error("wrong replay version");
  expect(new Set(historical.packs.flat().map((c) => c.points))).toEqual(
    new Set([10, 20, 40]),
  );
  expect(historical.profiles).toEqual(assignPersonalities(22));
});
test("elite drafter weighs the commander cost before prioritising another elite", () => {
  const pool = [units[20]];
  const pack = [units[22], units[4]];
  expect(pick(pack, pool, personalities[3], a)).toBe(units[4]);
  expect(pick(pack, pool, personalities[3], c)).toBe(units[22]);
});

test("expanded roster has three new units per faction and adjusted Coal Imp", () => {
  expect(units[28]).toMatchObject({
    name: "Coal Imp",
    damage: 35,
    hp: 30,
    points: 8,
  });
  for (const leader of commanders)
    expect(
      units.slice(28).filter((u) => u.faction === leader.faction),
    ).toHaveLength(3);
});
