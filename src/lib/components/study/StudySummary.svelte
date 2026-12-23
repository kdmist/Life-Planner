<script lang="ts">
	import Bar from '../Bar.svelte';
	import { weekOf } from '#lib/dates.ts';
	import { studyProgress, studyStatuses, type StudyStatus } from '#lib/planner.ts';
	import { planner } from '#lib/store.svelte.ts';

	const { studies } = $derived(planner.data);
	const counts = $derived(
		(Object.keys(studyStatuses) as StudyStatus[]).map((status) => ({
			status,
			...studyStatuses[status],
			n: studies.filter((s) => s.status === status).length
		}))
	);
	const week = $derived(weekOf(planner.today, planner.weekStart));
	const thisWeek = $derived(studies.filter((s) => s.lastStudied && week.includes(s.lastStudied)));
	const overall = $derived(
		studies.length ? Math.round(studies.reduce((t, s) => t + studyProgress(s), 0) / studies.length) : 0
	);
	/** Furthest along but not finished: the one to pick up next */
	const next = $derived(
		studies
			.filter((s) => s.status !== 'done')
			.toSorted((a, b) => studyProgress(b) - studyProgress(a) || (a.lastStudied ?? '') < (b.lastStudied ?? '') ? 1 : -1)[0]
	);
</script>

<div class="border-b border-line p-4.5 @4xl:border-0">
	<p class="mb-2 flex items-baseline justify-between text-[13px]">
		<span class="font-semibold">This week</span>
		<span class="text-xs text-soft">
			{thisWeek.length ? `${thisWeek.length} of ${studies.length} areas touched` : 'Nothing studied yet'}
		</span>
	</p>
	<Bar pct={studies.length ? (thisWeek.length / studies.length) * 100 : 0} color="green" />

	{#if studies.length}
		<div class="mt-4 border-t border-hairline pt-4.5">
			<p class="text-[13px] font-semibold">All areas</p>
			<p class="mt-2 text-[27px] leading-tight font-bold tracking-tight">{overall}%</p>
			<p class="text-xs text-muted">
				{counts.filter((c) => c.n).map((c) => `${c.n} ${c.label.toLowerCase()}`).join(' · ')}
			</p>
		</div>
		{#if next}
			<div class="mt-4 border-t border-hairline pt-4.5 text-[13px]">
				<p class="font-semibold">Pick up next</p>
				<p class="mt-1 text-soft">{next.area}</p>
				<p class="mt-0.5 text-xs text-muted">
					{studyProgress(next)}% done{next.topics.length ? ` · ${next.topics.filter((t) => !t.done).length} topics left` : ''}
				</p>
			</div>
		{/if}
	{/if}
</div>
