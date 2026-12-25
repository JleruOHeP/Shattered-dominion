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
  let s = step(start(42), { pick: a.id });
  const pack = s.pack;
  expect(step(s, { pick: pack[0].id }).rival).toEqual(
    step(s, { pick: pack[1].id }).rival,
  );
  for (let i = 0; i < 2; i++) s = step(s, { pick: s.pack[0].id });
  expect(s.pack).toEqual(pack.filter((c) => c !== pack[0] && c !== s.rival[2]));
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
  expect(r.you).toEqual([e, left[1], f]);
  expect(round(left.slice(0, 4), right, 0, 0, 1).you).toEqual([
    e,
    left[1],
    null,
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
  let s = start(42);
  while (s.pack.length) s = step(s, { pick: s.pack[0].id });
  const before = structuredClone(s);
  expect(() => step(s, { confirm: true })).toThrow("Select");
  expect(() => step(s, { mode: 1 })).toThrow();
  expect(s).toEqual(before);
  const ids = s.pool.slice(0, 8).map((c) => c.id);
  const full = step(s, { line: ids });
  expect(() => step(full, { confirm: true })).toThrow("Over");
  const battle = step({ ...full, free: true }, { confirm: true });
  expect(battle.phase).toBe("battle");
  expect(error(s.rival, battle.bot as typeof catalog)).toBe("");
  expect(step(battle, { mode: 2 }).history[0].enemy.m).toBe(battle.pending);
});
