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
