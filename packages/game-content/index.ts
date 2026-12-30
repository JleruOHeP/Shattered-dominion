import raw from "./cards.json" with { type: "json" };
export type Pattern =
  | "opposing"
  | "adjacent enemy"
  | "any enemy"
  | "any ally"
  | "adjacent ally"
  | "self";
export type Effect = {
  name: string;
  target: Pattern;
  kind: "damage" | "heal" | "shield" | "reduce" | "suppress";
  value: number;
  splash?: number;
};
export const abilities = {
  Suppress: {
    name: "Suppress",
    target: "adjacent enemy",
    kind: "suppress",
    value: 15,
  },
  Focus: {
    name: "Focused Shot",
    target: "any enemy",
    kind: "damage",
    value: 40,
  },
  Shield: {
    name: "Shield Ally",
    target: "any ally",
    kind: "shield",
    value: 30,
  },
  Strike: {
    name: "Heavy Strike",
    target: "opposing",
    kind: "damage",
    value: 70,
  },
  Heal: {
    name: "Field Treatment",
    target: "any ally",
    kind: "heal",
    value: 35,
  },
  Fortify: {
    name: "Fortify",
    target: "adjacent ally",
    kind: "reduce",
    value: 25,
  },
  Assassinate: {
    name: "Assassinate",
    target: "any enemy",
    kind: "damage",
    value: 65,
  },
  Blast: {
    name: "Blast",
    target: "any enemy",
    kind: "damage",
    value: 45,
    splash: 20,
  },
} satisfies Record<string, Effect>;
type Base = { id: string; name: string; faction: string; points: number };
export type Unit = Base & {
  commander: false;
  hp: number;
  damage: number;
  target: "opposing" | "any enemy";
  special: keyof typeof abilities;
  guard?: number;
};
export type Commander = Base & {
  commander: true;
  title: string;
  modifier: "defend" | "rotate" | "boost";
};
export type Card = Unit | Commander;
export const prices = [8, 10, 12, 15, 18, 20, 22, 25, 33, 38, 43] as const;
export function validate(cards: typeof raw) {
  const regular = cards.filter((c) => !c.commander);
  const valid = (x: unknown) =>
    typeof x === "number" && Number.isInteger(x) && x > 0;
  if (
    cards.length !== 40 ||
    new Set(cards.map((c) => c.id)).size !== 40 ||
    regular.some((c) => !prices.some((p) => p === c.points)) ||
    prices.some((p) => !regular.some((c) => c.points === p)) ||
    ["Kiln", "Zenith", "Hush"].some(
      (f, i) =>
        cards.filter((c) => c.faction === f && c.commander).length !== 1 ||
        regular.filter((c) => c.faction === f).length !== [13, 12, 12][i],
    ) ||
    cards.some(
      (c) =>
        !/^U\d{2}$/.test(c.id) ||
        !c.name.trim() ||
        typeof c.commander !== "boolean" ||
        (c.commander
          ? !c.title ||
            [30, 25, 15][["defend", "boost", "rotate"].indexOf(c.modifier!)] !==
              c.points
          : !valid(c.hp) ||
            !valid(c.damage) ||
            !["opposing", "any enemy"].includes(c.target!) ||
            !Object.hasOwn(abilities, c.special!) ||
            (c.guard !== undefined && !valid(c.guard))),
    )
  )
    throw Error("Invalid catalog");
  return cards.slice().sort((a, b) => a.id.localeCompare(b.id)) as Card[];
}
export const catalog = validate(raw);
export const commanders = catalog.filter((c) => c.commander);
export const units = catalog.filter((c) => !c.commander);
