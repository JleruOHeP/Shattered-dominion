import { expect, test } from "vitest";
import { validate, catalog } from "../packages/game-content";
import {
  choose,
  error,
  preview,
  record,
  replay,
  round,
  shuffle,
  start,
  step,
  view,
} from "../packages/game-engine";
const [a, b, c, d, e, f] = catalog;
const elite = catalog.slice(23, 25);
const regular = catalog.slice(13, 15);
test("reject malformed data", () => {
  for (const change of [
    { id: b.id },
    { points: 0 },
    { attack: [3, 3, 3] },
    { hp: 17 },
    { commander: false },
    { faction: "Unknown" },
  ])
    expect(() =>
      validate([{ ...a, ...change }, ...catalog.slice(1)]),
    ).toThrow();
});
test("golden shuffle, returning pack and finite supply", () => {
  expect(
    shuffle(42)
      .slice(0, 7)
      .map((c) => c.id),
  ).toEqual(["U03", "U09", "U07", "U26", "U05", "U23", "U27"]);
  let s = step(start(42), { warlord: a.id });
  const pack = s.pack;
  expect(step(s, { pick: pack[0].id }).rival).toEqual(
    step(s, { pick: pack[1].id }).rival,
  );
  for (let i = 0; i < 2; i++) s = step(s, { pick: s.pack[0].id });
  expect(s.pack).toEqual(pack.filter((c) => c !== pack[0] && c !== s.rival[1]));
  while (s.pack.length) s = step(s, { pick: s.pack[0].id });
  expect(
    new Set([...s.pool, ...s.rival].filter((c) => !c.commander)).size,
  ).toBe(28);
  expect(new Set(record(s).instances.flat()).size).toBe(30);
  expect(replay(record(s))).toEqual(s);
});
test("ownership, limits, mixed factions and comparison", () => {
  const valid = [a, ...elite];
  expect(error(catalog, valid)).toBe("");
  expect(error(catalog, [a, elite[0], ...regular])).toBe("");
  for (const line of [
    [a, d],
    [a, ...catalog.slice(3, 11)],
    [a, d, d],
    [a, { ...d }, f],
    [d, e, f],
    [a, b, d],
    [d, e, f, a],
  ])
    expect(error(catalog, line, true)).toBeTruthy();
  expect(error(catalog, [...valid, d])).toBeTruthy();
  expect(error(catalog, [...valid, d], true)).toBe("");
});
const weak = { ...d, hp: 1, attack: [1, 2, 3] };
test("focus, mutual fire, reinforcement order and commander loss", () => {
  const left = [
    { ...a, hp: 1, attack: [2, 1, 1] },
    { ...b, attack: [4, 1, 1] },
    weak,
    e,
    f,
  ];
  const right = [{ ...c, hp: 5 }, null, d];
  const r = round(left, right, 0, 0, 1);
  expect(r.player.hits).toEqual([6, 0, 1]);
  expect(r.bot[0]).toBeNull();
  expect(r.bot[2]?.hp).toBe(d.hp - 1);
  expect(r.you).toEqual([null, left[1], null, e, f]);
  expect(round(left.slice(0, 4), right, 0, 0, 1).you).toEqual([
    null,
    left[1],
    null,
    e,
  ]);
  expect(r.outcome).toBe("");
  expect(round(right, left, 0, 0, 1).bot).toEqual(r.you);
});
test("last exchange and limit precedence", () => {
  const lone = [weak, null, null],
    full = [a, null, null];
  expect(round(lone, lone, 0, 0, 1).outcome).toBe("Mutual elimination");
  expect(round(full, lone, 0, 0, 20).outcome).toBe("Victory");
  expect(round(full, full, 0, 0, 20).outcome).toBe("Round limit");
  expect(preview(full, [null, null, null], 0).damage).toBe(0);
  expect(choose(full, lone)).toBe(0);
});
test("invalid command leaves state intact and opponent hidden", () => {
  const s = start(2),
    copy = structuredClone(s);
  expect(() => step(s, { pick: d.id })).toThrow();
  expect(() => step(s, { mode: 0 })).toThrow();
  expect(s).toEqual(copy);
  for (const key of ["pending", "rival", "other", "deck"])
    expect(view(s)).not.toHaveProperty(key);
});
test("builder rejects invalid confirmation and attacks without mutating commands", () => {
  let s = step(start(42), { warlord: a.id });
  while (s.pack.length) s = step(s, { pick: s.pack[0].id });
  const before = structuredClone(s);
  expect(() => step(s, { confirm: true })).toThrow("Select");
  expect(() => step(s, { mode: 1 })).toThrow();
  expect(s).toEqual(before);
  const ids = [a, ...s.pool.slice(0, 7)].map((c) => c.id);
  const full = step(s, { line: ids });
  expect(() => step(full, { confirm: true })).toThrow("Over");
  let battle = step({ ...full, free: true }, { confirm: true });
  expect(battle.offer).toEqual([a]);
  battle = step(battle, { place: a.id, lane: 2 });
  expect(battle.you[2]).toBe(a);
  expect(battle.bot.slice(0, 3).filter(Boolean)).toHaveLength(1);
  expect(new Set(battle.offer).size).toBe(3);
  expect(() => step(battle, { place: a.id, lane: 0 })).toThrow();
  expect(() => step(battle, { place: battle.offer[0].id, lane: 2 })).toThrow();
  for (const lane of [1, 0])
    battle = step(battle, { place: battle.offer[1].id, lane });
  expect(replay(record(battle))).toEqual(battle);

  expect(battle.phase).toBe("battle");
  expect(error([s.botWarlord!, ...s.rival], battle.bot as typeof catalog)).toBe(
    "",
  );
  expect(step(battle, { mode: 2 }).history[0].enemy.m).toBe(battle.pending);
});
test("lock a predefined warlord outside every draft pack and pool", () => {
  const initial = start(42);
  expect(initial.pack).toEqual([]);
  expect(() => step(initial, { warlord: d.id })).toThrow();
  for (const leader of [a, b, c]) {
    let s = step(initial, { warlord: leader.id });
    expect(() => step(s, { warlord: b.id })).toThrow();
    expect(() => step(s, { pick: leader.id })).toThrow();
    expect(() => step(s, { line: [leader.id] })).toThrow();
    expect(view(s)).not.toHaveProperty("botWarlord");
    for (let i = 0; i < 14; i++) {
      expect(s.pool).toHaveLength(i);
      expect(
        [...s.pack, ...s.other, ...s.pool, ...s.rival].some((u) => u.commander),
      ).toBe(false);
      s = step(s, { pick: s.pack[0].id });
      if (i === 0) s = step(s, { line: [s.pool[0].id] });
    }
    expect(s.pool).toHaveLength(14);
    expect(s.rival).toHaveLength(14);
    expect(s.line).toEqual([leader, s.pool[0]]);
    const log = record(s);
    const old = {
      ...log,
      version: "rules1/cards1/lcg1",
      commands: log.commands.map((cmd) =>
        "warlord" in cmd
          ? { pick: cmd.warlord }
          : "line" in cmd
            ? { line: [leader.id, ...cmd.line] }
            : cmd,
      ),
    };
    expect(replay(old)).toEqual(s);
  }
});
test("replace two casualties with the remaining two cards, then one", () => {
  const s = {
    ...start(12),
    phase: "battle" as const,
    pending: 0,
    you: [weak, a, weak, e, f],
    bot: [a, b, c],
  };
  const hit = step(s, { mode: 1 });
  expect(hit.phase).toBe("place");
  expect(new Set(hit.offer)).toEqual(new Set([e, f]));
  const next = step(hit, { place: f.id, lane: 2 });
  expect(next.offer).toEqual([e]);
  const ready = step(next, { place: e.id, lane: 0 });
  expect(ready.phase).toBe("battle");
  expect(ready.you[0]).toBe(e);
  expect(ready.you[2]).toBe(f);
  expect(ready.you.length).toBe(3);
});
