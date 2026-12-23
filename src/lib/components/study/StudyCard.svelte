<script lang="ts">
	import AddItem from '../AddItem.svelte';
	import Bar from '../Bar.svelte';
	import Checkbox from '../Checkbox.svelte';
	import Icon from '../Icon.svelte';
	import Tile from '../Tile.svelte';
	import { relativeDay } from '#lib/dates.ts';
	import { hue } from '#lib/hue.ts';
	import { studyProgress, studyStatuses, type Study } from '#lib/planner.ts';
	import { planner } from '#lib/store.svelte.ts';
	import { textButton } from '#lib/ui.ts';

	let { study, active, onopen }: { study: Study; active: boolean; onopen: () => void } = $props();

	const pct = $derived(studyProgress(study));
	const status = $derived(studyStatuses[study.status]);
	const studiedToday = $derived(study.lastStudied === planner.today);
	/** Topics still open come first, so the next one is in sight. */
	const topics = $derived(study.topics.slice(0, 6));
	const more = $derived(study.topics.length - topics.length);
</script>

<li class={['rounded-xl border bg-raised p-4', active ? 'border-purple/60' : 'border-line']}>
	<button class="flex w-full items-start gap-3.5 rounded-md text-left" onclick={onopen}>
		<Tile icon="bookOpen" color={study.hue} />
		<span class="min-w-0 flex-1">
			<span class="block text-sm font-medium wrap-anywhere">{study.area}</span>
			<span class="mt-1 flex flex-wrap items-center gap-2 text-xs text-muted">
				<span
					class="rounded-md border border-(--c)/45 bg-(--c)/20 px-1.5 py-0.5 text-[11px] font-medium text-[color-mix(in_oklab,var(--c)_60%,var(--color-ink))]"
					style={hue(status.hue)}
				>
					{status.label}
				</span>
				{#if study.lastStudied}
					<span>Studied {relativeDay(study.lastStudied, planner.today).toLowerCase()}</span>
				{/if}
			</span>
		</span>
		<span class="text-sm font-medium tabular-nums">{pct}%</span>
	</button>
	<div class="mt-3.5"><Bar {pct} color={study.hue} /></div>

	{#if study.topics.length}
		<ul class="mt-2.5 text-[13px]">
			{#each topics as topic (topic.id)}
				<li>
					<Checkbox checked={topic.done} onchange={() => planner.toggleTopic(study, topic)}>
						{topic.text}
					</Checkbox>
				</li>
			{/each}
		</ul>
		{#if more > 0}
			<button class="{textButton} -ml-2" onclick={onopen}>{more} more topics</button>
		{/if}
	{:else}
		<p class="mt-2.5 py-1.5 text-xs text-muted">Add topics: ticking them off moves the progress.</p>
	{/if}
	<AddItem label="Add topic" onadd={(text) => planner.addTopic(study, text)} />

	<div class="mt-2.5 flex flex-wrap items-center gap-1 border-t border-hairline pt-2.5">
		<button
			class="{textButton} flex items-center gap-1.5 disabled:text-muted"
			disabled={studiedToday}
			onclick={() => planner.studiedToday(study)}
		>
			<Icon name="check" size={13} stroke={2.4} />{studiedToday ? 'Studied today' : 'Studied today?'}
		</button>
		{#if study.link}
			<a class="{textButton} ml-auto flex items-center gap-1.5" href={study.link} target="_blank" rel="noopener">
				<Icon name="link" size={13} />Materials
			</a>
		{/if}
	</div>
	{#if study.notes}
		<p class="mt-2 text-xs whitespace-pre-line text-muted">{study.notes}</p>
	{/if}
</li>
