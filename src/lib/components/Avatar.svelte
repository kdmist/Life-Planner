<script lang="ts">
	import { hue } from '#lib/hue.ts';
	import { planner } from '#lib/store.svelte.ts';
	import Icon from './Icon.svelte';

	/** `class` sets the size of the circle and the letters. */
	let { class: size }: { class: string } = $props();

	const settings = $derived(planner.data.settings);
	const initials = $derived(
		settings.name
			.trim()
			.split(/\s+/)
			.slice(0, 2)
			.map((word) => [...word][0] ?? '')
			.join('')
			.toUpperCase()
	);
</script>

{#if settings.photo}
	<img src={settings.photo} alt="" class="shrink-0 rounded-full object-cover {size}" />
{:else}
	<span
		class={[
			'grid shrink-0 place-items-center rounded-full font-semibold',
			settings.avatar ? 'bg-(--c) text-white' : 'bg-[#d9d2e6] text-[#2a2340]',
			size
		]}
		style={settings.avatar && hue(settings.avatar)}
	>
		{#if initials}{initials}{:else}<Icon name="user" size={17} />{/if}
	</span>
{/if}
