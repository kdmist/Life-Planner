<script lang="ts">
	import { searchField } from '#lib/ui.ts';
	import Icon from './Icon.svelte';

	let {
		label,
		value = $bindable(),
		input = $bindable()
	}: { label: string; value: string; input?: HTMLInputElement } = $props();
</script>

<div class="{searchField} flex-1 @4xl:w-56 @4xl:flex-none" role="search">
	<Icon name="search" size={14} />
	<input
		bind:this={input}
		bind:value
		type="search"
		class="min-w-0 flex-1 text-[13px] text-ink outline-none placeholder:text-muted"
		placeholder={label}
		aria-label={label}
	/>
</div>
