<script lang="ts">
	import type { Snippet } from 'svelte';
	import { formatDay, monthGrid, sameMonth, shiftMonth, weekdays } from '#lib/dates.ts';
	import { planner } from '#lib/store.svelte.ts';
	import { iconButton } from '#lib/ui.ts';
	import Icon from './Icon.svelte';

	let {
		month = $bindable(),
		day
	}: {
		/** Any day in the month on screen */
		month: string;
		day: Snippet<[string]>;
	} = $props();

	const days = $derived(monthGrid(month, planner.weekStart));
	const move = (step: number) => (month = shiftMonth(month, step, planner.today));
</script>

<!-- A small month page. What a day looks like is up to the parent. -->
<div class="flex items-center">
	<h3 class="mr-auto text-[13px] font-semibold" aria-live="polite">
		{formatDay(month, { month: 'long', year: 'numeric' })}
	</h3>
	<button class={iconButton} aria-label="Previous month" onclick={() => move(-1)}>
		<Icon name="chevronLeft" size={16} />
	</button>
	<button class={iconButton} aria-label="Next month" onclick={() => move(1)}>
		<Icon name="chevronRight" size={16} />
	</button>
</div>
<div class="mt-1 grid grid-cols-7 py-1.5 text-center text-[11px] text-muted" aria-hidden="true">
	{#each weekdays(planner.weekStart) as w (w)}<span>{w[0]}</span>{/each}
</div>
<div class="grid grid-cols-7 justify-items-center gap-y-1">
	{#each days as d (d)}
		{#if sameMonth(d, month)}{@render day(d)}{:else}<span></span>{/if}
	{/each}
</div>
