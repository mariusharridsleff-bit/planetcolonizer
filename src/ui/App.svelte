<script lang="ts">
  import TopBar from './components/TopBar.svelte';
  import SideMenu from './components/SideMenu.svelte';
  import PlanetPanel from './components/PlanetPanel.svelte';
  import ActionPanel from './components/ActionPanel.svelte';
  import LogPanel from './components/LogPanel.svelte';
  import DashboardFrame from './components/DashboardFrame.svelte';
  import AlertBar from './components/AlertBar.svelte';
  import SceneCard from './components/SceneCard.svelte';
  import ResearchPanel from './panels/ResearchPanel.svelte';
  import RegionsPanel from './panels/RegionsPanel.svelte';
  import HistoryPanel from './panels/HistoryPanel.svelte';
  import SettingsPanel from './panels/SettingsPanel.svelte';
  import DashboardsPanel from './dashboards/DashboardsPanel.svelte';
  import { ui } from './game.svelte';
</script>

<div class="shell">
  <TopBar />
  <div class="main">
    <SideMenu />
    <div class="center">
      <PlanetPanel />
      <AlertBar />
      <div class="overlay" class:tall={$ui.panel === 'dashboards'}>
        {#if $ui.panel === 'research'}<ResearchPanel />
        {:else if $ui.panel === 'regions'}<RegionsPanel />
        {:else if $ui.panel === 'history'}<HistoryPanel />
        {:else if $ui.panel === 'settings'}<SettingsPanel />
        {:else if $ui.panel === 'dashboards'}<DashboardsPanel />
        {:else if $ui.baseOpen}<DashboardFrame />
        {/if}
      </div>
    </div>
    <ActionPanel />
  </div>
  <LogPanel />
</div>
<SceneCard />

<style>
  .shell { display: grid; grid-template-rows: auto 1fr 170px; height: 100vh; min-width: 1100px; }
  .main { display: grid; grid-template-columns: auto 1fr 300px; min-height: 0; }
  .center { position: relative; min-height: 0; }
  .overlay { position: absolute; left: 12px; right: 12px; bottom: 12px; max-height: 58%; display: flex; flex-direction: column; z-index: 3; pointer-events: none; }
  .overlay.tall { top: 48px; max-height: none; }
  .overlay > :global(*) { pointer-events: auto; }
  .main > :global(aside) { border-left: 1px solid var(--line); background: var(--panel); }
</style>
