import { expect, test } from "vitest";
import { validate, catalog } from "../packages/game-content";
import {
  error,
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
    "deck",
    "other",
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
    expect(replay(log).pack.map((c) => c.id)).toEqual(
      shuffle(42)
        .slice(0, 7)
        .map((c) => c.id),
    );
  }
});
