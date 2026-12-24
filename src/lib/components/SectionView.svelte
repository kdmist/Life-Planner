<script lang="ts">
	import type { Snippet } from 'svelte';
	import type { IconName } from '#lib/icons.ts';
	import { draft } from '#lib/draft.ts';
	import { isShortcut } from '#lib/keys.ts';
	import CloseButton from './CloseButton.svelte';
	import Icon from './Icon.svelte';
	import Toast from './Toast.svelte';

	let {
		title,
		icon,
		controls,
		top,
		aside,
		asideFirst = false,
		asideClass = '@4xl:w-82',
		mainClass = 'pb-20',
		editing = false,
		back,
		oncreate,
		onclose,
		children
	}: {
		title: string;
		icon: IconName;
		/** Goes next to the title */
		controls?: Snippet;
		/** A strip under the header, above both the main part and the panel */
		top?: Snippet;
		/** Panel on the right; below the main part, or above it with asideFirst, when there is no room */
		aside?: Snippet;
		asideFirst?: boolean;
		asideClass?: string;
		mainClass?: string;
		/** The panel shows an open item: without room next to the main part it covers it */
		editing?: boolean;
		/** What Escape does before it closes the window */
		back?: () => void;
		/** What N does */
		oncreate?: () => void;
		/** Shows a close button when the section is in a window */
		onclose?: () => void;
		children: Snippet;
	} = $props();

	function onkeydown(e: KeyboardEvent) {
		if (e.defaultPrevented) return;
		if (e.key === 'Escape' && back) {
			e.preventDefault();
			draft.leave(back);
		} else if (e.key === 'n' && oncreate && !editing && isShortcut(e)) {
			e.preventDefault();
			oncreate();
		}
	}
</script>

<svelte:window {onkeydown} />

{#snippet panel()}
	{#if aside}
		<aside
			class={[
				'border-line @4xl:shrink-0 @4xl:overflow-y-auto @4xl:border-l',
				!asideFirst && 'border-t @4xl:border-t-0',
				asideClass
			]}
		>
			{#if editing}
				<div
					class="absolute inset-0 z-30 flex flex-col overflow-y-auto bg-panel *:shrink-0 *:grow @4xl:static @4xl:min-h-full"
				>
					{@render aside()}
				</div>
			{:else}
				{@render aside()}
			{/if}
		</aside>
	{/if}
{/snippet}

<section class="@container relative flex h-full flex-col bg-panel" aria-label={title}>
	<!-- data-grab: on a phone Modal can be pulled down by this. -->
	<div
		data-grab={onclose && ''}
		class={[
			'flex flex-wrap items-center gap-x-3 gap-y-2.5 border-b border-line px-4.5 py-3 @4xl:min-h-15.25',
			onclose && 'max-md:touch-none max-md:pt-1'
		]}
	>
		<span class="text-accent"><Icon name={icon} size={22} /></span>
		<h2 class="mr-auto text-lg font-semibold @4xl:mr-3">{title}</h2>
		{#if onclose}
			<CloseButton
				class={['max-md:-mr-1.5 @4xl:order-last', !controls && '@4xl:ml-auto']}
				label="Close {title.toLowerCase()}"
				onclick={onclose}
			/>
		{/if}
		{@render controls?.()}
	</div>

	{@render top?.()}

	<div
		class={[
			'min-h-0 flex-1 overflow-y-auto @4xl:flex @4xl:overflow-hidden',
			asideFirst && '@4xl:flex-row-reverse'
		]}
	>
		{#if asideFirst}{@render panel()}{/if}
		<div class="min-w-0 @4xl:flex-1 @4xl:overflow-y-auto {mainClass}">{@render children()}</div>
		{#if !asideFirst}{@render panel()}{/if}
	</div>

	<Toast />
</section>
