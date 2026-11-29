<script lang="ts">
  import type { Snippet } from 'svelte';
  import { ui } from '../game.svelte';
  let { title, children }: { title: string; children: Snippet } = $props();
</script>

<section class="modal">
  <header>
    <h2>{title}</h2>
    <button aria-label="Close" onclick={() => ui.update((u) => ({ ...u, panel: 'none' }))}>×</button>
  </header>
  <div class="body">{@render children()}</div>
</section>

<style>
  .modal { background: var(--panel-glass); border: 1px solid var(--line); border-radius: 6px; padding: 14px 16px; overflow-y: auto; backdrop-filter: blur(6px); }
  header { display: flex; align-items: center; justify-content: space-between; margin-bottom: 10px; }
  h2 { margin: 0; font-family: var(--font-display); font-size: 18px; letter-spacing: 0.06em; }
  button { background: none; border: none; color: var(--text); font-size: 20px; cursor: pointer; }
  .body { font-size: 13px; }
</style>
