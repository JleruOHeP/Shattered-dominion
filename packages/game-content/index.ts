import raw from "./cards.json" with { type: "json" };
export type Card = (typeof raw)[number];
export function validate(cards: Card[]) {
  const regular = cards.filter((c) => !c.commander);
  if (
    cards.length !== 31 ||
    new Set(cards.map((c) => c.id)).size !== 31 ||
    [10, 20, 40].some(
      (p, i) => regular.filter((c) => c.points === p).length !== [10, 10, 8][i],
    ) ||
    ["Kiln", "Zenith", "Hush"].some(
      (f, i) =>
        cards.filter((c) => c.faction === f && c.commander).length !== 1 ||
        regular.filter((c) => c.faction === f).length !== [10, 9, 9][i],
    ) ||
    cards.some(
      (c) =>
        !/^U\d{2}$/.test(c.id) ||
        typeof c.name !== "string" ||
        !c.name.trim() ||
        typeof c.commander !== "boolean" ||
        (c.commander && c.points !== 20) ||
        !Number.isInteger(c.hp) ||
        c.hp < 4 ||
        c.hp > 16 ||
        !Array.isArray(c.attack) ||
        c.attack.length !== 3 ||
        new Set(c.attack).size < 2 ||
        c.attack.some((x) => !Number.isInteger(x) || x < 1 || x > 6),
    )
  )
    throw Error("Invalid catalog");
  return cards.slice().sort((a, b) => (a.id < b.id ? -1 : 1));
}
export const catalog = validate(raw);
