<script lang="ts">
	import Icon from '../Icon.svelte';
	import SectionView from '../SectionView.svelte';
	import GoalCard from './GoalCard.svelte';
	import GoalEditor from './GoalEditor.svelte';
	import WeekGoalEditor from './WeekGoalEditor.svelte';
	import WeekPanel from './WeekPanel.svelte';
	import type { Goal, WeekGoal } from '#lib/planner.ts';
	import { planner } from '#lib/store.svelte.ts';
	import { primaryButton } from '#lib/ui.ts';

	let {
		item,
		onclose
	}: {
		/** Id of a long-term or weekly goal to open straight away */
		item?: string;
		onclose?: () => void;
	} = $props();

	type Editor = { kind: 'goal'; goal?: Goal } | { kind: 'week'; goal: WeekGoal };

	function find(id?: string): Editor | null {
		const goal = planner.data.goals.find((g) => g.id === id);
		if (goal) return { kind: 'goal', goal };
		const week = planner.data.weekGoals.find((g) => g.id === id);
		return week ? { kind: 'week', goal: week } : null;
	}

	// svelte-ignore state_referenced_locally
	let editor = $state.raw<Editor | null>(find(item));
	/** A day in the week shown in the panel */
	let week = $state(planner.today);

	const close = () => (editor = null);
	const create = () => (editor = { kind: 'goal' });
</script>

<SectionView
	title="Goals"
	icon="target"
	asideFirst
	editing={!!editor}
	back={editor ? close : undefined}
	oncreate={create}
	{onclose}
>
	{#snippet controls()}
		<button class="{primaryButton} w-full justify-center @4xl:ml-auto @4xl:w-auto" title="New goal (N)" onclick={create}>
			<Icon name="plus" size={15} stroke={2.2} />New goal
		</button>
	{/snippet}

	{#snippet aside()}
		{#if editor}
			{#key editor}
				{#if editor.kind === 'week'}
					{const goal = $derived(editor.goal)}
					<WeekGoalEditor
						{goal}
						onsave={(draft) => {
							planner.editWeekGoal(goal, draft);
							close();
						}}
						ondelete={() => {
							planner.deleteWeekGoal(goal);
							close();
						}}
						oncancel={close}
					/>
				{:else}
					{const goal = $derived(editor.goal)}
					<GoalEditor
						{goal}
						onsave={(draft) => {
							if (goal) planner.editGoal(goal, draft);
							else planner.addGoal(draft);
							close();
						}}
						ondelete={() => {
							if (goal) planner.deleteGoal(goal);
							close();
						}}
						oncancel={close}
					/>
				{/if}
			{/key}
		{:else}
			<WeekPanel bind:week onopen={(goal) => (editor = { kind: 'week', goal })} />
		{/if}
	{/snippet}

	<div class="p-4.5">
		<h3 class="mb-3 text-[13px] font-semibold">Long-term goals</h3>
		<ul class="grid items-start gap-3.5 @5xl:grid-cols-2">
			{#each planner.data.goals as goal (goal.id)}
				<GoalCard
					{goal}
					active={editor?.goal?.id === goal.id}
					onopen={() => (editor = { kind: 'goal', goal })}
				/>
			{:else}
				<li class="py-10 text-center text-[13.5px] text-muted @5xl:col-span-2">
					No goals yet. What would you like to have done a year from now?
				</li>
			{/each}
		</ul>
	</div>
</SectionView>
