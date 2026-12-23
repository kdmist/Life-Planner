<script lang="ts">
	import { hue } from '#lib/hue.ts';
	import { dateKey, relativeDay } from '#lib/dates.ts';
	import type { Note } from '#lib/planner.ts';
	import { planner } from '#lib/store.svelte.ts';
	import PinButton from './PinButton.svelte';

	let { note, active, onopen }: { note: Note; active: boolean; onopen: () => void } = $props();
</script>

<li
	class={[
		'relative flex min-h-30 rounded-xl border',
		note.hue
			? 'bg-[color-mix(in_oklab,var(--c)_16%,var(--color-raised))]'
			: 'bg-raised',
		active
			? 'border-purple ring-1 ring-purple'
			: note.hue
				? 'border-(--c)/40 hover:border-(--c)/75'
				: 'border-line hover:border-dim'
	]}
	style={note.hue && hue(note.hue)}
>
	<button class="flex min-w-0 flex-1 flex-col rounded-xl p-4 text-left" onclick={onopen}>
		{#if note.title.trim()}
			<span class="mb-1.5 pr-7 text-sm font-semibold wrap-anywhere">{note.title}</span>
		{/if}
		<span
			class={[
				'line-clamp-6 text-[13px] leading-relaxed wrap-anywhere whitespace-pre-line text-soft',
				!note.title.trim() && 'pr-7'
			]}>{note.text || (note.title.trim() ? '' : 'New note')}</span
		>
		<span class="mt-auto pt-3 text-[11px] text-muted">
			{relativeDay(dateKey(new Date(note.updated)), planner.today)}
		</span>
	</button>
	<div class="absolute top-2 right-2"><PinButton id={note.id} /></div>
</li>
