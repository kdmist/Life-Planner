<script lang="ts">
	import EditorForm from '../EditorForm.svelte';
	import HuePicker from '../HuePicker.svelte';
	import Icon from '../Icon.svelte';
	import Segmented from '../Segmented.svelte';
	import { studyStatuses, type Study, type StudyDraft, type StudyStatus } from '#lib/planner.ts';
	import { newId } from '#lib/store.svelte.ts';
	import { addLine, field, fieldError, fieldLabel, iconButton } from '#lib/ui.ts';

	let {
		study,
		onsave,
		ondelete,
		oncancel
	}: {
		/** Left out for a new area */
		study?: Study;
		onsave: (draft: StudyDraft) => void;
		ondelete: () => void;
		oncancel: () => void;
	} = $props();

	// The parent makes a new editor for each area, so only the starting values matter.
	// svelte-ignore state_referenced_locally
	const start = study;

	let area = $state(start?.area ?? '');
	let status = $state<StudyStatus>(start?.status ?? 'planned');
	let pct = $state(start?.pct ?? 0);
	let link = $state(start?.link ?? '');
	let topics = $state(start?.topics.map((t) => ({ ...t })) ?? []);
	let notes = $state(start?.notes ?? '');
	let color = $state(start?.hue ?? 'blue');
	let tried = $state(false);

	const hasTopics = $derived(topics.some((t) => t.text.trim()));
	const linkOk = $derived(!link.trim() || /^https?:\/\//.test(link.trim()));

	function submit() {
		tried = true;
		if (!area.trim() || !linkOk) return;
		onsave({
			area: area.trim(),
			status,
			pct: Math.max(0, Math.min(100, Math.round(Number(pct) || 0))),
			hue: color,
			link: link.trim() || undefined,
			topics: topics.map((t) => ({ ...t, text: t.text.trim() })).filter((t) => t.text),
			notes: notes.trim() || undefined
		});
	}
</script>

<EditorForm
	title={study ? 'Edit area' : 'New area'}
	submitLabel={study ? 'Save' : 'Add area'}
	onsubmit={submit}
	{oncancel}
	ondelete={study && ondelete}
>
	<div>
		<label class={fieldLabel} for="study-area">Area</label>
		<input
			id="study-area"
			data-autofocus
			class={field}
			bind:value={area}
			placeholder="TypeScript, system design, French…"
			maxlength="60"
			autocomplete="off"
		/>
		{#if tried && !area.trim()}
			<p class={fieldError} role="alert">Give the area a name.</p>
		{/if}
	</div>

	<Segmented
		legend="Status"
		options={(Object.keys(studyStatuses) as StudyStatus[]).map((value) => ({
			value,
			label: studyStatuses[value].label
		}))}
		bind:value={status}
	/>

	<div>
		<label class={fieldLabel} for="study-pct">
			Progress <span class="text-muted">(%{hasTopics ? ', worked out from the topics' : ''})</span>
		</label>
		<input
			id="study-pct"
			type="number"
			min="0"
			max="100"
			class="{field} disabled:opacity-50"
			bind:value={pct}
			disabled={hasTopics}
		/>
	</div>

	<fieldset>
		<legend class={fieldLabel}>Topics</legend>
		<ul class="space-y-1.5">
			{#each topics as topic, i (topic.id)}
				<li class="flex items-center gap-1">
					<input
						class={field}
						bind:value={topic.text}
						aria-label="Topic {i + 1}"
						maxlength="80"
						autocomplete="off"
					/>
					<button
						type="button"
						class={iconButton}
						aria-label="Remove topic {i + 1}"
						onclick={() => topics.splice(i, 1)}
					>
						<Icon name="trash" size={15} />
					</button>
				</li>
			{/each}
		</ul>
		<button
			type="button"
			class={addLine}
			onclick={() => topics.push({ id: newId(), text: '', done: false })}
		>
			<Icon name="plus" size={14} />Add topic
		</button>
	</fieldset>

	<div>
		<label class={fieldLabel} for="study-link">Materials <span class="text-muted">(a link)</span></label>
		<input
			id="study-link"
			type="url"
			class={field}
			bind:value={link}
			placeholder="https://… a Drive folder, a PDF, a course"
			maxlength="2000"
			autocomplete="off"
		/>
		{#if tried && !linkOk}
			<p class={fieldError} role="alert">A link starts with http:// or https://.</p>
		{/if}
	</div>

	<div>
		<label class={fieldLabel} for="study-notes">Notes</label>
		<textarea
			id="study-notes"
			class="{field} h-24 resize-none py-2"
			bind:value={notes}
			placeholder="Optional"
			maxlength="2000"
		></textarea>
	</div>

	<HuePicker bind:value={color} />
</EditorForm>
