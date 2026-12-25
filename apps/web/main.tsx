import { createRoot } from "react-dom/client";
import { useState } from "react";
import {
  warlords,
  start,
  step,
  view,
  cost,
  error,
  preview,
  modes,
  record,
  type Action,
  type Board,
} from "../../packages/game-engine";
import { type Card } from "../../packages/game-content";
import { Portrait } from "./Portrait";
import "./style.css";
const params = new URLSearchParams(location.search);
function seed() {
  return crypto.getRandomValues(new Uint32Array(1))[0];
}
function stats(c: Card) {
  return (
    <span className="stats">
      <b>♥ {c.hp}</b>
      {c.attack.map((x, i) => (
        <span key={i} title={modes[i]}>
          {modes[i][0]} {x}
        </span>
      ))}
    </span>
  );
}
function board(side: Board, title: string) {
  return (
    <section>
      <h3>{title}</h3>
      <div className="lanes">
        {side.slice(0, 3).map((c, i) => (
          <article key={i} className={c?.faction}>
            <small>LANE 0{i + 1}</small>
            <strong>{c?.name || "Vacant"}</strong>
            {c && stats(c)}
          </article>
        ))}
      </div>
      <p>
        Reserves ·{" "}
        {side
          .slice(3)
          .map((c) => c!.name + " (" + c!.hp + " HP)")
          .join(" → ") || "None"}
      </p>
    </section>
  );
}
function App() {
  const [game, set] = useState(() =>
    start(
      params.has("seed") ? Number(params.get("seed")) >>> 0 : seed(),
      params.get("research") === "B",
    ),
  );
  const [since, reset] = useState(Date.now);
  const s = view(game),
    phase = s.phase,
    first = phase === "warlord",
    draft = phase === "draft",
    building = phase === "build",
    done = phase === "result";
  const last = s.history.at(-1);
  const [elapsed, finish] = useState(0);
  function send(a: Action) {
    const updated = step(game, a);
    set(updated);
    if (updated.phase === "result") finish(Date.now() - since);
    if ("pick" in a || "confirm" in a || updated.phase === "result")
      window.scrollTo(0, 0);
  }
  function edit(cards: Card[]) {
    send({ line: cards.map((c) => c.id) });
  }
  function move(i: number, d: number) {
    const line = s.line.slice();
    line.splice(i + d, 0, ...line.splice(i, 1));
    edit(line);
  }
  const issue = error(
    s.warlord ? [s.warlord, ...s.pool] : s.pool,
    s.line,
    s.free,
  );
  const available = first
    ? warlords
    : building
      ? s.pool.filter((c) => !s.line.includes(c))
      : s.pack;
  const total = cost(s.line) + (draft ? s.warlord!.points : 0);
  return (
    <>
      <header>
        <b>
          <i>◈</i> SHATTERED DOMINION
        </b>
        <details>
          <summary>Field guide</summary>
          <p>
            Pick one warlord and take a unit from each passing pack. Your rival
            drafts from the other pack, then you swap. Watch which units
            disappear.
          </p>
          <p>
            Mark picks for your squad now or build later. Deploy 3–8 units,
            warlord in the first three. Both sides attack together. Choose A
            (Assault), F (Firepower) or T (Tactics) for all three lanes. ♥ is
            HP.
          </p>
          <p>
            Empty lanes redirect to the nearest enemy, left first on ties.
            Reserves fill gaps from the left. Eliminate all enemies to win.
            Simultaneous elimination or 20 rounds means a draw. Refresh ends
            your match.
          </p>
        </details>
      </header>
      <main>
        <nav>
          {["Warlord", "Draft", "Build", "Battle", "Result"].map((p, i) => (
            <span key={p} className={phase === p.toLowerCase() ? "active" : ""}>
              0{i + 1} {p}
            </span>
          ))}
        </nav>
        <small>
          {first
            ? "WARLORD SELECTION"
            : draft
              ? "WAVE " +
                (s.pool.length < 7 ? 1 : 2) +
                " / 2   ·   PACK PICK " +
                ((s.pool.length % 7) + 1) +
                " / 7"
              : building
                ? "DEPLOYMENT"
                : done
                  ? "AFTER ACTION"
                  : "ROUND " + (s.history.length + 1) + " / 20"}
          {s.free ? " · UNCAPPED" : ""}
        </small>
        <h1>
          {first
            ? "Choose your warlord"
            : draft
              ? "Draft a unit"
              : building
                ? "Assemble your squad"
                : done
                  ? (last!.outcome === "Round limit" ||
                    last!.outcome === "Mutual elimination"
                      ? "Draw · "
                      : "") + last!.outcome
                  : "Choose your attack"}
        </h1>
        <p>
          {first
            ? "Choose before drafting 14 regular units. Your warlord takes one active lane and costs 20 points."
            : draft
              ? "Pick " +
                (s.pool.length + 1) +
                " of 14 · Pass the remaining units to your rival."
              : building
                ? "First three units deploy left to right. Remaining units reinforce in order."
                : done
                  ? "Battle ended in " +
                    s.history.length +
                    " rounds. Review the exchanges below."
                  : "Both sides strike together. Damage previews show hits on each enemy lane."}
        </p>
        {done && (
          <div className="actions">
            <button
              className="primary"
              onClick={() => {
                set(start(seed()));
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
                encodeURIComponent(JSON.stringify({ ...record(game), elapsed }))
              }
            >
              Export replay
            </a>
          </div>
        )}
        {(first || draft || building) && (
          <>
            {!first && (
              <div className="budget">
                <b>
                  {draft
                    ? s.line.length + " / 7 units"
                    : s.line.length + " / 8 selected"}
                </b>
                <b>
                  {total} {s.free ? "" : "/ 100"} pts
                </b>
              </div>
            )}
            {building && (
              <section>
                {s.line.map((c, i) => (
                  <div className="row" key={c.id}>
                    <span>
                      {i < 3 ? "L" + (i + 1) : "R" + (i - 2)} · {c.name} ·{" "}
                      {c.points} pt{stats(c)}
                    </span>
                    <button
                      aria-label={"Move up " + c.name}
                      disabled={!i}
                      onClick={() => move(i, -1)}
                    >
                      ↑
                    </button>
                    <button
                      aria-label={"Move down " + c.name}
                      disabled={i === s.line.length - 1}
                      onClick={() => move(i, 1)}
                    >
                      ↓
                    </button>
                    <button
                      aria-label={"Remove " + c.name}
                      disabled={c.commander}
                      onClick={() => edit(s.line.filter((x) => x !== c))}
                    >
                      ×
                    </button>
                  </div>
                ))}
                <button
                  className="primary"
                  disabled={!!issue}
                  onClick={() => send({ confirm: true })}
                >
                  {issue || "Begin battle →"}
                </button>
                <h3>Available units</h3>
              </section>
            )}
            <div className={first ? "cards leaders" : "cards"}>
              {available.map((c) => (
                <button
                  key={c.id}
                  className={"unit " + c.faction}
                  disabled={building && s.line.length === 8}
                  onClick={() =>
                    first
                      ? send({ warlord: c.id })
                      : building
                        ? edit([...s.line, c])
                        : send({ pick: c.id })
                  }
                >
                  <div className="meta">
                    {c.faction}
                    <span>{c.points} PT</span>
                  </div>
                  {first && <Portrait card={c} />}
                  <strong>{c.name}</strong>
                  {stats(c)}
                  {first && <div className="select">Select warlord ↗</div>}
                </button>
              ))}
            </div>
            {first && (
              <p className="legend">
                ♥ Health　 A Assault　 F Firepower　 T Tactics
              </p>
            )}
            {draft && (
              <section>
                <h3>Your pool · {s.pool.length}</h3>
                <p>
                  20 points reserved. Mark units for deployment. You can revise
                  your squad after drafting.
                </p>
                {s.pool.map((c) => (
                  <button
                    className="row mark"
                    key={c.id}
                    aria-pressed={s.line.includes(c)}
                    disabled={!s.line.includes(c) && s.line.length === 7}
                    onClick={() =>
                      edit(
                        s.line.includes(c)
                          ? s.line.filter((x) => x !== c)
                          : [...s.line, c],
                      )
                    }
                  >
                    {s.line.includes(c) ? "✓" : "+"} {c.name} · {c.points} pt{" "}
                    {stats(c)}
                  </button>
                ))}
              </section>
            )}
          </>
        )}
        {(done || phase === "battle") && (
          <>
            {board(s.bot, "Rival")}
            {board(s.you, "Your squad")}
            {!done && (
              <div className="lanes">
                {modes.map((mode, m) => (
                  <button
                    className="mode"
                    key={m}
                    onClick={() => send({ mode: m })}
                  >
                    {mode}
                    <br />
                    {preview(s.you, s.bot, m).hits.join(" / ")}
                  </button>
                ))}
              </div>
            )}
            {s.history
              .slice()
              .reverse()
              .map((r, j) => (
                <details key={s.history.length - j} open={j === 0}>
                  <summary>
                    Round {s.history.length - j} · {modes[r.player.m]} vs{" "}
                    {modes[r.enemy.m]}
                  </summary>
                  {[r.a, r.b].map((side, i) => {
                    const after = i ? r.bot : r.you,
                      attack = i ? r.enemy : r.player;
                    return (
                      <div key={i}>
                        <h3>{i ? "Rival" : "You"}</h3>
                        {side.slice(0, 3).map(
                          (c, k) =>
                            c && (
                              <p key={k}>
                                {c.name} → lane {attack.targets[k] + 1} ·{" "}
                                {c.attack[attack.m]} damage · HP {c.hp} →{" "}
                                {after[k]?.id === c.id
                                  ? after[k]!.hp
                                  : "0 · " + (after[k]?.name || "Vacant")}
                              </p>
                            ),
                        )}
                      </div>
                    );
                  })}
                </details>
              ))}
          </>
        )}
        <footer>SOLO　 /　 SEED {s.seed}</footer>
      </main>
    </>
  );
}
createRoot(document.getElementById("root")!).render(<App />);
