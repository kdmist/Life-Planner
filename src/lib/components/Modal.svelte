<script lang="ts">
	import type { Snippet } from 'svelte';

	let {
		label,
		onclose,
		children
	}: {
		label: string;
		onclose: () => void;
		children: Snippet;
	} = $props();

	let dialog = $state<HTMLDialogElement>();

	$effect(() => {
		const el = dialog;
		const opener = document.activeElement;
		if (!el) return;
		el.showModal();
		// Start in a form that is already open, otherwise on the window itself.
		(el.querySelector<HTMLElement>('[data-autofocus]') ?? el).focus({ preventScroll: true });
		return () => {
			el.close();
			if (opener instanceof HTMLElement) opener.focus({ preventScroll: true });
		};
	});
</script>

<dialog
	bind:this={dialog}
	class="m-auto h-dvh max-h-none w-dvw max-w-none overflow-hidden border-line bg-panel text-ink transition duration-200 outline-none backdrop:bg-black/70 backdrop:backdrop-blur-xs motion-safe:starting:translate-y-3 motion-safe:starting:opacity-0 md:h-[92dvh] md:w-[min(1280px,95vw)] md:rounded-2xl md:border md:shadow-2xl md:shadow-black"
	tabindex="-1"
	aria-label={label}
	oncancel={(e) => {
		e.preventDefault();
		onclose();
	}}
	onpointerdown={(e) => {
		// A half-filled form is not thrown away by a click outside.
		if (e.target === dialog && !dialog.querySelector('form[data-editor]')) onclose();
	}}
>
	{@render children()}
</dialog>
