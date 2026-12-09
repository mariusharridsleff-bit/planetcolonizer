<script lang="ts">
  import { autoclickWarning } from '../autoclickWarning.svelte';
  import { act, g, live } from '../game.svelte';
  import { ARRIVALS, BALANCE, REBIRTH, CLICK_ACTIONS, RESOURCE_IDS, SPOOL_MAKER, UPGRADES, type ClickActionId, type ResourceId, type UpgradeId } from '../../data';
  import { amountAt, arkName, ClickShield, notePeakCps, noteAutoclicker, bedsForNextArk, buyUpgrade, click, clickShortage, colonyLimit, earthCollapsed, stillNeeded, waitingInOrbit, earthHabitability, isClickUnlocked, isUpgradeUnlocked, landingPerMinute, missingResources, orbitSecondsLeft } from '../../core';
  import { clock, costText, gainText, notEnoughText } from '../format';
  import { eventPoint, floatText, sfx, shake } from '../feedback';
  import { nextGoal } from '../goals';

  let s = $derived(g.s);
  let goal = $derived(nextGoal(live(), g.rates));
  let actions = $derived((Object.keys(CLICK_ACTIONS) as ClickActionId[]).filter((id) => isClickUnlocked(s, id)));
  let upgrades = $derived((Object.keys(UPGRADES) as UpgradeId[]).filter((id) => !s.upgrades.includes(id) && isUpgradeUnlocked(s, id)));
  /** Red "Not enough …" text after a failed click, per button, fades after a moment. */
  let failText = $state<Record<string, string>>({});
  const timers: Record<string, ReturnType<typeof setTimeout>> = {};

  function showFail(key: string, text: string, el: Element | null) {
    failText[key] = text;
    clearTimeout(timers[key]);
    timers[key] = setTimeout(() => delete failText[key], 2200);
    shake(el);
    sfx.fail();
  }

  function shortage(id: ClickActionId): ResourceId[] {
    // The Spool Maker sits in the capsule at the first base and uses that base's Regolith.
    if (id === 'makeSpool') return missingResources(s, { regolith: SPOOL_MAKER.regolith }, s.bases[0]);
    return clickShortage(s, CLICK_ACTIONS[id].inputs);
  }

  /**
   * Autoclicker shield (Marius, 08.12, tightened 09.12): too fast clicks do not count, and a
   * machine-like rhythm stops clicks until they have a human rhythm again. Moving the mouse does
   * not count as human. `timeStamp` is when the click happened, so a busy frame does not blur it.
   * Enter and Space on a button arrive here as clicks too; holding a key down gives one click.
   */
  const shield = new ClickShield();

  function onClick(id: ClickActionId, e: MouseEvent) {
    const el = e.currentTarget as HTMLElement;
    const r = shield.check(id, e.timeStamp);
    if (r.warning) {
      // Marius, 09.12: a big warning that pauses the game; 5 in a run and its record does not count.
      autoclickWarning.count = act((st) => noteAutoclicker(st));
      autoclickWarning.open = true;
      sfx.autoclicker();
    }
    if (!r.counts) return;
    if (shield.perSecond > (s.stats.peakCps ?? 0)) act((st) => notePeakCps(st, shield.perSecond));
    if (id === 'makeSpool' && s.spoolJob !== null) return showFail(id, 'The Spool Maker is busy', el);
    const missing = shortage(id);
    if (missing.length) return showFail(id, notEnoughText(missing), el);
    const snapshot = () => Object.fromEntries(RESOURCE_IDS.map((r) => [r, amountAt(s, r)])) as Record<ResourceId, number>;
    const before = snapshot();
    if (!act((st) => click(st, id))) return showFail(id, 'Storage is full', el);
    const p = eventPoint(e);
    const after = snapshot();
    const gains = RESOURCE_IDS.filter((r) => after[r] > before[r] + 1e-9);
    gains.forEach((r, i) => floatText(p.x, p.y - i * 16, gainText(r, after[r] - before[r])));
    if (id === 'makeSpool') floatText(p.x, p.y, `Spool in ${SPOOL_MAKER.seconds} s`);
    else if (gains.length === 0) return showFail(id, 'Storage is full', el);
    el.classList.remove('pulse');
    void el.offsetWidth;
    el.classList.add('pulse');
    sfx.click(id === 'digIce' ? 1.25 : id === 'meltIce' || id === 'electrolyze' ? 0.8 : 1);
  }

  function onUpgrade(id: UpgradeId, e: MouseEvent) {
    const el = e.currentTarget as HTMLElement;
    const missing = missingResources(s, UPGRADES[id].cost);
    if (missing.length) return showFail(id, notEnoughText(missing), el);
    if (act((st) => buyUpgrade(st, id))) {
      const p = eventPoint(e);
      floatText(p.x, p.y, UPGRADES[id].name);
      sfx.build();
    }
  }
</script>

<aside class="panel">
  <section class="goal" data-tip="goal" class:hungry={s.onRations}>
    <div class="eyebrow">Next goal</div>
    <h3>{goal.title}</h3>
    <p>{goal.text}</p>
  </section>

  <section>
    <div class="eyebrow">Manual work</div>
    <div class="clicks" data-tip="manual">
      {#each actions as id}
        {@const def = CLICK_ACTIONS[id]}
        <button class="click" onclick={(e) => onClick(id, e)} onkeydown={(e) => { if (e.repeat) e.preventDefault(); }}>
          <strong>{def.name}</strong>
          <small>{def.description}</small>
          {#if s.onRations && id !== 'makeSpool'}<small class="rations">Emergency Rations: 50 %</small>{/if}
          {#if failText[id]}<small class="not-enough">{failText[id]}</small>{/if}
          {#if id === 'makeSpool' && s.spoolJob !== null}
            <span class="bar"><span style={`width:${(1 - s.spoolJob / SPOOL_MAKER.seconds) * 100}%`}></span></span>
          {/if}
        </button>
      {/each}
    </div>
  </section>

  {#if s.domeAt !== null}
    {@const earth = earthHabitability(s)}
    {@const a = s.arrivals}
    {@const room = bedsForNextArk(s)}
    <section class="stations" data-tip="earth">
      <div class="eyebrow">Earth</div>
      <div class="row"><span>Habitability</span><strong class:low={earth < 25}>{Math.round(earth)} %</strong></div>
      <span class="meter"><span style={`width:${earth}%`} class:low={earth < 25}></span></span>
      <div class="row"><span>Evacuated</span><strong>{(a.sent ?? 0).toLocaleString('en-US')} of {(ARRIVALS.plannedEvacuation / 1e9).toLocaleString('en-US')} billion planned</strong></div>
      {#if !earthCollapsed(s) && colonyLimit(s) < REBIRTH.goalColonists && stillNeeded(s) === 0}
        {@const held = Math.max(0, REBIRTH.goalColonists - s.colonists - waitingInOrbit(s))}
        <div class="row"><span>Waiting on Earth</span><strong class="low">{held.toLocaleString('en-US')}</strong></div>
        <small class="not-enough">Mars is full at {(ARRIVALS.limitBeforeTerraformed / 1e6).toLocaleString('en-US')} million until it is terraformed. The arks wait on the pads.</small>
      {/if}
      {#if earthCollapsed(s)}
        <small class="not-enough">Earth has fallen silent. No more arks are coming{a.collapseSeen ? ', and what broke it is on course for Mars' : ''}.</small>
        {#if a.announced && a.size > 0 && a.nextAt !== null}<div class="row ark"><span>Straggler ship</span><strong>{a.size} · {clock(a.nextAt - s.simSeconds)}</strong></div>{/if}
      {:else if a.nextAt !== null}
        <div class="row ark"><span>{a.announced && a.size > 0 ? arkName(a.wave) : 'Next ark'}</span><strong>{a.announced ? (a.size > 0 ? `${a.size} · ${clock(a.nextAt - s.simSeconds)}` : 'not sent') : `in ${clock(a.nextAt - s.simSeconds)}`}</strong></div>
        {#if a.announced && a.size > room}<small class="not-enough">Beds for {room} of {a.size}. Print housing before they land.</small>{/if}
      {/if}
      {#each a.orbit as ark (ark.wave)}
        <div class="row orbit"><span>{ark.name} in orbit</span><strong class:low={orbitSecondsLeft(ark) < 180}>{ark.waiting} waiting · supplies {clock(orbitSecondsLeft(ark))}</strong></div>
      {/each}
      <small>Landing {landingPerMinute(s)} colonists/min{s.stats.colonistsLost ? ` · lost in orbit: ${s.stats.colonistsLost}` : ''}</small>
    </section>
  {/if}

  {#if upgrades.length}
    <section data-tip="upgrades">
      <div class="eyebrow">Upgrades</div>
      {#each upgrades as id}
        {@const def = UPGRADES[id]}
        {@const missing = missingResources(s, def.cost)}
        <button class="upgrade" class:short={missing.length > 0} onclick={(e) => onUpgrade(id, e)}>
          <strong>{def.name}</strong>
          <small>{def.description}</small>
          <small class="cost">{costText(def.cost)}</small>
          {#if missing.length}<small class="not-enough">{failText[id] ?? notEnoughText(missing)}</small>{/if}
        </button>
      {/each}
    </section>
  {/if}
</aside>

<style>
  .panel { display: flex; flex-direction: column; gap: 16px; padding: 14px; overflow-y: auto; }
  .eyebrow { font-size: 10px; text-transform: uppercase; letter-spacing: 0.12em; color: var(--muted); margin-bottom: 6px; }
  .goal { border: 1px solid var(--gold-dim); padding: 10px 12px; border-radius: 4px; background: var(--gold-bg); }
  .click .rations { color: var(--red); }
  .goal.hungry { border-color: var(--red); }
  .goal.hungry h3 { color: var(--red); }
  .goal h3 { margin: 0 0 4px; color: var(--gold); font-size: 14px; }
  .goal p { margin: 0; font-size: 12px; color: var(--text-dim); line-height: 1.4; }
  .clicks { display: grid; gap: 6px; }
  button { position: relative; display: flex; flex-direction: column; gap: 2px; text-align: left; padding: 9px 11px; background: var(--btn); color: var(--text); border: 1px solid var(--line); border-radius: 4px; font: inherit; cursor: pointer; overflow: hidden; width: 100%; user-select: none; }
  button:hover { border-color: var(--teal); }
  button:active { transform: translateY(1px); }
  button.short { opacity: 0.75; }
  button.short:hover { border-color: var(--red); }
  small { font-size: 11px; color: var(--muted); }
  .cost { color: var(--gold); }
  .upgrade { margin-bottom: 6px; }
  .bar { position: absolute; left: 0; right: 0; bottom: 0; height: 2px; background: var(--line); }
  .bar span { display: block; height: 100%; background: var(--teal); }
  .not-enough { color: var(--red); }
  .stations .row { display: flex; justify-content: space-between; font-size: 12px; }
  .stations .low { color: var(--red); }
  .meter { display: block; height: 4px; background: var(--line); border-radius: 2px; margin: 4px 0; overflow: hidden; }
  .meter span { display: block; height: 100%; background: var(--teal); }
  .meter span.low { background: var(--red); }
  .stations .ark, .stations .orbit { margin-top: 4px; }
</style>
