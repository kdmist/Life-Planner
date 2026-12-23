// Class lists used by more than one form or toolbar.

export const field =
	'h-9.5 w-full rounded-lg border border-line bg-canvas px-3 text-[13px] text-ink placeholder:text-muted';

export const fieldLabel = 'mb-1.5 block text-xs text-soft';

export const primaryButton =
	'flex h-9 items-center gap-2 rounded-lg bg-[#5b48e0] px-3.5 text-[13px] font-medium text-white hover:bg-[#6b57f0]';

export const quietButton =
	'h-9 rounded-lg px-3 text-[13px] text-soft hover:bg-white/8 hover:text-white';

export const dangerButton =
	'flex h-9 items-center gap-2 rounded-lg px-2.5 text-[13px] text-[#ff8095] hover:bg-red/15';

export const iconButton =
	'grid size-9 shrink-0 place-items-center rounded-lg text-soft hover:bg-white/8 hover:text-white';

export const searchField =
	'flex h-9 min-w-0 items-center gap-2 rounded-lg border border-line bg-canvas px-3 text-muted focus-within:border-purple';

/** A small choice in a form; add `picked` to the chosen one. */
export const pill =
	'flex cursor-pointer items-center gap-2 rounded-lg border border-line px-2.5 py-1.5 text-[12.5px] text-soft hover:text-white has-focus-visible:outline-2 has-focus-visible:outline-purple';

export const picked = 'border-purple/60 bg-purple/20 text-white';

export const textButton =
	'rounded-md px-2 py-1 text-xs text-[#a9a4e8] hover:bg-white/5 hover:text-white';
