<script lang="ts">
  import { AUTOMATION, AUTOMATION_RULES, BUILDINGS, TECHS } from '../../data';
  import { isRuleOn, isRuleUnlocked, isTechDone, movePowerPriority, powerDraw, toolShare, ruleValue, setAutomationRule } from '../../core';
  import { act, g } from '../game.svelte';
  import { num } from '../format';
  import { CATEGORY_NAMES, catColor } from './util';

  /**
   * The brownout order per base (drag a row, or use the arrows) and the automation rules, which
   * open with Colony Automation in the Data & AI branch.
   */
  let pickId = $state<string | null>(null);
  let base = $derived(g.s.bases.find((b) => b.id === pickId) ?? g.s.bases.find((b) => b.id === g.s.currentBaseId) ?? g.s.bases[0]!);
  let drag = $state<string | null>(null);
  let over = $state<number | null>(null);

  let kwByCat = $derived.by(() => {
    const tools = toolShare(g.s, base);
    const m: Record<string, { n: number; kw: number }> = {};
    for (const b of base.buildings) {
      const def = BUILDINGS[b.type];
      if (b.status !== 'active') continue;
      const row = (m[def.category] ??= { n: 0, kw: 0 });
      row.n++;
      if (def.powerKw < 0 && b.enabled) row.kw += powerDraw(g.s, base, b, tools);
    }
    return m;
  });

  function move(cat: string, to: number) {
    act((s) => movePowerPriority(s, base.id, cat, to));
  }
  function drop(to: number) {
    if (drag) move(drag, to);
    drag = null;
    over = null;
  }

  let unlocked = $derived(isTechDone(g.s, AUTOMATION.tech));
  const techName = TECHS[AUTOMATION.tech].name;
</script>

{#if g.s.bases.length > 1}
  <div class="chips">
    {#each g.s.bases as b}<button class:on={b.id === base.id} onclick={() => (pickId = b.id)}>{b.name}</button>{/each}
  </div>
{/if}

<div class="grid2">
  <div>
    <h4>Who keeps power longest · {base.name}</h4>
    <p class="note">In a brownout the bottom of the list is switched off first. Drag a row, or use the arrows.</p>
    <ol class="prio" role="listbox" aria-label="Brownout order">
      {#each base.powerPriority as cat, i (cat)}
        <li
          draggable="true"
          class:dragging={drag === cat}
          class:over={over === i && drag !== cat}
          ondragstart={(e) => { drag = cat; e.dataTransfer?.setData('text/plain', cat); }}
          ondragover={(e) => { e.preventDefault(); over = i; }}
          ondragleave={() => { if (over === i) over = null; }}
          ondrop={(e) => { e.preventDefault(); drop(i); }}
          ondragend={() => { drag = null; over = null; }}
          role="option"
          aria-selected="false"
        >
          <span class="grip" aria-hidden="true">⋮⋮</span>
          <span class="i">{i + 1}</span>
          <span class="key" style={`background:${catColor(cat)}`}></span>
          <span class="name">{CATEGORY_NAMES[cat] ?? cat}</span>
          <span class="dim meta">{kwByCat[cat] ? `${kwByCat[cat].n} bldg${kwByCat[cat].kw > 0 ? ` · ${num(kwByCat[cat].kw)} kW` : ''}` : ''}</span>
          <button class="arrow" aria-label="Up" disabled={i === 0} onclick={() => move(cat, i - 1)}>▲</button>
          <button class="arrow" aria-label="Down" disabled={i === base.powerPriority.length - 1} onclick={() => move(cat, i + 1)}>▼</button>
        </li>
      {/each}
    </ol>
  </div>
  <div>
    <h4>Automation rules</h4>
    {#if !unlocked}
      <p class="note">Research <strong>{techName}</strong> (Data &amp; AI) to let the colony run simple rules by itself.</p>
    {/if}
    {#each AUTOMATION_RULES as rule}
      {@const on = isRuleOn(g.s, rule.id)}
      {@const v = ruleValue(g.s, rule.id)}
      {@const open = isRuleUnlocked(g.s, rule.id)}
      <div class="rule" class:locked={!open}>
        <label>
          <input type="checkbox" checked={on} disabled={!open} onchange={(e) => act((s) => setAutomationRule(s, rule.id, { on: (e.currentTarget as HTMLInputElement).checked }))} />
          <strong>{rule.name}</strong>
          {#if !open && rule.tech}<small class="note">Research {TECHS[rule.tech].name}</small>{/if}
        </label>
        <div class="text">{rule.text.replace('{value}', rule.value ? `${v} ${rule.value.unit}` : '')}</div>
        {#if rule.value}
          <input type="range" min={rule.value.min} max={rule.value.max} step={rule.value.step} value={v} disabled={!open}
            aria-label={`${rule.name} threshold`}
            oninput={(e) => act((s) => setAutomationRule(s, rule.id, { value: Number((e.currentTarget as HTMLInputElement).value) }))} />
        {/if}
      </div>
    {/each}
    <p class="note">Rules do not count as playing: being away still counts as AFK.</p>
  </div>
</div>

<style>
  .prio { list-style: none; padding: 0; margin: 0; }
  .prio li { display: flex; align-items: center; gap: 8px; padding: 5px 8px; border: 1px solid var(--line); border-radius: 4px; margin-bottom: 4px; background: var(--card); cursor: grab; }
  .prio li.dragging { opacity: 0.45; }
  .prio li.over { border-color: var(--teal); }
  .grip { color: var(--muted); font-size: 10px; letter-spacing: -2px; }
  .i { width: 16px; color: var(--muted); font-family: var(--font-mono); font-size: 11px; }
  .name { flex: 1; }
  .meta { font-size: 11px; }
  .arrow { background: none; border: 1px solid transparent; color: var(--text-dim); cursor: pointer; font-size: 9px; padding: 2px 4px; border-radius: 3px; }
  .arrow:hover:not(:disabled) { border-color: var(--teal); color: var(--teal); }
  .arrow:disabled { opacity: 0.3; cursor: default; }
  .rule { background: var(--card); border: 1px solid var(--line); border-radius: 4px; padding: 6px 10px; margin-bottom: 6px; }
  .rule.locked { opacity: 0.55; }
  .rule label { display: flex; gap: 8px; align-items: center; cursor: pointer; }
  .rule input[type='checkbox'] { accent-color: var(--teal); }
  .rule input[type='range'] { width: 100%; accent-color: var(--teal); }
  .text { color: var(--text-dim); margin: 2px 0 0 22px; }
</style>
