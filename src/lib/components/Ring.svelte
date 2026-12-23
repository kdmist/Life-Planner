<script lang="ts">
	import type { Snippet } from 'svelte';
	import { hue } from '#lib/hue.ts';
	import type { Hue } from '#lib/planner.ts';

	let {
		pct,
		color,
		class: size,
		children
	}: { pct: number; color: Hue; class: string; children: Snippet } = $props();
</script>

<!-- Progress as a circle, with something in the middle. -->
<span class="relative grid shrink-0 place-items-center" style={hue(color)}>
	<svg viewBox="0 0 40 40" class="-rotate-90 fill-none {size}" aria-hidden="true">
		<circle cx="20" cy="20" r="17" class="stroke-white/10" />
		<circle
			cx="20"
			cy="20"
			r="17"
			class={['stroke-(--c) transition-[stroke-dasharray]', !pct && 'opacity-0']}
			pathLength="100"
			stroke-dasharray={pct >= 100 ? undefined : `${pct} 100`}
		/>
	</svg>
	<span class="absolute">{@render children()}</span>
</span>
