/** Whether a key press may be a shortcut: not while typing, and not with Ctrl and the like. */
export const isShortcut = (e: KeyboardEvent) =>
	!(e.metaKey || e.ctrlKey || e.altKey) &&
	!(e.target instanceof Element && e.target.closest('input, textarea, select'));

/** Attachment for a form: starts in the field marked with data-autofocus. */
export const startInField = (form: HTMLElement) =>
	form.querySelector<HTMLElement>('[data-autofocus]')?.focus({ preventScroll: true });
