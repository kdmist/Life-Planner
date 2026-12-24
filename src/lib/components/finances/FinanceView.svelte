<script lang="ts">
	import Bar from '../Bar.svelte';
	import Checkbox from '../Checkbox.svelte';
	import Icon from '../Icon.svelte';
	import Ring from '../Ring.svelte';
	import SectionView from '../SectionView.svelte';
	import BudgetEditor from './BudgetEditor.svelte';
	import DebtEditor from './DebtEditor.svelte';
	import FinanceSummary from './FinanceSummary.svelte';
	import InvestmentEditor from './InvestmentEditor.svelte';
	import SavingEditor from './SavingEditor.svelte';
	import TransactionEditor from './TransactionEditor.svelte';
	import TransactionRow from './TransactionRow.svelte';
	import { formatDay, relativeDay, sameMonth, shiftMonth } from '#lib/dates.ts';
	import { hue } from '#lib/hue.ts';
	import { isShortcut } from '#lib/keys.ts';
	import { formatMoney, inMonth, parseAmount, pct, remaining, spent, sum } from '#lib/money.ts';
	import {
		investmentTypes,
		keptIns,
		type Budget,
		type Debt,
		type Investment,
		type Saving,
		type Transaction,
		type TransactionDraft
	} from '#lib/planner.ts';
	import { draft } from '#lib/draft.ts';
	import { planner } from '#lib/store.svelte.ts';
	import { addLine, iconButton, primaryButton, tab as tabClass, tabBar, textButton } from '#lib/ui.ts';

	let {
		item,
		onclose
	}: {
		/** Id of a transaction, category, debt, saving or investment to open straight away */
		item?: string;
		onclose?: () => void;
	} = $props();

	const tabs = ['Log', 'Budgets', 'Debts', 'Growing'] as const;
	type Tab = (typeof tabs)[number];

	type Editor =
		| { kind: 'transaction'; draft: TransactionDraft; transaction?: Transaction }
		| { kind: 'budget'; budget?: Budget }
		| { kind: 'debt'; debt?: Debt }
		| { kind: 'saving'; saving?: Saving }
		| { kind: 'investment'; investment?: Investment };

	function find(id?: string): [Editor, Tab] | null {
		if (!id) return null;
		const { transactions, budgets, debts, savings, investments } = planner.data;
		const transaction = transactions.find((t) => t.id === id);
		if (transaction) return [{ kind: 'transaction', draft: transaction, transaction }, 'Log'];
		const budget = budgets.find((b) => b.id === id);
		if (budget) return [{ kind: 'budget', budget }, 'Budgets'];
		const debt = debts.find((d) => d.id === id);
		if (debt) return [{ kind: 'debt', debt }, 'Debts'];
		const saving = savings.find((s) => s.id === id);
		if (saving) return [{ kind: 'saving', saving }, 'Growing'];
		const investment = investments.find((i) => i.id === id);
		if (investment) return [{ kind: 'investment', investment }, 'Growing'];
		return null;
	}

	// svelte-ignore state_referenced_locally
	const first = find(item);
	let tab = $state<Tab>(first?.[1] ?? 'Log');
	let editor = $state.raw<Editor | null>(first?.[0] ?? null);
	/** Any day in the month on screen */
	let month = $state(first?.[0].kind === 'transaction' ? first[0].transaction!.date : planner.today);
	let quick = $state('');

	const currency = $derived(planner.data.settings.currency);
	const money = (cents: number) => formatMoney(cents, currency);
	const thisMonth = $derived(sameMonth(month, planner.today));
	const close = () => (editor = null);
	/** Opens an item, or closes the panel, after asking when a form would lose what was typed. */
	const show = (next: Editor | null) => draft.leave(() => (editor = next));

	/** A new expense starts with the last category used, today, and the last way of paying. */
	const blank = (title = '', amount = 0): TransactionDraft => {
		const last = planner.transactions.find((t) => t.flow === 'expense');
		return {
			title,
			amount,
			date: thisMonth ? planner.today : month,
			flow: 'expense',
			category: last?.category ?? planner.data.budgets[0]?.id,
			via: last?.via ?? 'mpesa'
		};
	};

	const create = () =>
		show(
			tab === 'Log'
				? { kind: 'transaction', draft: blank() }
				: tab === 'Budgets'
					? { kind: 'budget' }
					: tab === 'Debts'
						? { kind: 'debt' }
						: { kind: 'saving' }
		);
	const newLabel = $derived(
		{ Log: 'New expense', Budgets: 'New category', Debts: 'New debt', Growing: 'New saving' }[tab]
	);

	/** "350 lunch" logs straight away; anything else opens the form with the text filled in. */
	function quickAdd(e: SubmitEvent) {
		e.preventDefault();
		const text = quick.trim();
		if (!text) return;
		const match = text.match(/^(\S+)\s+(.+)$/);
		const amount = match ? parseAmount(match[1]) : null;
		if (match && amount) planner.addTransaction(blank(match[2].trim(), amount));
		else show({ kind: 'transaction', draft: blank(text) });
		quick = '';
	}

	// Log: the month's transactions, one group per day, newest first
	const groups = $derived.by(() => {
		const days = new Map<string, Transaction[]>();
		for (const t of inMonth(planner.transactions, month)) days.set(t.date, [...(days.get(t.date) ?? []), t]);
		return [...days].map(([day, list]) => ({
			day,
			title: relativeDay(day, planner.today),
			list,
			total: sum(list.filter((t) => t.flow === 'expense'))
		}));
	});

	// Budgets: spent per category this month
	const budgetRows = $derived(
		planner.data.budgets.map((budget) => ({
			budget,
			amount: spent(planner.data.transactions, month, budget.id)
		}))
	);
	const uncategorised = $derived(
		sum(inMonth(planner.data.transactions, month).filter((t) => t.flow === 'expense' && !planner.budgetOf(t.category)))
	);
	const limited = $derived(budgetRows.filter(({ budget }) => budget.limit !== undefined));
	const limitTotal = $derived(limited.reduce((t, { budget }) => t + budget.limit!, 0));
	const limitSpent = $derived(limited.reduce((t, { amount }) => t + amount, 0));

	// Debts
	const open = $derived(planner.data.debts.filter((d) => !d.settled));
	const debtGroups = $derived(
		[
			{ title: 'I owe', list: open.filter((d) => d.direction === 'owe') },
			{ title: 'Owed to me', list: open.filter((d) => d.direction === 'owed') },
			{ title: 'Settled', list: planner.data.debts.filter((d) => d.settled) }
		].filter((g) => g.list.length)
	);

	function onkeydown(e: KeyboardEvent) {
		if (editor || !isShortcut(e)) return;
		const next = tabs[Number(e.key) - 1];
		if (!next) return;
		e.preventDefault();
		tab = next;
	}
</script>

<svelte:window {onkeydown} />

<SectionView
	title="Finances"
	icon="wallet"
	asideFirst
	editing={!!editor}
	back={editor ? close : undefined}
	oncreate={create}
	{onclose}
>
	{#snippet controls()}
		<div class="{tabBar} w-full @4xl:mr-auto @4xl:w-auto" role="group" aria-label="Which part">
			{#each tabs as t, i (t)}
				<button class={tabClass} aria-pressed={tab === t} title="{t} ({i + 1})" onclick={() => (tab = t)}>
					{t}
				</button>
			{/each}
		</div>
		<button class="{primaryButton} w-full justify-center @4xl:w-auto" title="{newLabel} (N)" onclick={create}>
			<Icon name="plus" size={15} stroke={2.2} />{newLabel}
		</button>
	{/snippet}

	{#snippet aside()}
		{#if editor}
			{#key editor}
				{#if editor.kind === 'transaction'}
					{const current = $derived(editor)}
					<TransactionEditor
						initial={current.draft}
						isNew={!current.transaction}
						onsave={(draft) => {
							if (current.transaction) planner.editTransaction(current.transaction, draft);
							else planner.addTransaction(draft);
							month = draft.date;
							close();
						}}
						ondelete={() => {
							if (current.transaction) planner.deleteTransaction(current.transaction);
							close();
						}}
						oncancel={close}
					/>
				{:else if editor.kind === 'budget'}
					{const budget = $derived(editor.budget)}
					<BudgetEditor
						{budget}
						onsave={(draft) => {
							if (budget) planner.editBudget(budget, draft);
							else planner.addBudget(draft);
							close();
						}}
						ondelete={() => {
							if (budget) planner.deleteBudget(budget);
							close();
						}}
						oncancel={close}
					/>
				{:else if editor.kind === 'debt'}
					{const debt = $derived(editor.debt)}
					<DebtEditor
						{debt}
						onsave={(draft) => {
							if (debt) planner.editDebt(debt, draft);
							else planner.addDebt(draft);
							close();
						}}
						ondelete={() => {
							if (debt) planner.deleteDebt(debt);
							close();
						}}
						oncancel={close}
					/>
				{:else if editor.kind === 'saving'}
					{const saving = $derived(editor.saving)}
					<SavingEditor
						{saving}
						onsave={(draft) => {
							if (saving) planner.editSaving(saving, draft);
							else planner.addSaving(draft);
							close();
						}}
						ondelete={() => {
							if (saving) planner.deleteSaving(saving);
							close();
						}}
						oncancel={close}
					/>
				{:else}
					{const investment = $derived(editor.investment)}
					<InvestmentEditor
						{investment}
						onsave={(draft) => {
							if (investment) planner.editInvestment(investment, draft);
							else planner.addInvestment(draft);
							close();
						}}
						ondelete={() => {
							if (investment) planner.deleteInvestment(investment);
							close();
						}}
						oncancel={close}
					/>
				{/if}
			{/key}
		{:else}
			<FinanceSummary {month} />
		{/if}
	{/snippet}

	{#if tab === 'Log' || tab === 'Budgets'}
		<div class="flex items-center gap-1 border-b border-hairline px-3 py-1.5">
			<button class={iconButton} aria-label="Previous month" onclick={() => (month = shiftMonth(month, -1, planner.today))}>
				<Icon name="chevronLeft" />
			</button>
			<button
				class="{iconButton} disabled:pointer-events-none disabled:opacity-30"
				aria-label="Next month"
				disabled={thisMonth}
				onclick={() => (month = shiftMonth(month, 1, planner.today))}
			>
				<Icon name="chevronRight" />
			</button>
			<p class="ml-1.5 text-[15px] font-medium" aria-live="polite">
				{formatDay(month, { month: 'long', year: 'numeric' })}
			</p>
			{#if tab === 'Log'}
				<p class="ml-auto text-xs text-muted tabular-nums">
					{money(spent(planner.data.transactions, month))} spent
				</p>
			{/if}
		</div>
	{/if}

	{#if tab === 'Log'}
		{#if thisMonth}
			<form
				class="flex items-center gap-3 border-b border-hairline px-4.5 text-muted focus-within:bg-over/3"
				onsubmit={quickAdd}
			>
				<Icon name="plus" size={18} />
				<input
					bind:value={quick}
					class="h-13 min-w-0 flex-1 text-[13.5px] text-ink outline-none placeholder:text-muted"
					aria-label="Log an expense: amount, then what for"
					placeholder="350 Lunch, then Enter"
					maxlength="120"
					autocomplete="off"
				/>
			</form>
		{/if}
		{#each groups as group (group.day)}
			<div class="flex h-11 items-end justify-between px-4.5 pb-1.5 text-xs">
				<h3 class="font-semibold text-soft">{group.title}</h3>
				{#if group.total}<span class="text-muted tabular-nums">{money(group.total)}</span>{/if}
			</div>
			<ul class="divide-y divide-hairline border-y border-hairline">
				{#each group.list as transaction (transaction.id)}
					<TransactionRow
						{transaction}
						active={editor?.kind === 'transaction' && editor.transaction?.id === transaction.id}
						onopen={() => show({ kind: 'transaction', draft: transaction, transaction })}
					/>
				{/each}
			</ul>
		{:else}
			<p class="px-4.5 py-14 text-center text-[13.5px] text-muted">
				{thisMonth ? 'Nothing logged this month. Type an amount and what it was for above.' : 'Nothing logged this month.'}
			</p>
		{/each}
	{:else if tab === 'Budgets'}
		<div class="p-4.5">
			{#if limited.length}
				<p class="mb-1.5 flex items-baseline justify-between text-[13px]">
					<span class="font-semibold">Budgeted</span>
					<span class="text-xs text-soft tabular-nums">{money(limitSpent)} of {money(limitTotal)}</span>
				</p>
				<Bar pct={pct(limitSpent, limitTotal)} color={limitSpent > limitTotal ? 'red' : 'green'} />
			{/if}
			<ul class="mt-5 divide-y divide-hairline border-y border-hairline">
				{#each budgetRows as { budget, amount } (budget.id)}
					{const over = $derived(budget.limit !== undefined && amount > budget.limit)}
					<li class={editor?.kind === 'budget' && editor.budget?.id === budget.id ? 'bg-purple/15' : ''}>
						<button
							class="flex w-full items-center gap-3.5 px-1 py-3.5 text-left -outline-offset-2 hover:bg-over/3"
							onclick={() => show({ kind: 'budget', budget })}
						>
							<span class="size-2.5 shrink-0 rounded-full bg-(--c)" style={hue(budget.hue)}></span>
							<span class="min-w-0 flex-1">
								<span class="flex justify-between gap-3 text-[13.5px]">
									<span class="truncate">{budget.name}</span>
									<span class={['shrink-0 tabular-nums', over && 'text-danger']}>
										{money(amount)}{#if budget.limit !== undefined}<span class="text-muted"> / {money(budget.limit)}</span>{/if}
									</span>
								</span>
								<span class="mt-2 block">
									<Bar pct={budget.limit ? pct(amount, budget.limit) : amount ? 100 : 0} color={over ? 'red' : budget.hue} />
								</span>
								<span class="mt-1.5 block text-xs text-muted">
									{budget.limit === undefined
										? 'No limit, just tracking'
										: over
											? `${money(amount - budget.limit)} over`
											: `${money(budget.limit - amount)} left`}
								</span>
							</span>
						</button>
					</li>
				{/each}
				{#if uncategorised}
					<li class="flex items-center gap-3.5 px-1 py-3.5 text-[13.5px] text-muted">
						<span class="size-2.5 shrink-0 rounded-full bg-dim"></span>
						<span class="flex-1">No category</span>
						<span class="tabular-nums">{money(uncategorised)}</span>
					</li>
				{/if}
			</ul>
			<button class="{addLine} mt-2" onclick={() => show({ kind: 'budget' })}>
				<Icon name="plus" size={14} />Add category
			</button>
		</div>
	{:else if tab === 'Debts'}
		{#each debtGroups as group (group.title)}
			{const total = $derived(group.list.reduce((t, d) => t + remaining(d), 0))}
			<div class="flex h-11 items-end justify-between px-4.5 pb-1.5 text-xs">
				<h3 class="font-semibold text-soft">{group.title}</h3>
				{#if group.title !== 'Settled'}<span class="text-muted tabular-nums">{money(total)} left</span>{/if}
			</div>
			<ul class="divide-y divide-hairline border-y border-hairline">
				{#each group.list as debt (debt.id)}
					{const late = $derived(!debt.settled && !!debt.due && debt.due < planner.today)}
					<li class={['flex items-center gap-1 px-4.5 hover:bg-over/3', editor?.kind === 'debt' && editor.debt?.id === debt.id && 'bg-purple/15']}>
						<Checkbox checked={!!debt.settled} label="Settled: {debt.person}" onchange={() => planner.toggleDebt(debt)} />
						<button
							class="flex min-h-13 min-w-0 flex-1 items-center gap-3 py-2.5 pl-2 text-left -outline-offset-2"
							onclick={() => show({ kind: 'debt', debt })}
						>
							<span class="min-w-0 flex-1">
								<span class={['block text-[13.5px] wrap-anywhere', debt.settled && 'text-muted line-through']}>{debt.person}</span>
								{#if !debt.settled}
									<span class="mt-2 block"><Bar pct={pct(debt.paid, debt.total)} color={debt.direction === 'owe' ? 'orange' : 'green'} /></span>
								{/if}
								<span class="mt-1.5 block text-xs text-muted">
									{debt.settled
										? `${money(debt.total)} settled`
										: `${money(debt.paid)} of ${money(debt.total)} paid`}
									{#if debt.due && !debt.settled}
										· <span class={late ? 'text-danger' : ''}>{late ? 'was due' : 'due'} {relativeDay(debt.due, planner.today).toLowerCase()}</span>
									{/if}
								</span>
							</span>
							{#if !debt.settled}
								<span class={['shrink-0 font-medium tabular-nums', debt.direction === 'owed' && 'text-green']}>
									{money(remaining(debt))}
								</span>
							{/if}
						</button>
					</li>
				{/each}
			</ul>
		{:else}
			<p class="px-4.5 py-14 text-center text-[13.5px] text-muted">
				No debts. Note what you owe and what is owed to you, and tick them off when settled.
			</p>
		{/each}
	{:else}
		<div class="p-4.5">
			<h3 class="mb-1 text-[13px] font-semibold">Savings</h3>
			<ul class="divide-y divide-hairline border-y border-hairline">
				{#each planner.data.savings as saving (saving.id)}
					{const done = $derived(pct(saving.saved, saving.target))}
					<li class={editor?.kind === 'saving' && editor.saving?.id === saving.id ? 'bg-purple/15' : ''}>
						<button
							class="flex w-full items-center gap-3.5 px-1 py-3 text-left -outline-offset-2 hover:bg-over/3"
							onclick={() => show({ kind: 'saving', saving })}
						>
							<Ring pct={done} color={done >= 100 ? 'green' : 'blue'} class="size-11">
								<span class="text-[10.5px] font-semibold tabular-nums">{done}%</span>
							</Ring>
							<span class="min-w-0 flex-1">
								<span class="block text-[13.5px] wrap-anywhere">{saving.title}</span>
								<span class="mt-0.5 block text-xs text-muted">
									{money(saving.saved)} of {money(saving.target)} · {keptIns[saving.keptIn]}
									{#if saving.due}· by {formatDay(saving.due, { day: 'numeric', month: 'short', year: 'numeric' })}{/if}
								</span>
							</span>
							<span class="shrink-0 text-xs text-muted tabular-nums">{money(Math.max(0, saving.target - saving.saved))} to go</span>
						</button>
					</li>
				{:else}
					<li class="py-3 text-[13px] text-muted">What are you putting aside for, and where?</li>
				{/each}
			</ul>
			<button class="{addLine} mt-2" onclick={() => show({ kind: 'saving' })}>
				<Icon name="plus" size={14} />Add saving
			</button>

			<h3 class="mt-7 mb-1 text-[13px] font-semibold">Investments</h3>
			<ul class="divide-y divide-hairline border-y border-hairline">
				{#each planner.data.investments as investment (investment.id)}
					{const gain = $derived(investment.value - investment.invested)}
					<li class={editor?.kind === 'investment' && editor.investment?.id === investment.id ? 'bg-purple/15' : ''}>
						<button
							class="flex w-full items-center gap-3.5 px-1 py-3 text-left -outline-offset-2 hover:bg-over/3"
							onclick={() => show({ kind: 'investment', investment })}
						>
							<span class={['grid size-8.5 shrink-0 place-items-center rounded-[9px] text-white', gain < 0 ? 'bg-red' : 'bg-green']}>
								<Icon name={gain < 0 ? 'arrowDown' : 'trendingUp'} />
							</span>
							<span class="min-w-0 flex-1">
								<span class="block text-[13.5px] wrap-anywhere">{investment.title}</span>
								<span class="mt-0.5 block text-xs text-muted">
									{investmentTypes[investment.type]} · {money(investment.invested)} in
									{#if investment.started}· since {formatDay(investment.started, { month: 'short', year: 'numeric' })}{/if}
								</span>
							</span>
							<span class="shrink-0 text-right">
								<span class="block text-[13.5px] font-medium tabular-nums">{money(investment.value)}</span>
								<span class={['block text-xs tabular-nums', gain < 0 ? 'text-danger' : gain > 0 ? 'text-green' : 'text-muted']}>
									{formatMoney(gain, currency, { sign: true })}
									{#if investment.invested}({gain >= 0 ? '+' : ''}{Math.round((gain / investment.invested) * 100)}%){/if}
								</span>
							</span>
						</button>
					</li>
				{:else}
					<li class="py-3 text-[13px] text-muted">What you have invested, and what it is worth now.</li>
				{/each}
			</ul>
			<button class="{addLine} mt-2" onclick={() => show({ kind: 'investment' })}>
				<Icon name="plus" size={14} />Add investment
			</button>
			{#if planner.data.savings.length || planner.data.investments.length}
				<p class="mt-6 text-xs text-muted">
					Put aside in total: <span class="text-soft tabular-nums">{money(sum(planner.data.savings.map((s) => ({ amount: s.saved }))) + sum(planner.data.investments.map((i) => ({ amount: i.value }))))}</span>
				</p>
			{/if}
		</div>
	{/if}

	{#if tab === 'Log' && groups.length && !thisMonth}
		<p class="px-4.5 pt-4 text-right"><button class={textButton} onclick={() => (month = planner.today)}>Back to this month</button></p>
	{/if}
</SectionView>
