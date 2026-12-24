<script lang="ts">
	import Icon from '../Icon.svelte';
	import SearchField from '../SearchField.svelte';
	import SectionView from '../SectionView.svelte';
	import TaskEditor from './TaskEditor.svelte';
	import TaskFilters from './TaskFilters.svelte';
	import TaskRow from './TaskRow.svelte';
	import { addDays, relativeDay } from '#lib/dates.ts';
	import { isShortcut } from '#lib/keys.ts';
	import type { Priority, Task, TaskDraft } from '#lib/planner.ts';
	import { draft } from '#lib/draft.ts';
	import { byPriority, planner } from '#lib/store.svelte.ts';
	import { primaryButton, textButton } from '#lib/ui.ts';

	let {
		item,
		onclose
	}: {
		/** Id of a task to open straight away */
		item?: string;
		/** Shows a close button when the tasks are in a window */
		onclose?: () => void;
	} = $props();

	const tabs = ['Today', 'Upcoming', 'Done'] as const;
	type Tab = (typeof tabs)[number];

	const tabOf = (task: Pick<Task, 'due' | 'doneOn'>): Tab =>
		task.doneOn ? 'Done' : task.due && task.due <= planner.today ? 'Today' : 'Upcoming';

	type Editor = { draft: TaskDraft; task?: Task };
	// svelte-ignore state_referenced_locally
	const first = planner.data.tasks.find((t) => t.id === item);

	let tab = $state<Tab>(first ? tabOf(first) : 'Today');
	let editor = $state.raw<Editor | null>(first ? { draft: first, task: first } : null);
	let query = $state('');
	let tag = $state<string | null>(null);
	let priority = $state<Priority | null>(null);
	let quick = $state('');
	let search = $state<HTMLInputElement>();

	const words = $derived(query.trim().toLowerCase());
	/** A tag filter stops counting once its tag is gone. */
	const activeTag = $derived(planner.data.tags.some((t) => t.name === tag) ? tag : null);

	const matching = $derived(
		planner.data.tasks.filter(
			(t) =>
				(!activeTag || t.tag === activeTag) &&
				(!priority || t.priority === priority) &&
				(!words || `${t.text} ${t.notes ?? ''} ${t.tag}`.toLowerCase().includes(words))
		)
	);

	const counts = $derived.by(() => {
		const open = planner.data.tasks.filter((t) => !t.doneOn);
		const today = open.filter(planner.isDue).length;
		return { Today: today, Upcoming: open.length - today, Done: null };
	});

	type Group = { title: string; tasks: Task[]; late?: boolean; showDue?: boolean };

	/** One group per day, in the order the days come in. */
	function byDay(tasks: Task[], dayOf: (t: Task) => string): Group[] {
		const days = new Map<string, Task[]>();
		for (const t of tasks) days.set(dayOf(t), [...(days.get(dayOf(t)) ?? []), t]);
		return [...days].map(([day, list]) => ({
			title: relativeDay(day, planner.today),
			tasks: list.sort(byPriority)
		}));
	}

	const groups = $derived.by((): Group[] => {
		const { today } = planner;
		const open = matching.filter((t) => !t.doneOn);
		const done = matching
			.filter((t) => t.doneOn)
			.sort((a, b) => b.doneOn!.localeCompare(a.doneOn!));
		const all: Group[] = words
			? [
					{ title: 'Open', tasks: open.sort(byPriority), showDue: true },
					{ title: 'Done', tasks: done }
				]
			: tab === 'Today'
				? [
						{
							title: 'Late',
							tasks: open.filter(planner.isLate).sort(byPriority),
							late: true,
							showDue: true
						},
						{ title: 'Today', tasks: open.filter((t) => t.due === today).sort(byPriority) },
						{ title: 'Done today', tasks: done.filter((t) => t.doneOn === today) }
					]
				: tab === 'Upcoming'
					? [
							...byDay(
								open
									.filter((t) => t.due && t.due > today)
									.sort((a, b) => a.due!.localeCompare(b.due!)),
								(t) => t.due!
							),
							{ title: 'Some day', tasks: open.filter((t) => !t.due).sort(byPriority) }
						]
					: byDay(done, (t) => t.doneOn!);
		return all.filter((g) => g.tasks.length);
	});

	const empty = $derived(
		words
			? `Nothing matches “${query.trim()}”.`
			: activeTag || priority
				? 'No tasks match these filters.'
				: {
						Today: 'All clear for today.',
						Upcoming: 'Nothing planned yet.',
						Done: 'Tasks you finish show up here.'
					}[tab]
	);

	const quickDay = $derived(tab === 'Upcoming' ? addDays(planner.today, 1) : planner.today);

	/** New tasks take over the active filters, otherwise they would vanish from the list. */
	const blank = (text = ''): TaskDraft => ({
		text,
		due: quickDay,
		tag: activeTag ?? 'Personal',
		priority: priority ?? undefined
	});

	function quickAdd(e: SubmitEvent) {
		e.preventDefault();
		if (!quick.trim()) return;
		planner.addTask(blank(quick.trim()));
		quick = '';
	}

	function setTab(next: Tab) {
		draft.leave(() => {
			tab = next;
			query = '';
			editor = null;
		});
	}

	function clearFilters() {
		query = '';
		tag = null;
		priority = null;
	}

	function onkeydown(e: KeyboardEvent) {
		if (editor || !isShortcut(e)) return;
		const action = {
			'/': () => search?.focus(),
			'1': () => setTab('Today'),
			'2': () => setTab('Upcoming'),
			'3': () => setTab('Done')
		}[e.key];
		if (!action) return;
		e.preventDefault();
		action();
	}

	/** Opens a task, or closes the panel, after asking when a form would lose what was typed. */
	const show = (next: Editor | null) => draft.leave(() => (editor = next));
	const create = () => show({ draft: blank() });

	/** Escape leaves the form or the search first; the next one closes the window. */
	const back = $derived(
		editor ? () => (editor = null) : query ? () => (query = '') : undefined
	);
</script>

<svelte:window {onkeydown} />

<SectionView
	title="Tasks"
	icon="tasks"
	asideFirst
	editing={!!editor}
	{back}
	oncreate={create}
	{onclose}
>
	{#snippet controls()}
		<div
			class="flex w-full rounded-[9px] border border-line bg-canvas p-[3px] @4xl:mr-auto @4xl:w-auto"
			role="group"
			aria-label="Which tasks"
		>
			{#each tabs as t, i (t)}
				<button
					class="flex-1 rounded-md px-3.5 py-1.5 text-[13px] whitespace-nowrap text-soft hover:text-ink aria-pressed:bg-[#4f3fd6] aria-pressed:text-white"
					aria-pressed={!words && tab === t}
					title="{t} ({i + 1})"
					onclick={() => setTab(t)}
				>
					{t}
					{#if counts[t]}<span class="ml-1 text-xs opacity-70">{counts[t]}</span>{/if}
				</button>
			{/each}
		</div>

		<SearchField label="Search tasks" bind:value={query} bind:input={search} />
		<button
			class={primaryButton}
			title="New task (N)"
			onclick={create}
		>
			<Icon name="plus" size={15} stroke={2.2} />New task
		</button>
	{/snippet}

	{#snippet aside()}
		{#if editor}
			{#key editor}
				<TaskEditor
					initial={editor.draft}
					isNew={!editor.task}
					onsave={(draft, newTag) => {
						const task = editor?.task;
						if (task) planner.editTask(task, draft, newTag);
						else {
							planner.addTask(draft, newTag);
							// Show the new task, wherever it landed.
							clearFilters();
							tab = tabOf(draft);
						}
						editor = null;
					}}
					ondelete={() => {
						if (editor?.task) planner.deleteTasks([editor.task]);
						editor = null;
					}}
					oncancel={() => (editor = null)}
				/>
			{/key}
		{:else}
			<TaskFilters bind:tag bind:priority />
		{/if}
	{/snippet}

	{#if tab !== 'Done' && !words}
		<form
			class="flex items-center gap-3 border-b border-hairline px-4.5 text-muted focus-within:bg-over/3"
			onsubmit={quickAdd}
		>
			<Icon name="plus" size={18} />
			<input
				bind:value={quick}
				class="h-13 min-w-0 flex-1 text-[13.5px] text-ink outline-none placeholder:text-muted"
				aria-label="Add a task for {tab === 'Upcoming' ? 'tomorrow' : 'today'}"
				placeholder="Add a task for {tab === 'Upcoming' ? 'tomorrow' : 'today'} and press Enter"
				maxlength="120"
				autocomplete="off"
			/>
		</form>
	{/if}

	{#each groups as group (group.title)}
		<div class="flex h-11 items-end justify-between px-4.5 pb-1.5">
			<h3 class={['text-xs font-semibold', group.late ? 'text-danger' : 'text-soft']}>
				{group.title}
				<span class="ml-1 font-normal text-muted">{group.tasks.length}</span>
			</h3>
			{#if group.late}
				<button
					class={textButton}
					onclick={() => planner.moveTasks(group.tasks, planner.today)}
				>
					Move to today
				</button>
			{/if}
		</div>
		<ul class="divide-y divide-hairline border-y border-hairline">
			{#each group.tasks as task (task.id)}
				<TaskRow
					{task}
					active={editor?.task?.id === task.id}
					showDue={!!group.showDue}
					onopen={() => show({ draft: task, task })}
				/>
			{/each}
		</ul>
	{:else}
		<div class="px-4.5 py-14 text-center text-[13.5px] text-muted">
			<p>{empty}</p>
			{#if words || activeTag || priority}
				<button class="{textButton} mt-2" onclick={clearFilters}>Show all tasks</button>
			{/if}
		</div>
	{/each}

	{#if tab === 'Done' && !words && groups.length}
		<div class="px-4.5 pt-4 text-right">
			<button
				class={textButton}
				onclick={() => planner.deleteTasks(matching.filter((t) => t.doneOn))}
			>
				Delete all {activeTag || priority ? 'shown' : 'done'}
			</button>
		</div>
	{/if}
</SectionView>
