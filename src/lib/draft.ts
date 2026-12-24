// Forms register here while they are open, so that whatever would close one, such as Escape,
// a tab or another item, can first ask whether to throw away what was typed.

type OpenForm = {
	dirty: () => boolean;
	/** Runs `then` now, or once the person agrees to lose what they typed */
	leave: (then: () => void) => void;
};

let current: OpenForm | null = null;

export const draft = {
	/** Returns the function that takes the form out again. */
	register(form: OpenForm) {
		current = form;
		return () => {
			if (current === form) current = null;
		};
	},
	/** Runs `then` now, or after the person agrees to discard what they typed in an open form. */
	leave(then: () => void) {
		if (current) current.leave(then);
		else then();
	}
};
