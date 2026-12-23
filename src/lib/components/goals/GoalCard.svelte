<script lang="ts">
	import AddItem from '../AddItem.svelte';
	import Bar from '../Bar.svelte';
	import Checkbox from '../Checkbox.svelte';
	import Tile from '../Tile.svelte';
	import { formatDay } from '#lib/dates.ts';
	import { progress, type Goal } from '#lib/planner.ts';
	import { planner } from '#lib/store.svelte.ts';

	let { goal, active, onopen }: { goal: Goal; active: boolean; onopen: () => void } = $props();

	const pct = $derived(progress(goal));
	const late = $derived(!!goal.due && goal.due < planner.today && pct < 100);
	const helping = $derived(planner.weekGoalsOf(planner.today).filter((g) => g.goal === goal.id));
</script>

<li class={['rounded-xl border bg-raised p-4', active ? 'border-purple/60' : 'border-line']}>
	<button class="flex w-full items-start gap-3.5 rounded-md text-left" onclick={onopen}>
		<Tile icon={goal.icon} color={goal.hue} />
		<span class="min-w-0 flex-1">
			<span class="block text-sm font-medium wrap-anywhere">{goal.title}</span>
			{#if goal.sub}<span class="mt-0.5 block text-xs text-muted">{goal.sub}</span>{/if}
		</span>
		<span class="text-right">
			<span class="block text-sm font-medium">{pct}%</span>
			{#if goal.due}
				<span
					class={['mt-0.5 block text-[11px] whitespace-nowrap', late ? 'text-[#ff8095]' : 'text-muted']}
				>
					{formatDay(goal.due, { day: 'numeric', month: 'short', year: 'numeric' })}
				</span>
			{/if}
		</span>
	</button>
	<div class="mt-3.5"><Bar {pct} color={goal.hue} /></div>

	<ul class="mt-2.5 text-[13px]">
		{#each goal.milestones as milestone (milestone.id)}
			<li>
				<Checkbox
					checked={milestone.done}
					onchange={() => planner.toggleMilestone(milestone)}
				>
					{milestone.text}
				</Checkbox>
			</li>
		{:else}
			<li class="py-1.5 text-xs text-muted">Add milestones: ticking them off moves this goal.</li>
		{/each}
	</ul>
	<AddItem label="Add milestone" onadd={(text) => planner.addMilestone(goal, text)} />

	{#if helping.length}
		<p class="mt-2.5 border-t border-hairline pt-3 text-xs text-muted">
			This week: {helping.map((g) => `${g.title} (${g.pct}%)`).join(', ')}
		</p>
	{/if}
</li>
