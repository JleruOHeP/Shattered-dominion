import {
  abilities,
  type Commander,
  type Unit,
  type Pattern,
  type Effect,
} from "../game-content/index.ts";
export const defaults = {
  opening: 2,
  start: 3,
  limit: 40,
  boost: 2,
  defence: 15,
  cost: {
    attack: 1,
    special: 2,
    defend: 1,
    swap: 1,
    rotate: 1,
    reinforce: 0,
    boost: 0,
    end: 0,
  },
};
export type Rules = typeof defaults;
export type Kind = keyof Rules["cost"];
export type Seat = 0 | 1;
export type Command = { seat: Seat; kind: Kind; from: number; to: number };
export type Fighter = {
  card: Unit;
  hp: number;
  used: boolean;
  shield: number;
  reduce: number;
  suppress: number;
};
export type Side = {
  leader: Commander;
  slots: (Fighter | null)[];
  discount: boolean;
  boosted: boolean;
};
export type Event = {
  turn: number;
  seat: Seat;
  type:
    | Kind
    | "start"
    | "expire"
    | "hit"
    | "destroyed"
    | "result"
    | "discard"
    | "effect";
  text: string;
  amount: number;
  unit?: string;
  source?: string;
  absorbed?: number;
  action?: Command;
  activated?: boolean;
  target?: string;
};
export type Battle = {
  sides: [Side, Side];
  active: Seat;
  turn: number;
  cp: number;
  rules: Rules;
  result: string;
  events: Event[];
};
export const other = (i: Seat): Seat => (i === 0 ? 1 : 0);
export function side(leader: Commander, line: Unit[]): Side {
  if (
    line.length < 3 ||
    line.length > 8 ||
    new Set(line.map((u) => u.id)).size !== line.length
  )
    throw Error("Invalid formation");
  return {
    leader,
    discount: false,
    boosted: false,
    slots: line.map((card) => ({
      card,
      hp: card.hp,
      used: false,
      shield: 0,
      reduce: 0,
      suppress: 0,
    })),
  };
}
export function battle(
  a: Side,
  b: Side,
  first: Seat = 0,
  rules = defaults,
): Battle {
  if (
    [
      rules.opening,
      rules.start,
      rules.limit,
      rules.boost,
      rules.defence,
      ...Object.values(rules.cost),
    ].some((v) => !Number.isInteger(v) || v < 0) ||
    !rules.limit ||
    !rules.opening ||
    !rules.start ||
    !rules.cost.swap ||
    !rules.cost.rotate ||
    rules.cost.end ||
    rules.cost.reinforce ||
    rules.cost.boost
  )
    throw Error("Invalid economy");
  return {
    sides: [a, b],
    active: first,
    turn: 1,
    cp: rules.opening,
    rules,
    result: "",
    events: [
      {
        seat: first,
        type: "start",
        turn: 1,
        amount: rules.opening,
        text: "Turn begins",
      },
    ],
  };
}
export const front = (s: Side) => s.slots.slice(0, 3);
export const filling = (s: Side) =>
  s.slots.length > 3 && front(s).includes(null);
export const friendly = (p: Pattern) => p === "self" || p.endsWith("ally");
export function targets(s: Side, from: number, p: Pattern) {
  const occupied = [0, 1, 2].filter((i) => s.slots[i]);
  const distance = (i: number) => Math.abs(i - from);
  if (p === "opposing")
    return occupied.filter(
      (i) => distance(i) === Math.min(...occupied.map(distance)),
    );
  if (p === "self") return occupied.filter((i) => i === from);
  if (p.startsWith("adjacent"))
    return occupied.filter((i) => distance(i) === 1);
  return occupied;
}
export function price(b: Battle, k: Kind) {
  const s = b.sides[b.active];
  return k === s.leader.modifier && !s.discount ? 0 : b.rules.cost[k];
}
export function effect(u: Fighter, k: Kind, r: Rules): Effect {
  if (k === "special") return abilities[u.card.special];
  if (k === "defend")
    return { name: "Defend", kind: "reduce", value: r.defence, target: "self" };
  return {
    name: "Attack",
    kind: "damage",
    value: Math.max(0, u.card.damage - u.suppress),
    target: u.card.target,
  };
}
export function legal(b: Battle): Command[] {
  if (b.result) return [];
  const seat = b.active,
    me = b.sides[seat],
    them = b.sides[other(seat)];
  const list: Command[] = [];
  function add(kind: Kind, from = -1, to = -1) {
    if (price(b, kind) <= b.cp) list.push({ seat, kind, from, to });
  }
  if (filling(me)) {
    for (let i = 3; i < me.slots.length; i++)
      front(me).forEach((u, j) => {
        if (!u) add("reinforce", i, j);
      });
    return list;
  }
  front(me).forEach((u, i) => {
    if (!u) return;
    if (!u.used)
      for (const kind of ["attack", "special", "defend"] as const) {
        const e = effect(u, kind, b.rules),
          side = friendly(e.target) ? me : them;
        for (const j of targets(side, i, e.target)) {
          const target = side.slots[j]!;
          if (e.kind !== "heal" || target.hp < target.card.hp) add(kind, i, j);
        }
      }
    for (const j of targets(me, i, "adjacent ally")) add("swap", i, j);
    for (let j = 3; j < me.slots.length; j++) add("rotate", i, j);
  });
  if (me.leader.modifier === "boost" && !me.boosted) add("boost");
  add("end");
  return list;
}
export function armour(s: Side, i: number) {
  return Math.max(
    s.slots[i]?.reduce ?? 0,
    ...targets(s, i, "adjacent ally").map((j) => s.slots[j]?.card.guard ?? 0),
  );
}
export function outcome(sides: Battle["sides"]) {
  const [a, b] = sides.map((s) => s.slots.some(Boolean));
  return a && b ? "" : a ? "Victory" : b ? "Defeat" : "Mutual elimination";
}
function copy(s: Side): Side {
  return { ...s, slots: s.slots.map((u) => u && { ...u }) };
}
export function act(before: Battle, cmd: Command): Battle {
  const { seat, kind, from, to } = cmd;
  if (
    !legal(before).some(
      (c) =>
        c.seat === seat && c.kind === kind && c.from === from && c.to === to,
    )
  )
    throw Error("Illegal action for this turn, actor, target or CP");
  const b: Battle = {
    ...before,
    sides: [copy(before.sides[0]), copy(before.sides[1])],
    events: before.events.slice(),
  };
  const us = b.sides[seat],
    enemy = other(seat);
  const actor = us.slots[from];
  function emit(
    type: Event["type"],
    text: string,
    amount = 0,
    unit?: Fighter,
    owner = b.active,
    absorbed?: number,
  ) {
    const event: Event = { turn: b.turn, seat: owner, type, text, amount };
    if (unit) event.unit = unit.card.id;
    if (absorbed !== undefined) event.absorbed = absorbed;
    if (type === kind) {
      event.action = { ...cmd };
      event.activated = ["attack", "special", "defend"].includes(kind);
      const recipient =
        event.activated &&
        actor &&
        !friendly(effect(actor, kind, b.rules).target)
          ? enemy
          : seat;
      const target = b.sides[recipient].slots[to];
      if (target) event.target = target.card.id;
    }
    if (actor && type !== "expire" && type !== "start" && type !== "discard")
      event.source = actor.card.id;
    b.events.push(event);
  }
  const spent = price(b, kind);
  b.cp -= spent;
  if (us.leader.modifier === kind && kind !== "boost") us.discount = true;
  const name = actor?.card.name ?? us.leader.title;
  if (kind === "boost") {
    us.boosted = true;
    b.cp += b.rules.boost;
    emit(kind, name + " +" + b.rules.boost + " CP", b.rules.boost);
  } else if (kind === "end") emit(kind, "End turn");
  else if (kind === "reinforce" || kind === "swap" || kind === "rotate") {
    const incoming = us.slots[to];
    emit(
      kind,
      name + " · " + kind + " → " + (incoming?.card.name ?? "lane " + (to + 1)),
      spent,
      actor!,
    );
    us.slots[to] = actor;
    if (kind === "reinforce") us.slots.splice(from, 1);
    else us.slots[from] = incoming;
  } else {
    const u = actor!,
      e = effect(u, kind, b.rules);
    u.used = true;
    const owner = friendly(e.target) ? seat : enemy;
    const side = b.sides[owner],
      target = side.slots[to]!;
    emit(kind, name + " · " + e.name + " → " + target.card.name, spent, u);
    if (e.kind === "damage") {
      // Evaluate adjacency from the pre-hit formation, even if an aura source falls.
      front(side).forEach((v, i) => {
        if (!v || !(i === to || (e.splash && Math.abs(i - to) === 1))) return;
        const raw = i === to ? e.value : e.splash!;
        const hit = Math.max(0, raw - armour(before.sides[owner], i));
        const blocked = Math.min(hit, v.shield),
          loss = Math.min(v.hp, hit - blocked);
        v.shield -= blocked;
        v.hp -= loss;
        emit(
          "hit",
          v.card.name +
            " −" +
            loss +
            " HP" +
            (blocked ? " · shield " + blocked : ""),
          loss,
          v,
          owner,
          blocked,
        );
      });
      front(side).forEach((v, i) => {
        if (v && v.hp === 0) {
          side.slots[i] = null;
          emit("destroyed", v.card.name + " destroyed", 0, v, owner);
        }
      });
    } else {
      const key = e.kind === "heal" ? "hp" : e.kind;
      const old = target[key];
      target[key] =
        key === "hp"
          ? Math.min(target.card.hp, old + e.value)
          : Math.max(old, e.value);
      emit(
        "effect",
        target.card.name + " · " + key + " +" + (target[key] - old),
        target[key] - old,
        target,
        owner,
      );
    }
  }
  b.result = outcome(b.sides);
  if (!b.result && (kind === "end" || !b.cp)) {
    for (const u of us.slots)
      if (u?.suppress) {
        emit("expire", u.card.name + " suppression expired", u.suppress, u);
        u.suppress = 0;
      }
    emit("discard", "Unused CP " + b.cp, b.cp);
    b.cp = 0;
    if (b.turn >= b.rules.limit) b.result = "Turn limit";
    else {
      b.active = enemy;
      b.turn++;
      b.cp = b.rules.start;
      const next = b.sides[enemy];
      next.discount = false;
      emit("start", "Turn begins", b.cp);
      for (const u of next.slots)
        if (u) {
          u.used = false;
          if (u.shield || u.reduce)
            emit("expire", u.card.name + " protection expired", 0, u);
          u.shield = u.reduce = 0;
        }
    }
  }
  if (b.result) emit("result", b.result);
  return b;
}
