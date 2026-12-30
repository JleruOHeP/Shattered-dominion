import {
  units,
  commanders,
  type Commander,
  type Unit,
  type Card,
} from "../game-content/index.ts";
export const next = (seed: number) =>
  (Math.imul(seed, 1664525) + 1013904223) >>> 0;
export function shuffle(seed: number, rng = next) {
  const deck = units.slice();
  for (let n = deck.length; n > 1; n--) {
    do {
      seed = rng(seed);
    } while (seed >= Math.floor(2 ** 32 / n) * n);
    const j = seed % n;
    [deck[j], deck[n - 1]] = [deck[n - 1], deck[j]];
  }
  return deck;
}
export const cost = (line: Card[]) => line.reduce((n, c) => n + c.points, 0);
export function error(
  pool: Unit[],
  leader: Commander,
  line: Unit[],
  free = false,
) {
  if (!commanders.includes(leader)) return "Choose one commander";
  if (line.length < 3 || line.length > 8) return "Select 3–8 units";
  if (new Set(line.map((c) => c.id)).size !== line.length)
    return "Duplicate unit";
  if (
    line.some(
      (c) =>
        !pool.includes(c) || !units.some((u) => u.id === c.id.split("-")[0]),
    )
  )
    return "Unit outside pool";
  if (!free && cost(line) + leader.points > 100) return "Over 100 points";
  return "";
}
function value(c: Unit) {
  return (
    c.hp + 2 * c.damage + (c.target === "any enemy" ? 12 : 0) + (c.guard ?? 0)
  );
}
export const personalities = [
  { name: "Kiln loyalist", faction: "Kiln" },
  { name: "Zenith loyalist", faction: "Zenith" },
  { name: "Hush loyalist", faction: "Hush" },
  { name: "Elite specialist", points: 40 },
  { name: "Swarm specialist", points: 10 },
  { name: "Midweight specialist", points: 20 },
] as const;
export type Personality = (typeof personalities)[number];
export function prefers(p: Personality, c: Unit) {
  return "faction" in p ? c.faction === p.faction : c.points === p.points;
}
export function assignPersonalities(seed: number) {
  const available: Personality[] = [...personalities];
  return Array.from({ length: seatCount - 1 }, (_, i) => {
    const index = randomIndex(seed, seatCount * 3 + i, available.length);
    return available.splice(index, 1)[0];
  });
}
export function pick(pack: Unit[], pool: Unit[], profile?: Personality) {
  // Only one elite can fit alongside two other starters. Look for support
  // once the bot has a choice of elites.
  const elite = profile && "points" in profile && profile.points === 40;
  const bias = elite
    ? pool.filter((c) => c.points === 40).length >= 2
      ? 3
      : 11
    : 8;

  const score = (c: Unit) =>
    (value(c) + (pool.some((u) => u.special === c.special) ? 0 : 20)) /
      c.points +
    (profile && prefers(profile, c) ? bias : 0);
  return pack
    .slice()
    .sort((a, b) => score(b) - score(a) || a.id.localeCompare(b.id))[0];
}
export function build(pool: Unit[], leader: Commander, profile?: Personality) {
  const values = pool.map(
    (c) => value(c) + (profile && prefers(profile, c) ? 5 * c.points : 0),
  );
  let best: Unit[] = [],
    score = -1;
  const line: Unit[] = [];
  function visit(i: number, left: number, total: number) {
    if (line.length >= 3 && total > score) {
      best = line.slice();
      score = total;
    }
    if (line.length === 8) return;
    for (let j = i; j < pool.length; j++) {
      const c = pool[j];
      if (c.points > left) continue;
      const bonus = line.some((u) => u.special === c.special) ? 0 : 20;
      line.push(c);
      visit(j + 1, left - c.points, total + values[j] + bonus);
      line.pop();
    }
  }
  visit(0, 100 - leader.points, 0);
  return best.sort((a, b) => value(b) - value(a));
}

export const packSize = 6,
  seatCount = 4,
  picksPerSeat = packSize * 2;
// Separate deterministic streams for each pack, commander and matchup.
function stream(seed: number, index: number) {
  let x = (seed + Math.imul(index + 1, 0x9e3779b9)) >>> 0;
  x = Math.imul(x ^ (x >>> 16), 0x85ebca6b);
  x = Math.imul(x ^ (x >>> 13), 0xc2b2ae35);
  return (x ^ (x >>> 16)) >>> 0;
}
export function randomSeat(seed: number, index: number) {
  return randomIndex(seed, index, 3);
}
function randomIndex(seed: number, index: number, count: number) {
  let x = stream(seed, index);
  while (x >= Math.floor(2 ** 32 / count) * count) x = next(x);
  return x % count;
}
export function deal(seed: number) {
  return Array.from({ length: seatCount * 2 }, (_, i) =>
    shuffle(stream(seed, i))
      .slice(0, packSize)
      .map((c) => ({ ...c, id: c.id + "-" + i })),
  );
}
