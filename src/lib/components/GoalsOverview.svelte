<script lang="ts">
	import Bar from './Bar.svelte';
	import Card from './Card.svelte';
	import OpenLink from './OpenLink.svelte';
	import Tile from './Tile.svelte';
	import { formatDay } from '#lib/dates.ts';
	import { progress } from '#lib/planner.ts';
	import { planner } from '#lib/store.svelte.ts';

	const ROWS = 4;
	const more = $derived(planner.data.goals.length - ROWS);
</script>

<Card
	title="Goals Overview"
	icon="target"
	iconClass="text-[#a78bfa]"
	id="goals"
	class="flex flex-col"
>
	<ul class="-mt-2 mb-auto divide-y divide-hairline">
		{#each planner.data.goals.slice(0, ROWS) as goal (goal.id)}
			{const pct = $derived(progress(goal))}
			<li class="flex items-center gap-3.5 py-3.5">
				<Tile icon={goal.icon} color={goal.hue} />
				<div class="min-w-0 flex-1">
					<h3 class="text-[13px] font-medium wrap-anywhere">{goal.title}</h3>
					<p class="mt-0.5 mb-2 text-xs text-muted">{goal.sub}</p>
					<Bar {pct} color={goal.hue} />
				</div>
				<div class="flex flex-col items-end justify-between self-stretch">
					<span class="text-[13px] font-medium">{pct}%</span>
					<small class="text-[11px] whitespace-nowrap text-muted">
						{goal.due
							? formatDay(goal.due, { day: 'numeric', month: 'short', year: 'numeric' })
							: ''}
					</small>
				</div>
			</li>
		{:else}
			<li class="py-3 text-[13px] text-muted">No goals yet. Open goals to add one.</li>
		{/each}
	</ul>

	{#snippet footer()}
		<OpenLink section="goals" label={more > 0 ? `${more} more · Open goals` : 'Open goals'} />
	{/snippet}
</Card>
