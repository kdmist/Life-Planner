<script lang="ts">
	import type { Snippet } from 'svelte';
	import type { IconName } from '#lib/icons.ts';
	import Icon from './Icon.svelte';

	let {
		title,
		icon,
		iconClass = '',
		id,
		class: className = '',
		actions,
		footer,
		children
	}: {
		title: string;
		icon: IconName;
		iconClass?: string;
		id?: string;
		class?: string;
		actions?: Snippet;
		footer?: Snippet;
		children: Snippet;
	} = $props();

	const headingId = $props.id();
</script>

<section
	{id}
	class="rounded-xl border border-line bg-linear-to-b from-raised to-panel p-4.5 {className}"
	aria-labelledby={headingId}
>
	<div class="mb-4 flex min-h-7 flex-wrap items-center gap-2.5">
		<span class={iconClass}><Icon name={icon} size={21} /></span>
		<h2 id={headingId} class="mr-auto text-[15px] font-semibold">{title}</h2>
		{@render actions?.()}
	</div>
	{@render children()}
	{#if footer}<div class="-mr-1.5 -mb-2 flex justify-end pt-2.5">{@render footer()}</div>{/if}
</section>
