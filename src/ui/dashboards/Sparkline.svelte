<script lang="ts">
  /** A tiny trend line for table rows (one series, no axes; the row says what it is). */
  let { values, color = 'var(--teal)' }: { values: number[]; color?: string } = $props();
  const W = 80;
  const H = 20;
  let d = $derived.by(() => {
    if (values.length < 2) return '';
    const max = Math.max(...values);
    const min = Math.min(...values);
    return values
      .map((v, i) => `${i ? 'L' : 'M'}${((i / (values.length - 1)) * (W - 2) + 1).toFixed(1)} ${(H - 2 - ((v - min) / (max - min || 1)) * (H - 4)).toFixed(1)}`)
      .join(' ');
  });
</script>

<svg viewBox={`0 0 ${W} ${H}`} width={W} height={H} aria-hidden="true">
  {#if d}<path {d} fill="none" stroke={color} stroke-width="1.5" stroke-linejoin="round" />{/if}
</svg>
