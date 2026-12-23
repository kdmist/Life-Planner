<script lang="ts">
	import type { ClassValue } from 'svelte/elements';
	import Icon from './Icon.svelte';

	let {
		label,
		onclick,
		class: extra
	}: { label: string; onclick: () => void; class?: ClassValue } = $props();
</script>

<!-- Large enough for a thumb on small screens -->
<button
	type="button"
	class={[
		'grid size-11 shrink-0 place-items-center rounded-full bg-white/8 text-ink hover:bg-white/15 hover:text-white md:size-9',
		extra
	]}
	aria-label={label}
	title={label}
	{onclick}
>
	<Icon name="close" size={20} stroke={2.2} />
</button>
