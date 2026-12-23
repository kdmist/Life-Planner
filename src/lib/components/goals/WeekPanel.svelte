<script lang="ts">
	import AddItem from '../AddItem.svelte';
	import Icon from '../Icon.svelte';
	import WeekGoalRing from './WeekGoalRing.svelte';
	import { addDays, daysBetween, formatWeek, startOfWeek } from '#lib/dates.ts';
	import { hues, type WeekGoal } from '#lib/planner.ts';
	import { planner } from '#lib/store.svelte.ts';
	import { iconButton, textButton } from '#lib/ui.ts';

	let {
		week = $bindable(),
		onopen,
		onreview
	}: { week: string; onopen: (goal: WeekGoal) => void; onreview: (week: string) => void } = $props();

	const reviewed = $derived(!!planner.reviewOf(week));

	const list = $derived(planner.weekGoalsOf(week));
	const weeksAway = $derived(
		daysBetween(
			startOfWeek(planner.today, planner.weekStart),
			startOfWeek(week, planner.weekStart)
		) / 7
	);
	const title = $derived(
		{ '-1': 'Last week', '0': 'This week', '1': 'Next week' }[weeksAway] ??
			formatWeek(week, planner.weekStart)
	);
	const average = $derived(
		list.length ? Math.round(list.reduce((sum, g) => sum + g.pct, 0) / list.length) : 0
	);

	/** Unfinished goals of the week before that are not in this one yet */
	const unfinished = $derived(
		planner
			.weekGoalsOf(addDays(week, -7))
			.filter((g) => g.pct < 100 && !list.some((own) => own.title === g.title))
	);
</script>

<div class="border-b border-line p-4.5 @4xl:border-0">
	<div class="flex items-center">
		<div class="mr-auto">
			<h3 class="text-[13px] font-semibold">{title}</h3>
			<p class="mt-0.5 text-xs text-muted">
				{list.length ? `${average}% on average` : 'No goals set'}
			</p>
		</div>
		<button class={iconButton} aria-label="Previous week" onclick={() => (week = addDays(week, -7))}>
			<Icon name="chevronLeft" size={16} />
		</button>
		<button class={iconButton} aria-label="Next week" onclick={() => (week = addDays(week, 7))}>
			<Icon name="chevronRight" size={16} />
		</button>
	</div>

	<ul class="mt-2.5 mb-2.5 divide-y divide-hairline border-y border-hairline text-[13px]">
		{#each list as goal (goal.id)}
			{const partOf = $derived(planner.data.goals.find((g) => g.id === goal.goal))}
			<li class="flex items-center gap-3 py-2.5">
				<WeekGoalRing {goal} />
				<button class="min-w-0 flex-1 rounded-md text-left" onclick={() => onopen(goal)}>
					<span class="block wrap-anywhere">{goal.title}</span>
					{#if partOf}<span class="mt-0.5 block text-xs text-muted">{partOf.title}</span>{/if}
				</button>
			</li>
		{:else}
			<li class="py-3 text-muted">Pick two or three things that matter most.</li>
		{/each}
	</ul>
	<AddItem
		label="Add goal"
		onadd={(text) =>
			planner.addWeekGoals([{ title: text, pct: 0, hue: hues[list.length % hues.length] }], week)}
	/>
	{#if unfinished.length && weeksAway >= 0}
		<button
			class="{textButton} mt-1 -ml-1.5"
			onclick={() =>
				planner.addWeekGoals(
					unfinished.map(({ title, pct, hue, goal }) => ({ title, pct, hue, goal })),
					week
				)}
		>
			Bring over {unfinished.length} unfinished from the week before
		</button>
	{/if}

	<div class="mt-3 border-t border-hairline pt-2.5">
		<button class="{textButton} -ml-2 flex items-center gap-1.5" onclick={() => onreview(week)}>
			{#if reviewed}<span class="text-green"><Icon name="check" size={13} stroke={2.6} /></span>Reviewed · open{:else}Weekly review{/if}
		</button>
	</div>
</div>
