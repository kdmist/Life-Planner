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

	/** A half-filled form is not thrown away by a click outside or a swipe. */
	const filling = () => !!dialog?.querySelector('form[data-editor]');

	// On small screens the window is a sheet that can be pulled down by its top.
	const SWIPE = 110;
	let start = $state<number>();
	let pulled = $state(0);

	function grab(e: PointerEvent) {
		const target = e.target as Element;
		if (
			!e.isPrimary ||
			!target.closest('[data-grab]') ||
			target.closest('button, a, input, label') ||
			matchMedia('(min-width: 48rem)').matches ||
			filling()
		)
			return;
		start = e.clientY;
		dialog?.setPointerCapture(e.pointerId);
	}

	function release(cancelled = false) {
		if (start === undefined) return;
		start = undefined;
		if (pulled < SWIPE || cancelled) pulled = 0;
		else onclose();
	}
</script>

<dialog
	bind:this={dialog}
	class={[
		'mx-0 mt-auto mb-0 h-[95dvh] max-h-none w-dvw max-w-none overflow-hidden rounded-t-2xl border-t border-line bg-panel text-ink outline-none backdrop:bg-black/70 backdrop:backdrop-blur-xs motion-safe:starting:translate-y-full motion-safe:starting:opacity-0 md:m-auto md:h-[92dvh] md:w-[min(1280px,95vw)] md:rounded-2xl md:border md:shadow-2xl md:shadow-black md:motion-safe:starting:translate-y-3',
		start === undefined && 'transition duration-200'
	]}
	style:translate={pulled ? `0 ${pulled}px` : undefined}
	tabindex="-1"
	aria-label={label}
	oncancel={(e) => {
		e.preventDefault();
		onclose();
	}}
	onpointerdown={(e) => {
		if (e.target === dialog && !filling()) onclose();
		else grab(e);
	}}
	onpointermove={(e) => {
		if (start !== undefined) pulled = Math.max(0, e.clientY - start);
	}}
	onpointerup={() => release()}
	onpointercancel={() => release(true)}
>
	<div class="flex h-full flex-col">
		<div data-grab class="flex h-5 shrink-0 touch-none items-end justify-center md:hidden">
			<span class="mb-1 h-1 w-10 rounded-full bg-white/25"></span>
		</div>
		<div class="min-h-0 flex-1">{@render children()}</div>
	</div>
</dialog>
