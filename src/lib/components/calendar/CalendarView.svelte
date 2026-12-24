<script lang="ts">
	import Icon from '../Icon.svelte';
	import DayPanel from './DayPanel.svelte';
	import EventEditor from './EventEditor.svelte';
	import MonthGrid from './MonthGrid.svelte';
	import TimeGrid from './TimeGrid.svelte';
	import SectionView from '../SectionView.svelte';
	import { addDays, formatDay, formatWeek, sameMonth, shiftMonth, weekOf } from '#lib/dates.ts';
	import type { EventDraft, Occurrence } from '#lib/events.ts';
	import { isShortcut } from '#lib/keys.ts';
	import { draft } from '#lib/draft.ts';
	import { planner } from '#lib/store.svelte.ts';
	import { iconButton, primaryButton } from '#lib/ui.ts';

	let {
		date,
		onclose
	}: {
		/** Day to open on; today when left out */
		date?: string;
		/** Shows a close button when the calendar is in a window */
		onclose?: () => void;
	} = $props();

	const views = ['Month', 'Week', 'Day'] as const;
	type View = (typeof views)[number];

	let view = $state<View>('Month');
	/** The day in the side panel */
	// svelte-ignore state_referenced_locally
	let selected = $state(date ?? planner.today);
	/** Decides which month or week is on screen. Picking a day at the edge of a month leaves it be. */
	// svelte-ignore state_referenced_locally
	let anchor = $state(date ?? planner.today);

	type Editor = { draft: EventDraft; occurrence?: Occurrence };
	let editor = $state.raw<Editor | null>(null);

	const title = $derived.by(() => {
		if (view === 'Month') return formatDay(anchor, { month: 'long', year: 'numeric' });
		if (view === 'Day')
			return formatDay(anchor, { weekday: 'short', day: 'numeric', month: 'long', year: 'numeric' });
		return formatWeek(anchor, planner.weekStart);
	});

	function show(day: string) {
		anchor = selected = day;
	}

	function move(step: number) {
		if (view === 'Month') show(shiftMonth(anchor, step, planner.today));
		else show(addDays(anchor, step * (view === 'Week' ? 7 : 1)));
	}

	function setView(next: View) {
		view = next;
		anchor = selected;
	}

	function select(day: string) {
		draft.leave(() => {
			selected = day;
			if (view === 'Day') anchor = day;
			editor = null;
		});
	}

	/** Opens an event, after asking when a form would lose what was typed. */
	const edit = (next: Editor) => draft.leave(() => (editor = next));

	function create(day = selected, start?: number) {
		selected = day;
		const nextHour = day === planner.today ? Math.min(22, planner.now.getHours() + 1) : 9;
		const from = start ?? nextHour * 60;
		edit({
			draft: {
				title: '',
				date: day,
				start: from,
				end: Math.min(1440, from + 60),
				hue: 'purple',
				repeat: 'none'
			}
		});
	}

	function open(occurrence: Occurrence) {
		selected = occurrence.day;
		edit({ draft: { ...occurrence.event, date: occurrence.day }, occurrence });
	}

	function onkeydown(e: KeyboardEvent) {
		if (editor || !isShortcut(e)) return;
		const action = {
			t: () => show(planner.today),
			m: () => setView('Month'),
			w: () => setView('Week'),
			d: () => setView('Day'),
			ArrowLeft: () => move(-1),
			ArrowRight: () => move(1)
		}[e.key];
		if (!action) return;
		e.preventDefault();
		action();
	}
</script>

<svelte:window {onkeydown} />

<SectionView
	title="Calendar"
	icon="calendar"
	mainClass="flex flex-col"
	editing={!!editor}
	back={editor ? () => (editor = null) : undefined}
	oncreate={() => create()}
	{onclose}
>
	{#snippet controls()}
		<div class="flex w-full items-center gap-1 @4xl:mr-auto @4xl:w-auto">
			<button
				class="mr-1 h-9 rounded-lg border border-line px-3 text-[13px] hover:bg-over/8"
				title="Today (T)"
				onclick={() => show(planner.today)}
			>
				Today
			</button>
			<button class={iconButton} aria-label="Previous {view.toLowerCase()}" onclick={() => move(-1)}>
				<Icon name="chevronLeft" />
			</button>
			<button class={iconButton} aria-label="Next {view.toLowerCase()}" onclick={() => move(1)}>
				<Icon name="chevronRight" />
			</button>
			<p class="ml-1.5 text-[15px] font-medium" aria-live="polite">{title}</p>
		</div>

		<div
			class="flex flex-1 rounded-[9px] border border-line bg-canvas p-[3px] @4xl:flex-none"
			role="group"
			aria-label="Calendar view"
		>
			{#each views as v (v)}
				<button
					class="flex-1 rounded-md px-3.5 py-1.5 text-[13px] text-soft hover:text-ink aria-pressed:bg-[#4f3fd6] aria-pressed:text-white"
					aria-pressed={view === v}
					title="{v} ({v[0]})"
					onclick={() => setView(v)}
				>
					{v}
				</button>
			{/each}
		</div>
		<button
			class={primaryButton}
			title="New event (N)"
			onclick={() => create()}
		>
			<Icon name="plus" size={15} stroke={2.2} />New event
		</button>
	{/snippet}

	{#if view === 'Month'}
		<MonthGrid month={anchor} {selected} onselect={select} onopen={open} oncreate={create} />
	{:else}
		<TimeGrid
			days={view === 'Week' ? weekOf(anchor, planner.weekStart) : [anchor]}
			{selected}
			onselect={select}
			onopen={open}
			oncreate={create}
		/>
	{/if}

	{#snippet aside()}
		{#if editor}
			{#key editor}
				<EventEditor
					initial={editor.draft}
					isNew={!editor.occurrence}
					onsave={(draft, scope) => {
						if (editor?.occurrence) planner.editEvent(editor.occurrence, draft, scope);
						else planner.addEvent(draft);
						editor = null;
						selected = draft.date;
						if (view !== 'Month' || !sameMonth(draft.date, anchor)) anchor = draft.date;
					}}
					ondelete={(scope) => {
						if (editor?.occurrence) planner.deleteEvent(editor.occurrence, scope);
						editor = null;
					}}
					oncancel={() => (editor = null)}
				/>
			{/key}
		{:else}
			<DayPanel day={selected} onopen={open} oncreate={() => create()} />
		{/if}
	{/snippet}
</SectionView>
