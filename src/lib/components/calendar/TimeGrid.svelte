<script lang="ts">
	import { untrack } from 'svelte';
	import Icon from '../Icon.svelte';
	import { formatDay, formatTime, toDate } from '#lib/dates.ts';
	import { startDrag } from '#lib/drag.ts';
	import { layoutDay, type Occurrence } from '#lib/events.ts';
	import { hue } from '#lib/hue.ts';
	import { planner } from '#lib/store.svelte.ts';

	let {
		days,
		selected,
		onselect,
		onopen,
		oncreate
	}: {
		days: string[];
		selected: string;
		onselect: (day: string) => void;
		onopen: (occurrence: Occurrence) => void;
		oncreate: (day: string, start: number) => void;
	} = $props();

	const HOUR = 52; // pixels
	const DAY = 24 * 60; // minutes
	const SNAP = 15; // minutes

	type Timed = Occurrence & { start: number; end: number };

	let columns = $state<HTMLElement>();
	/** The event being dragged, at the place where it would land */
	let drag = $state.raw<(Timed & { to: string }) | null>(null);

	const cols = $derived(`grid-template-columns: repeat(${days.length}, minmax(0, 1fr))`);
	const nowMinutes = $derived(planner.now.getHours() * 60 + planner.now.getMinutes());

	const isDragged = (o: Occurrence) => drag?.event.id === o.event.id && drag.day === o.day;

	function timedOn(day: string) {
		const list: Timed[] = [];
		for (const o of planner.eventsOn(day)) {
			const { start, end } = o.event;
			if (start !== null && end !== null && !isDragged(o)) list.push({ ...o, start, end });
		}
		if (drag?.to === day) list.push(drag);
		return layoutDay(list);
	}

	/** Which day and minute the pointer is on. */
	function locate(e: PointerEvent | MouseEvent) {
		const box = columns!.getBoundingClientRect();
		const column = Math.floor(((e.clientX - box.left) / box.width) * days.length);
		return {
			day: days[Math.max(0, Math.min(days.length - 1, column))],
			minute: ((e.clientY - box.top) / HOUR) * 60
		};
	}

	const snap = (minutes: number, step = SNAP) => Math.round(minutes / step) * step;
	const clamp = (n: number, min: number, max: number) => Math.max(min, Math.min(max, n));

	function dragEvent(e: PointerEvent, { event, day, start, end }: Timed, resize: boolean) {
		e.stopPropagation();
		const grabbed = locate(e).minute - start;
		const length = end - start;
		startDrag(e, {
			move(ev) {
				const at = locate(ev);
				if (resize) {
					drag = { event, day, to: day, start, end: clamp(snap(at.minute), start + SNAP, DAY) };
				} else {
					const from = clamp(snap(at.minute - grabbed), 0, DAY - length);
					drag = { event, day, to: at.day, start: from, end: from + length };
				}
			},
			end(commit) {
				if (commit && drag) planner.moveEvent({ event, day }, drag.to, drag.start, drag.end);
				drag = null;
			}
		});
	}

	function createAt(e: MouseEvent, day: string) {
		// detail is 0 when the click came from the keyboard: there is no pointer position then.
		const minute = e.detail === 0 ? 9 * 60 : Math.floor(locate(e).minute / 30) * 30;
		oncreate(day, clamp(minute, 0, DAY - 60));
	}

	/** Start at 7 AM and, when the week is wider than the screen, at the selected day. */
	const scrollToStart = (el: HTMLElement) =>
		untrack(() => {
			el.scrollTop = 7 * HOUR - 8;
			el.scrollLeft = (columns!.offsetWidth / days.length) * days.indexOf(selected);
		});
</script>

<div
	class="relative h-[62dvh] overflow-auto overscroll-contain select-none @4xl:h-auto @4xl:min-h-0 @4xl:flex-1"
	{@attach scrollToStart}
>
	<div class={days.length > 1 ? 'min-w-160' : ''}>
		<!-- Day names, with all-day events and due tasks -->
		<div class="sticky top-0 z-20 flex border-b border-line bg-panel">
			<div class="sticky left-0 z-10 w-14 shrink-0 bg-panel"></div>
			<div class="grid flex-1" style={cols}>
				{#each days as day (day)}
					<div class="min-w-0 space-y-1 border-l border-hairline p-1.5">
						<button
							class={[
								'flex w-full items-center justify-center gap-2 rounded-md py-1 text-xs text-soft hover:bg-over/5',
								day === selected && days.length > 1 && 'bg-over/5'
							]}
							onclick={() => onselect(day)}
						>
							{formatDay(day, { weekday: 'short' })}
							<span
								class={[
									'grid size-6.5 place-items-center rounded-full text-[13px] font-semibold text-ink',
									day === planner.today && 'bg-[#6b4df0] text-white'
								]}
							>
								{toDate(day).getDate()}
							</span>
						</button>
						{#each planner.eventsOn(day).filter((o) => o.event.start === null) as o (o.event.id)}
							<button
								class="block h-5.5 w-full truncate rounded-[5px] bg-(--c)/70 px-1.5 text-left text-[11.5px] font-medium text-white hover:brightness-125"
								style={hue(o.event.hue)}
								onclick={() => onopen(o)}
							>
								{o.event.title}
							</button>
						{/each}
						{#if planner.tasksDue(day).length}
							{const due = $derived(planner.tasksDue(day).length)}
							<button
								class="flex h-5.5 w-full items-center gap-1.5 rounded-[5px] border border-line px-1.5 text-[11.5px] text-soft hover:text-ink"
								onclick={() => onselect(day)}
							>
								<Icon name="tasks" size={11} stroke={2.2} />
								<span class="truncate">{due} {due === 1 ? 'task' : 'tasks'} due</span>
							</button>
						{/if}
					</div>
				{/each}
			</div>
		</div>

		<div class="flex">
			<div class="sticky left-0 z-10 w-14 shrink-0 bg-panel" aria-hidden="true">
				{#each { length: 24 }, hour (hour)}
					<div class="relative" style="height: {HOUR}px">
						{#if hour}
							<span class="absolute -top-2 right-2 text-[10.5px] whitespace-nowrap text-muted">
								{hour % 12 || 12}
								{hour < 12 ? 'AM' : 'PM'}
							</span>
						{/if}
					</div>
				{/each}
			</div>

			<div
				bind:this={columns}
				class="grid flex-1"
				style="{cols}; height: {24 *
					HOUR}px; background: repeating-linear-gradient(var(--color-hairline) 0 1px, transparent 1px {HOUR}px)"
			>
				{#each days as day (day)}
					<div class="relative min-w-0 border-l border-hairline">
						<button
							class="absolute inset-0 -outline-offset-2 hover:bg-over/2"
							aria-label="Add event on {formatDay(day, { weekday: 'long', day: 'numeric', month: 'long' })}"
							onclick={(e) => createAt(e, day)}
						></button>

						{#each timedOn(day) as { item, column, columns: n } (item.event.id + item.day)}
							{const dragging = $derived(item === drag)}
							<button
								class={[
									'group absolute flex flex-col overflow-hidden rounded-md border border-(--c)/50 bg-[color-mix(in_oklab,var(--c)_32%,var(--color-panel))] px-2 py-1 text-left text-[11.5px] leading-snug hover:brightness-115',
									dragging && 'z-10 cursor-grabbing shadow-xl shadow-black/60 brightness-125'
								]}
								style="{hue(item.event.hue)}; top: {(item.start / 60) * HOUR + 1}px; height: {Math.max(
									20,
									((item.end - item.start) / 60) * HOUR - 2
								)}px; left: calc({(column / n) * 100}% + 2px); width: calc({100 / n}% - 4px)"
								onpointerdown={(e) => dragEvent(e, item, false)}
								onclick={() => onopen(item)}
							>
								<span class="flex max-w-full items-center gap-1 font-medium">
									<span class="truncate">{item.event.title}</span>
									{#if item.event.repeat !== 'none'}<Icon name="repeat" size={11} />{/if}
								</span>
								<span class="truncate text-[10.5px] text-ink/80">
									{formatTime(item.start)} – {formatTime(item.end)}
								</span>
								<!-- svelte-ignore a11y_no_static_element_interactions (mouse shortcut; the editor sets the end time too) -->
								<span
									class="absolute inset-x-0 bottom-0 h-1.5 cursor-ns-resize group-hover:bg-over/25"
									onpointerdown={(e) => dragEvent(e, item, true)}
								></span>
							</button>
						{/each}

						{#if day === planner.today}
							<div
								class="pointer-events-none absolute inset-x-0 z-10 h-0.5 bg-red before:absolute before:-top-[3px] before:-left-1 before:size-2 before:rounded-full before:bg-red"
								style="top: {(nowMinutes / 60) * HOUR}px"
							></div>
						{/if}
					</div>
				{/each}
			</div>
		</div>
	</div>
</div>
