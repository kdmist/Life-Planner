import { goto } from '$app/navigation';

export type Section = NonNullable<App.PageState['section']>;

/**
 * Click handler for links to a section's page. A plain click opens the section in a
 * window over the current page; opening it in a new tab still goes to the full page.
 */
export function openSection(
	e: MouseEvent,
	section: Section,
	/** What to show first, such as a day or a task */
	target: Omit<App.PageState, 'section'> = {}
) {
	if (e.button || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
	e.preventDefault();
	goto(`/${section}`, { shallow: true, state: { section, ...target } });
}
