<script lang="ts">
	import Bar from './Bar.svelte';
	import Card from './Card.svelte';
	import OpenLink from './OpenLink.svelte';
	import Ring from './Ring.svelte';
	import { formatDay } from '#lib/dates.ts';
	import { allowance, earned, formatMoney, owing, pct, spent } from '#lib/money.ts';
	import { planner } from '#lib/store.svelte.ts';

	const money = (cents: number) => formatMoney(cents, planner.data.settings.currency);

	const { transactions, budgets, debts } = $derived(planner.data);
	const out = $derived(spent(transactions, planner.today));
	const inn = $derived(earned(transactions, planner.today));
	const spentToday = $derived(
		transactions.filter((t) => t.flow === 'expense' && t.date === planner.today).reduce((s, t) => s + t.amount, 0)
	);
	const left = $derived(allowance(transactions, budgets, planner.today));
	const used = $derived(left === null ? 0 : pct(spentToday, left + spentToday));

	const top = $derived(
		budgets
			.filter((b) => b.limit !== undefined)
			.map((budget) => ({ budget, amount: spent(transactions, planner.today, budget.id) }))
			.sort((a, b) => pct(b.amount, b.budget.limit!) - pct(a.amount, a.budget.limit!))
			.slice(0, 3)
	);
	const iOwe = $derived(owing(debts, 'owe'));
</script>

<Card title="Finances" icon="wallet" iconClass="text-orange" id="finances" class="flex flex-col md:col-span-2">
	{#snippet actions()}
		<span class="text-xs text-soft">{formatDay(planner.today, { month: 'long' })}</span>
	{/snippet}

	<div class="mb-auto gap-x-8 md:grid md:grid-cols-2">
	<div class="flex items-center gap-4">
		<Ring pct={used} color={used >= 100 ? 'red' : 'green'} class="size-18">
			<span class="block text-center text-[10px] leading-tight text-muted">
				<span class="block text-[13px] font-semibold text-ink tabular-nums">{money(spentToday)}</span>today
			</span>
		</Ring>
		<div class="min-w-0 flex-1">
			<p class="text-[27px] leading-tight font-bold tracking-tight tabular-nums">{money(out)}</p>
			<p class="text-xs text-muted">spent this month · {money(inn)} received</p>
			<p class="mt-1.5 text-xs text-soft">
				{#if left === null}
					Set a limit on a category to see your daily allowance.
				{:else if left > 0}
					<span class="font-medium text-green">{money(left)}</span> left for today
				{:else}
					<span class="font-medium text-danger">Budgets used up</span> for this month
				{/if}
			</p>
		</div>
	</div>

	<ul class="mt-5 space-y-3.5 md:mt-0">
		{#each top as { budget, amount } (budget.id)}
			{const share = $derived(pct(amount, budget.limit!))}
			<li>
				<p class="mb-1.5 flex justify-between gap-3 text-xs">
					<span class="truncate text-soft">{budget.name}</span>
					<span class="tabular-nums"><span class={share >= 100 ? 'text-danger' : ''}>{money(amount)}</span><span class="text-muted"> / {money(budget.limit!)}</span></span>
				</p>
				<Bar pct={share} color={share >= 100 ? 'red' : budget.hue} />
			</li>
		{:else}
			<li class="text-[13px] text-muted">Give a category a monthly limit to follow it here.</li>
		{/each}
	</ul>

	</div>
	{#if iOwe}
		<p class="mt-4 border-t border-hairline pt-3 text-xs text-muted">
			You still owe <span class="text-danger tabular-nums">{money(iOwe)}</span>
		</p>
	{/if}

	{#snippet footer()}<OpenLink section="finances" label="Open finances" />{/snippet}
</Card>
