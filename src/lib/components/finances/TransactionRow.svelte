<script lang="ts">
	import { hue } from '#lib/hue.ts';
	import { formatMoney } from '#lib/money.ts';
	import { vias, type Transaction } from '#lib/planner.ts';
	import { planner } from '#lib/store.svelte.ts';

	let { transaction, active, onopen }: { transaction: Transaction; active: boolean; onopen: () => void } =
		$props();

	const budget = $derived(planner.budgetOf(transaction.category));
	const income = $derived(transaction.flow === 'income');
</script>

<li class={['hover:bg-over/3', active && 'bg-purple/15']}>
	<button
		class="flex min-h-13 w-full items-center gap-3.5 px-4.5 py-2 text-left text-[13.5px] -outline-offset-2"
		onclick={onopen}
	>
		<span
			class={['size-2.5 shrink-0 rounded-full', income ? 'bg-green' : budget ? 'bg-(--c)' : 'bg-dim']}
			style={budget && hue(budget.hue)}
		></span>
		<span class="min-w-0 flex-1">
			<span class="block wrap-anywhere">{transaction.title}</span>
			<span class="mt-0.5 block text-xs text-muted">
				{income ? 'Income' : (budget?.name ?? 'No category')} · {vias[transaction.via]}
				{#if transaction.note}
					· {transaction.note}{/if}
			</span>
		</span>
		<span class={['shrink-0 font-medium tabular-nums', income && 'text-green']}>
			{formatMoney(transaction.amount, planner.data.settings.currency, { sign: income })}
		</span>
	</button>
</li>
