import { catalog, type Card } from "../game-content/index.ts";
export const modes = ["Assault", "Firepower", "Tactics"];
export const warlords = catalog.filter((c) => c.commander);
export const cost = (cards: Card[]) => cards.reduce((n, c) => n + c.points, 0);
export const version = "rules3/cards1/lcg1";
export const next = (seed: number) =>
  (Math.imul(seed, 1664525) + 1013904223) >>> 0;
export function shuffle(seed: number, rng = next) {
  const deck = catalog.filter((c) => !c.commander);
  for (let n = deck.length; n > 1; n--) {
    do {
      seed = rng(seed);
    } while (seed >= Math.floor(2 ** 32 / n) * n);
    const j = seed % n;
    [deck[j], deck[n - 1]] = [deck[n - 1], deck[j]];
  }
  return deck;
}
export function error(pool: Card[], line: Card[], free = false) {
  if (line.length < 3 || line.length > 8) return "Select 3–8 units";
  if (new Set(line.map((c) => c.id)).size !== line.length)
    return "Duplicate unit";
  if (line.some((c) => !pool.includes(c))) return "Unit outside pool";
  if (line.filter((c) => c.commander).length !== 1) return "Choose one warlord";
  if (!line.slice(0, 3).some((c) => c.commander))
    return "Deploy warlord in first three";
  if (!free && cost(line) > 100) return "Over 100 points";
  return "";
}
const byId = (a: Card, b: Card) => (a.id < b.id ? -1 : a.id > b.id ? 1 : 0);
export function pick(pack: Card[], commander?: Card) {
  const m = commander
    ? commander.attack.indexOf(Math.max(...commander.attack))
    : 0;
  const value = (c: Card) =>
    commander ? c.hp + 2 * c.attack[m] : Math.max(...c.attack);
  return pack
    .slice()
    .sort((a, b) => value(b) * a.points - value(a) * b.points || byId(a, b))[0];
}
export function build(pool: Card[]) {
  const sorted = pool.slice(1).sort(byId);
  let best: Card[] = [],
    score = -1;
  const line = [pool[0]];
  function visit(
    i: number,
    left: number,
    hp: number,
    a: number,
    b: number,
    c: number,
  ) {
    const s = hp + 2 * Math.max(a, b, c);
    if (line.length >= 3 && s > score) {
      best = line.slice();
      score = s;
    }
    if (line.length === 8) return;
    for (let j = i; j < sorted.length; j++) {
      const u = sorted[j];
      if (u.points > left) continue;
      line.push(u);
      visit(
        j + 1,
        left - u.points,
        hp + u.hp,
        a + u.attack[0],
        b + u.attack[1],
        c + u.attack[2],
      );
      line.pop();
    }
  }
  const u = pool[0];
  visit(0, 80, u.hp, u.attack[0], u.attack[1], u.attack[2]);
  return [best[0], ...best.slice(1).sort((a, b) => b.hp - a.hp || byId(a, b))];
}
export type Board = (Card | null)[];
export function preview(from: Board, to: Board, m: number) {
  const hits = [0, 0, 0];
  const targets = from.slice(0, 3).map((u, i) => {
    let t = -1;
    for (let j = 0; j < 3; j++)
      if (to[j] && (t < 0 || Math.abs(i - j) < Math.abs(i - t))) t = j;
    if (!u || t < 0) return -1;
    hits[t] += u.attack[m];
    return t;
  });
  let kills = 0,
    damage = 0;
  hits.forEach((h, i) => {
    if (to[i]) {
      damage += Math.min(h, to[i]!.hp);
      if (h >= to[i]!.hp) kills++;
    }
  });
  return { m, hits, targets, kills, damage };
}
export function choose(from: Board, to: Board) {
  return modes
    .map((_, i) => preview(from, to, i))
    .sort((a, b) => b.kills - a.kills || b.damage - a.damage)[0].m;
}
function apply(board: Board, hits: number[], auto: boolean) {
  const queue = board.slice(3);
  const active = board
    .slice(0, 3)
    .map((u, i) =>
      u && u.hp > hits[i]
        ? { ...u, hp: u.hp - hits[i] }
        : auto
          ? (queue.shift() ?? null)
          : null,
    );
  return [...active, ...queue];
}
export function round(
  a: Board,
  b: Board,
  m: number,
  n: number,
  count: number,
  auto = false,
) {
  const player = preview(a, b, m),
    enemy = preview(b, a, n);
  const you = apply(a, enemy.hits, auto),
    bot = apply(b, player.hits, auto);
  const outcome = !you.some(Boolean)
    ? bot.some(Boolean)
      ? "Defeat"
      : "Mutual elimination"
    : !bot.some(Boolean)
      ? "Victory"
      : count >= 20
        ? "Round limit"
        : "";
  return { a, b, player, enemy, you, bot, outcome };
}
export type Action =
  | { warlord: string }
  | { pick: string }
  | { line: string[] }
  | { place: string; lane: number }
  | { confirm: true }
  | { mode: number };
export function start(seed: number, free = false, rng = next) {
  const deck = shuffle(seed, rng);
  return {
    seed,
    free,
    version,
    phase: "warlord" as
      "warlord" | "draft" | "build" | "place" | "battle" | "result",
    drawSeed: (seed ^ 0x9e3779b9) >>> 0,
    offer: [] as Card[],
    deck,
    warlord: null as Card | null,
    botWarlord: null as Card | null,
    pack: [] as Card[],
    other: [] as Card[],
    pool: [] as Card[],
    rival: [] as Card[],
    line: [] as Card[],
    you: [] as Board,
    bot: [] as Board,
    history: [] as ReturnType<typeof round>[],
    commands: [] as Action[],
    pending: -1,
  };
}
export type State = ReturnType<typeof start>;
function options(board: Board, seed: number) {
  const cards = board.slice(3) as Card[];
  const leader = cards.find((c) => c.commander);
  if (leader) return { offer: [leader], seed };
  const offer: Card[] = [];
  while (cards.length && offer.length < 3) {
    do {
      seed = next(seed);
    } while (seed >= Math.floor(2 ** 32 / cards.length) * cards.length);
    offer.push(cards.splice(seed % cards.length, 1)[0]);
  }
  return { offer, seed };
}
function place(board: Board, card: Card, lane: number) {
  if (!Number.isInteger(lane) || lane < 0 || lane > 2 || board[lane])
    throw Error("Choose a vacant lane");
  const result = board.filter((c) => c !== card);
  result[lane] = card;
  return result;
}
function placements(s: State, botFirst: boolean): State {
  let { you, bot, drawSeed } = s;
  const canFill = (side: Board) =>
    side.length > 3 && side.slice(0, 3).includes(null);
  while (canFill(bot) && (botFirst || !canFill(you))) {
    const draw = options(bot, drawSeed);
    drawSeed = draw.seed;
    const card = draw.offer.sort((a, b) => b.hp - a.hp || byId(a, b))[0];
    const opposite = bot.findIndex((c, i) => !c && you[i]);
    bot = place(bot, card, opposite < 0 ? bot.indexOf(null) : opposite);
    botFirst = false;
  }
  if (canFill(you)) {
    const draw = options(you, drawSeed);
    return {
      ...s,
      bot,
      drawSeed: draw.seed,
      offer: draw.offer,
      phase: "place",
      pending: -1,
    };
  }
  return {
    ...s,
    bot,
    drawSeed,
    offer: [],
    phase: "battle",
    pending: choose(bot, you),
  };
}

export function step(s: State, action: Action): State {
  return transition(s, action, false);
}
function transition(s: State, action: Action, legacy: boolean): State {
  const base = { ...s, commands: [...s.commands, action] };
  if ("warlord" in action && s.phase === "warlord") {
    const warlord = warlords.find((c) => c.id === action.warlord);
    if (!warlord) throw Error("Unknown warlord");
    return {
      ...base,
      phase: "draft",
      warlord,
      botWarlord: pick(warlords),
      pack: s.deck.slice(0, 7),
      other: s.deck.slice(7, 14),
    };
  }
  if ("pick" in action && s.phase === "draft") {
    const card = s.pack.find((c) => c.id === action.pick);
    if (!card) throw Error("Unavailable pick");
    const opponent = pick(s.other, s.botWarlord!);
    const pool = [...s.pool, card],
      rival = [...s.rival, opponent];
    const begin = pool.length === 7;
    const offset = 14;
    return {
      ...base,
      pool,
      rival,
      line: pool.length === 14 ? [s.warlord!, ...s.line] : s.line,
      phase: pool.length === 14 ? "build" : "draft",
      pack: begin
        ? s.deck.slice(offset, offset + 7)
        : s.other.filter((c) => c !== opponent),
      other: begin
        ? s.deck.slice(offset + 7, offset + 14)
        : s.pack.filter((c) => c !== card),
    };
  }
  if ("line" in action && ["draft", "build"].includes(s.phase)) {
    const owned = s.phase === "draft" ? s.pool : [s.warlord!, ...s.pool];
    const line = action.line.map((id) => owned.find((c) => c.id === id)!);
    if (
      line.some((c) => !c) ||
      new Set(line).size !== line.length ||
      line.length > (s.phase === "draft" ? 7 : 8) ||
      (s.phase === "build" && !line.includes(s.warlord!))
    )
      throw Error("Invalid selection");
    return { ...base, line };
  }
  if ("confirm" in action && s.phase === "build") {
    const problem = error([s.warlord!, ...s.pool], s.line, s.free);
    if (problem) throw Error(problem);
    const bot = build([s.botWarlord!, ...s.rival]);
    if (!legacy)
      return placements(
        {
          ...base,
          you: [null, null, null, ...s.line],
          bot: [null, null, null, ...bot],
        },
        false,
      );
    return {
      ...base,
      phase: "battle",
      you: s.line,
      bot,
      pending: choose(bot, s.line),
    };
  }
  if ("place" in action && s.phase === "place") {
    const card = s.offer.find((c) => c.id === action.place);
    if (!card) throw Error("Unit outside offer");
    return placements({ ...base, you: place(s.you, card, action.lane) }, true);
  }
  if (
    "mode" in action &&
    s.phase === "battle" &&
    Number.isInteger(action.mode) &&
    modes[action.mode]
  ) {
    const r = round(
      s.you,
      s.bot,
      action.mode,
      s.pending,
      s.history.length + 1,
      legacy,
    );
    if (!legacy && !r.outcome)
      return placements(
        { ...base, you: r.you, bot: r.bot, history: [...s.history, r] },
        false,
      );
    return {
      ...base,
      you: r.you,
      bot: r.bot,
      history: [...s.history, r],
      phase: r.outcome ? "result" : "battle",
      pending: r.outcome ? -1 : choose(r.bot, r.you),
    };
  }
  throw Error("Invalid command");
}
export function view({
  deck,
  other,
  rival,
  botWarlord,
  drawSeed,
  pending,
  commands,
  ...publicState
}: State) {
  return publicState;
}
export function record(s: State) {
  const { seed, free, version, commands } = s;
  return {
    seed,
    free,
    version,
    commands,
    instances: [
      [...(s.warlord ? [s.warlord] : []), ...s.pool].map(
        (c) => "human-" + c.id,
      ),
      [...(s.botWarlord ? [s.botWarlord] : []), ...s.rival].map(
        (c) => "bot-" + c.id,
      ),
    ],
    history: s.history,
  };
}
export function replay(log: ReturnType<typeof record>) {
  if (["rules1/cards1/lcg1", "rules2/cards1/lcg1"].includes(log.version)) {
    return log.commands.reduce(
      (state, cmd) => {
        if (state.phase === "warlord" && "pick" in cmd)
          return step(state, { warlord: cmd.pick });
        if (state.phase === "draft" && "line" in cmd)
          return step(state, {
            line: cmd.line.filter((id) => id !== state.warlord!.id),
          });
        return transition(state, cmd, true);
      },
      start(log.seed, log.free),
    );
  }
  if (log.version !== version) throw Error("Version mismatch");
  return log.commands.reduce(step, start(log.seed, log.free));
}
