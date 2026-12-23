<script lang="ts">
	import { onDestroy } from 'svelte';
	import Icon from '../Icon.svelte';
	import SearchField from '../SearchField.svelte';
	import SectionView from '../SectionView.svelte';
	import NoteCard from './NoteCard.svelte';
	import NoteEditor from './NoteEditor.svelte';
	import { planner } from '#lib/store.svelte.ts';
	import { primaryButton } from '#lib/ui.ts';

	let {
		item,
		onclose
	}: {
		/** Id of a note to open straight away */
		item?: string;
		onclose?: () => void;
	} = $props();

	// svelte-ignore state_referenced_locally
	let openId = $state(item);
	let query = $state('');

	const open = $derived(planner.notes.find((n) => n.id === openId));
	const words = $derived(query.trim().toLowerCase());
	const shown = $derived(
		planner.notes.filter(
			(n) => !words || n.id === openId || `${n.title} ${n.text}`.toLowerCase().includes(words)
		)
	);
	const groups = $derived(
		[
			{ title: 'Pinned', notes: shown.filter((n) => n.pinned) },
			{ title: 'Notes', notes: shown.filter((n) => !n.pinned) }
		].filter((g) => g.notes.length)
	);

	/** Open a note, or close the open one. One that was never written disappears. */
	function show(id?: string) {
		planner.dropBlank(id);
		openId = id;
	}

	function create() {
		query = '';
		show(planner.addNote());
	}

	onDestroy(() => planner.dropBlank());
</script>

{#snippet editor()}
	{#if open}
		{#key open.id}<NoteEditor id={open.id} onclose={() => show()} />{/key}
	{/if}
{/snippet}

<SectionView
	title="Notes"
	icon="note"
	asideFirst
	asideClass="@4xl:w-100"
	aside={open && editor}
	editing={!!open}
	back={open ? () => show() : query ? () => (query = '') : undefined}
	oncreate={create}
	{onclose}
>
	{#snippet controls()}
		<div class="flex w-full gap-3 @4xl:ml-auto @4xl:w-auto">
			<SearchField label="Search notes" bind:value={query} />
			<button class={primaryButton} title="New note (N)" onclick={create}>
				<Icon name="plus" size={15} stroke={2.2} />New note
			</button>
		</div>
	{/snippet}

	<div class="p-4.5">
		{#each groups as group (group.title)}
			{#if groups.length > 1}
				<h3 class="mb-2.5 text-xs font-semibold text-soft not-first:mt-6">{group.title}</h3>
			{/if}
			<ul class="grid grid-cols-[repeat(auto-fill,minmax(210px,1fr))] gap-3">
				{#each group.notes as note (note.id)}
					<NoteCard {note} active={note.id === openId} onopen={() => show(note.id)} />
				{/each}
			</ul>
		{:else}
			<p class="py-14 text-center text-[13.5px] text-muted">
				{words ? `Nothing matches “${query.trim()}”.` : 'No notes yet. Write down the first thing on your mind.'}
			</p>
		{/each}
	</div>
</SectionView>
