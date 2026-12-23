<script lang="ts">
	import { onDestroy } from 'svelte';
	import Icon from '../Icon.svelte';
	import MonthPicker from '../MonthPicker.svelte';
	import SearchField from '../SearchField.svelte';
	import SectionView from '../SectionView.svelte';
	import JournalEditor from './JournalEditor.svelte';
	import { formatDay, toDate } from '#lib/dates.ts';
	import { hue } from '#lib/hue.ts';
	import { headline, moods, type Entry, type Mood } from '#lib/planner.ts';
	import { planner } from '#lib/store.svelte.ts';
	import { primaryButton } from '#lib/ui.ts';

	let {
		item,
		onclose
	}: {
		/** Id of an entry to open straight away */
		item?: string;
		onclose?: () => void;
	} = $props();

	// svelte-ignore state_referenced_locally
	let openId = $state(item);
	let query = $state('');
	let month = $state(planner.today);

	const open = $derived(planner.journal.find((e) => e.id === openId));

	const words = $derived(query.trim().toLowerCase());
	const shown = $derived(
		planner.journal.filter(
			(e) => !words || e.id === openId || `${e.title} ${e.text}`.toLowerCase().includes(words)
		)
	);
	const months = $derived.by(() => {
		const groups = new Map<string, Entry[]>();
		for (const e of shown) {
			const key = e.date.slice(0, 7);
			groups.set(key, [...(groups.get(key) ?? []), e]);
		}
		return [...groups];
	});

	/** The latest entry of each day */
	const byDay = $derived(new Map(planner.journal.toReversed().map((e) => [e.date, e])));
	const inMonth = $derived(planner.journal.filter((e) => e.date.slice(0, 7) === month.slice(0, 7)));
	const moodCounts = $derived(
		(Object.keys(moods) as Mood[]).map((mood) => ({
			...moods[mood],
			count: inMonth.filter((e) => e.mood === mood).length
		}))
	);

	/** Open an entry, or close the open one. One that was never written disappears. */
	function show(id?: string) {
		planner.dropBlank(id);
		openId = id;
	}

	function create(day = planner.today) {
		query = '';
		show(planner.addEntry(day));
	}

	onDestroy(() => planner.dropBlank());
</script>

<SectionView
	title="Journal"
	icon="book"
	asideFirst
	asideClass={open ? '@4xl:w-1/2' : '@4xl:w-82'}
	editing={!!open}
	back={open ? () => show() : query ? () => (query = '') : undefined}
	oncreate={() => create()}
	{onclose}
>
	{#snippet controls()}
		<div class="flex w-full gap-3 @4xl:ml-auto @4xl:w-auto">
			<SearchField label="Search journal" bind:value={query} />
			<button class={primaryButton} title="New entry (N)" onclick={() => create()}>
				<Icon name="plus" size={15} stroke={2.2} />New entry
			</button>
		</div>
	{/snippet}

	{#snippet aside()}
		{#if open}
			{#key open.id}
				<JournalEditor id={open.id} onclose={() => show()} />
			{/key}
		{:else}
			<div class="border-b border-line p-4.5 @4xl:border-0">
				<MonthPicker bind:month>
					{#snippet day(d)}
						{const entry = $derived(byDay.get(d))}
						<button
							class={[
								'grid size-9 place-items-center rounded-full text-[12.5px] hover:bg-over/8 disabled:pointer-events-none disabled:text-dim',
								entry && 'bg-(--c)/35 font-medium text-ink',
								d === planner.today && 'ring-1 ring-purple'
							]}
							style={hue(entry?.mood ? moods[entry.mood].hue : 'purple')}
							disabled={d > planner.today}
							aria-label="{formatDay(d, { day: 'numeric', month: 'long' })}: {entry
								? `open “${headline(entry)}”`
								: 'write an entry'}"
							title={entry ? headline(entry) : 'Write an entry'}
							onclick={() => (entry ? show(entry.id) : create(d))}
						>
							{toDate(d).getDate()}
						</button>
					{/snippet}
				</MonthPicker>
				<ul class="mt-5 grid grid-cols-4 border-t border-hairline pt-4 text-center text-xs">
					{#each moodCounts as mood (mood.label)}
						<li style={hue(mood.hue)}>
							<span class="inline-block text-[color-mix(in_oklab,var(--c)_80%,var(--color-ink))]">
								<Icon name={mood.icon} size={22} />
							</span>
							<span class="mt-0.5 block text-sm font-semibold">{mood.count}</span>
							<span class="text-muted">{mood.label}</span>
						</li>
					{/each}
				</ul>
			</div>
		{/if}
	{/snippet}

	{#each months as [key, entries] (key)}
		<h3 class="flex h-11 items-end px-4.5 pb-1.5 text-xs font-semibold text-soft">
			{formatDay(`${key}-01`, { month: 'long', year: 'numeric' })}
		</h3>
		<ul class="divide-y divide-hairline border-y border-hairline">
			{#each entries as entry (entry.id)}
				<li>
					<button
						class={[
							'flex w-full items-start gap-4 px-4.5 py-3.5 text-left -outline-offset-2 hover:bg-over/3',
							entry.id === openId && 'bg-purple/15'
						]}
						onclick={() => show(entry.id)}
					>
						<time class="w-8 shrink-0 text-center" datetime={entry.date}>
							<span class="block text-lg leading-tight font-semibold">
								{toDate(entry.date).getDate()}
							</span>
							<span class="text-[11px] text-muted">
								{formatDay(entry.date, { weekday: 'short' })}
							</span>
						</time>
						<span class="min-w-0 flex-1">
							<span class="block truncate text-[13.5px] font-medium">
								{headline(entry) || 'New entry'}
							</span>
							{#if entry.title.trim() && entry.text.trim()}
								<span class="mt-1 line-clamp-2 text-[13px] text-muted">{entry.text}</span>
							{/if}
						</span>
						{#if entry.mood}
							{const mood = $derived(moods[entry.mood])}
							<span
								class="shrink-0 text-[color-mix(in_oklab,var(--c)_80%,var(--color-ink))]"
								style={hue(mood.hue)}
								title={mood.label}
							>
								<Icon name={mood.icon} size={20} />
								<span class="sr-only">{mood.label}</span>
							</span>
						{/if}
					</button>
				</li>
			{/each}
		</ul>
	{:else}
		<p class="px-4.5 py-14 text-center text-[13.5px] text-muted">
			{words ? `Nothing matches “${query.trim()}”.` : 'Nothing written yet. How was today?'}
		</p>
	{/each}
</SectionView>
