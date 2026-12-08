<script lang="ts">
  import TopBar from './components/TopBar.svelte';
  import SideMenu from './components/SideMenu.svelte';
  import PlanetPanel from './components/PlanetPanel.svelte';
  import ActionPanel from './components/ActionPanel.svelte';
  import LogPanel from './components/LogPanel.svelte';
  import DashboardFrame from './components/DashboardFrame.svelte';
  import AlertBar from './components/AlertBar.svelte';
  import SceneCard from './components/SceneCard.svelte';
  import TutorialHint from './components/TutorialHint.svelte';
  import SettingsOffer from './components/SettingsOffer.svelte';
  import AchievementToast from './components/AchievementToast.svelte';
  import SlowHint from './components/SlowHint.svelte';
  import RebirthScreen from './components/RebirthScreen.svelte';
  import EarthCollapseScreen from './components/EarthCollapseScreen.svelte';
  import ResearchPanel from './panels/ResearchPanel.svelte';
  import DecorationsPanel from './panels/DecorationsPanel.svelte';
  import RegionsPanel from './panels/RegionsPanel.svelte';
  import HistoryPanel from './panels/HistoryPanel.svelte';
  import SettingsPanel from './panels/SettingsPanel.svelte';
  import DashboardsPanel from './dashboards/DashboardsPanel.svelte';
  import { g, togglePause, ui } from './game.svelte';
  import { canRebirth, collapseScreenDue } from '../core';
  import { CLICK_GUARD } from '../data';
  import { autoclickWarning } from './autoclickWarning.svelte';
  import { LAYOUT, getSplit, setSplit } from './prefs';

  /**
   * Layout (Marius, 02.12): the planet on the left, the detail view (planet, region or base dashboard)
   * on the right, split by a line you can drag. The colony log is a small card in the right column.
   */
  let split = $state(getSplit());
  let stage: HTMLDivElement;
  let dragging = $state(false);

  function onDown(e: PointerEvent) {
    dragging = true;
    (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId);
  }
  function onMove(e: PointerEvent) {
    if (!dragging) return;
    const r = stage.getBoundingClientRect();
    split = Math.min(LAYOUT.maxSplit, Math.max(LAYOUT.minSplit, (e.clientX - r.left) / r.width));
  }
  function onUp() {
    if (!dragging) return;
    dragging = false;
    setSplit(split);
  }
  /** Double-click: make the detail view big, or go back to the normal split. */
  function onDouble() {
    split = split > LAYOUT.bigDetailSplit + 0.02 ? LAYOUT.bigDetailSplit : LAYOUT.defaultSplit;
    setSplit(split);
  }
</script>

<div class="shell">
  <TopBar />
  <div class="main">
    <SideMenu />
    <div class="stage" class:dragging bind:this={stage}
      style={$ui.baseOpen ? `grid-template-columns: ${split}fr 6px ${1 - split}fr` : 'grid-template-columns: 1fr'}>
      <div class="planet-area">
        <PlanetPanel />
        <AlertBar />
        {#if g.paused}
          <!-- Marius, 08.12: a dimmed overlay so it is clear the colony and the clock stand still. -->
          <button class="pause-veil" onclick={togglePause} title="Everything stands still, the run clock too.">
            <span class="pause-sign">⏸ PAUSED</span>
            <span class="pause-hint">Press Space or click to resume · the run clock has stopped</span>
          </button>
        {/if}
      </div>
      {#if $ui.baseOpen}
        <!-- svelte-ignore a11y_no_noninteractive_element_interactions -->
        <div class="splitter" role="separator" aria-orientation="vertical" aria-label="Drag to resize the planet and the detail view"
          aria-valuenow={Math.round(split * 100)} title="Drag to resize. Double-click to make the detail view big."
          onpointerdown={onDown} onpointermove={onMove} onpointerup={onUp} onpointercancel={onUp} ondblclick={onDouble}></div>
        <div class="detail"><DashboardFrame /></div>
      {/if}
      {#if $ui.panel !== 'none'}
        <div class="overlay" class:tall={$ui.panel === 'dashboards'}>
          {#if $ui.panel === 'research'}<ResearchPanel />
          {:else if $ui.panel === 'regions'}<RegionsPanel />
          {:else if $ui.panel === 'history'}<HistoryPanel />
          {:else if $ui.panel === 'settings'}<SettingsPanel />
          {:else if $ui.panel === 'dashboards'}<DashboardsPanel />
          {:else if $ui.panel === 'decorations'}<DecorationsPanel />
          {/if}
        </div>
      {/if}
    </div>
    <div class="right">
      <ActionPanel />
      <LogPanel />
    </div>
  </div>
</div>
<SceneCard />
<TutorialHint />
<SettingsOffer />
<AchievementToast />
<SlowHint />
{#if g.s.legacy.meteorIn !== null && g.s.legacy.meteorIn > 0}
  <div class="meteor-warning" role="status">☄ Goal reached. A meteor hits in {Math.floor(g.s.legacy.meteorIn / 60)}:{String(Math.floor(g.s.legacy.meteorIn % 60)).padStart(2, '0')}</div>
{/if}
{#if autoclickWarning.until > g.now}
  {@const n = autoclickWarning.count}
  {@const max = CLICK_GUARD.voidRecordAfter}
  <div class="autoclick" role="alert">
    <strong>⚠ Autoclicker detected ({Math.min(n, max)}/{max})</strong>
    <span>Clicks stop working until you move the mouse.
      {n >= max ? "This run's record time no longer counts." : `At ${max}, this run's record time will not count.`}</span>
  </div>
{/if}
{#if canRebirth(g.s)}<RebirthScreen />{:else if collapseScreenDue(g.s)}<EarthCollapseScreen />{/if}

<style>
  .shell { display: grid; grid-template-rows: auto 1fr; height: 100vh; min-width: 1100px; }
  .main { display: grid; grid-template-columns: auto 1fr 300px; min-height: 0; }
  .stage { position: relative; display: grid; min-height: 0; min-width: 0; }
  .stage.dragging { cursor: col-resize; user-select: none; }
  .planet-area { position: relative; min-height: 0; min-width: 0; }
  .splitter { cursor: col-resize; background: var(--line); border-left: 2px solid var(--bg); border-right: 2px solid var(--bg); }
  .splitter:hover, .stage.dragging .splitter { background: var(--teal); outline: none; }
  .detail { display: flex; flex-direction: column; min-height: 0; min-width: 0; background: var(--panel); }
  .overlay { position: absolute; left: 12px; right: 12px; bottom: 12px; max-height: 70%; display: flex; flex-direction: column; z-index: 5; }
  .overlay.tall { top: 12px; max-height: none; }
  .right { display: flex; flex-direction: column; min-height: 0; border-left: 1px solid var(--line); background: var(--panel); }
  .right > :global(aside) { flex: 1 1 auto; min-height: 0; }
  .meteor-warning { position: fixed; top: 64px; left: 50%; translate: -50% 0; z-index: 65; padding: 8px 16px; border: 1px solid var(--gold); border-radius: 4px;
    background: var(--panel-glass); color: var(--gold); font-family: var(--font-display); letter-spacing: 0.1em; font-size: 14px; box-shadow: 0 0 20px rgba(242, 193, 78, 0.25); }
  .pause-veil { position: absolute; inset: 0; z-index: 4; display: flex; flex-direction: column; align-items: center; justify-content: center; gap: 8px;
    background: rgba(5, 8, 13, 0.55); backdrop-filter: grayscale(0.6) brightness(0.8); border: none; cursor: pointer; color: var(--teal); font: inherit; }
  .pause-sign { font-family: var(--font-display); letter-spacing: 0.2em; font-size: 28px; text-shadow: 0 0 18px rgba(60, 200, 190, 0.45); }
  .pause-hint { font-size: 12px; color: var(--text-dim); }
  .autoclick { position: fixed; top: 152px; left: 50%; translate: -50% 0; z-index: 67; display: flex; flex-direction: column; gap: 2px; align-items: center; padding: 8px 18px;
    border: 1px solid var(--red); border-radius: 4px; background: var(--panel-glass); color: var(--text); font-size: 13px; box-shadow: 0 0 20px rgba(255, 107, 74, 0.25); }
  .autoclick strong { color: var(--red); font-family: var(--font-display); letter-spacing: 0.08em; }
</style>
