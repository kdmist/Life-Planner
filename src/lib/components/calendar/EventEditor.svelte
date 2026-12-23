<script lang="ts">
	import EditorForm from '../EditorForm.svelte';
	import HuePicker from '../HuePicker.svelte';
	import Segmented from '../Segmented.svelte';
	import { formatDay, fromTimeInput, toTimeInput } from '#lib/dates.ts';
	import type { EventDraft, Repeat, Scope } from '#lib/events.ts';
	import { field, fieldLabel } from '#lib/ui.ts';

	let {
		initial,
		isNew,
		onsave,
		ondelete,
		oncancel
	}: {
		initial: EventDraft;
		isNew: boolean;
		onsave: (draft: EventDraft, scope: Scope) => void;
		ondelete: (scope: Scope) => void;
		oncancel: () => void;
	} = $props();

	// The parent makes a new editor for each event, so only the starting values matter.
	// svelte-ignore state_referenced_locally
	const start = initial;
	// svelte-ignore state_referenced_locally
	const wasRepeating = !isNew && start.repeat !== 'none';

	let title = $state(start.title);
	let date = $state(start.date);
	let allDay = $state(start.start === null);
	let from = $state(toTimeInput(start.start ?? 540));
	let to = $state(toTimeInput(start.end ?? 600));
	let repeat = $state<Repeat>(start.repeat);
	let until = $state(start.until ?? '');
	let color = $state(start.hue);
	let notes = $state(start.notes ?? '');
	let scope = $state<Scope>('one');
	let tried = $state(false);

	const startMinute = $derived(fromTimeInput(from));
	// Midnight as an end time means the end of this day.
	const endMinute = $derived(fromTimeInput(to) || 1440);
	const single = $derived(wasRepeating && scope === 'one');

	const errors = $derived({
		title: title.trim() ? '' : 'Give the event a name.',
		date: date ? '' : 'Pick a day.',
		time:
			allDay || (from && to && endMinute > startMinute) ? '' : 'The end must be after the start.',
		until: !single && repeat !== 'none' && until && until < date ? 'Must be after the first day.' : ''
	});

	function changeStart(value: string) {
		// Moving the start keeps the length of the event.
		const length = endMinute - startMinute;
		from = value;
		if (value && length > 0) to = toTimeInput(Math.min(1440, fromTimeInput(value) + length));
	}

	function submit() {
		tried = true;
		if (Object.values(errors).some(Boolean)) return;
		onsave(
			{
				title: title.trim(),
				date,
				start: allDay ? null : startMinute,
				end: allDay ? null : endMinute,
				hue: color,
				repeat,
				until: (repeat !== 'none' && until) || undefined,
				notes: notes.trim() || undefined
			},
			scope
		);
	}
</script>

{#snippet error(message: string)}
	{#if tried && message}<p class="mt-1.5 text-xs text-[#ff8095]" role="alert">{message}</p>{/if}
{/snippet}

<EditorForm
	title={isNew ? 'New event' : 'Edit event'}
	submitLabel={isNew ? 'Add event' : 'Save'}
	onsubmit={submit}
	{oncancel}
	ondelete={isNew ? undefined : () => ondelete(scope)}
>
	{#if wasRepeating}
		<Segmented
			legend="This event repeats. Change"
			options={[
				{ value: 'one', label: `Only ${formatDay(start.date, { day: 'numeric', month: 'short' })}` },
				{ value: 'all', label: 'All of them' }
			]}
			bind:value={scope}
		/>
	{/if}

	<div>
		<label class={fieldLabel} for="event-title">Name</label>
		<input
			id="event-title"
			data-autofocus
			class={field}
			bind:value={title}
			placeholder="What is happening?"
			maxlength="80"
			autocomplete="off"
		/>
		{@render error(errors.title)}
	</div>

	<div>
		<label class={fieldLabel} for="event-date">Day</label>
		<input id="event-date" type="date" class={field} bind:value={date} />
		{@render error(errors.date)}
	</div>

	<label class="flex cursor-pointer items-center justify-between text-[13px]">
		All day
		<input type="checkbox" class="peer sr-only" bind:checked={allDay} />
		<span
			class="h-5.5 w-10 rounded-full bg-dim p-0.5 transition after:block after:size-4.5 after:rounded-full after:bg-white after:transition peer-checked:bg-purple peer-checked:after:translate-x-4.5 peer-focus-visible:outline-2 peer-focus-visible:outline-offset-2 peer-focus-visible:outline-purple"
		></span>
	</label>

	{#if !allDay}
		<div>
			<div class="grid grid-cols-2 gap-3">
				<div>
					<label class={fieldLabel} for="event-from">Starts</label>
					<input
						id="event-from"
						type="time"
						class={field}
						bind:value={() => from, changeStart}
					/>
				</div>
				<div>
					<label class={fieldLabel} for="event-to">Ends</label>
					<input id="event-to" type="time" class={field} bind:value={to} />
				</div>
			</div>
			{@render error(errors.time)}
		</div>
	{/if}

	{#if !single}
		<div>
			<div class="grid grid-cols-2 gap-3">
				<div class={repeat === 'none' ? 'col-span-2' : ''}>
					<label class={fieldLabel} for="event-repeat">Repeats</label>
					<select id="event-repeat" class={field} bind:value={repeat}>
						<option value="none">Does not repeat</option>
						<option value="daily">Every day</option>
						<option value="weekly">Every week</option>
						<option value="monthly">Every month</option>
					</select>
				</div>
				{#if repeat !== 'none'}
					<div>
						<label class={fieldLabel} for="event-until">Last day (optional)</label>
						<input id="event-until" type="date" class={field} min={date} bind:value={until} />
					</div>
				{/if}
			</div>
			{@render error(errors.until)}
		</div>
	{/if}

	<HuePicker bind:value={color} />

	<div>
		<label class={fieldLabel} for="event-notes">Notes</label>
		<textarea
			id="event-notes"
			class="{field} h-20 resize-none py-2"
			bind:value={notes}
			placeholder="Optional"
			maxlength="500"
		></textarea>
	</div>
</EditorForm>
