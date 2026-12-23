<script lang="ts">
	import CloseButton from '../CloseButton.svelte';
	import Icon from '../Icon.svelte';
	import { hue } from '#lib/hue.ts';
	import { startInField } from '#lib/keys.ts';
	import { moods, type Mood } from '#lib/planner.ts';
	import { planner } from '#lib/store.svelte.ts';
	import { dangerButton, field, primaryButton } from '#lib/ui.ts';

	let { id, onclose }: { id: string; onclose: () => void } = $props();

	// Looked up by id, because another tab can replace the saved data.
	const entry = $derived(planner.data.journal.find((e) => e.id === id));
	// svelte-ignore state_referenced_locally
	const isNew = !entry?.text;
	const words = $derived(entry?.text.split(/\s+/).filter(Boolean).length ?? 0);
</script>

{#if entry}
	<div class="flex h-full flex-col gap-4 p-4.5" {@attach startInField}>
		<div class="flex flex-wrap items-center gap-3">
			<input
				type="date"
				class="{field} w-40!"
				aria-label="Day"
				max={planner.today}
				bind:value={() => entry.date, (day) => day && (entry.date = day)}
			/>
			<CloseButton class="ml-auto max-md:-mr-1.5" label="Close entry" onclick={onclose} />
			<fieldset class="flex w-full gap-1.5">
				<legend class="sr-only">How was the day?</legend>
				{#each Object.keys(moods) as Mood[] as key (key)}
					{const mood = $derived(moods[key])}
					<button
						type="button"
						class="grid size-9.5 place-items-center rounded-lg text-muted hover:bg-white/8 hover:text-white aria-pressed:bg-(--c)/30 aria-pressed:text-white"
						style={hue(mood.hue)}
						aria-pressed={entry.mood === key}
						aria-label={mood.label}
						title={mood.label}
						onclick={() => (entry.mood = entry.mood === key ? undefined : key)}
					>
						<Icon name={mood.icon} size={22} />
					</button>
				{/each}
			</fieldset>
		</div>
		<input
			class="w-full bg-transparent text-xl font-semibold outline-none placeholder:text-dim"
			aria-label="Title"
			placeholder="Title"
			maxlength="80"
			autocomplete="off"
			bind:value={entry.title}
		/>
		<textarea
			class="min-h-60 w-full flex-1 resize-none bg-transparent text-[15px] leading-relaxed outline-none placeholder:text-dim"
			data-autofocus={isNew || undefined}
			aria-label="Entry"
			placeholder="What happened, and how did it feel?"
			bind:value={entry.text}
		></textarea>
		<div class="flex items-center gap-2 border-t border-hairline pt-3.5">
			<button class={dangerButton} onclick={() => (planner.deleteEntry(id), onclose())}>
				<Icon name="trash" size={15} />Delete
			</button>
			<span class="ml-auto text-xs text-muted">
				{words} {words === 1 ? 'word' : 'words'} · saved as you type
			</span>
			<button class={primaryButton} onclick={onclose}>Done</button>
		</div>
	</div>
{/if}
