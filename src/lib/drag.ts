/**
 * Mouse and pen dragging. Touch is left alone, because there a drag means scrolling.
 * `end` gets false when the drag was cancelled with Escape.
 */
export function startDrag(
	e: PointerEvent,
	{ move, end }: { move: (e: PointerEvent) => void; end: (commit: boolean) => void }
) {
	if (e.button !== 0 || e.pointerType === 'touch') return;
	const { clientX, clientY } = e;
	const controller = new AbortController();
	const options = { signal: controller.signal, capture: true };
	let moved = false;

	const finish = (commit: boolean) => {
		controller.abort();
		if (!moved) return;
		// The browser still fires a click after the drop: it must not open or add anything.
		const swallow = (click: MouseEvent) => {
			click.preventDefault();
			click.stopPropagation();
		};
		window.addEventListener('click', swallow, { capture: true, once: true });
		setTimeout(() => window.removeEventListener('click', swallow, true));
		end(commit);
	};

	window.addEventListener(
		'pointermove',
		(ev) => {
			if (!moved && Math.hypot(ev.clientX - clientX, ev.clientY - clientY) < 5) return;
			moved = true;
			move(ev);
		},
		options
	);
	window.addEventListener('pointerup', () => finish(true), options);
	window.addEventListener('pointercancel', () => finish(false), options);
	window.addEventListener(
		'keydown',
		(ev) => {
			if (ev.key !== 'Escape' || !moved) return;
			ev.preventDefault();
			ev.stopPropagation();
			finish(false);
		},
		options
	);
}
