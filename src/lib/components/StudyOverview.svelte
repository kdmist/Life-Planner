<script lang="ts">
	import Bar from './Bar.svelte';
	import Card from './Card.svelte';
	import OpenLink from './OpenLink.svelte';
	import Tile from './Tile.svelte';
	import { relativeDay } from '#lib/dates.ts';
	import { studyProgress, studyStatuses } from '#lib/planner.ts';
	import { planner } from '#lib/store.svelte.ts';

	const ROWS = 4;
	const order = { studying: 0, planned: 1, done: 2 };
	const studies = $derived(
		planner.data.studies.toSorted(
			(a, b) => order[a.status] - order[b.status] || studyProgress(b) - studyProgress(a)
		)
	);
	const more = $derived(studies.length - ROWS);
</script>

<Card title="Study" icon="graduation" iconClass="text-blue" id="study" class="flex flex-col">
	<ul class="-mt-2 mb-auto divide-y divide-hairline">
		{#each studies.slice(0, ROWS) as study (study.id)}
			{const pct = $derived(studyProgress(study))}
			<li class="flex items-center gap-3.5 py-3.5">
				<Tile icon="bookOpen" color={study.hue} />
				<div class="min-w-0 flex-1">
					<h3 class="text-[13px] font-medium wrap-anywhere">{study.area}</h3>
					<p class="mt-0.5 mb-2 text-xs text-muted">
						{studyStatuses[study.status].label}{study.lastStudied
							? ` · ${relativeDay(study.lastStudied, planner.today).toLowerCase()}`
							: ''}
					</p>
					<Bar {pct} color={study.hue} />
				</div>
				<span class="text-[13px] font-medium tabular-nums">{pct}%</span>
			</li>
		{:else}
			<li class="py-3 text-[13px] text-muted">Nothing to study yet. Open study to add an area.</li>
		{/each}
	</ul>

	{#snippet footer()}
		<OpenLink section="study" label={more > 0 ? `${more} more · Open study` : 'Open study'} />
	{/snippet}
</Card>
