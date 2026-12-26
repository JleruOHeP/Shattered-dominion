import {
  commanders,
  type Unit,
  type Commander,
} from "../game-content/index.ts";
import { shuffle, next, build, pick, error } from "./draft.ts";
import {
  act,
  battle,
  side,
  defaults,
  type Battle,
  type Command,
  type Rules,
} from "./combat.ts";
import { replay as legacy } from "../legacy/replay.ts";
export * from "./draft.ts";
export const version = "rules4/cards2/lcg1";
export type Action =
  | { warlord: string; bot?: string }
  | { pick: string; bot?: string }
  | { line: string[] }
  | { confirm: true; bot?: string[] }
  | { deploy: string[] }
  | { command: Command };
export function start(seed: number, free = false, rules = defaults) {
  return {
    version,
    seed,
    free,
    rules,
    phase: "warlord" as
      "warlord" | "draft" | "build" | "deploy" | "battle" | "result",
    deck: shuffle(seed),
    pack: [] as Unit[],
    other: [] as Unit[],
    pool: [] as Unit[],
    rival: [] as Unit[],
    line: [] as Unit[],
    botLine: [] as Unit[],
    warlord: null as Commander | null,
    botWarlord: null as Commander | null,
    fight: null as Battle | null,
    commands: [] as Action[],
  };
}
export type State = ReturnType<typeof start>;
function resolve(pool: Unit[], ids: string[]) {
  const line = ids.map((id) => pool.find((c) => c.id === id)!);
  if (
    line.some((c) => !c) ||
    new Set(ids).size !== ids.length ||
    ids.length > 8
  )
    throw Error("Invalid selection");
  return line;
}
export function step(s: State, a: Action): State {
  return transition(s, a, false);
}
function transition(s: State, a: Action, reading: boolean): State {
  const base = { ...s, commands: [...s.commands, a] };
  function save(cmd: Action) {
    base.commands[base.commands.length - 1] = cmd;
  }
  if ("warlord" in a && s.phase === "warlord") {
    const warlord = commanders.find((c) => c.id === a.warlord);
    const botWarlord = reading
      ? commanders.find((c) => c.id === a.bot)
      : commanders[next(s.seed) % 3];
    if (!warlord || !botWarlord) throw Error("Unknown commander");
    save({ warlord: a.warlord, bot: botWarlord.id });
    return {
      ...base,
      warlord,
      botWarlord,
      phase: "draft",
      pack: s.deck.slice(0, 7),
      other: s.deck.slice(7, 14),
    };
  }
  if ("pick" in a && s.phase === "draft") {
    const card = s.pack.find((c) => c.id === a.pick),
      opponent = reading
        ? s.other.find((c) => c.id === a.bot)
        : pick(s.other, s.rival);
    if (!card || !opponent) throw Error("Unavailable pick");
    save({ pick: a.pick, bot: opponent.id });
    const pool = [...s.pool, card],
      begin = pool.length === 7;
    return {
      ...base,
      pool,
      rival: [...s.rival, opponent],
      phase: pool.length === 14 ? "build" : "draft",
      pack: begin
        ? s.deck.slice(14, 21)
        : s.other.filter((c) => c !== opponent),
      other: begin ? s.deck.slice(21) : s.pack.filter((c) => c !== card),
    };
  }
  if ("line" in a && ["draft", "build"].includes(s.phase))
    return { ...base, line: resolve(s.pool, a.line) };
  if ("confirm" in a && s.phase === "build") {
    const issue = error(s.pool, s.warlord!, s.line, s.free);
    if (issue) throw Error(issue);
    const botLine = reading
      ? resolve(s.rival, a.bot!)
      : build(s.rival, s.botWarlord!);
    if (error(s.rival, s.botWarlord!, botLine)) throw Error("Invalid AI squad");
    save({ confirm: true, bot: botLine.map((c) => c.id) });
    return { ...base, phase: "deploy", botLine };
  }
  if ("deploy" in a && s.phase === "deploy") {
    const starters = resolve(s.line, a.deploy);
    if (starters.length !== 3) throw Error("Deploy three units");
    const line = [...starters, ...s.line.filter((c) => !starters.includes(c))];
    const first =
      next(Math.imul(s.seed ^ 0xab93d87, 0x9e3779b9)) >>> 31 ? 1 : 0;
    return {
      ...base,
      phase: "battle",
      fight: battle(
        side(s.warlord!, line),
        side(s.botWarlord!, s.botLine),
        first,
        s.rules,
      ),
    };
  }
  if ("command" in a && s.phase === "battle") {
    const fight = act(s.fight!, a.command);
    return { ...base, fight, phase: fight.result ? "result" : "battle" };
  }
  throw Error("Invalid command");
}
export function view({
  deck,
  other,
  rival,
  botWarlord,
  botLine,
  commands,
  fight,
  ...visible
}: State) {
  return visible;
}
export function record(s: State) {
  const { version, seed, free, rules, commands } = s;
  return {
    version,
    seed,
    free,
    rules,
    commands,
    instances: [
      [s.warlord, ...s.pool],
      [s.botWarlord, ...s.rival],
    ].map((list, i) => list.filter(Boolean).map((c) => i + "-" + c!.id)),
    history: s.fight?.events ?? [],
  };
}
export function replay(log: ReturnType<typeof record>) {
  if (log.version !== version)
    return legacy(log as unknown as Parameters<typeof legacy>[0]);
  const state = log.commands.reduce(
    (s, a) => transition(s, a, true),
    start(log.seed, log.free, log.rules),
  );
  return { ...state, history: state.fight?.events ?? [] };
}
