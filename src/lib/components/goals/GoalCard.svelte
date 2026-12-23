<script lang="ts">
	import AddItem from '../AddItem.svelte';
	import Bar from '../Bar.svelte';
	import Checkbox from '../Checkbox.svelte';
	import Tile from '../Tile.svelte';
	import { formatDay } from '#lib/dates.ts';
	import { progress, type Goal, type Milestone } from '#lib/planner.ts';
	import { planner } from '#lib/store.svelte.ts';

	let { goal, active, onopen }: { goal: Goal; active: boolean; onopen: () => void } = $props();

	const pct = $derived(progress(goal));
	const late = $derived(!!goal.due && goal.due < planner.today && pct < 100);
	const helping = $derived(planner.weekGoalsOf(planner.today).filter((g) => g.goal === goal.id));

	/** Milestones without a phase first, as before; then each phase in the order it was first used. */
	const groups = $derived.by(() => {
		const byPhase = new Map<string, Milestone[]>();
		for (const m of goal.milestones) {
			const phase = m.phase?.trim() ?? '';
			byPhase.set(phase, [...(byPhase.get(phase) ?? []), m]);
		}
		const phases = [...byPhase.keys()].filter(Boolean);
		return [
			...(byPhase.has('') ? [{ phase: '', milestones: byPhase.get('')! }] : []),
			...phases.map((phase) => ({ phase, milestones: byPhase.get(phase)! }))
		];
	});
	const hasPhases = $derived(groups.some((g) => g.phase));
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
					class={['mt-0.5 block text-[11px] whitespace-nowrap', late ? 'text-danger' : 'text-muted']}
				>
					{formatDay(goal.due, { day: 'numeric', month: 'short', year: 'numeric' })}
				</span>
			{/if}
		</span>
	</button>
	<div class="mt-3.5"><Bar {pct} color={goal.hue} /></div>

	{#each groups as group (group.phase)}
		{#if group.phase}
			<p class="mt-3 flex items-baseline justify-between text-[11px] font-semibold tracking-wide text-muted uppercase">
				{group.phase}
				<span class="font-normal normal-case">{group.milestones.filter((m) => m.done).length} of {group.milestones.length}</span>
			</p>
		{/if}
		<ul class={['text-[13px]', !group.phase && 'mt-2.5']}>
			{#each group.milestones as milestone (milestone.id)}
				<li>
					<Checkbox
						checked={milestone.done}
						onchange={() => planner.toggleMilestone(milestone)}
					>
						{milestone.text}
					</Checkbox>
				</li>
			{/each}
		</ul>
		{#if group.phase}
			<AddItem label="Add to {group.phase}" onadd={(text) => planner.addMilestone(goal, text, group.phase)} />
		{/if}
	{:else}
		<ul class="mt-2.5 text-[13px]">
			<li class="py-1.5 text-xs text-muted">Add milestones: ticking them off moves this goal.</li>
		</ul>
	{/each}
	{#if hasPhases}<div class="mt-1.5 border-t border-hairline"></div>{/if}
	<AddItem label="Add milestone" onadd={(text) => planner.addMilestone(goal, text)} />

	{#if helping.length}
		<p class="mt-2.5 border-t border-hairline pt-3 text-xs text-muted">
			This week: {helping.map((g) => `${g.title} (${g.pct}%)`).join(', ')}
		</p>
	{/if}
</li>
