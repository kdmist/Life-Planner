<script lang="ts">
	import Icon from '../Icon.svelte';
	import SectionView from '../SectionView.svelte';
	import StudyCard from './StudyCard.svelte';
	import StudyEditor from './StudyEditor.svelte';
	import StudySummary from './StudySummary.svelte';
	import { studyProgress, type Study } from '#lib/planner.ts';
	import { draft } from '#lib/draft.ts';
	import { planner } from '#lib/store.svelte.ts';
	import { primaryButton } from '#lib/ui.ts';

	let {
		item,
		onclose
	}: {
		/** Id of an area to open straight away */
		item?: string;
		onclose?: () => void;
	} = $props();

	type Editor = { study?: Study };
	// svelte-ignore state_referenced_locally
	const first = planner.data.studies.find((s) => s.id === item);
	let editor = $state.raw<Editor | null>(first ? { study: first } : null);

	const close = () => (editor = null);
	/** Opens an item, or closes the panel, after asking when a form would lose what was typed. */
	const show = (next: Editor | null) => draft.leave(() => (editor = next));
	const create = () => show({});

	/** What is being studied first, then what is planned, then what is done. */
	const order = { studying: 0, planned: 1, done: 2 };
	const studies = $derived(
		planner.data.studies.toSorted(
			(a, b) => order[a.status] - order[b.status] || studyProgress(b) - studyProgress(a)
		)
	);
</script>

<SectionView
	title="Study"
	icon="graduation"
	asideFirst
	editing={!!editor}
	back={editor ? close : undefined}
	oncreate={create}
	{onclose}
>
	{#snippet controls()}
		<button class="{primaryButton} w-full justify-center @4xl:ml-auto @4xl:w-auto" title="New area (N)" onclick={create}>
			<Icon name="plus" size={15} stroke={2.2} />New area
		</button>
	{/snippet}

	{#snippet aside()}
		{#if editor}
			{#key editor}
				{const study = $derived(editor.study)}
				<StudyEditor
					{study}
					onsave={(draft) => {
						if (study) planner.editStudy(study, draft);
						else planner.addStudy(draft);
						close();
					}}
					ondelete={() => {
						if (study) planner.deleteStudy(study);
						close();
					}}
					oncancel={close}
				/>
			{/key}
		{:else}
			<StudySummary />
		{/if}
	{/snippet}

	<div class="p-4.5">
		<ul class="grid items-start gap-3.5 @5xl:grid-cols-2">
			{#each studies as study (study.id)}
				<StudyCard {study} active={editor?.study?.id === study.id} onopen={() => show({ study })} />
			{:else}
				<li class="py-10 text-center text-[13.5px] text-muted @5xl:col-span-2">
					No study areas yet. What do you want to learn, and from what?
				</li>
			{/each}
		</ul>
	</div>
</SectionView>
