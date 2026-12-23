<script lang="ts">
	import Icon from '../Icon.svelte';
	import Ring from '../Ring.svelte';
	import SectionView from '../SectionView.svelte';
	import Segmented from '../Segmented.svelte';
	import FocusStats from './FocusStats.svelte';
	import { formatCountdown } from '#lib/dates.ts';
	import type { TimerMode } from '#lib/planner.ts';
	import { byPriority, planner } from '#lib/store.svelte.ts';
	import { field, fieldLabel, quietButton } from '#lib/ui.ts';

	let { onclose }: { onclose?: () => void } = $props();

	const timer = $derived(planner.data.timer);
	const run = $derived(timer.run);
	const running = $derived(!!run?.endsAt);
	const total = $derived(run?.length ?? timer.minutes[timer.mode] * 60_000);

	const lengths: Record<TimerMode, number[]> = { focus: [15, 25, 45, 60], break: [5, 10, 15] };

	const openTasks = $derived(planner.data.tasks.filter((t) => !t.doneOn).sort(byPriority));
	const due = $derived(openTasks.filter(planner.isDue));
	const later = $derived(openTasks.filter((t) => !planner.isDue(t)));
</script>

<SectionView title="Focus" icon="clock" {onclose}>
	<div class="mx-auto flex max-w-90 flex-col items-center gap-7 px-4.5 pt-8 @4xl:pt-12">
		<div class="w-full">
			<Segmented
				legend="Time for"
				options={[
					{ value: 'focus', label: 'Focus' },
					{ value: 'break', label: 'Break' }
				]}
				disabled={!!run}
				bind:value={planner.data.timer.mode}
			/>
		</div>

		<Ring
			pct={(planner.timeLeft / total) * 100}
			color={timer.mode === 'focus' ? 'orange' : 'teal'}
			class="size-66 stroke-[1.6]"
		>
			<span class="flex flex-col items-center gap-1.5">
				<span class="text-6xl font-bold tracking-tight tabular-nums" role="timer">
					{formatCountdown(planner.timeLeft)}
				</span>
				<span class="text-[13px] text-muted">
					{running ? (timer.mode === 'focus' ? 'Stay with it' : 'Take it easy') : run ? 'Paused' : 'Ready'}
				</span>
			</span>
		</Ring>

		<div class="flex items-center gap-2">
			<button
				class="flex h-11 items-center gap-2.5 rounded-xl bg-[#5b48e0] px-6 text-sm font-medium text-white hover:bg-[#6b57f0]"
				onclick={() => (running ? planner.pauseTimer() : planner.startTimer())}
			>
				<Icon name={running ? 'pause' : 'play'} size={17} stroke={2} />
				{running ? 'Pause' : run ? 'Go on' : 'Start'}
			</button>
			{#if run}
				<button class={quietButton} onclick={() => planner.finishTimer()}>
					{timer.mode === 'focus' ? 'Finish now' : 'Skip break'}
				</button>
				<button class={quietButton} onclick={() => planner.resetTimer()}>Reset</button>
			{/if}
		</div>

		<div class="w-full space-y-4.5">
			{#if !run}
				<Segmented
					legend="Minutes"
					options={lengths[timer.mode].map((m) => ({ value: m, label: String(m) }))}
					bind:value={planner.data.timer.minutes[timer.mode]}
				/>
			{/if}
			{#if timer.mode === 'focus'}
				<div>
					<label class={fieldLabel} for="focus-task">Working on</label>
					<select
						id="focus-task"
						class={field}
						bind:value={
							() => openTasks.find((t) => t.id === timer.task)?.id ?? '',
							(id) => (planner.data.timer.task = id || undefined)
						}
					>
						<option value="">Nothing in particular</option>
						{#if due.length}
							<optgroup label="Due today">
								{#each due as task (task.id)}<option value={task.id}>{task.text}</option>{/each}
							</optgroup>
						{/if}
						{#if later.length}
							<optgroup label="Later">
								{#each later as task (task.id)}<option value={task.id}>{task.text}</option>{/each}
							</optgroup>
						{/if}
					</select>
				</div>
			{/if}
		</div>
	</div>

	{#snippet aside()}<FocusStats />{/snippet}
</SectionView>
