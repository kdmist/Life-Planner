<script lang="ts">
	import AddItem from '../AddItem.svelte';
	import Checkbox from '../Checkbox.svelte';
	import Icon from '../Icon.svelte';
	import Ring from '../Ring.svelte';
	import Tile from '../Tile.svelte';
	import { daysBetween, formatDay } from '#lib/dates.ts';
	import { progress, type Outcome, type Plan } from '#lib/planner.ts';
	import { planner } from '#lib/store.svelte.ts';
	import { addLine, iconButton, textButton } from '#lib/ui.ts';

	let {
		plan,
		oncreate,
		onedit
	}: {
		/** The plan to show; null when there is none */
		plan: Plan | null;
		oncreate: () => void;
		onedit: (plan: Plan) => void;
	} = $props();

	const goals = $derived(plan ? planner.goalsOf(plan) : []);
	/** Progress of the plan's goals together */
	const pct = $derived(
		goals.length ? Math.round(goals.reduce((sum, g) => sum + progress(g), 0) / goals.length) : 0
	);
	const timing = $derived.by(() => {
		if (!plan) return null;
		const toStart = daysBetween(planner.today, plan.start);
		const toEnd = daysBetween(planner.today, plan.end);
		if (toStart > 0) return { n: toStart, label: toStart === 1 ? 'day until it starts' : 'days until it starts', over: false };
		if (toEnd < 0) return { n: -toEnd, label: -toEnd === 1 ? 'day since it ended' : 'days since it ended', over: true };
		return { n: toEnd, label: toEnd === 0 ? 'last day' : toEnd === 1 ? 'day left' : 'days left', over: false };
	});
	const done = $derived(plan?.outcomes.filter((o) => o.done).length ?? 0);

	/** The outcome whose text is being changed */
	let editing = $state<string | null>(null);
	let draft = $state('');

	function startEdit(outcome: Outcome) {
		editing = outcome.id;
		draft = outcome.text;
	}

	function finishEdit(outcome: Outcome) {
		if (editing !== outcome.id) return;
		const text = draft.trim();
		if (text && text !== outcome.text && plan) planner.editOutcome(plan, outcome, text);
		editing = null;
	}

	const focusOnMount = (el: HTMLElement) => el.focus({ preventScroll: true });
	const details =
		'group rounded-lg border border-line open:bg-canvas/60 [&_summary::-webkit-details-marker]:hidden';
	const summary =
		'flex cursor-pointer list-none items-center gap-2 px-3 py-2 text-[13px] text-soft select-none hover:text-ink';
</script>

{#if !plan}
	<div class="border-b border-line px-3 py-1">
		<button class={addLine} onclick={oncreate}>
			<Icon name="plus" size={14} />Create plan
		</button>
	</div>
{:else}
	<div class="border-b border-line bg-linear-to-b from-raised to-panel px-4.5 py-4">
		<div class="flex flex-col gap-4 @3xl:flex-row @3xl:items-center">
			<button class="flex min-w-0 flex-1 items-start gap-3.5 rounded-md text-left" onclick={() => onedit(plan)}>
				<Tile icon="flag" color="purple" />
				<span class="min-w-0">
					<span class="block text-[15px] font-semibold wrap-anywhere">{plan.title}</span>
					<span class="mt-0.5 block text-[13px] text-soft wrap-anywhere">
						{plan.statement || 'No one-goal statement yet. Tap to add one.'}
					</span>
					<span class="mt-1 block text-[11px] text-muted">
						{formatDay(plan.start, { day: 'numeric', month: 'short' })} – {formatDay(plan.end, { day: 'numeric', month: 'short', year: 'numeric' })}
					</span>
				</span>
			</button>

			<div class="flex items-center gap-6 @3xl:gap-8">
				{#if timing}
					<div>
						<p class={['text-[27px] leading-tight font-bold tracking-tight tabular-nums', timing.over && 'text-muted']}>
							{timing.n}
						</p>
						<p class="text-xs text-muted">{timing.label}</p>
					</div>
				{/if}
				<div class="flex items-center gap-3">
					<Ring {pct} color="purple" class="size-13 stroke-[3.5]">
						<span class="text-[11px] font-semibold tabular-nums">{pct}%</span>
					</Ring>
					<p class="text-xs text-muted">
						{#if goals.length}
							across {goals.length === 1 ? 'one goal' : `${goals.length} goals`}
						{:else}
							No goals in this plan yet.<br />Set a goal's plan in its form.
						{/if}
					</p>
				</div>
			</div>
		</div>

		<div class="mt-4 grid gap-2 @3xl:grid-cols-2">
			<details class={details}>
				<summary class={summary}>
					<span class="transition-transform group-open:rotate-90"><Icon name="chevronRight" size={14} /></span>
					Outcomes
					<span class="ml-auto text-xs text-muted">{plan.outcomes.length ? `${done} of ${plan.outcomes.length}` : 'none yet'}</span>
				</summary>
				<div class="px-3 pb-2">
					<ul class="text-[13px]">
						{#each plan.outcomes as outcome (outcome.id)}
							<li class="flex items-center gap-1">
								{#if editing === outcome.id}
									<input
										class="my-1.5 h-8.5 w-full rounded-md border border-line bg-canvas px-2.5 text-[13px]"
										bind:value={draft}
										aria-label="Outcome"
										maxlength="120"
										onblur={() => finishEdit(outcome)}
										onkeydown={(e) => {
											if (e.key === 'Enter') finishEdit(outcome);
											if (e.key === 'Escape') editing = null;
										}}
										{@attach focusOnMount}
									/>
								{:else}
									<span class="min-w-0 flex-1">
										<Checkbox checked={outcome.done} onchange={() => planner.toggleOutcome(outcome)}>
											{outcome.text}
										</Checkbox>
									</span>
									<button class="{iconButton} size-8" aria-label="Edit {outcome.text}" onclick={() => startEdit(outcome)}>
										<Icon name="pencil" size={14} />
									</button>
									<button class="{iconButton} size-8" aria-label="Remove {outcome.text}" onclick={() => planner.removeOutcome(plan, outcome)}>
										<Icon name="trash" size={14} />
									</button>
								{/if}
							</li>
						{:else}
							<li class="py-1.5 text-xs text-muted">What is true when this plan has worked? Add the finish line here.</li>
						{/each}
					</ul>
					<AddItem label="Add outcome" onadd={(text) => planner.addOutcome(plan, text)} />
				</div>
			</details>

			<details class={details}>
				<summary class={summary}>
					<span class="transition-transform group-open:rotate-90"><Icon name="chevronRight" size={14} /></span>
					Parked
					<span class="ml-auto text-xs text-muted">{plan.parked.length || 'none yet'}</span>
				</summary>
				<div class="px-3 pb-2">
					<ul class="text-[13px]">
						{#each plan.parked as item (item.id)}
							<li class="flex items-center gap-1">
								<span class="min-w-0 flex-1 py-2 wrap-anywhere">{item.text}</span>
								<button class="{iconButton} size-8" aria-label="Remove {item.text}" onclick={() => planner.removeParked(plan, item)}>
									<Icon name="trash" size={14} />
								</button>
							</li>
						{:else}
							<li class="py-1.5 text-xs text-muted">Ideas that wait until the plan is done. Write them down, do not start them.</li>
						{/each}
					</ul>
					<AddItem label="Park an idea" onadd={(text) => planner.addParked(plan, text)} />
				</div>
			</details>
		</div>
		{#if timing?.over}
			<p class="mt-3 text-xs text-muted">
				This plan has ended. <button class="{textButton} -ml-1" onclick={oncreate}>Start the next one</button>
			</p>
		{/if}
	</div>
{/if}
