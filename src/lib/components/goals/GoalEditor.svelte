<script lang="ts">
	import EditorForm from '../EditorForm.svelte';
	import HuePicker from '../HuePicker.svelte';
	import Icon from '../Icon.svelte';
	import IconPicker from '../IconPicker.svelte';
	import type { IconName } from '#lib/icons.ts';
	import type { Goal, GoalDraft } from '#lib/planner.ts';
	import { newId } from '#lib/store.svelte.ts';
	import { field, fieldLabel, iconButton } from '#lib/ui.ts';

	let {
		goal,
		onsave,
		ondelete,
		oncancel
	}: {
		/** Left out for a new goal */
		goal?: Goal;
		onsave: (draft: GoalDraft) => void;
		ondelete: () => void;
		oncancel: () => void;
	} = $props();

	const icons: IconName[] = [
		'user', 'heart', 'wallet', 'gem', 'home', 'bookOpen', 'rocket', 'dumbbell', 'leaf', 'pencil', 'flag', 'target'
	];

	// The parent makes a new editor for each goal, so only the starting values matter.
	// svelte-ignore state_referenced_locally
	const start = goal;

	let title = $state(start?.title ?? '');
	let sub = $state(start?.sub ?? '');
	let due = $state(start?.due ?? '');
	let icon = $state<IconName>(start?.icon ?? 'target');
	let color = $state(start?.hue ?? 'purple');
	let milestones = $state(start?.milestones.map((m) => ({ ...m })) ?? []);
	let tried = $state(false);

	function submit() {
		tried = true;
		if (!title.trim()) return;
		onsave({
			title: title.trim(),
			sub: sub.trim(),
			due: due || undefined,
			icon,
			hue: color,
			milestones: milestones
				.map((m) => ({ ...m, text: m.text.trim() }))
				.filter((m) => m.text)
		});
	}
</script>

<EditorForm
	title={goal ? 'Edit goal' : 'New goal'}
	submitLabel={goal ? 'Save' : 'Add goal'}
	onsubmit={submit}
	{oncancel}
	ondelete={goal && ondelete}
>
	<div>
		<label class={fieldLabel} for="goal-title">Goal</label>
		<input
			id="goal-title"
			data-autofocus
			class={field}
			bind:value={title}
			placeholder="What do you want to reach?"
			maxlength="60"
			autocomplete="off"
		/>
		{#if tried && !title.trim()}
			<p class="mt-1.5 text-xs text-[#ff8095]" role="alert">Give the goal a name.</p>
		{/if}
	</div>

	<div>
		<label class={fieldLabel} for="goal-sub">In one line</label>
		<input
			id="goal-sub"
			class={field}
			bind:value={sub}
			placeholder="Optional"
			maxlength="80"
			autocomplete="off"
		/>
	</div>

	<div>
		<label class={fieldLabel} for="goal-due">Reach it by</label>
		<input id="goal-due" type="date" class={field} bind:value={due} />
	</div>

	<fieldset>
		<legend class={fieldLabel}>Milestones</legend>
		<ul class="space-y-1.5">
			{#each milestones as milestone, i (milestone.id)}
				<li class="flex items-center gap-1">
					<input
						class={field}
						bind:value={milestone.text}
						aria-label="Milestone {i + 1}"
						maxlength="60"
						autocomplete="off"
					/>
					<button
						type="button"
						class={iconButton}
						aria-label="Remove milestone {i + 1}"
						onclick={() => milestones.splice(i, 1)}
					>
						<Icon name="trash" size={15} />
					</button>
				</li>
			{/each}
		</ul>
		<button
			type="button"
			class="flex h-9 items-center gap-2.5 rounded-md pr-2.5 pl-0.5 text-[13px] text-[#a9a4e8] hover:text-white"
			onclick={() => milestones.push({ id: newId(), text: '', done: false })}
		>
			<Icon name="plus" size={14} />Add milestone
		</button>
	</fieldset>

	<IconPicker options={icons} bind:value={icon} />
	<HuePicker bind:value={color} />
</EditorForm>
