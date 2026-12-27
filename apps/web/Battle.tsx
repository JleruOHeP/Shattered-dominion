import { useState } from "react";
import {
  abilities,
  type Unit,
  type Commander,
  type Effect,
} from "../../packages/game-content";
import {
  armour,
  defaults,
  effect,
  filling,
  front,
  friendly,
  legal,
  price,
  type Battle,
  type Command,
  type Kind,
  type Fighter,
} from "../../packages/game-engine/combat";
export const lanes = ["Left", "Centre", "Right"];
export function modifier(c: Commander) {
  return c.modifier === "boost"
    ? "Once per battle, gain " + defaults.boost + " CP"
    : c.modifier === "rotate"
      ? "First rotation each turn is free"
      : "First Defend each turn is free";
}
function description(e: Effect) {
  const action = {
    damage: "damage",
    heal: "healing",
    suppress: "attack penalty through next turn",
    shield: "shield until your next turn",
    reduce: "reduction per hit until your next turn",
  }[e.kind];
  return (
    e.name +
    " · " +
    e.value +
    " " +
    action +
    (e.splash ? " + " + e.splash + " adjacent" : "") +
    " · " +
    e.target
  );
}
export function details(c: Unit) {
  return (
    <>
      <span className="stats">
        <b>♥ {c.hp}</b>
        <span>ATK {c.damage}</span>
      </span>
      <span className="fine">
        {c.target} · {description(abilities[c.special])}
        {c.guard ? " · protects neighbours " + c.guard : ""}
      </span>
    </>
  );
}
function status(u: Fighter) {
  return [
    u.used ? "Exhausted" : "Ready",
    u.shield && "Shield " + u.shield + " until start",
    u.reduce && "Guard " + u.reduce + " until start",
    u.suppress && "ATK −" + u.suppress + " until end",
  ]
    .filter(Boolean)
    .join(" · ");
}
export function Fight({
  b,
  previous,
  play,
}: {
  b: ReturnType<typeof import("../../packages/game-engine/ai").observe>;
  previous: Battle | null;
  play: (c: Command) => void;
}) {
  const [from, setFrom] = useState(-1),
    [kind, setKind] = useState<Kind | null>(null),
    [to, setTo] = useState(-1);
  const me = b.sides[0],
    fill = filling(me),
    busy = !!previous || !!b.active || !!b.result;
  const commands = busy ? [] : legal(b);
  const actor = me.slots[from];
  const selected = commands.find(
    (c) => c.kind === kind && c.from === from && c.to === to,
  );
  const enemy =
    actor &&
    kind &&
    !["swap", "rotate", "reinforce"].includes(kind) &&
    !friendly(effect(actor, kind, b.rules).target);
  const events = previous ? b.events.slice(previous.events.length) : [];
  function choose(k: Kind | null, i: number) {
    setKind(k);
    setFrom(i);
    setTo(k === "defend" ? i : -1);
  }
  function card(seat: 0 | 1, i: number) {
    const s = b.sides[seat];
    const old = previous?.sides[seat].slots[i];
    const u = s.slots[i];
    const hit =
      old &&
      events.find(
        (e) => e.type === "hit" && e.seat === seat && e.unit === old.card.id,
      );
    const show = u || (hit ? old : null);
    const target =
      !!kind &&
      seat === (enemy ? 1 : 0) &&
      commands.some((c) => c.kind === kind && c.from === from && c.to === i);
    const source = !seat && !!u && (fill ? i >= 3 : i < 3);
    const valid = target || (!kind && source);
    return (
      <button
        key={i}
        disabled={busy || !valid}
        data-seat={seat}
        data-slot={i}
        data-target={target}
        aria-pressed={!!((!seat && i === from) || (target && to === i))}
        className={[
          "fighter",
          show?.card.faction,
          target ? "valid" : "",
          hit && !u ? "destroyed" : "",
        ].join(" ")}
        onClick={() =>
          target ? setTo(i) : choose(fill ? "reinforce" : null, i)
        }
      >
        <small>{target ? "◎ Target" : (lanes[i] ?? "Bench")}</small>
        <strong>{show?.card.name ?? "Vacant"}</strong>
        {show && (
          <>
            <span>
              ♥ {u?.hp ?? 0}/{show.card.hp} · ⚔{" "}
              {Math.max(0, show.card.damage - show.suppress)}
            </span>
            <meter min={0} max={show.card.hp} value={u?.hp ?? 0} />
            {hit ? (
              <b className="damage">
                −{hit.amount} HP {!u && "· Destroyed"}
              </b>
            ) : (
              <span className={show.used ? "tired" : "ready"}>
                {status(show)}
                {i < 3 && armour(s, i) > show.reduce
                  ? " · Aura " + armour(s, i)
                  : ""}
              </span>
            )}
          </>
        )}
      </button>
    );
  }
  function formation(seat: 0 | 1) {
    const s = b.sides[seat];
    return (
      <>
        <div className="caption">
          {seat ? "Rival" : "You"} · {s.leader.title} ·{" "}
          {seat ? b.reserves : s.slots.length - 3} benched
        </div>
        <div className="lanes">{front(s).map((_, i) => card(seat, i))}</div>
      </>
    );
  }
  const reason = (k: Kind) =>
    price(b, k) > b.cp
      ? "Need CP"
      : actor?.used && ["attack", "special", "defend"].includes(k)
        ? "Exhausted"
        : "No target";
  const targetName =
    to >= 0
      ? ((enemy ? b.sides[1] : me).slots[to]?.card.name ?? lanes[to])
      : "";
  const kinds: Kind[] = ["attack", "special", "defend", "swap", "rotate"];
  return (
    <section className="arena">
      <div className="turn">
        <b>
          Turn {b.turn}/{b.rules.limit} ·{" "}
          {b.result ? "Finished" : b.active ? "Rival" : "Your turn"}
        </b>
        <b>{b.cp} CP</b>
      </div>
      {formation(1)}
      {formation(0)}
      <div className="panel">
        <div className="fine">
          {me.leader.name} · {modifier(me.leader)}{" "}
          {(me.boosted || me.discount) && " · Used"}
        </div>
        {busy ? (
          <p role="status">
            {previous
              ? events.map((e) => e.text).join(" · ")
              : b.result || "Rival considering actions…"}
          </p>
        ) : (
          <>
            {actor && (
              <p>
                {actor.card.name} · Attack {actor.card.target} ·{" "}
                {description(abilities[actor.card.special])}
                {actor.card.guard
                  ? " · Adjacent allies −" + actor.card.guard + " damage"
                  : ""}
              </p>
            )}
            {!kind && (
              <>
                <b>
                  {fill
                    ? "Choose a reserve to fill a vacancy for free"
                    : actor
                      ? "Choose an action"
                      : "Select a friendly unit"}
                </b>
                <div className="controls">
                  {actor &&
                    !fill &&
                    kinds.map((k) => {
                      const ok = commands.some(
                        (c) => c.from === from && c.kind === k,
                      );
                      return (
                        <button
                          key={k}
                          data-action={k}
                          disabled={!ok}
                          onClick={() => choose(k, from)}
                        >
                          {k} · {price(b, k)} CP
                          {!ok && <span>{reason(k)}</span>}
                        </button>
                      );
                    })}
                  {!fill && me.leader.modifier === "boost" && (
                    <button
                      disabled={me.boosted}
                      data-action="boost"
                      onClick={() => choose("boost", -1)}
                    >
                      Boost +{b.rules.boost} CP
                    </button>
                  )}
                  {!fill && (
                    <button data-action="end" onClick={() => choose("end", -1)}>
                      End turn
                    </button>
                  )}
                </div>
              </>
            )}
            {kind && (
              <>
                <div role="status">
                  {kind} · {price(b, kind)} CP{" "}
                  {selected
                    ? targetName && "→ " + targetName
                    : kind === "rotate"
                      ? "· Choose a reserve"
                      : kind === "reinforce"
                        ? "· Choose a vacant lane"
                        : "· Choose a highlighted target"}
                </div>
                <div className="controls">
                  <button onClick={() => choose(null, -1)}>Cancel</button>
                  <button
                    className="primary confirm"
                    disabled={!selected}
                    onClick={() => play(selected!)}
                  >
                    Confirm {kind}
                  </button>
                </div>
              </>
            )}
          </>
        )}
      </div>
      {me.slots.length > 3 && (
        <>
          <div className="caption">Your bench</div>
          <div className="bench">
            {me.slots.slice(3).map((_, i) => card(0, i + 3))}
          </div>
        </>
      )}
      <details>
        <summary>Inspect units and commander abilities</summary>
        {b.sides.map((s, i) => (
          <div key={i}>
            <h3>{s.leader.title}</h3>
            {modifier(s.leader)}
            {(i ? front(s) : s.slots).map(
              (u) =>
                u && (
                  <p key={u.card.id}>
                    {u.card.name} · {u.card.target} ·{" "}
                    {description(abilities[u.card.special])}{" "}
                    {u.card.guard && " · Protects neighbours " + u.card.guard}
                  </p>
                ),
            )}
          </div>
        ))}
      </details>
      <details open>
        <summary>Battle log</summary>
        {b.events
          .slice()
          .reverse()
          .map((e, i) => (
            <div className="entry" key={i}>
              {e.turn} · {e.seat ? "Rival" : "You"} · {e.text}
              {[
                "attack",
                "special",
                "defend",
                "rotate",
                "swap",
                "reinforce",
              ].includes(e.type) && " · " + e.amount + " CP"}
            </div>
          ))}
      </details>
    </section>
  );
}
