<script lang="ts">
	import Icon from '../Icon.svelte';
	import { planner } from '#lib/store.svelte.ts';

	let { id }: { id: string } = $props();

	const note = $derived(planner.data.notes.find((n) => n.id === id));
</script>

{#if note}
	<button
		class="grid size-8 place-items-center rounded-lg text-dim hover:bg-over/8 hover:text-ink aria-pressed:text-accent"
		aria-pressed={!!note.pinned}
		aria-label="Pin this note"
		title={note.pinned ? 'Unpin' : 'Pin to the top and the homepage'}
		onclick={() => (note.pinned = !note.pinned)}
	>
		<Icon name="pin" size={15} />
	</button>
{/if}
