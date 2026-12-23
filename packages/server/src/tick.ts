// The tick (data-model §3, steps 2, 3, 5 and 6): lock the world, load its state, simulate one step and
// commit Facts, the diff and the ticks row in ONE transaction. Any error rolls everything back, and the
// retry reuses the same tick_seq, so it gets the same seed and the same result.
import { content as shippedContent, contentVersion, type Content } from '@orc/content';
import {
  applyDiff,
  simulate,
  stateHash,
  tickSeed,
  type CaptainState,
  type Claim,
  type Fact,
  type Fuse,
  type Humiliation,
  type GrudgeTag,
  type Intent,
  type Meddle,
  type NameRender,
  type StateDiff,
  type WorldState,
} from '@orc/sim';
import {
  applyFears,
  insertFacts,
  insertFuses,
  insertTicks,
  loadCauses,
  updateCaptains,
  upsertHumiliations,
  upsertTrophies,
} from './commit.ts';
import { commitBacking } from './backing.ts';
import { isLockNotAvailable, jsonb, type Sql, type Tx } from './db.ts';
import type { IsWatched, LiveHint } from './realtime.ts';
import { queuePushes } from './pushes.ts';

/**
 * Runs a job with nothing else stepping the world meanwhile (the DO's one-at-a-time chain). Model calls
 * stay out of it, so nobody's open waits behind them (#79).
 */
export type Exclusive = <T>(job: () => Promise<T>) => Promise<T>;

/** Points between commit statements where a test can inject a failure (or a pause). */
export type CommitStep = 'locked' | 'facts' | 'world' | 'tick';

export interface TickDeps {
  sql: Sql;
  /** Injected clock: the only source of "now" for a live tick. A backdated step brings its own time. */
  now: () => Date;
  content?: Content;
  /** Whether the world is watched (D39): it then steps on every live call. Absent: unwatched. */
  watched?: IsWatched;
  /** Test hook, awaited after each commit step. Throwing aborts (and rolls back) the tick. */
  onCommitStep?: (step: CommitStep, info: { tickSeq: number; stateHash?: string }) => void | Promise<void>;
}

export type TickOutcome =
  | {
      status: 'stepped';
      worldId: string;
      tickSeq: number;
      factCount: number;
      stateHash: string;
      /** For a productive watched tick, the live hint to send. Returned after the commit (#55 item 2). */
      hint: LiveHint | null;
    }
  /**
   * Nothing happened: unwatched and inside the 5-minute cadence, or the step's time isn't after the
   * world's last tick (that step already committed, e.g. a killed alarm retrying).
   */
  | { status: 'idle'; worldId: string }
  | { status: 'busy'; worldId: string }
  | { status: 'not_found'; worldId: string };

interface WorldRow {
  id: string;
  seed: number;
  tick_seq: number;
  last_tick_at: string;
  next_no: number;
  warlord_id: string | null;
  day: string;
  deaths_today: number;
}

interface CaptainRow {
  id: string;
  roster: CaptainState['roster'];
  power: number;
  infamy: number;
  traits: string[];
  epithet: string | null;
  alias_idx: 0 | 1 | null;
  returns_at: string | null;
  grace_until: string | null;
  death_fact: number | null;
  death_cause_tag: string | null;
  legendary_fact: number | null;
}

interface MeddleRow {
  id: string;
  player_id: string;
  verb: 'rumour' | 'dare';
  source_id: string | null;
  target_id: string;
  claim: Claim;
  subject: { from: 'trait' | 'fear' | 'trophy'; key: string } | null;
  free_text: string | null;
  dare_key: string | null;
  victim_id: string | null;
  status: 'pending' | 'held';
  held_on: string | null;
}

/** A Meddle row as the sim holds it: exactly what the sim stored (`firstMeddle` did its job at fusing). */
function toMeddle(m: MeddleRow): Meddle {
  if (m.verb === 'dare') {
    return {
      id: m.id,
      playerId: m.player_id,
      intent: {
        kind: 'dare',
        target: m.target_id,
        dareKey: m.dare_key!,
        ...(m.victim_id !== null ? { victim: m.victim_id } : {}),
        firstMeddle: false,
      },
      status: m.status,
      heldOn: m.held_on,
    };
  }
  return {
    id: m.id,
    playerId: m.player_id,
    intent: {
      kind: 'rumour',
      source: m.source_id!,
      target: m.target_id,
      claim: m.claim,
      subject: { from: m.subject!.from, key: m.subject!.key },
      ...(m.free_text ? { freeText: m.free_text } : {}),
      firstMeddle: false,
    },
    status: m.status,
    heldOn: m.held_on,
  };
}

/**
 * A backdated catch-up step (data-model §3 step 1, #54): it runs at `at` instead of `deps.now()`, is
 * always unwatched, and consumes only Intents submitted at or before `at`.
 */
export interface BackdatedStep {
  at: Date;
}

/**
 * Ticks one world. Returns `busy` without stepping if another tick holds the world's row lock. A live
 * tick runs at `deps.now()`; a backdated one (`step`) at its own time. Either way a time that isn't
 * after the world's `last_tick_at` is `idle`, so re-running a step whose commit landed changes nothing.
 */
export async function tickWorld(deps: TickDeps, worldId: string, step?: BackdatedStep): Promise<TickOutcome> {
  const content = deps.content ?? shippedContent;
  try {
    return await deps.sql.begin(async (tx) => {
      const [world] = await tx<WorldRow[]>`
        select w.id, s.seed::float8 as seed, w.tick_seq::int, to_json(w.last_tick_at)#>>'{}' as last_tick_at,
               w.next_no::int, w.warlord_id, w.day::text, w.deaths_today
        from worlds w join world_seeds s on s.world_id = w.id
        where w.id = ${worldId}
        for update of w nowait`;
      if (!world) return { status: 'not_found', worldId } as const;

      const tickSeq = world.tick_seq + 1;
      await deps.onCommitStep?.('locked', { tickSeq });

      const now = (step?.at ?? deps.now()).toISOString();
      // Cadence (D39): a watched world steps on every call (its Durable Object calls once a minute); an
      // unwatched one only every 5 minutes. A backdated step is unwatched: it stands in for a step the
      // world missed while nobody was looking. An idle call commits nothing.
      const watched = step ? false : (deps.watched?.(worldId) ?? false);
      const sinceLast = Date.parse(now) - Date.parse(world.last_tick_at);
      if (sinceLast <= 0 || (!watched && sinceLast < CADENCE.unwatchedMs)) {
        return { status: 'idle', worldId } as const;
      }

      const state = await loadState(tx, world, content, now, tickSeq);
      state.world.watched = watched;
      // After the Player rows are locked (loadState), so no submit_intent is half-way through. A backdated
      // step leaves later Intents to the first step at or after their submission.
      const intents = await loadIntents(tx, worldId, step ? now : null);
      // #43: submit_intent sets `first_meddle_done` the moment a first Meddle is sent, and leaves its
      // `firstMeddle` flag on only then. For the sim, that Player hasn't had it until this batch is consumed.
      for (const i of intents) {
        const player = state.players[i.playerId];
        if ((i.kind === 'rumour' || i.kind === 'dare') && i.firstMeddle && player) player.firstMeddleDone = false;
      }

      const started = performance.now();
      const { facts, stateDiff } = simulate(state, intents, tickSeed(world.seed, tickSeq));
      const next = applyDiff(state, stateDiff);
      const hash = stateHash(next);
      const cpuMs = Math.round(performance.now() - started);
      const info = { tickSeq, stateHash: hash };

      await insertFacts(tx, worldId, facts.map((fact) => ({ tickSeq, fact })), content);
      await deps.onCommitStep?.('facts', info);

      await commitDiff(tx, worldId, stateDiff, { tickSeq, now, facts });
      // The push outbox (data-model §3 step 6): picked here, after the diff, so Stakes are as this tick left them.
      await queuePushes(tx, worldId, facts, now, content);
      await tx`
        update worlds set tick_seq = ${tickSeq}, last_tick_at = ${now}, content_version = ${state.world.contentVersion}
        where id = ${worldId}`;
      await deps.onCommitStep?.('world', info);

      await insertTicks(tx, worldId, [
        {
          seq: tickSeq,
          at: now,
          seed: tickSeed(world.seed, tickSeq),
          watched: state.world.watched,
          contentVersion: state.world.contentVersion,
          intentIds: stateDiff.intents.map((i) => i.id),
          factCount: facts.length,
          cpuMs,
          stateHash: hash,
        },
      ]);
      await deps.onCommitStep?.('tick', info);

      // One hint per productive watched tick. sql.begin resolves only after the commit, so the caller
      // never sees a hint for a tick that rolled back.
      const hint: LiveHint | null = watched && facts.length > 0 ? { event: 'tick', payload: { tick_seq: tickSeq } } : null;
      return { status: 'stepped', worldId, tickSeq, factCount: facts.length, stateHash: hash, hint } as const;
    });
  } catch (e) {
    if (isLockNotAvailable(e)) return { status: 'busy', worldId };
    throw e;
  }
}

/** The tick cadence (D39): a watched world steps every minute, an unwatched one every 5 minutes. */
export const CADENCE = { watchedMs: 60_000, unwatchedMs: 5 * 60_000 } as const;

async function loadState(tx: Tx, world: WorldRow, content: Content, now: string, tickSeq: number): Promise<WorldState> {
  const captainRows = await tx<CaptainRow[]>`
    select id, roster, power, infamy, traits, epithet, alias_idx,
           to_json(returns_at)#>>'{}' as returns_at, to_json(grace_until)#>>'{}' as grace_until,
           death_fact::float8 as death_fact, death_cause_tag, legendary_fact::float8 as legendary_fact
    from captains where world_id = ${world.id} order by id`;
  // Oldest first, then by name in code-unit order (as applyDiff keeps them).
  const fearRows = await tx<{ captain_id: string; fear: string; added: boolean; since: string }[]>`
    select captain_id, fear, added, to_json(since)#>>'{}' as since
    from captain_fears where world_id = ${world.id} order by captain_id, since, fear collate "C"`;
  // Current Humiliations only; ended ones are history.
  const humiliationRows = await tx<
    { no: number; captain_id: string; cat: Humiliation['cat']; kind: string; gained_fact: number; expires_at: string | null }[]
  >`
    select no::float8 as no, captain_id, cat::text as cat, kind, gained_fact::float8 as gained_fact,
           to_json(expires_at)#>>'{}' as expires_at
    from humiliations where world_id = ${world.id} and ended_at is null order by no`;
  const affinityRows = await tx<{ holder_id: string; toward_id: string; value: number }[]>`
    select holder_id, toward_id, value from affinity where world_id = ${world.id}`;
  // The last 3 tags per pair: narration's top tags, and all a pair's Blame can use (the newest 3
  // within 7 days, decision 8b). Each comes with its Cause and that Cause's Blame.
  const tagRows = await tx<
    { no: number; holder_id: string; toward_id: string; tag: string; created_at: string; cause_fact: number | null }[]
  >`
    select no::float8 as no, holder_id, toward_id, tag, to_json(created_at)#>>'{}' as created_at,
           cause_fact::float8 as cause_fact
    from (
      select *, row_number() over (partition by holder_id, toward_id order by no desc) as rank
      from grudge_tags where world_id = ${world.id}
    ) t
    where rank <= 3
    order by no`;
  const tagCauses = await loadCauses(
    tx,
    world.id,
    tagRows.flatMap((t) => (t.cause_fact === null ? [] : [t.cause_fact])),
  );

  // FOR UPDATE: blocks submit_intent until this tick commits (data-model decision 2).
  const playerRows = await tx<{ id: string; gold: number; meddles_available: number; first_meddle_done: boolean }[]>`
    select p.id, pp.gold, pp.meddles_available, pp.first_meddle_done
    from player_private pp join players p on p.id = pp.player_id
    where p.world_id = ${world.id} and p.removed_at is null
    order by p.id
    for update of pp`;
  // Stakes of Players still in the world, in (Player, Captain) order as applyDiff keeps them.
  const stakeRows = await tx<{ playerId: string; captainId: string; amount: number }[]>`
    select s.player_id as "playerId", s.captain_id as "captainId", s.amount
    from stakes s join players p on p.id = s.player_id
    where s.world_id = ${world.id} and p.removed_at is null
    order by s.player_id::text collate "C", s.captain_id collate "C"`;
  // Name renders (D59): an accuser can only name a Player he has a clip for. In accuser order, as memory has them.
  const renderRows = await tx<{ player_id: string; accuser_id: string; clip_key: string; says: string }[]>`
    select r.player_id, r.accuser_id, r.clip_key, r.says
    from name_renders r join players p on p.id = r.player_id
    where p.world_id = ${world.id} and p.removed_at is null
    order by r.player_id, r.accuser_id collate "C"`;
  const renders = new Map<string, NameRender[]>();
  for (const r of renderRows) {
    renders.set(r.player_id, [...(renders.get(r.player_id) ?? []), { accuser: r.accuser_id, clipKey: r.clip_key, says: r.says }]);
  }
  const meddleRows = await tx<MeddleRow[]>`
    select id, player_id, verb, source_id, target_id, claim, subject, free_text, dare_key, victim_id, status, held_on
    from meddles where world_id = ${world.id} and status in ('pending', 'held') order by id`;
  // Every pending Fuse (only a few dozen at most), so the loaded state is the state the sim left; the sim
  // fires the due ones itself, in (dueAt, no) order.
  const fuseRows = await tx<
    { no: number; due_at: string; meddle_id: string | null; template_id: string | null; cast: Record<string, string> | null; parent_fact: number | null }[]
  >`
    select no::float8 as no, to_json(due_at)#>>'{}' as due_at, meddle_id, template_id, "cast", parent_fact::float8 as parent_fact
    from fuses where world_id = ${world.id}
    order by due_at, no`;
  const trophyRows = await tx<{ no: number; kind: string; holder_id: string; taken_from_id: string; origin_fact: number }[]>`
    select no::float8 as no, kind, holder_id, taken_from_id, origin_fact::float8 as origin_fact
    from trophies where world_id = ${world.id} order by no`;
  const causes = await loadCauses(tx, world.id, [
    ...trophyRows.map((t) => t.origin_fact),
    ...fuseRows.flatMap((f) => (f.parent_fact === null ? [] : [f.parent_fact])),
    ...humiliationRows.map((h) => h.gained_fact),
    ...captainRows.flatMap((c) => (c.death_fact === null ? [] : [c.death_fact])),
  ]);
  const recent = await loadRecent(tx, world.id, now);
  // The 7-day Infamy window (§4.4), in (fact, Captain) order as applyDiff keeps it.
  const infamyRows = await tx<{ captain_id: string; fact_no: number; at: string; amount: number }[]>`
    select g.captain_id, g.fact_no::float8 as fact_no, to_json(f.at)#>>'{}' as at, g.amount
    from infamy_gains g join facts f on f.world_id = g.world_id and f.no = g.fact_no
    where g.world_id = ${world.id} and f.at > ${now}::timestamptz - interval '7 days'
    order by g.fact_no, g.captain_id collate "C"`;

  const fears = new Map<string, CaptainState['fears']>();
  for (const f of fearRows) {
    const list = fears.get(f.captain_id) ?? [];
    list.push({ fear: f.fear, added: f.added, since: new Date(f.since).toISOString() });
    fears.set(f.captain_id, list);
  }

  const captains: Record<string, CaptainState> = {};
  for (const c of captainRows) {
    captains[c.id] = {
      id: c.id,
      roster: c.roster,
      power: c.power,
      infamy: c.infamy,
      traits: [c.traits[0]!, c.traits[1]!],
      fears: fears.get(c.id) ?? [],
      epithet: c.epithet,
      aliasIdx: c.alias_idx,
      returnsAt: c.returns_at && new Date(c.returns_at).toISOString(),
      graceUntil: c.grace_until && new Date(c.grace_until).toISOString(),
      death: c.death_fact === null ? null : { cause: causes.get(c.death_fact)!, causeTag: c.death_cause_tag! },
      legendaryFact: c.legendary_fact,
    };
  }

  return {
    world: {
      id: world.id,
      tickSeq,
      now,
      prevTickAt: new Date(world.last_tick_at).toISOString(),
      watched: false, // tickWorld sets it after the cadence check
      day: world.day,
      deathsToday: world.deaths_today,
      warlordId: world.warlord_id,
      nextNo: world.next_no,
      contentVersion: contentVersion(content),
    },
    content,
    captains,
    affinity: Object.fromEntries(affinityRows.map((a) => [`${a.holder_id}>${a.toward_id}`, a.value])),
    grudgeTags: tagRows.map(
      (t): GrudgeTag => ({
        no: t.no,
        holder: t.holder_id,
        toward: t.toward_id,
        tag: t.tag,
        at: new Date(t.created_at).toISOString(),
        // Null: old history seeded at casting, which no Fact caused.
        cause: t.cause_fact === null ? null : tagCauses.get(t.cause_fact)!,
      }),
    ),
    trophies: trophyRows.map((t) => ({
      no: t.no,
      key: t.kind,
      holder: t.holder_id,
      takenFrom: t.taken_from_id,
      origin: causes.get(t.origin_fact)!,
    })),
    humiliations: humiliationRows.map(
      (h): Humiliation => ({
        no: h.no,
        captainId: h.captain_id,
        cat: h.cat,
        key: h.kind,
        gained: causes.get(h.gained_fact)!,
        expiresAt: h.expires_at && new Date(h.expires_at).toISOString(),
        ended: false,
      }),
    ),
    stakes: stakeRows.map((s) => ({ playerId: s.playerId, captainId: s.captainId, amount: s.amount })),
    players: Object.fromEntries(
      playerRows.map((p) => [
        p.id,
        {
          gold: p.gold,
          meddles: p.meddles_available,
          firstMeddleDone: p.first_meddle_done,
          renderedFor: renders.get(p.id) ?? [],
        },
      ]),
    ),
    meddles: Object.fromEntries(meddleRows.map((m) => [m.id, toMeddle(m)])),
    fuses: fuseRows.map(
      (f): Fuse => ({
        no: f.no,
        dueAt: new Date(f.due_at).toISOString(),
        ...(f.meddle_id !== null ? { meddleId: f.meddle_id } : {}),
        ...(f.template_id !== null
          ? { reaction: { templateId: f.template_id, cast: f.cast ?? {}, parent: causes.get(f.parent_fact!)! } }
          : {}),
      }),
    ),
    infamy7d: infamyRows.map((g) => ({ captainId: g.captain_id, fact: g.fact_no, at: new Date(g.at).toISOString(), amount: g.amount })),
    recent,
  };
}

/**
 * The variety record (D47) rebuilt from the log: when each Template last ran in the last 24 h, and when
 * each pair of Captains last shared a templated Fact in the last hour (key `x|y`, x < y by code unit).
 */
async function loadRecent(tx: Tx, worldId: string, now: string): Promise<WorldState['recent']> {
  const templates = await tx<{ template_id: string; at: string }[]>`
    select template_id, to_json(max(at))#>>'{}' as at
    from facts
    where world_id = ${worldId} and template_id is not null and at > ${now}::timestamptz - interval '24 hours'
    group by template_id`;
  const pairs = await tx<{ pair: string; at: string }[]>`
    select x || '|' || y as pair, to_json(max(f.at))#>>'{}' as at
    from facts f, unnest(f."cast") as x, unnest(f."cast") as y
    where f.world_id = ${worldId} and f.template_id is not null and f.at > ${now}::timestamptz - interval '1 hour'
      and x collate "C" < y collate "C"
    group by 1`;
  return {
    templates: Object.fromEntries(templates.map((t) => [t.template_id, new Date(t.at).toISOString()])),
    pairs: Object.fromEntries(pairs.map((p) => [p.pair, new Date(p.at).toISOString()])),
  };
}

/**
 * Writes a StateDiff to the tables. Extend this alongside the sim: a diff section the commit can't
 * write must fail loudly, never be dropped (applyDiff guards the same list in memory).
 */
async function commitDiff(
  tx: Tx,
  worldId: string,
  diff: StateDiff,
  tick: { tickSeq: number; now: string; facts: Fact[] },
): Promise<void> {
  const w = diff.world;
  if (Object.keys(w).length > 0) {
    await tx`
      update worlds set
        next_no = coalesce(${w.nextNo ?? null}::bigint, next_no),
        deaths_today = coalesce(${w.deathsToday ?? null}::smallint, deaths_today),
        day = coalesce(${w.day ?? null}::date, day),
        warlord_id = case when ${'warlordId' in w} then ${w.warlordId ?? null}::text else warlord_id end
      where id = ${worldId}`;
  }

  // Deaths, Returns, benchings and the marks Humiliations leave (#32).
  await updateCaptains(tx, worldId, diff.captains, tick.now);
  await applyFears(tx, worldId, diff.fears, tick.now);
  await upsertHumiliations(tx, worldId, diff.humiliations.upsert, tick.facts, tick.now);

  // Affinity is absolute; 0 deletes the row.
  const zero = diff.affinity.filter((a) => a.value === 0);
  const set = diff.affinity.filter((a) => a.value !== 0);
  if (zero.length > 0) {
    await tx`
      delete from affinity a using jsonb_array_elements(${jsonb(tx, zero)}) as z
      where a.world_id = ${worldId} and a.holder_id = z->>'holder' and a.toward_id = z->>'toward'`;
  }
  if (set.length > 0) {
    await tx`
      insert into affinity (world_id, holder_id, toward_id, value, updated_at)
      select ${worldId}, a->>'holder', a->>'toward', (a->>'value')::smallint, ${tick.now}
      from jsonb_array_elements(${jsonb(tx, set)}) as a
      on conflict (world_id, holder_id, toward_id) do update set value = excluded.value, updated_at = excluded.updated_at`;
  }

  if (diff.grudgeTags.length > 0) {
    await tx`
      insert into grudge_tags (world_id, no, holder_id, toward_id, tag, cause_fact, created_at)
      select ${worldId}, (g->>'no')::bigint, g->>'holder', g->>'toward', g->>'tag', (g#>>'{cause,fact}')::bigint,
             (g->>'at')::timestamptz
      from jsonb_array_elements(${jsonb(tx, diff.grudgeTags)}) as g`;
  }

  // Intents first, then the Meddles they became, then those Meddles' Fuses (FK order).
  if (diff.intents.length > 0) {
    await tx`
      update intents i
      set status = (x->>'status')::intent_status, consumed_tick = ${tick.tickSeq}, reject_reason = x->>'reason'
      from jsonb_array_elements(${jsonb(tx, diff.intents)}) as x
      where i.id = (x->>'id')::uuid and i.world_id = ${worldId}`;
  }
  if (diff.newMeddles.length > 0) {
    await tx`
      insert into meddles (id, world_id, player_id, verb, target_id, source_id, victim_id, claim, subject, free_text,
                           dare_key, created_at, status, held_on)
      select (m->>'id')::uuid, ${worldId}, (m->>'playerId')::uuid, (m#>>'{intent,kind}')::meddle_verb,
             m#>>'{intent,target}', m#>>'{intent,source}', m#>>'{intent,victim}', (m#>>'{intent,claim}')::claim,
             m#>'{intent,subject}', m#>>'{intent,freeText}', m#>>'{intent,dareKey}', i.created_at,
             (m->>'status')::meddle_status, m->>'heldOn'
      from jsonb_array_elements(${jsonb(tx, diff.newMeddles)}) as m
      join intents i on i.id = (m->>'id')::uuid`;
  }
  if (diff.meddles.length > 0) {
    await tx`
      update meddles d
      set status = (m->>'status')::meddle_status, held_on = m->>'heldOn', landed_fact = (m->>'landedFact')::bigint
      from jsonb_array_elements(${jsonb(tx, diff.meddles)}) as m
      where d.id = (m->>'id')::uuid and d.world_id = ${worldId}`;
  }
  if (diff.fuses.remove.length > 0) {
    await tx`delete from fuses where world_id = ${worldId} and no = any(${diff.fuses.remove}::bigint[])`;
  }
  await insertFuses(tx, worldId, diff.fuses.add, tick.tickSeq);
  await upsertTrophies(tx, worldId, diff.trophies.upsert, tick.now);

  // Deltas on the loaded values (the tick holds these rows, so nothing else moved them), capped at 0–6.
  if (diff.playerDeltas.length > 0) {
    await tx`
      update player_private pp
      set meddles_available = least(6, greatest(0, pp.meddles_available + coalesce((d->>'meddles')::int, 0))),
          first_meddle_done = pp.first_meddle_done or coalesce((d->>'firstMeddleDone')::boolean, false)
      from jsonb_array_elements(${jsonb(tx, diff.playerDeltas)}) as d
      where pp.player_id = (d->>'playerId')::uuid`;
  }
  await commitBacking(tx, worldId, diff, tick.now);
}

/**
 * Queued Intents, oldest first. SKIP LOCKED: an Intent still being written is left for the next tick.
 * `upTo`, a backdated step's time: only Intents submitted at or before it (#54 item 2).
 */
async function loadIntents(tx: Tx, worldId: string, upTo: string | null): Promise<Intent[]> {
  const rows = await tx<{ id: string; player_id: string; created_at: string; payload: Record<string, unknown> }[]>`
    select id, player_id, to_json(created_at)#>>'{}' as created_at, payload
    from intents
    where world_id = ${worldId} and status = 'queued' and (${upTo}::timestamptz is null or created_at <= ${upTo}::timestamptz)
    order by created_at, id
    for update skip locked`;
  return rows.map((r) => ({ ...r.payload, id: r.id, playerId: r.player_id, at: new Date(r.created_at).toISOString() }) as Intent);
}
