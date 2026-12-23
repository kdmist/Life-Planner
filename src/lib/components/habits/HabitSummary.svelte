<script lang="ts">
	import Bar from '../Bar.svelte';
	import Checkbox from '../Checkbox.svelte';
	import { formatDay } from '#lib/dates.ts';
	import { percent, tally } from '#lib/habits.ts';
	import { planner } from '#lib/store.svelte.ts';

	let { month, days }: { month: string; days: string[] } = $props();

	const today = $derived(planner.habitsOn(planner.today));
	const done = $derived(today.filter((h) => h.done.includes(planner.today)).length);

	const rows = $derived(
		planner.data.habits
			.map((habit) => ({ habit, count: tally(habit, days, planner.today) }))
			.filter(({ count }) => count.planned)
	);
	const total = $derived(
		rows.reduce(
			(sum, { count }) => ({ done: sum.done + count.done, planned: sum.planned + count.planned }),
			{ done: 0, planned: 0 }
		)
	);
</script>

<div class="border-b border-line p-4.5 @4xl:border-0">
	<p class="mb-2 flex items-baseline justify-between text-[13px]">
		<span class="font-semibold">Today</span>
		<span class="text-xs text-soft">
			{today.length ? `${done} of ${today.length} done` : 'Nothing planned'}
		</span>
	</p>
	<Bar pct={today.length ? (done / today.length) * 100 : 0} color="green" />
	<ul class="mt-2 text-[13px]">
		{#each today as habit (habit.id)}
			<li>
				<Checkbox
					checked={habit.done.includes(planner.today)}
					onchange={() => planner.toggleHabit(habit, planner.today)}
				>
					{habit.name}
				</Checkbox>
			</li>
		{/each}
	</ul>

	{#if total.planned}
		<div class="mt-4 border-t border-hairline pt-4.5">
			<p class="text-[13px] font-semibold">{formatDay(month, { month: 'long' })}</p>
			<p class="mt-2 text-[27px] leading-tight font-bold tracking-tight">{percent(total)}%</p>
			<p class="text-xs text-muted">{total.done} of {total.planned} planned times done</p>
			<ul class="mt-4 space-y-3.5">
				{#each rows as { habit, count } (habit.id)}
					<li>
						<p class="mb-1.5 flex justify-between gap-3 text-xs">
							<span class="truncate text-soft">{habit.name}</span>
							{percent(count)}%
						</p>
						<Bar pct={percent(count)} color={habit.hue} />
					</li>
				{/each}
			</ul>
		</div>
	{/if}
</div>
