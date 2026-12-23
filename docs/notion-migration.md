# Moving from Notion to Life Planner

Written 23 December 2026 from a read of the whole Notion workspace (every page and database, including the ones in the trash) and of the planner as it is at commit `1ffe5e7`.

**The goal:** everything that is in Notion lives in the planner, and the planner is the one place to open every day.

**The finding:** Notion holds a lot of *structure* and very little *data*. Six finance databases, a goals hub with four lists, a routine, a study list, a projects list, a notes list and a daily log. Together they hold fewer than 60 real rows, most of them from the first week of December. Moving the data is a one-hour job once the planner has somewhere to put it. The real work is the **four things the planner cannot hold yet**: money, debts, numbers-per-day (steps, sleep, screen time) and progress by amount instead of by milestone.

---

## 1. What is in Notion

### 1.1 Live pages and databases

| Notion | What it holds today | Rows |
|---|---|---|
| ☀️ **Routine** (page) | Checklists for weekdays (morning, work, evening), Saturday and Sunday. 17 lines, e.g. "Morning movement", "Deep work block", "Log today's expenses", "Write tomorrow's first task", "Weekly money check" | text |
| 💰 **Finances** (page) | A hub for the six databases below, with the rule "Log expenses and income daily. Once a week, check budgets and update debts." | — |
| · Expenses | Item, Amount, Date, Paid with (M-Pesa / Bank / Cash), Category → Budgets | 3: My girl 5,000 · Phone 500 · Debts 10,000 (2 to 5 Dec, all M-Pesa) |
| · Income | Source, Amount, Date, Received via | 1: Salary 30,000 on 1 Dec, M-Pesa (plus 1 blank) |
| · Budgets | Category, Monthly limit, Expenses (relation) | 5: Rent and bills 15,000 · Other 7,500 · Airtime and data 1,000 · Food (no limit) · Transport (no limit) |
| · Debts | Person, Direction (I owe / Owed to me), Total, Paid so far, Settled, Due | 6, all "I owe": Tim maswai 6,000 (2,000 paid, due 25 Dec) · Mercy 3,500 (paid in full, not ticked settled) · Kevo 2,000 (paid in full, not ticked) · Marie 2,000 (0 paid) · Kipchumba 2,000 (0 paid) · Mr D 1,000 (settled). **Still owed: 8,000** |
| · Savings | Saving for, Target, Saved so far, Kept in (M-Pesa / Bank / SACCO / Cash), Target date | 0 |
| · Investments | Investment, Type (MMF / SACCO / Shares / Bonds), Amount invested, Current value, Started | 0 |
| 🎯 **Goals** (page) | Hub with four lists, and a link to the 90-day plan | — |
| · Personal | Goal, Status, Target amount, Saved so far, Manual %, Target date | 1: **Moving Out**, target 55,000, saved 5,000, by 5 Feb 2027 |
| · Physical | Goal, Status, Progress %, Target date | 1: **Fitness**, by 31 Dec 2026 |
| · Financial | Goal, Target amount, Saved so far, Progress % | 1 blank row |
| · Purchases | Item, Price, Saved so far, Status (Saving / Bought) | 0 |
| 🧭 **90-Day Plan: Jan to Mar 2027** (page) | The one goal (first freelance income by 31 March), a five-point finish line, a weekly hours table (Freelance 4, Hommy Find 4, Roam Gallery 2, Review and money 1), monthly checklists for Jan/Feb/Mar (about 25 items), a "parked until April" list, five Sunday-review questions, an "after this quarter" table (apartment, car, land) | text, edited 21 Dec |
| **Tasks** (db) | Task, Done, Due, Priority | 1: Admin zakayo setup, High, due 4 Dec, open |
| **Projects** (db) | Project, Status (Idea / Building / Paused / Done), Next step, Link | 1: Learning financial sanity, Idea, "Watch and read about this" |
| **Notes** (db) | Note, Tag (Idea / Work / Personal / Link), Created | 1 blank row |
| **Study** (db) | Area, Status, Progress %, Last studied, Materials (PDF) | 8 areas, all "Not started", 0 %: TypeScript (page has a 17-topic checklist), HTTP and APIs, JavaScript, React for Svelte, Programming fundamentals, System design, Svelte, Go. Each has a reference PDF attached |
| **Home** (page, April 2026) | Notion's default template: a "My Tasks" list and two empty inline databases | unused |

### 1.2 In the trash, still readable

| Notion | What it holds | Rows |
|---|---|---|
| **Habits** (db, deleted 8 Dec) | One row per day: Woke up, Went to bed, Hours slept (formula), Screen time (hrs), Steps, Read, Exercise, Money spent | **9 real days, 30 Nov to 8 Dec**, plus 13 blank "Day" rows. Steps 3,922 to 15,392; screen time 9 to 11 h; bed 23:30 to 1:10; Read and Exercise never ticked; money spent 120 to 9,650 a day, 22,185 in total |
| **6-Week Reset** (page, Sept) + Daily Tracker | Six phone-habit checkboxes a day, Mood (Good / Okay / Low), Win of the day, Week W1–W6 | 7 days (28 Sep to 4 Oct), nothing ticked, no wins written |
| · Weekly Review | Goals for the week, best moment, fun outing, one thing to adjust, avg screen time | 6 weeks, only week 1 has text: "Only two habits: move before scrolling, phone out of the room for block 1." |
| **Cycle 2, Nov to mid-Dec** (page) + Weekly Check-in | The two anchors (move before you scroll; phone out of the room for block 1), a weekly check-in | 6 weeks, all empty |

The daily Habits log is the most valuable thing in the trash: it is the only place with real numbers, and it is exactly the kind of record the planner should make easy. Restore it in Notion before the trash empties (Notion keeps trash 30 days), or take the nine rows from the table above; they are reproduced in full in section 4.

### 1.3 What the Notion workspace says about how you want to work

Reading it as a whole, four habits of thought come through, and the planner should serve all four:

1. **Daily logging, weekly checking.** Every page repeats it: log expenses and the day's numbers daily; on Sunday check budgets, debts and pick 2 to 3 goals for the week.
2. **Money is the centre.** Six of the twelve databases are about money. The 90-day goal is income. "Know my real monthly costs" is a finish-line item.
3. **Few habits, held hard.** Two anchors, "never miss twice", "one thing in the deep block per day". Not twenty habits.
4. **Plans are written as documents with checkboxes**, not as database rows. The 90-day plan and the routine are prose with lists.

---

## 2. What the planner has, and what matches

| Planner section | Holds | Notion match | Fit |
|---|---|---|---|
| Tasks | text, tag, due, priority, notes, done | Tasks db · Routine evening/Sunday items · 90-day monthly checklists | **Good.** One-to-one for Tasks. The 90-day checklists become tasks with due months |
| Calendar | events, times, repeat, notes | nothing in Notion | planner has more |
| Habits | name, icon, colour, planned weekdays, tick per day, streaks | Routine (per-weekday lines) · Exercise and Read ticks · the anchors | **Good for ticks.** Planned-weekday habits fit the Routine's weekday/Saturday/Sunday split exactly |
| | | Woke up, Went to bed, Steps, Screen time, Money spent | **No.** The planner has no number-per-day |
| Goals | title, one line, icon, due, milestones; progress = milestones done | Fitness · 90-day plan (finish line = milestones) · Study areas (topics = milestones) · Projects (next step = sub) | **Good** |
| | | Moving Out 5,000 / 55,000 · Savings · Purchases | **No.** Progress by amount saved does not exist |
| Weekly goals | title, %, week, linked goal | "Pick 2 to 3 goals for the week" · the 90-day weekly hours · Weekly Review "goals for the week" | **Good** |
| Journal | date, title, text, mood (great / good / okay / hard) | Daily Tracker mood + win of the day · Weekly Review / Check-in · Sunday review questions | **Good.** A weekly entry with the five questions as a template |
| Notes | title, text, colour, pinned | Notes db · Routine text · 90-day rules and parked list · Cycle 2 "still true" | **Fair.** Notes have no checkboxes, so a checklist becomes plain lines |
| Focus timer | sessions per day, linked task | "Deep work block", the 10 to 12 hours a week | **Good.** Sessions already give hours per week |
| Settings | name, photo, sky, week start | — | — |
| **(none)** | | Expenses, Income, Budgets, Debts, Savings, Investments | **Missing.** This is the finance section from the review, plus debts |
| **(none)** | | Study materials (PDFs), Projects "Link" | **Missing.** The planner stores no files and has no link field |

So: tasks, habits-as-ticks, goals-as-milestones, weekly goals, journal and notes can take Notion's content today. Money, debts, numbers-per-day, progress-by-amount and attachments cannot.

---

## 3. The plan

Four steps. Each one ends with something you can use, and the Notion pages it replaces can be archived at that point.

### Step 1. Bring in what fits today (half a day)

**Build:** "Import from file" in Settings. The planner already exports its own JSON; the import reads the same shape, runs it through `applyItems` (the function that "Add what's in this browser" already uses), and skips ids that exist. This is the "restore from file" item the backend spec listed as later, and it also fixes the "export without import" gap from the review.

**Then import this file, built from the Notion content in section 1** (I will generate it; the data is small enough to be exact):

- **Habits** from the Routine, with planned weekdays:
  - Morning movement (Mon–Fri), Deep work block (Mon–Fri), Second work block (Mon–Fri), Study session (Mon–Sat), Wind down, phone away (Mon–Fri), Chores and home work (Sat), Get out of the house (Sun), Log today's expenses (every day), Write tomorrow's first task (Mon–Fri, Sun), Weekly money check (Sun), Pick 2 to 3 goals for the week (Sun). Plus the two anchors: Move before you scroll, Phone out of the room for block 1 (every day). Exercise and Read as habits with their December ticks (none).
  - That is 15 habits, which is more than "few habits held hard". Suggestion: import all, then archive down to the ones you actually tick. Habits the planner can also derive automatically later (Log today's expenses, once finance exists) are marked.
- **Tasks:** Admin zakayo setup (High, 4 Dec, Work). The 90-day plan's monthly checklists as tasks: January items due 31 Jan, February 28 Feb, March 31 Mar, tag Work or Finance, each with the plan section as its notes line.
- **Goals:**
  - *First freelance income by 31 March 2027* (due 2027-03-31): milestones = the five finish-line items.
  - *Moving Out* (due 2027-02-05): milestones = the four "Move" items from January. (Amount progress comes in step 2.)
  - *Fitness* (due 2026-12-31): no milestones in Notion; placeholder.
  - *Learning financial sanity* (from Projects): milestone "Watch and read about this".
  - Eight *Study* goals, one per area, with the TypeScript topics as its 17 milestones; the other seven get one milestone "Read the reference" until you split them. Icon `bookOpen`.
- **Weekly goals** for the current week: the four blocks from "My week" with their hours as the title, e.g. "Freelance: 4 h".
- **Journal:** one entry per Weekly Review / Check-in week that has text (only week 1 of the reset: 28 Sep, "Only two habits…"). The nine December days get an entry each only for the fields that are text (none have text), so no entries; their numbers wait for step 3.
- **Notes:** "Routine" (the full checklist as lines, pinned), "90-day plan: rules" (the one goal, the hours table, the rule when hours are short, the parked list, the Sunday review questions), "Cycle 2: still true" (the five lines), "After this quarter" (apartment, car, land, with empty whys). Colours: purple for plans, orange for money.

**Archive in Notion afterwards:** Routine, Tasks, Projects, Notes, Study (keep the PDFs; see step 4), the 6-Week Reset and Cycle 2 pages.

### Step 2. Money: the finance section, shaped to what Notion already has (about a week)

This is Part 3 of `review-2026-12-23.md`, with two changes now that the Notion structure is known:

- **Add a `debt` kind.** Person, direction, total, paid so far, due, settled. A payment on a debt is a transaction with `debt: id`, so "Paid so far" is derived and the Debts expense of 10,000 on 5 Dec can be split across the people it paid. Shown as a list in the finance side panel and as "Owed: KES 8,000" on the Money card.
- **Budgets are per category, monthly,** exactly Notion's five: Rent and bills 15,000, Other 7,500, Airtime and data 1,000, Food and Transport without a limit yet. Categories become the finance categories; "Paid with" becomes the accounts M-Pesa, Bank, Cash. Savings and Investments become accounts of kind `savings` and `investment` (with a current-value field) instead of their own sections, since both are empty today and a goal can track an account.
- **Goals track an amount:** `tracks: { account or 'manual', target }`. Moving Out becomes 5,000 / 55,000 = 9 %, and its ring moves when the savings account does.

**Import:** the 3 expenses, the salary, the 6 debts with their payments, the 5 budgets, and the 9 days of "Money spent" from the Habits log as one expense per day in category Other, note "daily total from Notion" (22,185 in total). From then on "Log today's expenses" is a habit the planner ticks by itself when a transaction is logged that day.

**Archive in Notion afterwards:** the Finances page and all six databases, the Financial and Purchases goal lists.

### Step 3. Numbers per day: measured habits (one to two days)

The December Habits log tracked four numbers a day, and the planner should take over that job. The smallest change that fits the existing design: a habit may have a **measure**.

```ts
type Habit = {
  ...
  /** Set for a habit that is a number rather than a tick */
  measure?: { unit: 'steps' | 'hours' | 'minutes' | 'time' | 'KES' | 'count'; target?: number; direction: 'atLeast' | 'atMost' };
};
// habitDay data goes from {} to { value?: number }
```

The `habitDay` item already exists per day and per device, so sync needs no new kind: its `data` grows from `{}` to `{ value }`. A measured habit shows a small number field in the month grid instead of a tick; the day counts as done when the value meets the target. Streaks, the summary and the homepage ring keep working.

**Import:** four measured habits with the nine December days: Steps (target at least 8,000), Screen time (at most 8 h), Woke up (time), Went to bed (time); Hours slept is derived from the last two. Read and Exercise stay as ticks.

**Archive in Notion afterwards:** the Habits database (already in the trash; restore it first if you want Notion's own copy kept).

### Step 4. What stays outside the planner, and how to reach it (an hour)

- **The eight study PDFs.** The planner does not store files and should not (size limits, no file hosting). Put them in a Google Drive folder "Study" and paste each link into the first line of that study goal's `sub`. Notes and goals could later get a `links: string[]` field rendered as buttons; that is a small change if the paste-a-URL habit sticks.
- **Projects with a Link.** Same: the link in `sub` for now.
- **Notion itself.** Once the four steps are done, nothing on the daily or weekly path is in Notion. Keep it for long documents if you like writing there, but the rule becomes: if it has a date or a number, it goes in the planner.

### Order and effort

| Step | Delivers | Effort | Depends on |
|---|---|---|---|
| 1 | Import feature + everything that fits today | ½ day | nothing |
| 2 | Finance section with debts and budgets, money imported | ~1 week | review items A2 (IndexedDB) and A4 (PWA) first, per the review |
| 3 | Measured habits, December numbers imported | 1–2 days | nothing (can go before 2) |
| 4 | Drive links for PDFs | 1 hour | nothing |

Step 1 and step 3 are small and independent; together they move everything except money. Step 2 is the big one and the one the Notion workspace was clearly built around.

---

## 4. The Notion data, verbatim, for the import

Kept here so the import file can be checked against it, and so nothing is lost if the Notion trash empties.

**Habits log (deleted database), 30 Nov to 8 Dec 2026**

| Day | Woke up | Went to bed | Screen (h) | Steps | Money spent | Read | Exercise |
|---|---|---|---|---|---|---|---|
| Mon 30 Nov | 7:25 | 23:40 | 10 | 7,300 | 120 | no | no |
| Tue 1 Dec | 7:15 | 23:40 | 11 | 5,178 | 9,650 | no | no |
| Wed 2 Dec | 7:25 | 1:10 | 10 | 3,922 | 3,765 | no | no |
| Thu 3 Dec | 7:40 | 23:55 | 10 | 6,132 | 1,250 | no | no |
| Fri 4 Dec | 7:40 | 1:00 | 11 | 9,537 | 1,500 | no | no |
| Sat 5 Dec | 7:50 | 23:50 | 9.3 | 10,780 | 2,000 | no | no |
| Sun 6 Dec | 7:30 | 23:55 | 11 | 15,392 | 600 | no | no |
| Mon 7 Dec | 7:30 | 23:30 | 9 | 6,144 | 3,300 | no | no |
| Tue 8 Dec | 7:10 | — | — | — | — | no | no |

**Debts** (all "I owe"): Tim maswai 6,000, paid 2,000, due 25 Dec · Mercy 3,500, paid 3,500, due 2 Dec · Kevo 2,000, paid 2,000, due 2 Dec · Marie 2,000, paid 0, due 5 Dec · Kipchumba 2,000, paid 0, due 2 Dec · Mr D 1,000, paid 1,000, settled, due 4 Dec.

**Expenses:** My girl 5,000 (2 Dec, M-Pesa, Other) · Phone 500 (2 Dec, M-Pesa, Airtime and data) · Debts 10,000 (5 Dec, M-Pesa, Rent and bills).

**Income:** Salary 30,000 (1 Dec, M-Pesa).

**Budgets (monthly):** Rent and bills 15,000 · Other 7,500 · Airtime and data 1,000 · Food — · Transport —.

**Goals:** Moving Out (Personal): target 55,000, saved 5,000, due 5 Feb 2027, not started · Fitness (Physical): due 31 Dec 2026, not started.

**Tasks:** Admin zakayo setup, High, due 4 Dec 2026, open.

**Projects:** Learning financial sanity, Idea, next step "Watch and read about this".

**Study areas:** TypeScript, HTTP and APIs, JavaScript, React for Svelte, Programming fundamentals, System design, Svelte, Go; all not started, each with one reference PDF. TypeScript topics (17): what TypeScript is and how to run it · types by inference and annotations · primitives, arrays and the special types · typing functions · object types · union types and narrowing · type aliases vs interfaces · literal types and as const · null, undefined and strict null checks · type assertions and enums · generics · type operators · conditional, mapped and template literal types · utility types · classes · modules and declaration files · tsconfig, pitfalls and cheat sheet.

**Routine, 90-Day Plan, Cycle 2:** full text in Notion; reproduced in the import file as notes.

---

## 5. How this was checked

Every page and database listed in the Private section and in Recent was fetched, including the deleted ones (Notion still serves them from the trash). Row data came from Notion's query tools. Partway through, the workspace reached its Query Data Source usage limit (which everyone in the workspace and every connected app share; it resets in about 60 minutes), so the remaining tables were read through their saved views instead; nothing was skipped. Formula columns (Hours slept, Progress %, Remaining) cannot be read through the connector and were recomputed from their inputs.
