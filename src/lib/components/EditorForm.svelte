<script lang="ts">
	import type { Snippet } from 'svelte';
	import { draft } from '#lib/draft.ts';
	import { startInField } from '#lib/keys.ts';
	import { dangerButton, primaryButton, quietButton } from '#lib/ui.ts';
	import CloseButton from './CloseButton.svelte';
	import Icon from './Icon.svelte';
	import Confirm from './settings/Confirm.svelte';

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

	let form = $state<HTMLFormElement>();
	/** What to do once the person agrees to lose what they typed */
	let asking = $state<(() => void) | null>(null);

	/** Every field's value in one string, to tell whether anything was changed. */
	const fields = () =>
		[...(form?.querySelectorAll<HTMLInputElement>('input, textarea, select') ?? [])]
			.map((el) => (el.type === 'checkbox' || el.type === 'radio' ? `${el.name}=${el.checked}` : el.value))
			.join('\0');
	let initial = '';
	const remember = (el: HTMLFormElement) => {
		form = el;
		initial = fields();
		startInField(el);
	};
	const dirty = () => fields() !== initial;

	/** Leaves the form, asking first when something typed would be lost. */
	function leave(then: () => void) {
		if (dirty()) asking = then;
		else then();
	}

	$effect(() => draft.register({ dirty, leave }));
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
	{@attach remember}
>
	<div class="flex items-center justify-between">
		<h3 class="text-base font-semibold">{title}</h3>
		<CloseButton class="max-md:-mr-1.5" label="Close form" onclick={() => leave(oncancel)} />
	</div>

	{@render children()}

	{#if asking}
		<Confirm
			text="Throw away what you typed here?"
			yes="Throw it away"
			no="Keep editing"
			onyes={() => {
				const then = asking;
				asking = null;
				then?.();
			}}
			oncancel={() => (asking = null)}
		/>
	{/if}

	<div class="mt-auto flex items-center gap-2 pt-2">
		{#if ondelete}
			<button type="button" class="{dangerButton} mr-auto" onclick={ondelete}>
				<Icon name="trash" size={15} />Delete
			</button>
		{/if}
		<button type="button" class="{quietButton} ml-auto" onclick={() => leave(oncancel)}>Cancel</button>
		<button class={primaryButton}>{submitLabel}</button>
	</div>
</form>
