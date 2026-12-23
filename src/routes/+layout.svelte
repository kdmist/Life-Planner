<script lang="ts">
	import '@fontsource-variable/inter';
	import '@fontsource/caveat/600.css';
	import '../app.css';
	import { onMount, type Component } from 'svelte';
	import { page } from '$app/state';
	import CalendarView from '#lib/components/calendar/CalendarView.svelte';
	import FocusView from '#lib/components/focus/FocusView.svelte';
	import GoalsView from '#lib/components/goals/GoalsView.svelte';
	import HabitsView from '#lib/components/habits/HabitsView.svelte';
	import JournalView from '#lib/components/journal/JournalView.svelte';
	import Modal from '#lib/components/Modal.svelte';
	import NotesView from '#lib/components/notes/NotesView.svelte';
	import SettingsView from '#lib/components/settings/SettingsView.svelte';
	import TasksView from '#lib/components/tasks/TasksView.svelte';
	import type { Section } from '#lib/open.ts';
	import { sync } from '#lib/sync.svelte.ts';

	let { children } = $props();

	type ViewProps = { date?: string; item?: string; onclose?: () => void };
	const views: Record<Section, { label: string; View: Component<ViewProps> }> = {
		calendar: { label: 'Calendar', View: CalendarView },
		tasks: { label: 'Tasks', View: TasksView },
		habits: { label: 'Habits', View: HabitsView },
		goals: { label: 'Goals', View: GoalsView },
		journal: { label: 'Journal', View: JournalView },
		notes: { label: 'Notes', View: NotesView },
		focus: { label: 'Focus', View: FocusView },
		settings: { label: 'Settings', View: SettingsView }
	};

	const onclose = () => history.back();

	onMount(() => sync.start());
</script>

{@render children()}

{#if page.state.section}
	{const { label, View } = $derived(views[page.state.section])}
	<Modal {label} {onclose}>
		<View date={page.state.date} item={page.state.item} {onclose} />
	</Modal>
{/if}
