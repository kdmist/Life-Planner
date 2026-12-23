<script lang="ts">
	import type { Snippet } from 'svelte';
	import Icon from './Icon.svelte';

	let {
		checked,
		onchange,
		label,
		children
	}: {
		checked: boolean;
		onchange: () => void;
		/** For a box without visible text */
		label?: string;
		children?: Snippet;
	} = $props();
</script>

<label class="flex min-w-0 cursor-pointer items-center gap-3 py-2.5">
	<input type="checkbox" class="peer sr-only" aria-label={label} {checked} {onchange} />
	<span
		class="grid size-4.5 shrink-0 place-items-center rounded-[5px] border-[1.5px] border-dim text-transparent peer-checked:border-blue peer-checked:bg-blue peer-checked:text-white peer-focus-visible:outline-2 peer-focus-visible:outline-offset-2 peer-focus-visible:outline-purple"
	>
		<Icon name="check" size={13} stroke={3} />
	</span>
	{#if children}
		<span class="wrap-anywhere peer-checked:text-muted peer-checked:line-through">
			{@render children()}
		</span>
	{/if}
</label>
