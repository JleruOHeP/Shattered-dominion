import { test, expect } from "vitest";
import { units, commanders } from "../packages/game-content";
import {
  act,
  battle,
  defaults,
  front,
  legal,
  outcome,
  price,
  side,
  targets,
  type Battle,
  type Kind,
} from "../packages/game-engine/combat";
import { decide, observe } from "../packages/game-engine/ai";
const [marshal, rift, captain] = commanders;
const [runner, sniper, scout, hound] = units;
const guard = units[10],
  medic = units[12],
  assassin = units[15],
  gun = units[24];
function setup(leader = marshal) {
  return battle(
    side(leader, [runner, sniper, scout, hound]),
    side(rift, [guard, medic, assassin, hound]),
    0,
    { ...defaults, opening: 3 },
  );
}
function doIt(b: Battle, kind: Kind, from = -1, to = -1) {
  return act(b, { seat: b.active, kind, from, to });
}
test("discounts, exhaustion, automatic and manual reset, atomic invalid actions", () => {
  let b = doIt(setup(), "defend", 0, 0);
  expect(b.cp).toBe(3);
  expect(price(b, "defend")).toBe(1);
  const copy = structuredClone(b);
  expect(() => doIt(b, "attack", 0, 0)).toThrow();
  expect(() => act(b, { seat: 1, kind: "end", from: -1, to: -1 })).toThrow();
  expect(b).toEqual(copy);
  b = doIt(b, "defend", 1, 1);
  expect(b.cp).toBe(2);
  b = doIt(b, "special", 2, 2);
  expect([b.active, b.cp]).toEqual([1, 3]);
  b = doIt(b, "end");
  expect(price(b, "defend")).toBe(0);
  expect(
    b.sides[0].slots.every((u) => !u?.used && !u?.reduce && !u?.shield),
  ).toBeTruthy();
});
test("boost once, no overspending and custom costs", () => {
  let b = doIt(setup(rift), "boost");
  expect(b.cp).toBe(5);
  b = doIt(doIt(b, "end"), "end");
  expect(() => doIt(b, "boost")).toThrow();
  b = doIt(b, "special", 1, 1);
  expect(() => doIt(b, "special", 0, 1)).toThrow();
  const custom = battle(...setup().sides, 0, {
    ...defaults,
    start: 5,
    opening: 5,
    cost: { ...defaults.cost, attack: 2 },
  });
  expect(doIt(custom, "attack", 0, 0).cp).toBe(3);
});
test("patterns and nearest fallback", () => {
  const b = setup(),
    s = b.sides[1];
  expect(targets(s, 0, "self")).toEqual([0]);
  expect(targets(s, 0, "adjacent ally")).toEqual([1]);
  expect(targets(s, 1, "adjacent enemy")).toEqual([0, 2]);
  for (const p of ["any enemy", "any ally"] as const)
    expect(targets(s, 1, p)).toEqual([0, 1, 2]);
  expect(() => doIt(b, "attack", 0, 2)).toThrow();
  s.slots[1] = null;
  expect(targets(s, 1, "opposing")).toEqual([0, 2]);
});
test("injury and exhaustion survive adjacent movement and rotation", () => {
  let b = setup(captain);
  b.sides[0].slots[0]!.hp = 15;
  b.sides[0].slots[0]!.shield = 7;
  expect(() => doIt(b, "swap", 0, 2)).toThrow();
  b = doIt(doIt(b, "attack", 0, 0), "swap", 0, 1);
  b = doIt(b, "rotate", 1, 3);
  expect(b.cp).toBe(1);
  expect(price(b, "rotate")).toBe(1);
  expect(b.sides[0].slots[3]).toMatchObject({ used: true, hp: 15, shield: 7 });
  expect(legal(b).some((c) => c.kind === "attack" && c.from === 1)).toBe(true);
  b = doIt(b, "rotate", 1, 3);
  expect(b.sides[0].slots[1]).toMatchObject({ used: true, hp: 15, shield: 7 });
});
test("area snapshots protection, eliminates and requires free fill before actions", () => {
  const b = battle(
    side(marshal, [gun, runner, medic]),
    side(captain, [runner, guard, sniper, hound, scout]),
  );
  b.sides[1].slots[1]!.hp = 30;
  const hit = doIt(b, "special", 0, 1);
  expect(front(hit.sides[1]).map((u) => u?.hp)).toEqual([30, undefined, 50]);
  const turn = hit;
  expect(legal(turn).every((c) => c.kind === "reinforce")).toBe(true);
  expect(() => doIt(turn, "end")).toThrow();
  const filled = doIt(turn, "reinforce", 4, 1);
  expect(filled.cp).toBe(3);
  expect(price(filled, "rotate")).toBe(0);
  expect(filled.sides[1].slots[1]!.card).toBe(scout);
  expect(filled.sides[1].slots.some((u) => u?.card === guard)).toBe(false);
});
test("shield, damage reduction, expiry and capped healing", () => {
  let b = battle(
    side(marshal, [guard, medic, runner]),
    side(rift, [assassin, sniper, runner]),
    0,
    { ...defaults, opening: 3 },
  );
  b = doIt(b, "special", 0, 1);
  b = doIt(b, "defend", 1, 1);
  b = doIt(b, "end");
  b = doIt(b, "special", 0, 1);
  expect(b.sides[0].slots[1]).toMatchObject({ hp: 60, shield: 0 });
  b = doIt(b, "end");
  expect(doIt(b, "special", 1, 1).sides[0].slots[1]!.hp).toBe(medic.hp);
});
test("suppression affects standard attacks and expires on bench", () => {
  let b = doIt(setup(), "special", 0, 1);
  b = doIt(b, "end");
  expect(doIt(b, "attack", 1, 1).sides[0].slots[1]!.hp).toBe(35);
  b = doIt(doIt(b, "rotate", 1, 3), "end");
  expect(b.sides[1].slots[3]!.suppress).toBe(0);
});
test("annihilation precedes draw, reserves survive and simultaneous defeat draws", () => {
  const b = setup();
  b.turn = 40;
  expect(doIt(b, "end").result).toBe("Turn limit");
  b.sides[1].slots = [{ ...b.sides[1].slots[0]!, hp: 1 }, null, null];
  const done = doIt(b, "attack", 0, 0);
  expect(done.result).toBe("Victory");
  expect(legal(done)).toEqual([]);
  b.sides[1].slots = [null, null, null, b.sides[0].slots[3]];
  expect(outcome(b.sides)).toBe("");
  for (const s of b.sides) s.slots = [null, null, null];
  expect(outcome(b.sides)).toBe("Mutual elimination");
});
test("AI sees only public board, finds lethal and heals critical ally", () => {
  const b = setup();
  b.sides[1].slots[2]!.hp = 1;
  const move = decide(observe(b));
  expect(move.to).toBe(2);
  expect(legal(b)).toContainEqual(move);
  b.sides[1].slots[3]!.hp = 1;
  expect(decide(observe(b))).toEqual(move);
  const h = battle(
    side(captain, [medic, gun, runner]),
    side(rift, [sniper, guard, hound]),
  );
  h.sides[0].slots[1]!.hp = 10;
  expect(decide(observe(h))).toMatchObject({ kind: "special", to: 1 });
});
test("AI rotates an exhausted vulnerable unit and can reposition to finish a target", () => {
  const b = setup(captain);
  for (const u of front(b.sides[0])) u!.used = true;
  b.sides[0].slots[0]!.hp = 1;
  expect(decide(observe(b))).toMatchObject({ kind: "rotate", from: 0 });
  const swap = battle(
    side(marshal, [gun, hound, scout]),
    side(captain, [guard, medic, assassin]),
  );
  swap.sides[1].slots[1]!.hp = 45;
  swap.sides[0].slots[1]!.used = true;
  swap.sides[0].slots[2]!.used = true;
  expect(decide(observe(swap)).kind).toBe("swap");
});
test("an exhausted unit returning before end stays exhausted", () => {
  let b = doIt(setup(captain), "attack", 0, 0);
  b = doIt(doIt(b, "rotate", 0, 3), "rotate", 0, 3);
  expect(b.cp).toBe(1);
  expect(() => doIt(b, "attack", 0, 0)).toThrow();
});
test("last deployed casualty does not defeat living bench and no resurrection", () => {
  const b = setup();
  const side = b.sides[1];
  side.slots = [null, { ...side.slots[1]!, hp: 1 }, null, side.slots[3]];
  const hit = doIt(b, "attack", 0, 1);
  expect(hit.result).toBe("");
  expect(front(hit.sides[1])).toEqual([null, null, null]);
  const next = doIt(hit, "end");
  expect(legal(next)).toHaveLength(3);
  const ready = doIt(next, "reinforce", 3, 2);
  expect(ready.sides[1].slots[2]!.card).toBe(hound);
  expect(ready.cp).toBe(3);
});
test("AI shields a threatened neighbour when it cannot eliminate an enemy", () => {
  const b = battle(
    side(marshal, [guard, gun, runner]),
    side(captain, [medic, guard, assassin]),
  );
  b.sides[0].slots[1]!.hp = 20;
  b.sides[0].slots[1]!.used = true;
  expect(decide(observe(b))).toMatchObject({ kind: "special", from: 0, to: 1 });
});
test("55 incoming less 15 reduction and 30 shield costs 10 HP, heal cannot exceed max", () => {
  const b = battle(
    side(marshal, [{ ...runner, damage: 55 }, sniper, scout]),
    side(captain, [medic, runner, hound]),
  );
  const ally = b.sides[1].slots[0]!;
  ally.shield = 30;
  ally.reduce = 15;
  const hit = doIt(b, "attack", 0, 0);
  expect(hit.sides[1].slots[0]).toMatchObject({ hp: medic.hp - 10, shield: 0 });
  const healed = doIt(doIt(hit, "end"), "special", 0, 0);
  expect(healed.sides[1].slots[0]!.hp).toBe(medic.hp);
});
test("blast and assassination resolve with no overkill spill", () => {
  const b = battle(
    side(captain, [gun, assassin, scout]),
    side(marshal, [medic, hound, sniper]),
  );
  const hit = doIt(b, "special", 0, 1);
  expect(
    hit.events.filter((e) => e.type === "hit").map((e) => e.amount),
  ).toEqual([20, 45, 20]);
  const fallen = doIt(b, "special", 1, 1);
  expect(front(fallen.sides[1]).map((u) => u?.hp)).toEqual([
    medic.hp,
    undefined,
    sniper.hp,
  ]);
});

test.each([0, 1] as const)(
  "only the opening turn for seat %i starts at two CP",
  (first) => {
    const b = battle(...setup().sides, first);
    expect(b.cp).toBe(2);
    expect(b.events[0]).toMatchObject({
      seat: first,
      amount: 2,
      type: "start",
    });
    const next = doIt(b, "end");
    expect(next.cp).toBe(3);
    expect(doIt(next, "end").cp).toBe(3);
  },
);
