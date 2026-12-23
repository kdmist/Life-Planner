<script lang="ts">
	import EditorForm from '../EditorForm.svelte';
	import { formatWeek } from '#lib/dates.ts';
	import { reviewQuestions, type Review, type ReviewDraft } from '#lib/planner.ts';
	import { planner } from '#lib/store.svelte.ts';
	import { field, fieldLabel } from '#lib/ui.ts';

	let {
		week,
		review,
		onsave,
		ondelete,
		oncancel
	}: {
		/** A day in the week being reviewed */
		week: string;
		/** Left out when the week has no review yet */
		review?: Review;
		onsave: (draft: ReviewDraft) => void;
		ondelete: () => void;
		oncancel: () => void;
	} = $props();

	// The parent makes a new editor for each week, so only the starting values matter.
	// svelte-ignore state_referenced_locally
	const start = review;

	let answers = $state(reviewQuestions.map((_, i) => start?.answers[i] ?? ''));
	let hours = $state<number | ''>(start?.hours ?? '');
	let contacted = $state<number | ''>(start?.contacted ?? '');

	function submit() {
		onsave({
			answers: answers.map((a) => a.trim()),
			hours: hours === '' ? undefined : Math.max(0, Number(hours)),
			contacted: contacted === '' ? undefined : Math.max(0, Math.round(Number(contacted)))
		});
	}
</script>

<EditorForm
	title="Weekly review"
	submitLabel="Save review"
	onsubmit={submit}
	{oncancel}
	ondelete={review && ondelete}
>
	<p class="-mt-2 text-xs text-muted">{formatWeek(week, planner.weekStart)}</p>

	{#each reviewQuestions as question, i (question)}
		<div>
			<label class={fieldLabel} for="review-{i}">{i + 1}. {question}</label>
			<textarea
				id="review-{i}"
				data-autofocus={i === 0 ? '' : undefined}
				class="{field} h-18 resize-none py-2"
				bind:value={answers[i]}
				maxlength="1000"
			></textarea>
		</div>
	{/each}

	<div class="grid grid-cols-2 gap-3">
		<div>
			<label class={fieldLabel} for="review-hours">Hours done</label>
			<input id="review-hours" type="number" min="0" step="0.5" class={field} bind:value={hours} placeholder="0" />
		</div>
		<div>
			<label class={fieldLabel} for="review-contacted">People contacted</label>
			<input id="review-contacted" type="number" min="0" step="1" class={field} bind:value={contacted} placeholder="0" />
		</div>
	</div>
</EditorForm>
