# Life Planner backend: specification

Status: built on 23 December 2026 and tested on a local database. Live the same day at https://life-planner-ke.vercel.app: Google sign-in and saving a task to Neon work.

## 1. What we are building

Today the planner keeps everything in one browser. This adds accounts, so a person's planner follows them to every device.

**In the first version**

- Sign in with Google
- Sync between devices, including changes made offline
- Move what is already in the browser into the account
- Export my data
- Delete my account

**Later:** reminders, Google Calendar, sharing, email sign-in, restoring from an exported file, syncing the running focus timer.

**What must stay true**

- Without an account, the planner works exactly as it does now, demo data included.
- The app never waits for the server. Changes show at once and are saved in the browser first.
- It costs nothing to run at demo traffic.

## 2. Technology

| Part | Choice | Why |
|---|---|---|
| Hosting | Vercel, with `@sveltejs/adapter-vercel` 7 | Supports SvelteKit 3. Pages stay static files; only `/api` runs as functions. |
| Database | Neon Postgres, free plan | Sleeps after 5 idle minutes and wakes by itself. |
| Database driver | `pg` with a connection pool, plus `attachDatabasePool` from `@vercel/functions` | What Neon recommends on Vercel. |
| Sign-in | Better Auth 1.7, running inside the app | Officially supports SvelteKit 3 and Svelte 5. |
| Checking incoming data | Valibot | Small, and gives us TypeScript types. |
| Tests | Vitest, against Postgres in Docker | Real Postgres, no internet needed. |

**Why not Neon's own managed sign-in?** It is also built on Better Auth, but it has setup guides only for Next.js, React and TanStack Router, and its package is still in beta. Running Better Auth ourselves keeps users in the same Neon database, so nothing is lost.

**Why no ORM such as Drizzle?** We have two tables of our own and a handful of queries. Better Auth creates its own tables. Plain SQL is less to maintain.

## 3. How it fits together

```
Browser                                    Vercel                 Neon
─────────────────────────────              ─────────────────      ──────────
Screens ⇄ planner store
             │ saves at once
             ▼
        localStorage
             │ sends changes
             ▼
          sync.svelte.ts  ── POST /api/sync ──►  checks session ──►  item
                          ◄── newer changes ───  and data            planner
          Sign-in button  ── /api/auth/* ─────►  Better Auth ─────►  user, session, …
```

The earlier plan had separate pull and push endpoints. One endpoint does both in a single trip, and leaves one place where access is checked.

## 4. Data

### 4.1 Tables

Better Auth creates `user`, `session`, `account` and `verification`. We add two:

```sql
-- One row per person. `rev` counts up with every change to their planner.
create table planner (
  user_id text primary key references "user" (id) on delete cascade,
  rev     bigint not null default 0
);

-- Everything a person saves: one row per task, note, event and so on.
create table item (
  user_id   text        not null references planner (user_id) on delete cascade,
  kind      text        not null,
  id        text        not null,
  data      jsonb,                 -- null once deleted
  edited_at timestamptz not null,  -- when the person made the change
  rev       bigint      not null,  -- the planner's `rev` for this change
  primary key (user_id, kind, id)
);

create index item_by_rev on item (user_id, rev);
```

**Why one `item` table and not one per section?** The browser already has all of a person's data and does all the filtering. The server only stores items and hands them over. One table means one query to secure, and a new field needs no database migration. It also avoids sync failures: a week goal may arrive before the goal it belongs to, which a strict link between tables would refuse. If reminders later need to search by date, we can add an index on that field.

Deleting an item sets `data` to null, so its content is really gone. The empty row stays, so other devices learn about the deletion.

### 4.2 Kinds of item

| `kind` | `id` | `data` |
|---|---|---|
| `event` | event id | `PlannerEvent` without `id` |
| `task` | task id | `Task` without `id` |
| `tag` | tag name | `{ hue }`; only tags the person added |
| `habit` | habit id | `Habit` without `id` and `done` |
| `habitDay` | `<habit id>:<YYYY-MM-DD>` | `{}`; the item exists when the habit was done that day |
| `goal` | goal id | `Goal` without `id`, milestones included |
| `weekGoal` | week goal id | `WeekGoal` without `id` |
| `entry` | entry id | `Entry` without `id` |
| `note` | note id | `Note` without `id` |
| `session` | session id | `Session` without `id` |
| `transaction` | transaction id | `Transaction` without `id`: an expense or income, in whole cents, with its budget category and how it was paid |
| `budget` | budget id | `Budget` without `id`: a spending category with an optional monthly limit |
| `debt` | debt id | `Debt` without `id`: who, which way, total, paid so far, due, settled |
| `saving` | saving id | `Saving` without `id`: target, saved so far, where it is kept |
| `investment` | investment id | `Investment` without `id`: type, invested, worth now |
| `study` | study id | `Study` without `id`: an area to learn, its status, topics, materials link |
| `settings` | `settings` | `Settings`, photo, theme and currency included |

Added 23 December 2026 (Finances and Study sections, shaped after the Notion workspace they replace): the six kinds above, `settings.theme` (dark, light or same as device) and `settings.currency`. Amounts are whole cents so sums never drift. A planner saved before gets the six empty lists and the starting budget categories when it loads.

- **Habit days are separate items**, so ticking Monday on a phone and Tuesday on a laptop keeps both.
- **Milestones are part of their goal.** If two devices change the same goal while offline, the newest version of the whole goal wins.
- **The photo stays in settings.** The app already shrinks it to 192 × 192 pixels, so no file storage is needed.
- **The focus timer is not synced.** It stays on the device it was started on. Finished sessions are synced.

### 4.3 Order and missing links

- After a sync, lists are sorted by id. `newId()` starts with the time, so this is the order in which things were added. `newId()` must also keep that order for ids made in the same millisecond, as "bring over" does for week goals.
- A `habitDay` whose habit no longer exists is ignored.
- A week goal whose goal no longer exists shows no goal.
- A task whose tag no longer exists gets the tag back, in purple.

## 5. API

### 5.1 `/api/auth/*`

Handled by Better Auth: sign in with Google, sign out, read the session, delete the account.

- A session lasts 30 days and is extended when used.
- Deleting an account needs a sign-in from the last 24 hours (Better Auth's default). If it is older, the app asks the person to sign in again first.

### 5.2 `POST /api/sync`

**Request**

```ts
type SyncRequest = {
  user: string;         // whose planner this is, so it can never end up in another account
  now: number;          // the device's clock, in milliseconds
  base: number;         // the `rev` the changes were made on top of; 0 for a new device
  since: number;        // send everything after this `rev`; the same as `base`, or further when asking for more
  changes: {
    kind: Kind;
    id: string;
    data: object | null; // null = deleted
    editedAt: number;    // the device's clock when it was changed
  }[];
};
```

**Response**

```ts
type SyncResponse = {
  rev: number;           // send this as `since` next time
  more: boolean;         // true = call again straight away for the rest
  changes: { kind: Kind; id: string; data: object | null }[];
  refused: { kind: Kind; id: string; reason: 'invalid' | 'too-large' | 'full' }[];
};
```

**What the server does, in one transaction**

1. Reads the session. Without one it answers `401`. The user id comes only from the session. If the request names another `user`, the answer is `401` too.
2. Checks every change against the schema for its kind. A bad change goes in `refused`; the others continue.
3. Corrects edit times when the device's clock is more than a minute off. A smaller difference is mostly the time the request took. No edit time may be later than the server's time.
4. Raises `planner.rev` by the number of changes. This also locks the person's row, so two devices syncing together take turns and no change is skipped.
5. Saves each change with its own `rev`. A change to the version the device had already seen always wins, whatever the clocks say. Otherwise two devices changed the same item, and the newest edit wins:

   ```sql
   on conflict (user_id, kind, id) do update
     set data = excluded.data, edited_at = excluded.edited_at, rev = excluded.rev
     where item.rev <= $base or excluded.edited_at > item.edited_at
   ```
6. Returns everything after `since`, in order of `rev`, stopping at 2,000 items or 3 MB. It also returns the stored version of any change that lost in step 5, so the device can correct itself.

With no changes to save, steps 2 to 5 are skipped and nothing is locked.

**Limits**

| What | Limit |
|---|---|
| One item | 100 KB |
| One request | 500 changes and 3 MB (Vercel's own limit is 4.5 MB) |
| One account | 4 MB |

The account limit follows from the browser, which stores about 5 MB per site. At a rough 1 MB per year of busy use that lasts about four years. After that, the browser copy should move to IndexedDB, which holds far more.

**Status codes:** `200` done, `400` not a valid request (also when it lists the same item twice), `401` not signed in, `413` request too large, `500` something failed. After a `500` nothing was saved, and the device tries again.

## 6. Sync in the browser

### 6.1 What is saved where

| localStorage key | Content |
|---|---|
| `life-planner:v1` | The planner without an account, as today |
| `life-planner:account` | Id, name and email of the person signed in |
| `life-planner:v1:<user id>` | That person's planner, the last `rev` seen, and the list of changes not sent yet |

Data and unsent changes are written together, so closing the tab never loses track of a change.

### 6.2 Finding changes

Two functions form the core: `toItems(data)` turns the planner into items, and `applyItems(data, items)` puts items into it. After every change the store compares the new items with the previous ones. Whatever differs is marked as unsent, with the time.

This works for every section without changing the individual methods. Blank notes and entries are left out, as they are now.

### 6.3 When it syncs

- When the app opens
- 2 seconds after the last change
- When the tab is shown again, its window gets focus (at most every 10 seconds), or the connection returns
- When the tab is hidden with unsent changes

**It never checks on a timer.** The free plan gives 100 compute hours a month, which is 400 hours at the smallest size. A forgotten open tab that checked every minute would keep the database awake for about 720 hours and use all of it up. The result: a change made on the phone appears on the laptop when you return to that tab, not while you are looking at it.

After a failed sync it tries again after 5 seconds, then 30, then every 5 minutes, only while the tab is visible and there are unsent changes. Only one tab syncs at a time (Web Locks).

### 6.4 Receiving changes

- An item that was changed here after the request left keeps the local version; the next sync settles it.
- Existing objects are updated in place, because open editors hold on to them.

### 6.5 Changes needed in today's store

These are safe today, but would cause mistakes once data arrives from elsewhere:

1. **Undo** puts back whole lists. If a task arrives from the phone within those seconds, Undo would remove it, on every device. Undo must put back only the items that were changed.
2. **Saving a form** writes to the object that was opened. If that item was deleted on another device, the change would disappear. Saving must look the item up by id, and add it back if it is gone.
3. **"Load the demo data"** would fill a real account with samples. It is hidden while signed in.
4. **An empty planner** is filled with the demo when nothing is saved yet. An account must start empty instead.
5. **A full browser** is ignored without a word: the planner keeps working, but forgets everything when the tab closes. It must say so.

## 7. What people see

### 7.1 Signing in

Settings gets an **Account** section at the top. Signed out, it says "Sign in to use your planner on all your devices" with a **Continue with Google** button. The sidebar shows a small "Sign in" link.

After signing in, the app loads the account and then looks at the planner in this browser:

| This browser | What happens |
|---|---|
| Demo data, also when some of it was changed | Nothing to move. A new account starts empty. |
| Something was added | Asks: "Add what's in this browser to your account?" with **Add it** and **Leave it out**. "Leave out the demo items" is ticked. |

- Demo items are recognised by their id, which starts with `sample-`. A demo item the person edited is also left out while the box is ticked, and the text says so.
- After **Add it**, the browser's own planner goes back to the demo. After **Leave it out**, it stays as it was and is there again after signing out.
- A new account takes over the name and settings from this browser. Without a name, it uses the first name from Google.

### 7.2 Sync status

Nothing is shown while all is well. A small line in the sidebar and in Settings appears only when it matters:

- "Offline. Your changes are kept here and will sync later."
- "Couldn't sync. Your changes are kept here." It tries again by itself.
- "Sign in again to keep syncing." The planner stays usable.
- "Something you wrote is too long to sync. It stays on this device."
- "Your account is full. New items stay on this device until you delete something."

### 7.3 Signing out

Unsent changes are sent first. The account's data is then removed from this browser, and the planner without an account comes back. If the changes can't be sent, the app says how many would be lost and asks before going on.

### 7.4 Your data

- **Export my data** downloads one JSON file with everything except the timer. It works offline and without an account.
- **Clear everything** says that it clears the planner on all devices. Undo still works.
- **Delete my account** asks for confirmation, then deletes the person and all their data from the live database. Neon's restore history can still hold it for up to 6 hours. Any manual snapshot keeps it until that snapshot is replaced or deleted.

## 8. Security and privacy

- **One gate.** Only `src/lib/server/sync.ts` reads or writes planner data, and every query in it filters on the user id from the session.
- **Tested.** Tests sign in as one person and try to read, change and delete another's items.
- **Cookies** are HTTP-only, secure and same-site. `/api/sync` accepts only JSON, so another website cannot post to it with a form.
- **Logs** never contain item data, only kinds, counts and error names.
- **Google** gives us name, email address and profile picture address, nothing more.
- **Journal privacy.** Other people cannot read entries. The project owner can, through the Neon dashboard. The app must say this honestly on its privacy page and never claim that entries are end-to-end encrypted.

## 9. Setup and deployment

### 9.1 Environment variables

| Name | Used for |
|---|---|
| `PLANNER_DATABASE_URL` | Neon's pooled address, for the app |
| `PLANNER_DATABASE_URL_UNPOOLED` | Neon's direct address, for migrations; not needed on Vercel |
| `PLANNER_BETTER_AUTH_SECRET` | Signing cookies |
| `PLANNER_BETTER_AUTH_URL` | The address of the site |
| `PLANNER_GOOGLE_CLIENT_ID`, `PLANNER_GOOGLE_CLIENT_SECRET` | Google sign-in |

Without `PLANNER_GOOGLE_CLIENT_ID` the planner runs without accounts. It is read when the site is built, so build again after changing it.

The names start with `PLANNER_` on purpose. A plain `DATABASE_URL` set in your shell for another project wins from the one in `.env`, and would connect the planner to the wrong database.

They live in `.env` locally and in Vercel's settings online, there only for **Production**. `.env` is added to `.gitignore`; `.env.example` lists the names only.

### 9.2 Environments

- **On your computer:** `compose.dev.yaml` runs Postgres in Docker. Google sign-in works on `http://localhost:5173`.
- **Production:** Vercel and Neon, **both in Frankfurt** (`fra1` on Vercel, `aws-eu-central-1` on Neon). Vercel's default is Washington, so the region must be set in the adapter's options. Neon's maximum size is set to 0.25 CU, so the free hours last as long as possible.
- **Vercel preview links:** no database and no sign-in. Google only accepts addresses registered in advance, and previews get a new one each time. The planner works there as it does without an account, and the sign-in button is hidden.

**Why Frankfurt for users in Kenya?** Neon has no region in Africa; London and Frankfurt are the likely best. Measured from the development computer on 23 December 2026, both took about 340 ms to connect (median of 20), and Neon offers more of its features in Frankfurt. Vercel does have Cape Town, which was faster at about 235 ms, but one sync makes several trips to the database, and each would then travel between Cape Town and Europe. People rarely notice the distance, because the planner works from the browser and syncs in the background.

### 9.3 Database changes

Numbered SQL files in `migrations/`, run by hand with `pnpm migrate` before deploying. It uses `.env`; `pnpm migrate .env.live` uses another file. The first comes from Better Auth's command line tool, the second creates our two tables.

### 9.4 Steps only you can do

1. Create the Neon project in AWS Europe (Frankfurt) and copy both addresses.
2. In Google Cloud, create an OAuth client with these redirect addresses:
   - `http://localhost:5173/api/auth/callback/google`
   - `https://<your site>/api/auth/callback/google`
3. **Publish the Google consent screen.** Until then only the test users you list can sign in, which would spoil a pitch.
4. Create the Vercel project and enter the variables, for Production only.

## 10. Limits of the free plans

| Limit | What it means |
|---|---|
| Vercel's free plan is for personal or non-commercial use | A paid plan is needed once you charge for the planner. |
| Neon: 100 compute hours a month | When used up, sync stops until the next month. The planner keeps working in the browser. |
| Neon: 1 GB of storage | Saving to accounts fails once it is full. At a rough 2 MB per busy person per year (the database needs more room than the browser), that is about 500 people for a year. |
| Neon: 5 GB of transfer a month | Same as the compute hours. Devices only fetch what changed, so this should last. |
| Neon: 6 hours of restore history, 1 manual snapshot | Make a snapshot before every database change. Without one, a mistake found the next day can't be undone. |

The first visit after a quiet period takes a little longer to sync while the database wakes. The planner itself opens at once, because it reads from the browser.

## 11. Files

**New**

```
compose.dev.yaml                          Postgres for development and tests
.env.example
migrations/001_auth.sql                   Better Auth's tables
migrations/002_planner.sql                our tables
scripts/migrate.ts
src/env.ts                                which variables exist
src/hooks.server.ts                       logs errors
src/lib/sync-types.ts                     what browser and server send each other, limits
src/lib/items.ts                          planner to items and back; also used by Undo
src/lib/sync.svelte.ts                    sending, receiving, status
src/lib/account.ts                        sign in, sign out, delete
src/lib/server/db.ts                      connection pool
src/lib/server/auth.ts, auth-options.ts   Better Auth settings
src/lib/server/schemas.ts                 what each kind of item may hold
src/lib/server/sync.ts                    the only code that touches planner data
src/lib/components/settings/Account.svelte, Confirm.svelte, GoogleButton.svelte
src/routes/api/auth/[...all]/+server.ts
src/routes/api/sync/+server.ts
src/routes/privacy/+page.svelte
tests/                                    run with pnpm test
```

**Adding a field to an item?** Add it to the type in `planner.ts` and to its schema in `schemas.ts`. The type check fails if the schema misses one.

**Changed:** `store.svelte.ts` (section 6.5, saving per account), `SettingsView.svelte`, `Sidebar.svelte`, `+layout.svelte`, `vite.config.ts` (adapter), `package.json`, `.gitignore`.

## 12. Building it, in order

Each step ends with something that can be checked.

1. **Prove the foundation.** Vercel adapter, Better Auth, Google sign-in and Neon, with an empty page. *Done when* you can sign in on the real Vercel address. This comes first because it carries the most unknowns.
2. **Prepare the store.** `toItems`, `applyItems` and the fixes from section 6.5. *Done when* the tests pass and the planner behaves as before without an account.
3. **The API.** Tables and `/api/sync`. *Done when* the server tests below pass.
4. **Sync in the browser.** *Done when* two browsers signed in to the same account stay the same, also after working offline.
5. **The screens.** Account section, moving data in, status, export, delete, privacy page.
6. **Launch check.** Everything below on the real address, on a computer and a phone.

### Tests that must pass

**Server**

- Without a session: `401`, and nothing is read or saved.
- One person can't read, change or delete another's items, even with the same item id.
- The newest edit wins, whichever arrives first, also when a device's clock is wrong.
- On a slow connection, someone's second edit still beats their first.
- A change that lost comes back with the stored version.
- Two syncs at the same moment: no change is skipped.
- One bad item is refused and the rest is saved.
- A planner larger than one response arrives complete.
- An account over its limit is refused new items, but can still delete.
- Deleting an account leaves no rows behind.

**Browser**

- `applyItems(toItems(data))` gives the same planner back, for every section.
- Habit days ticked on two offline devices are all kept.
- An item deleted on one device disappears on the other, and Undo brings it back on both.
- Undo leaves items alone that arrived in the meantime.
- Typing in a note while a sync comes in loses no text.
- Changes made offline survive closing the tab.
- Signing out removes the account's data from the browser.
- A new account starts empty, not with the demo.
- Without an account, everything works as before and nothing is sent to `/api/sync`.

## 13. Still to decide

1. **How to deploy.** The project has no git repository yet. Vercel can deploy from GitHub on every push, or straight from your computer with its command line tool. GitHub is the better choice for anything you keep working on.
2. **Address.** A free `vercel.app` address is fine to start with. With your own domain, add its redirect address in Google too.
3. **Data protection.** Kenya's Data Protection Act applies to personal data of people in Kenya, and the data will be stored in Germany. Before opening the planner to the public, check what the Act asks for: registration, consent, and sending data abroad. This has not been researched yet.

## Sources

Checked on 23 December 2026.

- [Neon plans](https://neon.com/docs/introduction/plans)
- [Neon regions](https://neon.com/docs/introduction/regions)
- [Vercel regions](https://vercel.com/docs/regions)
- [Connecting to Neon from Vercel](https://neon.com/docs/guides/vercel-connection-methods)
- [Neon's managed Better Auth](https://neon.com/docs/auth/overview)
- [Better Auth with SvelteKit](https://www.better-auth.com/docs/integrations/svelte-kit)
- [Better Auth: deleting users](https://www.better-auth.com/docs/concepts/users-accounts)
- [Better Auth: sessions](https://www.better-auth.com/docs/concepts/session-management)
- [Vercel function limits](https://vercel.com/docs/functions/limitations)
- [Vercel terms](https://vercel.com/legal/terms)
