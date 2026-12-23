<script lang="ts">
	import AddItem from './AddItem.svelte';
	import Card from './Card.svelte';
	import OpenLink from './OpenLink.svelte';
	import { openSection } from '#lib/open.ts';
	import { headline } from '#lib/planner.ts';
	import { planner } from '#lib/store.svelte.ts';

	// Pinned notes come first, so a note added here is pinned to stay in sight.
	const ROWS = 4;
	const more = $derived(planner.notes.length - ROWS);
</script>

<Card title="Quick Notes" icon="note" id="notes" class="flex flex-col">
	<ul class="mb-2.5 list-disc space-y-2.5 pl-5 text-[13px]">
		{#each planner.notes.slice(0, ROWS) as note (note.id)}
			<li>
				<a
					href="/notes"
					class="line-clamp-2 wrap-anywhere hover:text-white hover:underline"
					onclick={(e) => openSection(e, 'notes', { item: note.id })}
				>
					{headline(note)}
				</a>
			</li>
		{:else}
			<li class="-ml-5 list-none text-muted">No notes yet.</li>
		{/each}
	</ul>
	<div class="mb-auto"><AddItem label="New note" onadd={(text) => planner.addNote(text, true)} /></div>

	{#snippet footer()}
		<OpenLink section="notes" label={more > 0 ? `${more} more · Open notes` : 'Open notes'} />
	{/snippet}
</Card>
