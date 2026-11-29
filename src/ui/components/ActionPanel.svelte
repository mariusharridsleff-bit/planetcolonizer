<script lang="ts">
  import { act, g } from '../game.svelte';
  import { CLICK_ACTIONS, SPOOL_MAKER, UPGRADES, type ClickActionId, type UpgradeId } from '../../data';
  import { buyUpgrade, canAfford, click, isClickUnlocked, isUpgradeUnlocked } from '../../core';
  import { costText } from '../format';
  import { nextGoal } from '../goals';

  let s = $derived(g.s);
  let goal = $derived(nextGoal(s));
  let actions = $derived((Object.keys(CLICK_ACTIONS) as ClickActionId[]).filter((id) => isClickUnlocked(s, id)));
  let upgrades = $derived((Object.keys(UPGRADES) as UpgradeId[]).filter((id) => !s.upgrades.includes(id) && isUpgradeUnlocked(s, id)));
</script>

<aside class="panel">
  <section class="goal">
    <div class="eyebrow">Next goal</div>
    <h3>{goal.title}</h3>
    <p>{goal.text}</p>
  </section>

  <section>
    <div class="eyebrow">Manual work</div>
    <div class="clicks">
      {#each actions as id}
        {@const def = CLICK_ACTIONS[id]}
        <button class="click" onclick={() => act((st) => click(st, id))}
          disabled={id === 'makeSpool' && (s.spoolJob !== null || s.resources.regolith < SPOOL_MAKER.regolith)}>
          <strong>{def.name}</strong>
          <small>{def.description}</small>
          {#if id === 'makeSpool' && s.spoolJob !== null}
            <span class="bar"><span style={`width:${(1 - s.spoolJob / SPOOL_MAKER.seconds) * 100}%`}></span></span>
          {/if}
        </button>
      {/each}
    </div>
  </section>

  {#if upgrades.length}
    <section>
      <div class="eyebrow">Upgrades</div>
      {#each upgrades as id}
        {@const def = UPGRADES[id]}
        <button class="upgrade" disabled={!canAfford(s, def.cost)} onclick={() => act((st) => buyUpgrade(st, id))}>
          <strong>{def.name}</strong>
          <small>{def.description}</small>
          <small class="cost">{costText(def.cost)}</small>
        </button>
      {/each}
    </section>
  {/if}
</aside>

<style>
  .panel { display: flex; flex-direction: column; gap: 16px; padding: 14px; overflow-y: auto; }
  .eyebrow { font-size: 10px; text-transform: uppercase; letter-spacing: 0.12em; color: var(--muted); margin-bottom: 6px; }
  .goal { border: 1px solid var(--gold-dim); padding: 10px 12px; border-radius: 4px; background: var(--gold-bg); }
  .goal h3 { margin: 0 0 4px; color: var(--gold); font-size: 14px; }
  .goal p { margin: 0; font-size: 12px; color: var(--text-dim); line-height: 1.4; }
  .clicks { display: grid; gap: 6px; }
  button { position: relative; display: flex; flex-direction: column; gap: 2px; text-align: left; padding: 9px 11px; background: var(--btn); color: var(--text); border: 1px solid var(--line); border-radius: 4px; font: inherit; cursor: pointer; overflow: hidden; width: 100%; }
  button:hover:not(:disabled) { border-color: var(--teal); }
  button:active:not(:disabled) { transform: translateY(1px); }
  button:disabled { opacity: 0.45; cursor: default; }
  small { font-size: 11px; color: var(--muted); }
  .cost { color: var(--gold); }
  .upgrade { margin-bottom: 6px; }
  .bar { position: absolute; left: 0; right: 0; bottom: 0; height: 2px; background: var(--line); }
  .bar span { display: block; height: 100%; background: var(--teal); }
</style>
