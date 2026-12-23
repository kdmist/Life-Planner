<script lang="ts">
	import { hue } from '#lib/hue.ts';
	import type { Hue } from '#lib/planner.ts';

	let { pct, color }: { pct: number; color: Hue } = $props();
</script>

<div class="h-[7px] overflow-hidden rounded-full bg-white/8">
	<div class="h-full rounded-full bg-(--c)" style="{hue(color)}; width: {pct}%"></div>
</div>
