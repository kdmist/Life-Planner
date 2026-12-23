<script lang="ts">
	import { openSection, type Section } from '#lib/open.ts';
	import Icon from './Icon.svelte';

	let {
		section,
		label,
		hideLabel = false,
		date
	}: {
		section: Section;
		label: string;
		/** Show only the arrow */
		hideLabel?: boolean;
		date?: string;
	} = $props();
</script>

<a
	href="/{section}"
	class="flex items-center gap-1.5 rounded-md px-1.5 py-1 text-xs text-[#a9a4e8] hover:bg-white/5 hover:text-white"
	title={hideLabel ? label : undefined}
	onclick={(e) => openSection(e, section, { date })}
>
	<span class={hideLabel ? 'sr-only' : ''}>{label}</span>
	<Icon name="open" size={15} />
</a>
