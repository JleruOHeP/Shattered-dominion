import {
  act,
  armour,
  effect,
  front,
  legal,
  other,
  price,
  type Battle,
  type Command,
  type Side,
} from "./combat.ts";

// Both clients receive the same information for their own seat.
export function observe(b: Battle, seat = b.active) {
  const sides = b.sides.slice() as Battle["sides"];
  const hidden = other(seat);
  const reserves = sides[hidden].slots.length - 3;
  sides[hidden] = { ...sides[hidden], slots: front(sides[hidden]) };
  return { ...b, sides, reserves };
}
export type Policy = (position: ReturnType<typeof observe>) => Command;
function threat(s: Side, i: number) {
  return Math.max(
    0,
    ...front(s).map((u, j) =>
      u && (j === i || u.card.target === "any enemy") ? u.card.damage : 0,
    ),
  );
}
function score(b: Battle, c: Command) {
  const { kind, from, to, seat } = c;
  const own = b.sides[seat],
    enemy = b.sides[other(seat)];
  const u = own.slots[from],
    v = own.slots[to];
  const cost = price(b, kind);
  if (kind === "end") return 0;
  if (kind === "boost")
    return b.cp <= 2 &&
      front(own).some((a) => a && !a.used) &&
      front(enemy).some(Boolean)
      ? 95
      : -1;
  if (kind === "reinforce")
    return u!.hp + u!.card.damage + Math.min(threat(enemy, to), u!.hp - 1);
  if (kind === "rotate" || kind === "swap") {
    const danger = threat(enemy, from);
    const rescue = u!.hp <= danger && v!.hp > danger ? 36 : 0;
    const fresh =
      kind === "rotate" && u!.used && !v!.used && b.cp > cost ? 16 : 0;
    return rescue + fresh - 12 - cost * 8;
  }
  const e = effect(u!, kind, b.rules);
  if (e.kind === "damage") {
    let points = 0;
    front(enemy).forEach((t, i) => {
      if (!t) return;
      const raw =
        i === to ? e.value : Math.abs(i - to) === 1 ? (e.splash ?? 0) : 0;
      const amount = Math.max(0, raw - armour(enemy, i) - t.shield);
      points +=
        Math.min(t.hp, amount) + (amount >= t.hp ? 105 + t.card.points : 0);
    });
    return points / Math.max(1, cost);
  }
  if (e.kind === "suppress")
    return Math.max(0, e.value - enemy.slots[to]!.suppress);
  const risk = threat(enemy, to);
  const gain =
    e.kind === "heal"
      ? Math.min(v!.card.hp - v!.hp, e.value)
      : Math.min(risk, Math.max(0, e.value - v![e.kind]));
  return (
    gain * (1 + v!.card.points / 100) +
    (v!.hp <= risk && v!.hp + gain > risk ? 65 : 0) +
    (cost === 0 && gain ? 10 : 0)
  );
}
// Look one action past movement so a swap can set up a lethal attack.
export const decide: Policy = (b) => {
  let best: Command | undefined,
    high = -Infinity;
  const choices = legal(b);
  const bestHit = (state: Battle, actions: Command[]) =>
    Math.max(
      0,
      ...actions
        .filter((a) => a.kind === "attack" || a.kind === "special")
        .map((a) => score(state, a)),
    );
  const current = bestHit(b, choices);
  for (const c of choices) {
    let n = score(b, c);
    if ((c.kind === "swap" || c.kind === "rotate") && b.cp > price(b, c.kind)) {
      const after = act(b, c);
      if (!after.result)
        n += Math.max(0, bestHit(after, legal(after)) - current);
    }
    if (n > high) {
      best = c;
      high = n;
    }
  }
  if (!best) throw Error("No legal action");
  return best;
};
