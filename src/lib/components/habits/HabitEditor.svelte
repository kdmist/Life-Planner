<script lang="ts">
	import EditorForm from '../EditorForm.svelte';
	import HuePicker from '../HuePicker.svelte';
	import IconPicker from '../IconPicker.svelte';
	import { formatDay, weekdays } from '#lib/dates.ts';
	import { percent, streaks, tally } from '#lib/habits.ts';
	import type { IconName } from '#lib/icons.ts';
	import { everyDay, type Habit, type HabitDraft } from '#lib/planner.ts';
	import { planner } from '#lib/store.svelte.ts';
	import { field, fieldLabel, picked, pill } from '#lib/ui.ts';

	let {
		habit,
		days: month,
		onsave,
		ondelete,
		oncancel
	}: {
		/** Left out for a new habit */
		habit?: Habit;
		/** The days of the month on screen */
		days: string[];
		onsave: (draft: HabitDraft) => void;
		ondelete: () => void;
		oncancel: () => void;
	} = $props();

	const icons: IconName[] = [
		'dumbbell', 'bookOpen', 'lotus', 'droplet', 'ban', 'heart', 'leaf', 'moon',
		'sun', 'pencil', 'wallet', 'clock', 'target', 'home'
	];

	// The parent makes a new editor for each habit, so only the starting values matter.
	// svelte-ignore state_referenced_locally
	const start = habit;

	let name = $state(start?.name ?? '');
	let icon = $state<IconName>(start?.icon ?? 'leaf');
	let color = $state(start?.hue ?? 'green');
	let days = $state(start ? [...start.days] : [...everyDay]);
	let tried = $state(false);

	const week = $derived(
		weekdays(planner.weekStart).map((label, i) => ({ label, day: (i + planner.weekStart) % 7 }))
	);

	const stats = $derived.by(() => {
		if (!habit) return [];
		const { current, best } = streaks(habit, planner.today);
		const count = tally(habit, month, planner.today);
		return [
			{ label: 'In a row now', value: String(current) },
			{ label: 'Best so far', value: String(best) },
			{
				label: `In ${formatDay(month[0], { month: 'long' })}`,
				value: count.planned ? `${percent(count)}%` : '–'
			}
		];
	});

	function submit() {
		tried = true;
		if (!name.trim() || !days.length) return;
		onsave({ name: name.trim(), icon, hue: color, days });
	}
</script>

<EditorForm
	title={habit ? 'Edit habit' : 'New habit'}
	submitLabel={habit ? 'Save' : 'Add habit'}
	onsubmit={submit}
	{oncancel}
	ondelete={habit && ondelete}
>
	{#if habit}
		<dl class="grid grid-cols-3 gap-2 text-center">
			{#each stats as { label, value } (label)}
				<div class="flex flex-col-reverse rounded-lg border border-line bg-raised px-1 py-2.5">
					<dt class="text-[11px] text-muted">{label}</dt>
					<dd class="text-lg font-bold">{value}</dd>
				</div>
			{/each}
		</dl>
	{/if}

	<div>
		<label class={fieldLabel} for="habit-name">Name</label>
		<input
			id="habit-name"
			data-autofocus
			class={field}
			bind:value={name}
			placeholder="What do you want to keep doing?"
			maxlength="40"
			autocomplete="off"
		/>
		{#if tried && !name.trim()}
			<p class="mt-1.5 text-xs text-[#ff8095]" role="alert">Give the habit a name.</p>
		{/if}
	</div>

	<fieldset>
		<legend class={fieldLabel}>On</legend>
		<div class="grid grid-cols-7 gap-1">
			{#each week as { label, day } (day)}
				<label class={[pill, 'justify-center px-0!', days.includes(day) && picked]}>
					<input type="checkbox" class="sr-only" value={day} bind:group={days} aria-label={label} />
					{label.slice(0, 2)}
				</label>
			{/each}
		</div>
		{#if tried && !days.length}
			<p class="mt-1.5 text-xs text-[#ff8095]" role="alert">Pick at least one day.</p>
		{/if}
	</fieldset>

	<IconPicker options={icons} bind:value={icon} />
	<HuePicker bind:value={color} />
</EditorForm>
