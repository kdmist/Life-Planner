// Class lists used by more than one form or toolbar.

export const field =
	'h-9.5 w-full rounded-lg border border-line bg-canvas px-3 text-[13px] text-ink placeholder:text-muted';

export const fieldLabel = 'mb-1.5 block text-xs text-soft';

export const primaryButton =
	'flex h-9 items-center gap-2 rounded-lg bg-[#5b48e0] px-3.5 text-[13px] font-medium text-white hover:bg-[#6b57f0]';

export const quietButton =
	'h-9 rounded-lg px-3 text-[13px] text-soft hover:bg-over/8 hover:text-ink';

export const dangerButton =
	'flex h-9 items-center gap-2 rounded-lg px-2.5 text-[13px] text-danger hover:bg-red/15';

export const iconButton =
	'grid size-9 shrink-0 place-items-center rounded-lg text-soft hover:bg-over/8 hover:text-ink';

export const searchField =
	'flex h-9 min-w-0 items-center gap-2 rounded-lg border border-line bg-canvas px-3 text-muted focus-within:border-purple';

/** A small choice in a form; add `picked` to the chosen one. */
export const pill =
	'flex cursor-pointer items-center gap-2 rounded-lg border border-line px-2.5 py-1.5 text-[12.5px] text-soft hover:text-ink has-focus-visible:outline-2 has-focus-visible:outline-purple';

export const picked = 'border-purple/60 bg-purple/20 text-ink';

export const textButton =
	'rounded-md px-2 py-1 text-xs text-accent hover:bg-over/5 hover:text-ink';

/** The bar of tabs at the top of a section; buttons inside use `tab`. */
export const tabBar = 'flex rounded-[9px] border border-line bg-canvas p-[3px]';

export const tab =
	'flex-1 rounded-md px-3.5 py-1.5 text-[13px] whitespace-nowrap text-soft hover:text-ink aria-pressed:bg-[#4f3fd6] aria-pressed:text-white';

/** A small "add" line under a list */
export const addLine =
	'flex h-9 items-center gap-2.5 rounded-md pr-2.5 pl-0.5 text-[13px] text-accent hover:text-ink';

/** Validation message under a field */
export const fieldError = 'mt-1.5 text-xs text-danger';
