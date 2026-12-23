<script lang="ts">
	import Bar from '../Bar.svelte';
	import { formatDay, sameMonth } from '#lib/dates.ts';
	import { allowance, earned, formatMoney, owing, pct, spent } from '#lib/money.ts';
	import { planner } from '#lib/store.svelte.ts';

	let { month }: { month: string } = $props();

	const money = (cents: number) => formatMoney(cents, planner.data.settings.currency);

	const { transactions, budgets, debts } = $derived(planner.data);
	const thisMonth = $derived(sameMonth(month, planner.today));
	const out = $derived(spent(transactions, month));
	const inn = $derived(earned(transactions, month));
	const spentToday = $derived(
		transactions
			.filter((t) => t.flow === 'expense' && t.date === planner.today)
			.reduce((sum, t) => sum + t.amount, 0)
	);
	const left = $derived(allowance(transactions, budgets, planner.today));

	/** The three categories most was spent on this month */
	const top = $derived(
		budgets
			.map((budget) => ({ budget, amount: spent(transactions, month, budget.id) }))
			.filter(({ amount }) => amount > 0)
			.sort((a, b) => b.amount - a.amount)
			.slice(0, 3)
	);
	const iOwe = $derived(owing(debts, 'owe'));
	const owedToMe = $derived(owing(debts, 'owed'));
</script>

<div class="border-b border-line p-4.5 @4xl:border-0">
	{#if thisMonth}
		<p class="mb-2 flex items-baseline justify-between text-[13px]">
			<span class="font-semibold">Today</span>
			<span class="text-xs text-soft">{spentToday ? `${money(spentToday)} spent` : 'Nothing spent yet'}</span>
		</p>
		{#if left !== null}
			{const used = $derived(pct(spentToday, left + spentToday))}
			<Bar pct={used} color={used >= 100 ? 'red' : 'green'} />
			<p class="mt-2 text-xs text-muted">
				{left > 0 ? `${money(left)} left for today, within your budgets` : 'Your budgets for this month are used up'}
			</p>
		{:else}
			<p class="text-xs text-muted">Set a monthly limit on a category to see what is left for today.</p>
		{/if}
	{/if}

	<div class={thisMonth ? 'mt-4 border-t border-hairline pt-4.5' : ''}>
		<p class="text-[13px] font-semibold">{formatDay(month, { month: 'long', year: 'numeric' })}</p>
		<p class="mt-2 text-[27px] leading-tight font-bold tracking-tight tabular-nums">{money(out)}</p>
		<p class="text-xs text-muted">
			spent · {money(inn)} received ·
			<span class={inn - out < 0 ? 'text-danger' : 'text-green'}>{formatMoney(inn - out, planner.data.settings.currency, { sign: true })}</span>
		</p>

		{#if top.length}
			<ul class="mt-4 space-y-3.5">
				{#each top as { budget, amount } (budget.id)}
					<li>
						<p class="mb-1.5 flex justify-between gap-3 text-xs">
							<span class="truncate text-soft">{budget.name}</span>
							<span class="tabular-nums">{money(amount)}{budget.limit ? ` of ${money(budget.limit)}` : ''}</span>
						</p>
						<Bar
							pct={budget.limit ? pct(amount, budget.limit) : 100}
							color={budget.limit && amount > budget.limit ? 'red' : budget.hue}
						/>
					</li>
				{/each}
			</ul>
		{/if}
	</div>

	{#if iOwe || owedToMe}
		<div class="mt-4 border-t border-hairline pt-4.5 text-[13px]">
			<p class="font-semibold">Debts</p>
			{#if iOwe}<p class="mt-1.5 flex justify-between text-xs text-soft"><span>You owe</span><span class="tabular-nums text-danger">{money(iOwe)}</span></p>{/if}
			{#if owedToMe}<p class="mt-1.5 flex justify-between text-xs text-soft"><span>Owed to you</span><span class="tabular-nums text-green">{money(owedToMe)}</span></p>{/if}
		</div>
	{/if}
</div>
