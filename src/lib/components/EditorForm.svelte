<script lang="ts">
	import type { Snippet } from 'svelte';
	import { startInField } from '#lib/keys.ts';
	import { dangerButton, iconButton, primaryButton, quietButton } from '#lib/ui.ts';
	import Icon from './Icon.svelte';

	let {
		title,
		submitLabel,
		onsubmit,
		oncancel,
		ondelete,
		children
	}: {
		title: string;
		submitLabel: string;
		onsubmit: () => void;
		oncancel: () => void;
		/** Left out for something new */
		ondelete?: () => void;
		children: Snippet;
	} = $props();
</script>

<!-- data-editor: Modal ignores clicks outside while this form is open. -->
<form
	data-editor
	class="flex min-h-full flex-col gap-4.5 p-4.5"
	onsubmit={(e) => {
		e.preventDefault();
		onsubmit();
	}}
	novalidate
	{@attach startInField}
>
	<div class="flex items-center justify-between">
		<h3 class="text-base font-semibold">{title}</h3>
		<button type="button" class={iconButton} aria-label="Close form" onclick={oncancel}>
			<Icon name="close" size={17} />
		</button>
	</div>

	{@render children()}

	<div class="mt-auto flex items-center gap-2 pt-2">
		{#if ondelete}
			<button type="button" class="{dangerButton} mr-auto" onclick={ondelete}>
				<Icon name="trash" size={15} />Delete
			</button>
		{/if}
		<button type="button" class="{quietButton} ml-auto" onclick={oncancel}>Cancel</button>
		<button class={primaryButton}>{submitLabel}</button>
	</div>
</form>
