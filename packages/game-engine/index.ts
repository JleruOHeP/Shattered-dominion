import {
  commanders,
  units,
  type Unit,
  type Commander,
} from "../game-content/index.ts";
import {
  assignPersonalities,
  deal,
  randomSeat,
  seatCount,
  shuffle,
  next,
  build,
  pick,
  error,
} from "./draft.ts";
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
export const version = "rules8/cards4/lcg1";
export type Action =
  | { warlord: string; bot?: string; bots?: string[] }
  | { pick: string; bot?: string; bots?: string[] }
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
    profiles: assignPersonalities(seed),
    packs: deal(seed),
    leaders: [] as Commander[],
    pools: [] as Unit[][],
    opponent: -1,
    pack: [] as Unit[],
    others: [] as Unit[][],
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
    const leaders: Commander[] = [];
    for (let i = 0; i < s.packs.length / 2 - 1; i++) {
      const leader = reading
        ? commanders.find((c) => c.id === (a.bots?.[i] ?? a.bot))
        : commanders[randomSeat(s.seed, seatCount * 2 + i)];
      if (!leader) throw Error("Unknown bot commander");
      leaders.push(leader);
    }
    if (!warlord) throw Error("Unknown commander");
    save({ warlord: a.warlord, bots: leaders.map((c) => c.id) });
    return {
      ...base,
      warlord,
      leaders,
      pools: leaders.map(() => []),
      phase: "draft",
      pack: s.packs[0],
      others: s.packs.slice(1, leaders.length + 1),
    };
  }
  if ("pick" in a && s.phase === "draft") {
    const card = s.pack.find((c) => c.id === a.pick);
    if (!card) throw Error("Unavailable pick");
    const chosen = s.others.map((pack, i) => {
      const choice = reading
        ? pack.find((c) => c.id === (a.bots?.[i] ?? a.bot))
        : pick(pack, s.pools[i], s.profiles[i], s.leaders[i]);
      if (!choice) throw Error("Unavailable bot pick");
      return choice;
    });
    save({ pick: card.id, bots: chosen.map((c) => c.id) });
    const pool = [...s.pool, card],
      pools = s.pools.map((cards, i) => [...cards, chosen[i]]);
    const seats = pools.length + 1;
    const waveSize = s.packs[0].length;
    const finished = pool.length === waveSize * 2;
    const remaining = [s.pack, ...s.others].map((pack, i) =>
      pack.filter((c) => c !== (i === 0 ? card : chosen[i - 1])),
    );
    // Each seat receives the previous seat’s remainder, reversing in wave two.
    const direction = pool.length < waveSize ? -1 : 1;
    const passed =
      pool.length === waveSize
        ? s.packs.slice(seats)
        : remaining.map((_, i) => remaining[(i + seats + direction) % seats]);
    const opponent = finished
      ? seats === 2
        ? 0
        : randomSeat(s.seed, seatCount * 3 - 1)
      : -1;
    return {
      ...base,
      pool,
      pools,
      pack: passed[0],
      others: passed.slice(1),
      opponent,
      rival: pools[opponent] ?? [],
      botWarlord: s.leaders[opponent] ?? null,
      phase: finished ? "build" : "draft",
    };
  }
  if ("line" in a && ["draft", "build"].includes(s.phase))
    return { ...base, line: resolve(s.pool, a.line) };
  if ("confirm" in a && s.phase === "build") {
    const issue = error(s.pool, s.warlord!, s.line, s.free);
    if (issue) throw Error(issue);
    const botLine = reading
      ? resolve(s.rival, a.bot!)
      : build(s.rival, s.botWarlord!, s.profiles[s.opponent]);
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
  profiles,
  packs,
  pools,
  leaders,
  opponent,
  others,
  rival,
  botWarlord,
  botLine,
  commands,
  fight,
  ...visible
}: State) {
  return { ...visible, profile: profiles[opponent] };
}
export function record(s: State) {
  const { version, seed, free, rules, commands } = s;
  return {
    version,
    seed,
    free,
    rules,
    commands,
    opponent: s.opponent,
    profiles: s.profiles.map((p) => p.name),
    instances: [
      [s.warlord, ...s.pool],
      ...s.pools.map((pool, i) => [s.leaders[i], ...pool]),
    ].map((list, i) => list.filter(Boolean).map((c) => i + "-" + c!.id)),
    history: s.fight?.events ?? [],
  };
}
export function replay(log: ReturnType<typeof record>) {
  const old = log.version === "rules4/cards2/lcg1";
  const v7 = log.version === "rules7/cards3/lcg1";
  const v6 = log.version === "rules6/cards2/lcg1";
  if (
    !old &&
    !v6 &&
    !v7 &&
    log.version !== "rules5/cards2/lcg1" &&
    log.version !== version
  )
    return legacy(log as unknown as Parameters<typeof legacy>[0]);
  const initial = start(log.seed, log.free, log.rules);
  if (log.version !== version) {
    if (!v6 && !v7) initial.profiles = [];
    initial.version = log.version;
    initial.rules = { ...initial.rules, opening: initial.rules.start };
    // Restore the supply before shuffling so historical deals keep their IDs.
    const supply = units
      .slice(0, 28)
      .map((c, i) => ({
        ...c,
        points: v7
          ? i >= 20
            ? c.points - 3
            : c.points
          : i < 10
            ? 10
            : i < 20
              ? 20
              : 40,
      }));
    if (old) {
      const deck = shuffle(log.seed, next, supply);
      initial.packs = [0, 7, 14, 21].map((i) => deck.slice(i, i + 7));
    } else initial.packs = deal(log.seed, supply);
  }
  const state = log.commands.reduce((s, a) => transition(s, a, true), initial);
  return { ...state, history: state.fight?.events ?? [] };
}
