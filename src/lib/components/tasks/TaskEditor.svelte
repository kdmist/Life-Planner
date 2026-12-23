<script lang="ts">
	import EditorForm from '../EditorForm.svelte';
	import Icon from '../Icon.svelte';
	import Segmented from '../Segmented.svelte';
	import { addDays, startOfWeek } from '#lib/dates.ts';
	import { hue } from '#lib/hue.ts';
	import { hues, type Priority, type Tag, type TaskDraft } from '#lib/planner.ts';
	import { planner } from '#lib/store.svelte.ts';
	import { field, fieldLabel, picked, pill } from '#lib/ui.ts';

	let {
		initial,
		isNew,
		onsave,
		ondelete,
		oncancel
	}: {
		initial: TaskDraft;
		isNew: boolean;
		onsave: (draft: TaskDraft, newTag?: Tag) => void;
		ondelete: () => void;
		oncancel: () => void;
	} = $props();

	// The parent makes a new editor for each task, so only the starting values matter.
	// svelte-ignore state_referenced_locally
	const start = initial;

	let text = $state(start.text);
	let due = $state(start.due ?? '');
	let priority = $state<Priority | 0>(start.priority ?? 0);
	let tag = $state(start.tag);
	let notes = $state(start.notes ?? '');
	let addingTag = $state(false);
	let tagName = $state('');
	let tried = $state(false);

	const quickDays = $derived([
		{ label: 'Today', day: planner.today },
		{ label: 'Tomorrow', day: addDays(planner.today, 1) },
		{ label: 'Next Monday', day: addDays(startOfWeek(planner.today, 1), 7) },
		{ label: 'Some day', day: '' }
	]);

	function submit() {
		tried = true;
		if (!text.trim()) return;

		const typed = addingTag ? tagName.trim() : '';
		const { tags } = planner.data;
		const known = tags.find((t) => t.name.toLowerCase() === typed.toLowerCase());
		const newTag =
			typed && !known
				? {
						name: typed,
						hue: hues.find((h) => !tags.some((t) => t.hue === h)) ?? hues[tags.length % hues.length]
					}
				: undefined;

		onsave(
			{
				text: text.trim(),
				due: due || undefined,
				priority: priority || undefined,
				tag: newTag?.name ?? known?.name ?? tag,
				notes: notes.trim() || undefined
			},
			newTag
		);
	}

	const focusOnMount = (el: HTMLElement) => el.focus({ preventScroll: true });
</script>

<EditorForm
	title={isNew ? 'New task' : 'Edit task'}
	submitLabel={isNew ? 'Add task' : 'Save'}
	onsubmit={submit}
	{oncancel}
	ondelete={isNew ? undefined : ondelete}
>
	<div>
		<label class={fieldLabel} for="task-text">Task</label>
		<input
			id="task-text"
			data-autofocus
			class={field}
			bind:value={text}
			placeholder="What needs doing?"
			maxlength="120"
			autocomplete="off"
		/>
		{#if tried && !text.trim()}
			<p class="mt-1.5 text-xs text-[#ff8095]" role="alert">Give the task a name.</p>
		{/if}
	</div>

	<div>
		<label class={fieldLabel} for="task-due">Due</label>
		<input id="task-due" type="date" class={field} bind:value={due} />
		<div class="mt-2 flex flex-wrap gap-1.5">
			{#each quickDays as { label, day } (label)}
				<button
					type="button"
					class={[pill, due === day && picked]}
					aria-pressed={due === day}
					onclick={() => (due = day)}
				>
					{label}
				</button>
			{/each}
		</div>
	</div>

	<Segmented
		legend="Priority"
		options={[
			{ value: 0, label: 'None' },
			{ value: 1, label: 'Low' },
			{ value: 2, label: 'Medium' },
			{ value: 3, label: 'High' }
		]}
		bind:value={priority}
	/>

	<fieldset>
		<legend class={fieldLabel}>Tag</legend>
		<div class="flex flex-wrap gap-1.5">
			{#each planner.data.tags as t (t.name)}
				<label
					class={[
						pill,
						!addingTag && tag === t.name && picked
					]}
				>
					<input
						type="radio"
						class="sr-only"
						name="task-tag"
						checked={!addingTag && tag === t.name}
						onchange={() => {
							tag = t.name;
							addingTag = false;
						}}
					/>
					<span class="size-2 rounded-full bg-(--c)" style={hue(t.hue)}></span>
					{t.name}
				</label>
			{/each}
			{#if !addingTag}
				<button type="button" class={pill} onclick={() => (addingTag = true)}>
					<Icon name="plus" size={12} />New tag
				</button>
			{/if}
		</div>
		{#if addingTag}
			<input
				class="{field} mt-2"
				bind:value={tagName}
				aria-label="Name of the new tag"
				placeholder="Name of the new tag"
				maxlength="20"
				autocomplete="off"
				{@attach focusOnMount}
			/>
		{/if}
	</fieldset>

	<div>
		<label class={fieldLabel} for="task-notes">Notes</label>
		<textarea
			id="task-notes"
			class="{field} h-24 resize-none py-2"
			bind:value={notes}
			placeholder="Optional"
			maxlength="1000"
		></textarea>
	</div>
</EditorForm>
