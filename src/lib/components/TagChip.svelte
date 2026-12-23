<script lang="ts">
	import { hue } from '#lib/hue.ts';
	import { planner } from '#lib/store.svelte.ts';

	let { name }: { name: string } = $props();
</script>

<span
	class="max-w-28 shrink-0 truncate rounded-md border border-(--c)/45 bg-(--c)/28 px-2 py-0.5 text-[11px] font-medium text-[color-mix(in_oklab,var(--c)_30%,var(--color-ink))]"
	style={hue(planner.tagHue(name))}
>
	{name}
</span>
