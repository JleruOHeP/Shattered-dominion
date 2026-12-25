import { createRoot } from "react-dom/client";
import { useState, useEffect } from "react";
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
function board(
  side: Board,
  title: string,
  hits?: number[],
  deploy?: (lane: number) => void,
) {
  return (
    <section className="formation">
      <h3>
        {title} · {side.length - 3} in deck
      </h3>
      <div className="lanes">
        {side.slice(0, 3).map((c, i) => {
          const damage = hits?.[i] ?? 0;
          const destroyed = c && damage >= c.hp;
          return !c && deploy ? (
            <button key={i} className="vacancy" onClick={() => deploy(i)}>
              Place in lane {i + 1}
            </button>
          ) : (
            <article
              key={i}
              className={(c?.faction ?? "") + (destroyed ? " destroyed" : "")}
            >
              <small>LANE 0{i + 1}</small>
              <strong>{c?.name || "Vacant"}</strong>
              {c && stats({ ...c, hp: Math.max(0, c.hp - damage) })}
              {hits && c && (
                <div className="damage">
                  −{damage} damage{destroyed && <b>Destroyed</b>}
                </div>
              )}
            </article>
          );
        })}
      </div>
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
  const [paused, pause] = useState(false);
  const [selected, select] = useState(0);
  useEffect(() => {
    if (!paused) return;
    document.querySelector(".formation")?.scrollIntoView({ block: "start" });
    const timer = window.setTimeout(() => pause(false), 1600);
    return () => window.clearTimeout(timer);
  }, [paused]);
  const s = view(game),
    phase = paused ? "damage" : s.phase,
    placing = phase === "place",
    first = phase === "warlord",
    draft = phase === "draft",
    building = phase === "build",
    done = phase === "result";
  const last = s.history.at(-1);
  const [elapsed, finish] = useState(0);
  function send(a: Action) {
    const updated = step(game, a);
    select(0);
    if ("mode" in a) pause(true);
    set(updated);
    if (updated.phase === "result") finish(Date.now() - since);
    if ("pick" in a || "confirm" in a || "warlord" in a) window.scrollTo(0, 0);
  }
  function edit(cards: Card[]) {
    send({ line: cards.map((c) => c.id) });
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
            Empty lanes redirect to the nearest enemy, left first on ties. Take
            turns placing your warlord first, then choose from up to three
            random squad cards for each empty lane. Unchosen cards stay in your
            deck. Eliminate all enemies to win. Simultaneous elimination or 20
            rounds means a draw. Refresh ends your match.
          </p>
        </details>
      </header>
      <main>
        <nav>
          {["Warlord", "Draft", "Build", "Battle", "Result"].map((p, i) => (
            <span
              key={p}
              className={
                (placing || paused ? "battle" : phase) === p.toLowerCase()
                  ? "active"
                  : ""
              }
            >
              0{i + 1} {p}
            </span>
          ))}
        </nav>
        {draft && s.warlord && (
          <details className="leaderHint">
            <summary>Warlord · {s.warlord.name} ⓘ</summary>
            <div>
              {s.warlord.faction} · 20 points · Deploy first{stats(s.warlord)}
            </div>
          </details>
        )}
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
                ? "SQUAD SELECTION"
                : done
                  ? "AFTER ACTION"
                  : placing && !last
                    ? "DEPLOYMENT"
                    : "ROUND " +
                      (s.history.length + (paused || placing ? 0 : 1)) +
                      " / 20"}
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
                  : paused
                    ? "Damage dealt"
                    : placing
                      ? last
                        ? "Choose reinforcements"
                        : "Deploy your squad"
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
                ? "Choose your squad. You and your rival will take turns placing units."
                : done
                  ? "Battle ended in " +
                    s.history.length +
                    " rounds. Review the exchanges below."
                  : paused
                    ? "Both sides struck together."
                    : placing
                      ? s.offer[0].commander
                        ? "Place your warlord in any lane. Your rival places next."
                        : "Select a card, then choose a vacant lane. Unchosen cards stay in your deck."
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
                      {c.commander ? "Warlord" : "Unit"} · {c.name} · {c.points}{" "}
                      pt{stats(c)}
                    </span>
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
                  {issue || "Deploy squad →"}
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
        {(done || placing || paused || phase === "battle") && (
          <>
            {board(
              paused ? last!.b : s.bot,
              "Rival",
              paused ? last!.player.hits : undefined,
            )}
            {board(
              paused ? last!.a : s.you,
              "Your squad",
              paused ? last!.enemy.hits : undefined,
              placing
                ? (lane) => send({ place: s.offer[selected].id, lane })
                : undefined,
            )}
            {placing && (
              <section>
                <h3>Choose a card</h3>
                <div className="lanes offers">
                  {s.offer.map((c, i) => (
                    <button
                      className={"offer " + c.faction}
                      key={c.id}
                      aria-pressed={selected === i}
                      onClick={() => select(i)}
                    >
                      <strong>{c.name}</strong>
                      {stats(c)}
                    </button>
                  ))}
                </div>
              </section>
            )}
            {paused && (
              <p role="status">
                {modes[last!.player.m]} vs {modes[last!.enemy.m]}
              </p>
            )}
            {phase === "battle" && (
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
                                  : "0 · Destroyed"}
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
