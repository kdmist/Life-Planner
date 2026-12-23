<script lang="ts">
	import AddItem from './AddItem.svelte';
	import Card from './Card.svelte';
	import WeekGoalRing from './goals/WeekGoalRing.svelte';
	import OpenLink from './OpenLink.svelte';
	import { planner } from '#lib/store.svelte.ts';

	const goals = $derived(planner.weekGoalsOf(planner.today));
</script>

<Card title="This Week's Goals" icon="flag" class="flex flex-col">
	<ul class="-mt-1.5 mb-2.5 divide-y divide-hairline border-b border-hairline text-[13px]">
		{#each goals as goal (goal.id)}
			<li class="flex items-center gap-3 py-2.5">
				<WeekGoalRing {goal} />
				<span class="min-w-0 flex-1 wrap-anywhere">{goal.title}</span>
				{goal.pct}%
			</li>
		{:else}
			<li class="py-2.5 text-muted">Pick two or three things that matter most this week.</li>
		{/each}
	</ul>
	<div class="mb-auto">
		<AddItem
			label="Add goal"
			onadd={(title) => planner.addWeekGoals([{ title, pct: 0, hue: 'teal' }], planner.today)}
		/>
	</div>

	{#snippet footer()}<OpenLink section="goals" label="Open goals" />{/snippet}
</Card>
