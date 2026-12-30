import { createRoot } from "react-dom/client";
import { useEffect, useState } from "react";
import {
  start,
  step,
  record,
  cost,
  packSize,
  picksPerSeat,
  build,
  error,
  type Action,
} from "../../packages/game-engine";
import { decide, observe } from "../../packages/game-engine/ai";
import type { Battle } from "../../packages/game-engine/combat";
import { commanders, type Unit } from "../../packages/game-content";
import { Portrait } from "./Portrait";
import { Fight, details, modifier, lanes } from "./Battle";
import "./style.css";
const params = new URLSearchParams(location.search);
const seed = () => crypto.getRandomValues(new Uint32Array(1))[0];
function App() {
  const [s, set] = useState(() =>
    start(
      params.has("seed") ? Number(params.get("seed")) >>> 0 : seed(),
      params.get("research") === "B",
    ),
  );
  const [previous, pause] = useState<Battle | null>(null);
  const [formation, arrange] = useState<Unit[]>([]);
  const [since, reset] = useState(Date.now);
  const [elapsed, finish] = useState(0);
  const first = s.phase === "warlord",
    draft = s.phase === "draft",
    building = s.phase === "build",
    deploy = s.phase === "deploy",
    done = s.phase === "result" && !previous;
  function send(a: Action) {
    const updated = step(s, a);
    if ("command" in a) pause(s.fight);
    else if (!("line" in a)) window.scrollTo(0, 0);
    if (updated.phase === "result") finish(Date.now() - since);
    set(updated);
  }
  useEffect(() => {
    if (previous) {
      const delay =
        previous.events.length + 1 < s.fight!.events.length ? 850 : 420;
      const timer = window.setTimeout(() => pause(null), delay);
      return () => clearTimeout(timer);
    }
    if (s.phase === "battle" && s.fight?.active === 1) {
      const timer = window.setTimeout(
        () => send({ command: decide(observe(s.fight!)) }),
        320,
      );
      return () => clearTimeout(timer);
    }
  }, [s, previous]);
  const leader = s.warlord;
  const profile = s.profiles[s.opponent];
  const preference = profile && (
    <p className="preference">
      <b>{profile.name}</b> · Prefers{" "}
      {"range" in profile
        ? profile.range.join("–") + "-point"
        : profile.faction}{" "}
      units
    </p>
  );
  const issue = leader ? error(s.pool, leader, s.line, s.free) : "";
  const stranded =
    building &&
    ((!s.free && !build(s.pool, leader!).length) ||
      !build(s.rival, s.botWarlord!, profile).length);
  const total = cost(s.line) + (leader?.points ?? 0);
  function toggle(c: Unit) {
    const line = s.line.includes(c)
      ? s.line.filter((x) => x !== c)
      : [...s.line, c];
    send({ line: line.map((u) => u.id) });
  }
  return (
    <>
      <header>
        <b>
          <i>◈</i> SHATTERED DOMINION
        </b>
        <details>
          <summary>Field guide</summary>
          <p>
            Draft with three AI rivals. Each player opens two packs of six. Take
            one unit and pass the rest. Passing reverses for the second wave. A
            pack never contains two copies of the same unit. You can draft
            multiple copies from different packs. After 12 picks you face one
            randomly selected rival. Each rival favours a different faction or
            unit cost.
          </p>
          <p>
            Choose 3–8 units plus your commander for 100 points. Place three
            starters left to right. Others join your bench. Initiative is
            seeded.
          </p>
          <p>
            The first turn starts with 2 CP. Every later turn starts with 3 CP.
            Attack (1), special (2) or Defend (1, reduce each hit by 15)
            exhausts a unit. Swap neighbours or rotate with a reserve for 1 CP
            even when exhausted. Shields and reductions last until your next
            turn. Only the strongest reduction applies.
          </p>
          <p>
            Opposing attacks target the nearest enemy across a gap. At zero CP
            play passes immediately. Fill vacancies for free before acting.
            Eliminate all opposing units including reserves. After 40 turns the
            match draws. Refresh ends play.
          </p>
        </details>
      </header>
      <main className={s.fight ? "combat" : ""}>
        {!s.fight && (
          <nav>
            {["Warlord", "Draft", "Build", "Deploy", "Battle"].map(
              (name, i) => (
                <span
                  className={name.toLowerCase() === s.phase ? "active" : ""}
                  key={name}
                >
                  0{i + 1} {name}
                </span>
              ),
            )}
          </nav>
        )}
        {leader && !s.fight && (
          <details className="leaderHint">
            <summary>
              {leader.title} · {leader.points} pt ⓘ
            </summary>
            <div>
              {leader.name} · {modifier(leader)}
            </div>
          </details>
        )}
        {first && (
          <>
            <small>COMMAND SELECTION</small>
            <h1>Choose your commander</h1>
            <p>
              Lead from off the battlefield. Your commander shapes every turn.
            </p>
            <div className="cards leaders">
              {commanders.map((c) => (
                <button
                  key={c.id}
                  className={"unit " + c.faction}
                  onClick={() => send({ warlord: c.id })}
                >
                  <div className="meta">
                    {c.faction}
                    <span>{c.points} PT</span>
                  </div>
                  <Portrait card={c} />
                  <strong>{c.title}</strong>
                  {c.name}
                  <div className="fine">{modifier(c)}</div>
                  <div className="select">Select commander ↗</div>
                </button>
              ))}
            </div>
          </>
        )}
        {(draft || building) && (
          <>
            <small>
              {draft
                ? "Wave " +
                  (s.pool.length < packSize ? 1 : 2) +
                  " / 2 · Pick " +
                  (s.pool.length + 1) +
                  " of " +
                  picksPerSeat
                : "SQUAD SELECTION"}
            </small>
            <h1>{draft ? "Draft a unit" : "Assemble your squad"}</h1>
            <p>
              {draft
                ? "You + 3 AI · Pass " +
                  (s.pool.length < packSize
                    ? "clockwise"
                    : "counterclockwise") +
                  " · One random rival awaits."
                : "Matched with AI " +
                  (s.opponent + 1) +
                  " of 3. Choose 3–8 units. Each copy costs points."}
            </p>
            {building && preference}
            <div className="budget">
              <b>{s.line.length} / 8 units</b>
              <b>
                {total}
                {s.free ? " uncapped" : " / 100"} pts
              </b>
            </div>
            {stranded && (
              <section>
                <p>
                  A drafted pool cannot field three units under the cap. Try a
                  fresh pod.
                </p>
                <button
                  onClick={() => {
                    set(start(seed(), s.free));
                    reset(Date.now());
                    window.scrollTo(0, 0);
                  }}
                >
                  New draft
                </button>
              </section>
            )}
            {building && !stranded && (
              <button
                className="primary"
                disabled={!!issue}
                onClick={() => send({ confirm: true })}
              >
                {issue || "Deploy squad →"}
              </button>
            )}
            {draft && (
              <div className="cards">
                {s.pack.map((c) => (
                  <button
                    className={"unit " + c.faction}
                    key={c.id}
                    onClick={() => send({ pick: c.id })}
                  >
                    <div className="meta">
                      {c.faction}
                      <span>{c.points} PT</span>
                    </div>
                    <strong>{c.name}</strong>
                    {details(c)}
                  </button>
                ))}
              </div>
            )}
            <section>
              <h3>Your pool · {s.pool.length}</h3>
              {s.pool.map((c) => (
                <button
                  className={"row mark " + c.faction}
                  key={c.id}
                  aria-pressed={s.line.includes(c)}
                  disabled={!s.line.includes(c) && s.line.length >= 8}
                  onClick={() => toggle(c)}
                >
                  <span>
                    {s.line.includes(c) ? "✓" : "+"} {c.name} · {c.points} pt
                  </span>
                  <span>{details(c)}</span>
                </button>
              ))}
            </section>
          </>
        )}
        {deploy && (
          <>
            <small>INITIAL FORMATION</small>
            <h1>Deploy your squad</h1>
            <p>
              Choose starters in lane order. Tap a starter to return it and
              shift the others left.
            </p>
            <section>
              <div className="lanes">
                {lanes.map((name, i) => (
                  <button
                    className="vacancy"
                    key={name}
                    disabled={!formation[i]}
                    onClick={() => arrange(formation.filter((_, j) => i !== j))}
                  >
                    {name}
                    <strong>{formation[i]?.name ?? "Empty"}</strong>
                  </button>
                ))}
              </div>
              <h3>Bench</h3>
              {s.line
                .filter((c) => !formation.includes(c))
                .map((c) => (
                  <button
                    key={c.id}
                    className="row starter"
                    disabled={formation.length === 3}
                    onClick={() => arrange([...formation, c])}
                  >
                    <span>{c.name}</span>
                    <span>{details(c)}</span>
                  </button>
                ))}
              <button
                className="primary"
                disabled={formation.length !== 3}
                onClick={() => send({ deploy: formation.map((c) => c.id) })}
              >
                Begin battle
              </button>
            </section>
          </>
        )}
        {done && (
          <>
            <h1>
              {["Victory", "Defeat"].includes(s.fight!.result)
                ? s.fight!.result
                : "Draw · " + s.fight!.result}
            </h1>
            <details className="opponentDeck">
              <summary>
                View opponent’s deck · AI {s.opponent + 1} ·{" "}
                {cost(s.botLine) + s.botWarlord!.points} / 100 pts
              </summary>
              {preference}
              <div className="row">
                <span>Commander · {s.botWarlord!.title}</span>
                <b>{s.botWarlord!.points} pt</b>
              </div>
              {s.botLine.map((c, i) => (
                <div className="row deckUnit" key={c.id}>
                  <span>
                    {lanes[i] ?? "Reserve"} · {c.name}
                  </span>
                  <b>{c.points} pt</b>
                </div>
              ))}
              <p>
                {s.botLine.length} units · {cost(s.botLine)} pts + commander ·{" "}
                {s.botWarlord!.points} pts
              </p>
            </details>
            <div className="actions">
              <button
                className="primary"
                onClick={() => {
                  set(start(seed()));
                  arrange([]);
                  reset(Date.now());
                  window.scrollTo(0, 0);
                }}
              >
                Draft again →
              </button>
              <a
                download="dominion.json"
                href={
                  "data:application/json;charset=utf-8," +
                  encodeURIComponent(JSON.stringify({ ...record(s), elapsed }))
                }
              >
                Export replay
              </a>
            </div>
          </>
        )}
        {s.fight && (
          <Fight
            key={s.commands.length}
            b={observe(s.fight, 0)}
            previous={previous && observe(previous, 0)}
            play={(command) => send({ command })}
          />
        )}
        <footer>SOLO / SEED {s.seed}</footer>
      </main>
    </>
  );
}
createRoot(document.getElementById("root")!).render(<App />);
