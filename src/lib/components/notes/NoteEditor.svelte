<script lang="ts">
	import CloseButton from '../CloseButton.svelte';
	import HuePicker from '../HuePicker.svelte';
	import Icon from '../Icon.svelte';
	import PinButton from './PinButton.svelte';
	import { startInField } from '#lib/keys.ts';
	import { planner } from '#lib/store.svelte.ts';
	import { dangerButton, primaryButton } from '#lib/ui.ts';

	let { id, onclose }: { id: string; onclose: () => void } = $props();

	// Looked up by id, because another tab can replace the saved data.
	const note = $derived(planner.data.notes.find((n) => n.id === id));
	// svelte-ignore state_referenced_locally
	const isNew = !note?.text;
</script>

{#if note}
	<div
		class="flex h-full flex-col gap-4 p-4.5"
		oninput={(e) => {
			if (!(e.target as Element).matches('[type=radio]')) note.updated = Date.now();
		}}
		{@attach startInField}
	>
		<div class="flex items-center gap-2">
			<input
				class="min-w-0 flex-1 bg-transparent text-xl font-semibold outline-none placeholder:text-dim"
				aria-label="Title"
				placeholder="Title"
				maxlength="80"
				autocomplete="off"
				bind:value={note.title}
			/>
			<PinButton {id} />
			<CloseButton class="max-md:-mr-1.5" label="Close note" onclick={onclose} />
		</div>
		<textarea
			class="min-h-60 w-full flex-1 resize-none bg-transparent text-[15px] leading-relaxed outline-none placeholder:text-dim"
			data-autofocus={isNew || undefined}
			aria-label="Note"
			placeholder="Write anything…"
			bind:value={note.text}
		></textarea>
		<HuePicker none bind:value={note.hue} />
		<div class="flex items-center gap-2 border-t border-hairline pt-3.5">
			<button class={dangerButton} onclick={() => (planner.deleteNote(id), onclose())}>
				<Icon name="trash" size={15} />Delete
			</button>
			<span class="ml-auto text-xs text-muted">Saved as you type</span>
			<button class={primaryButton} onclick={onclose}>Done</button>
		</div>
	</div>
{/if}
